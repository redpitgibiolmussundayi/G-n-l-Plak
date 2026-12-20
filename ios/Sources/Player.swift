// Gönül Plak – yerel ses motoru (AVAudioEngine).
// Şarkılar web tarafından bir kez buraya kopyalanır (önbellek), çalma, efektler, kilit ekranı,
// kesintiden dönüş ve sıradaki şarkıya geçiş tamamen burada olur; web sayfası uyusa bile müzik durmaz.
import Foundation
import AVFoundation
import MediaPlayer
import UIKit

struct Track {
    var key: String
    var id: String
    var title: String
    var artist: String
    var album: String
    var art: String
}

final class Player {
    // olay -> web (WebVC JS'e iletir)
    var emit: (String, [String: Any]) -> Void = { _, _ in }

    private let engine = AVAudioEngine()
    private let node = AVAudioPlayerNode()
    private let conv = AVAudioMixerNode()          // dosya biçimini standart biçime çevirir
    private let vari = AVAudioUnitVarispeed()
    private let tp = AVAudioUnitTimePitch()
    private let eq = AVAudioUnitEQ(numberOfBands: 10)
    private let filt = AVAudioUnitEQ(numberOfBands: 2)
    private let dist = AVAudioUnitDistortion()
    private let delay = AVAudioUnitDelay()
    private let reverb = AVAudioUnitReverb()
    private let limiter = AVAudioUnitEffect(audioComponentDescription: AudioComponentDescription(
        componentType: kAudioUnitType_Effect, componentSubType: kAudioUnitSubType_PeakLimiter,
        componentManufacturer: kAudioUnitManufacturer_Apple, componentFlags: 0, componentFlagsMask: 0))
    private let mix = AVAudioMixerNode()
    private let hiss = AVAudioPlayerNode(), crackle = AVAudioPlayerNode(), rain = AVAudioPlayerNode()

    private static let freqs: [Float] = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
    private let dir: URL

    private var file: AVAudioFile?
    private(set) var cur: Track?
    var next: Track?
    var prev: Track?
    private var startFrame: AVAudioFramePosition = 0
    private var pausedPos: Double = 0
    private var token = 0
    private(set) var playing = false
    private var wasPlayingBeforeInterruption = false
    private var fx: [String: Any] = [:]
    private var rate: Double = 1, semi: Double = 0, autoPitch = false
    private var norm: Float = 0        // dB
    private var duck: Double = 1
    private var lfoT: Double = 0
    private var lfo: Timer?
    private var tick: Timer?
    private var lv: [Float] = [0, 0, 0, 0]
    private var foreground = true
    private var info: [String: Any] = [:]
    private var artFor = ""
    private var connectedFormat: AVAudioFormat?

    init() {
        let base = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        dir = base.appendingPathComponent("sarkilar", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        build()
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(interruption(_:)), name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        nc.addObserver(self, selector: #selector(routeChange(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(configChange), name: .AVAudioEngineConfigurationChange, object: engine)
        nc.addObserver(self, selector: #selector(mediaReset), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
        nc.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(resigned), name: UIApplication.didEnterBackgroundNotification, object: nil)
        setupRemote()
        lfo = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in self?.lfoStep() }
        tick = Timer.scheduledTimer(withTimeInterval: 0.12, repeats: true) { [weak self] _ in self?.sendTick() }
    }

    // MARK: grafik
    private func build() {
        [node, conv, vari, tp, eq, filt, dist, delay, reverb, limiter, mix, hiss, crackle, rain].forEach { engine.attach($0) }
        let sr = engine.outputNode.outputFormat(forBus: 0).sampleRate
        let std = AVAudioFormat(standardFormatWithSampleRate: sr > 0 ? sr : 44100, channels: 2)!
        engine.connect(node, to: conv, format: std)
        engine.connect(conv, to: vari, format: std)
        engine.connect(vari, to: tp, format: std)
        engine.connect(tp, to: eq, format: std)
        engine.connect(eq, to: filt, format: std)
        engine.connect(filt, to: dist, format: std)
        engine.connect(dist, to: delay, format: std)
        engine.connect(delay, to: reverb, format: std)
        engine.connect(reverb, to: limiter, format: std)
        engine.connect(limiter, to: mix, format: std)
        engine.connect(mix, to: engine.mainMixerNode, format: std)
        for (n, kind) in [(hiss, 0), (crackle, 1), (rain, 2)] {
            engine.connect(n, to: engine.mainMixerNode, format: std)
            if let b = Player.noise(kind, std) { n.scheduleBuffer(b, at: nil, options: .loops, completionHandler: nil) }
            n.volume = 0
        }
        for (i, f) in Player.freqs.enumerated() {
            let b = eq.bands[i]
            b.filterType = i == 0 ? .lowShelf : i == Player.freqs.count - 1 ? .highShelf : .parametric
            b.frequency = f; b.bandwidth = 1.3; b.gain = 0; b.bypass = false
        }
        filt.bands[0].filterType = .highPass; filt.bands[0].frequency = 10; filt.bands[0].bypass = true
        filt.bands[1].filterType = .lowPass; filt.bands[1].frequency = 20000; filt.bands[1].bypass = true
        dist.loadFactoryPreset(.speechRadioTower); dist.wetDryMix = 0; dist.bypass = true
        delay.bypass = true; delay.lowPassCutoff = 5000
        reverb.bypass = true
        mix.volume = 1
        installTap(std)
        engine.prepare()
    }

    private func installTap(_ f: AVAudioFormat) {
        mix.removeTap(onBus: 0)
        mix.installTap(onBus: 0, bufferSize: 2048, format: nil) { [weak self] buf, _ in
            guard let self = self, let ch = buf.floatChannelData else { return }
            let n = Int(buf.frameLength); if n == 0 { return }
            var out: [Float] = []
            for c in 0..<min(2, Int(buf.format.channelCount)) {
                var e: Float = 0, pk: Float = 0
                let p = ch[c]
                var i = 0
                while i < n { let v = p[i]; e += v * v; let a = abs(v); if a > pk { pk = a }; i += 2 }
                out.append(sqrt(e / Float(n / 2))); out.append(pk)
            }
            if out.count == 2 { out += out }
            DispatchQueue.main.async { self.lv = out }
        }
    }

    private static func noise(_ kind: Int, _ f: AVAudioFormat) -> AVAudioPCMBuffer? {
        let sr = f.sampleRate, len = AVAudioFrameCount(sr * 4)
        guard let b = AVAudioPCMBuffer(pcmFormat: f, frameCapacity: len), let ch = b.floatChannelData else { return nil }
        b.frameLength = len
        var seed: UInt32 = UInt32(1234 + kind * 999)
        func rnd() -> Float { seed = seed &* 1664525 &+ 1013904223; return Float(seed >> 8) / Float(1 << 24) * 2 - 1 }
        for c in 0..<Int(f.channelCount) {
            let p = ch[c]; var lp: Float = 0, hp: Float = 0, prev: Float = 0
            for i in 0..<Int(len) {
                let w = rnd()
                switch kind {
                case 0: hp = 0.97 * (hp + w - prev); prev = w; p[i] = hp * 0.6                          // bant hışırtısı
                case 1: let r = abs(rnd()); p[i] = r > 0.9993 ? rnd() * 0.9 : (r > 0.997 ? rnd() * 0.12 : w * 0.004) // plak cızırtısı
                default: lp += 0.18 * (w - lp); p[i] = lp * 0.9                                            // yağmur
                }
            }
        }
        return b
    }

    // MARK: dosyalar
    func path(_ key: String) -> URL? {
        let safe = key.replacingOccurrences(of: "/", with: "_")
        if let f = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil).first(where: { $0.deletingPathExtension().lastPathComponent == safe }) { return f }
        return nil
    }
    func keys() -> [String] {
        ((try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)) ?? []).filter { $0.pathExtension != "part" }.map { $0.deletingPathExtension().lastPathComponent }
    }
    private var putHandle: FileHandle?
    private var putKey = ""
    func put(key: String, i: Int, n: Int, ext: String, b64: String) {
        let safe = key.replacingOccurrences(of: "/", with: "_")
        let part = dir.appendingPathComponent(safe + ".part")
        if i == 0 {
            try? putHandle?.close()
            try? FileManager.default.removeItem(at: part)
            FileManager.default.createFile(atPath: part.path, contents: nil)
            putHandle = try? FileHandle(forWritingTo: part); putKey = key
        }
        guard putKey == key, let h = putHandle, let d = Data(base64Encoded: b64) else { emit("put", ["key": key, "ok": false]); return }
        h.write(d)
        if i == n - 1 {
            try? h.close(); putHandle = nil
            let dst = dir.appendingPathComponent(safe + "." + (ext.isEmpty ? "mp3" : ext))
            try? FileManager.default.removeItem(at: dst)
            do { try FileManager.default.moveItem(at: part, to: dst); emit("put", ["key": key, "ok": true]); trim() }
            catch { emit("put", ["key": key, "ok": false]) }
        }
    }
    private func trim() {   // önbellek 2,5 GB'ı geçerse en eski çalınanları sil
        let fm = FileManager.default
        guard let fs = try? fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.contentAccessDateKey, .fileSizeKey]) else { return }
        var items = fs.compactMap { u -> (URL, Date, Int)? in
            let v = try? u.resourceValues(forKeys: [.contentAccessDateKey, .fileSizeKey])
            return (u, v?.contentAccessDate ?? .distantPast, v?.fileSize ?? 0)
        }
        var total = items.reduce(0) { $0 + $1.2 }
        let limit = 2_500_000_000
        items.sort { $0.1 < $1.1 }
        for it in items where total > limit {
            let k = it.0.deletingPathExtension().lastPathComponent
            if k == cur?.key || k == next?.key || k == prev?.key { continue }
            try? fm.removeItem(at: it.0); total -= it.2
        }
    }

    // MARK: çalma
    @discardableResult
    func load(_ t: Track) -> Double? {
        guard let u = path(t.key), let f = try? AVAudioFile(forReading: u) else { return nil }
        token += 1
        node.stop()
        file = f; cur = t; startFrame = 0; pausedPos = 0; norm = 0
        let fmt = f.processingFormat
        if connectedFormat == nil || connectedFormat!.sampleRate != fmt.sampleRate || connectedFormat!.channelCount != fmt.channelCount {
            engine.disconnectNodeOutput(node)
            engine.connect(node, to: conv, format: fmt)
            connectedFormat = fmt
        }
        schedule(from: 0)
        let dur = Double(f.length) / fmt.sampleRate
        info = [MPMediaItemPropertyTitle: t.title, MPMediaItemPropertyArtist: t.artist, MPMediaItemPropertyAlbumTitle: t.album,
                MPMediaItemPropertyPlaybackDuration: dur, MPNowPlayingInfoPropertyElapsedPlaybackTime: 0.0, MPNowPlayingInfoPropertyPlaybackRate: 0.0]
        artFor = ""; setArt(t.art, key: t.key)
        pushInfo()
        analyze(u, key: t.key, id: t.id)
        return dur
    }

    private func schedule(from t: Double) {
        guard let f = file else { return }
        let sr = f.processingFormat.sampleRate
        let start = max(0, min(f.length - 1, AVAudioFramePosition(t * sr)))
        let count = AVAudioFrameCount(max(1, f.length - start))
        startFrame = start
        let my = token
        node.scheduleSegment(f, startingFrame: start, frameCount: count, at: nil, completionCallbackType: .dataPlayedBack) { [weak self] _ in
            DispatchQueue.main.async { self?.segmentDone(my) }
        }
    }

    private func segmentDone(_ my: Int) {
        guard my == token, playing else { return }
        // şarkı bitti
        token += 1
        if let n = next, path(n.key) != nil {
            let wasCur = cur
            if load(n) != nil {
                prev = wasCur; next = nil
                startEngine(); node.play(); playing = true; pushInfo(playingNow: true)
                emit("advanced", ["id": n.id, "key": n.key, "dur": duration(), "auto": true])
                return
            }
        }
        playing = false; pausedPos = duration(); pushInfo()
        emit("ended", ["id": cur?.id ?? ""])
    }

    func duration() -> Double { guard let f = file else { return 0 }; return Double(f.length) / f.processingFormat.sampleRate }

    func pos() -> Double {
        guard let f = file else { return 0 }
        guard playing, let nt = node.lastRenderTime, nt.isSampleTimeValid, let pt = node.playerTime(forNodeTime: nt) else { return pausedPos }
        return min(duration(), max(0, Double(startFrame + pt.sampleTime) / f.processingFormat.sampleRate))
    }

    private func startEngine() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .default, options: [])
        try? s.setActive(true)
        if !engine.isRunning { do { try engine.start() } catch { emit("log", ["m": "ses motoru başlamadı: \(error.localizedDescription)"]) } }
        for n in [hiss, crackle, rain] where !n.isPlaying { n.play() }
    }

    func play() {
        guard file != nil else { return }
        if pausedPos >= duration() - 0.05 { seek(0) }
        startEngine()
        node.play(); playing = true
        pushInfo(playingNow: true); emitState()
    }

    func pause() {
        guard playing else { return }
        pausedPos = pos(); node.pause(); playing = false
        pushInfo(); emitState()
    }

    func seek(_ t: Double) {
        guard file != nil else { return }
        let was = playing
        token += 1; node.stop()
        let tt = max(0, min(duration() - 0.05, t))
        schedule(from: tt); pausedPos = tt
        if was { startEngine(); node.play() }
        playing = was
        pushInfo(playingNow: was); emitState()
    }

    func step(_ dir: Int) {
        if dir < 0 && pos() > 3 { seek(0); return }
        guard let t = dir > 0 ? next : prev, path(t.key) != nil else { emit("cmd", ["a": dir > 0 ? "nexttrack" : "previoustrack"]); return }
        let wasCur = cur
        if load(t) != nil {
            if dir > 0 { prev = wasCur; next = nil } else { next = wasCur; prev = nil }
            startEngine(); node.play(); playing = true; pushInfo(playingNow: true)
            emit("advanced", ["id": t.id, "key": t.key, "dur": duration(), "auto": false])
        }
    }

    func setDuck(_ v: Double) { duck = max(0, min(1, v)) }

    // MARK: efektler
    func setFx(_ f: [String: Any]) {
        fx = f
        let num = { (k: String, d: Double) -> Double in (f[k] as? NSNumber)?.doubleValue ?? d }
        let on = { (k: String) -> Bool in (f[k] as? Bool) ?? ((f[k] as? NSNumber)?.boolValue ?? false) }
        rate = max(0.25, min(2, num("rate", 1))); semi = num("semi", 0); autoPitch = on("autoPitch")
        applyRate(mod: 1)
        // EQ
        let gains = (f["eq"] as? [NSNumber])?.map { $0.floatValue } ?? []
        let eqOn = on("eqOn")
        var boost: Float = 0
        for i in 0..<Player.freqs.count { let g = eqOn && i < gains.count ? gains[i] : 0; eq.bands[i].gain = g; boost = max(boost, g) }
        let pre: Float = on("preOn") ? Float(num("pre", 0)) : -boost * 0.6
        let night = on("_night")
        let radio = on("radioOn"), tape = on("tapeOn"), vinyl = on("vinylOn")
        eq.globalGain = max(-40, min(20, pre + (on("normOn") ? norm : 0) + (radio ? 4 : 0) + (night ? -1.7 : 0)))
        var hp: Float = 10, lp: Float = 20000
        if tape { hp = 70; lp = 7800 }
        if vinyl { hp = max(hp, 40); lp = min(lp, 12500) }
        if radio { hp = 420; lp = 3300 }
        if night { lp = min(lp, 8500) }
        filt.bands[0].frequency = hp; filt.bands[0].bypass = hp <= 10
        filt.bands[1].frequency = lp; filt.bands[1].bypass = lp >= 20000
        dist.bypass = !radio; dist.wetDryMix = radio ? 22 : 0
        // yankı
        if on("rvbOn") {
            let presets: [String: AVAudioUnitReverbPreset] = ["oda": .mediumRoom, "gazino": .largeRoom, "hamam": .largeChamber, "konser": .largeHall]
            reverb.loadFactoryPreset(presets[f["rvbType"] as? String ?? ""] ?? .mediumHall)
            reverb.wetDryMix = Float(min(100, num("rvbMix", 0.3) * 100 * 0.9)); reverb.bypass = false
        } else { reverb.bypass = true }
        // eko
        if on("echoOn") {
            delay.delayTime = num("echoTime", 0.32); delay.feedback = Float(num("echoFb", 0.3) * 100); delay.wetDryMix = Float(num("echoMix", 0.25) * 100); delay.bypass = false
        } else { delay.bypass = true }
        hiss.volume = tape ? Float(0.018 * num("tapeHiss", 0.3)) : 0
        crackle.volume = vinyl ? Float(0.32 * num("vinyl", 0.4)) : 0
        rain.volume = on("weatherOn") ? Float(0.09 * num("weatherAmt", 0.5) * num("_rain", 0)) : 0
    }

    private func applyRate(mod: Double) {
        if autoPitch { vari.rate = Float(rate * mod); tp.rate = 1; tp.pitch = 0 }
        else { vari.rate = Float(mod); tp.rate = Float(rate); tp.pitch = Float(semi * 100) }
        vari.bypass = !autoPitch && abs(mod - 1) < 0.00001
        tp.bypass = autoPitch || (abs(rate - 1) < 0.0001 && abs(semi) < 0.0001)
    }

    private func lfoStep() {
        lfoT += 1.0 / 30
        let on = { (k: String) -> Bool in (self.fx[k] as? Bool) ?? false }
        let num = { (k: String, d: Double) -> Double in (self.fx[k] as? NSNumber)?.doubleValue ?? d }
        if on("tapeOn") {
            let w = num("tapeWow", 0.5)
            applyRate(mod: 1 + 0.0024 * w * sin(2 * .pi * 0.55 * lfoT) + 0.00035 * w * sin(2 * .pi * 6.2 * lfoT))
        } else if vari.rate != Float(autoPitch ? rate : 1) { applyRate(mod: 1) }
        mix.pan = on("d8On") ? Float(0.85 * sin(2 * .pi * num("d8Speed", 0.12) * lfoT)) : 0
        // geçiş (crossfade) ve kısma
        var f = duck
        let xf = num("xfade", 4), d = duration(), p = pos(), r = max(0.25, rate)
        if xf > 0 && d > 0 && playing {
            let rem = (d - p) / r; if rem < xf { f *= max(0, rem / xf) }
            let st = p / r; if st < 0.8 { f *= 0.3 + st / 0.8 * 0.7 }
        }
        mix.volume = Float(max(0, min(1, f)))
    }

    // MARK: çözümleme: dalga + ses seviyesi dengeleme
    private func analyze(_ u: URL, key: String, id: String) {
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let f = try? AVAudioFile(forReading: u) else { return }
            let fmt = f.processingFormat, sr = fmt.sampleRate, rateOut = 400.0
            let hop = max(1, Int(sr / rateOut))
            let total = Int(f.length), n = total / hop + 1
            var a = [Float](repeating: 0, count: n), b = [Float](repeating: 0, count: n)
            var e: Double = 0, cnt = 0, idx = 0, k = 0, ma: Float = 0, mb: Float = 0
            guard let buf = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: 65536) else { return }
            while f.framePosition < f.length {
                do { try f.read(into: buf, frameCount: 65536) } catch { break }
                let len = Int(buf.frameLength); if len == 0 { break }
                guard let ch = buf.floatChannelData else { break }
                let L = ch[0], R = fmt.channelCount > 1 ? ch[1] : ch[0]
                for i in 0..<len {
                    let l = L[i], r = R[i]
                    let al = abs(l), ar = abs(r)
                    if al > ma { ma = al }; if ar > mb { mb = ar }
                    if i % 3 == 0 { let m = Double(l + r) * 0.5; e += m * m; cnt += 1 }
                    k += 1
                    if k >= hop { if idx < n { a[idx] = ma; b[idx] = mb }; idx += 1; k = 0; ma = 0; mb = 0 }
                }
                if self == nil { return }
            }
            let db = 10 * log10(e / Double(max(1, cnt)) + 1e-12)
            let nv = Float(max(-8, min(7, -16 - db)))
            let used = min(idx, n)
            let da = a.prefix(used).withUnsafeBufferPointer { Data(buffer: $0) }.base64EncodedString()
            let dbs = b.prefix(used).withUnsafeBufferPointer { Data(buffer: $0) }.base64EncodedString()
            DispatchQueue.main.async {
                guard let self = self, self.cur?.key == key else { return }
                self.norm = nv; self.setFx(self.fx)
                self.emit("wave", ["id": id, "a": da, "b": dbs, "sr": rateOut])
            }
        }
    }

    // MARK: kilit ekranı
    private func setupRemote() {
        let cc = MPRemoteCommandCenter.shared()
        cc.playCommand.addTarget { [weak self] _ in self?.play(); return .success }
        cc.pauseCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        cc.togglePlayPauseCommand.addTarget { [weak self] _ in guard let s = self else { return .commandFailed }; s.playing ? s.pause() : s.play(); return .success }
        cc.nextTrackCommand.addTarget { [weak self] _ in self?.step(1); return .success }
        cc.previousTrackCommand.addTarget { [weak self] _ in self?.step(-1); return .success }
        cc.changePlaybackPositionCommand.addTarget { [weak self] e in
            guard let e = e as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self?.seek(e.positionTime); return .success
        }
        [cc.skipForwardCommand, cc.skipBackwardCommand, cc.seekForwardCommand, cc.seekBackwardCommand].forEach { $0.isEnabled = false }
        cc.nextTrackCommand.isEnabled = true; cc.previousTrackCommand.isEnabled = true
        cc.changePlaybackPositionCommand.isEnabled = true
    }

    func setMeta(title: String, artist: String, album: String, art: String) {
        guard cur != nil else { return }
        info[MPMediaItemPropertyTitle] = title; info[MPMediaItemPropertyArtist] = artist; info[MPMediaItemPropertyAlbumTitle] = album
        pushInfo(); setArt(art, key: cur?.key ?? "")
    }

    private func pushInfo(playingNow: Bool? = nil) {
        let p = playingNow ?? playing
        info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = pos()
        info[MPNowPlayingInfoPropertyPlaybackRate] = p ? (autoPitch ? 1.0 : 1.0) * rate : 0.0
        info[MPNowPlayingInfoPropertyDefaultPlaybackRate] = 1.0
        info[MPMediaItemPropertyPlaybackDuration] = duration()
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func setArt(_ src: String, key: String) {
        guard !src.isEmpty, src != artFor else { return }
        artFor = src
        let apply: (UIImage?) -> Void = { img in
            DispatchQueue.main.async {
                guard self.cur?.key == key, let img = img else { return }
                self.info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: img.size) { _ in img }
                MPNowPlayingInfoCenter.default().nowPlayingInfo = self.info
            }
        }
        if src.hasPrefix("data:"), let c = src.firstIndex(of: ",") {
            apply(Data(base64Encoded: String(src[src.index(after: c)...])).flatMap { UIImage(data: $0) })
        } else if let u = URL(string: src), u.scheme == "https" {
            URLSession.shared.dataTask(with: u) { d, _, _ in apply(d.flatMap { UIImage(data: $0) }) }.resume()
        }
    }

    // MARK: web'e durum
    private func emitState() { emit("state", ["playing": playing, "pos": pos(), "dur": duration(), "id": cur?.id ?? ""]) }
    private func sendTick() {
        guard foreground, file != nil else { return }
        emit("tick", ["p": pos(), "on": playing, "lv": playing ? lv : [0, 0, 0, 0]])
    }
    func snapshot() -> [String: Any] {
        ["id": cur?.id ?? "", "key": cur?.key ?? "", "pos": pos(), "dur": duration(), "playing": playing]
    }

    // MARK: iOS olayları
    @objc private func interruption(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, let t = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        if t == .began {
            if playing { wasPlayingBeforeInterruption = true; pausedPos = pos(); playing = false; pushInfo(); emitState() }
            emit("log", ["m": "iOS: ses kesintisi başladı"])
        } else {
            emit("log", ["m": "iOS: ses kesintisi bitti"])
            if wasPlayingBeforeInterruption { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.resumeAfterInterruption() } }
        }
    }
    private func resumeAfterInterruption() {
        guard wasPlayingBeforeInterruption, file != nil else { return }
        wasPlayingBeforeInterruption = false
        token += 1; node.stop(); schedule(from: pausedPos)
        startEngine(); node.play(); playing = true
        pushInfo(playingNow: true); emitState()
        emit("log", ["m": "kesintiden sonra kendiliğinden devam"])
    }
    @objc private func becameActive() {
        foreground = true
        // Instagram/X'ten dönüş: iOS "devam et" demese de biz devam ederiz
        if wasPlayingBeforeInterruption { resumeAfterInterruption() }
        else if playing && !engine.isRunning { let p = pos(); startEngine(); seek(p) }
        emitState()
    }
    @objc private func resigned() { foreground = false }
    @objc private func routeChange(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt, let r = AVAudioSession.RouteChangeReason(rawValue: raw) else { return }
        if r == .oldDeviceUnavailable { DispatchQueue.main.async { self.wasPlayingBeforeInterruption = false; self.pause() } } // kulaklık çıkınca dur (iPhone kuralı)
    }
    @objc private func configChange() {
        DispatchQueue.main.async {
            let p = self.pos(), was = self.playing
            self.token += 1; self.node.stop(); self.schedule(from: p); self.pausedPos = p
            if was { self.startEngine(); self.node.play() }
        }
    }
    @objc private func mediaReset() { DispatchQueue.main.async { self.configChange() } }
}
