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
    var fx: [String: Any] = [:]
}

final class Player {
    // olay -> web (WebVC JS'e iletir)
    var emit: (String, [String: Any]) -> Void = { _, _ in }

    weak var store: Store?
    private let engine = AVAudioEngine()
    private var srcNode: AVAudioSourceNode?
    private var srcRate: Double = 0
    private let dsp: OpaquePointer = gp_create()
    private let q = DispatchQueue(label: "gp.uretici", qos: .userInteractive)   // dsp'ye yalnızca buradan yazılır
    private var pump: DispatchSourceTimer?
    private let dir: URL

    // q üzerinde
    private var file: AVAudioFile?
    private var rbuf: AVAudioPCMBuffer?
    private var inL = [Float](repeating: 0, count: 65536), inR = [Float](repeating: 0, count: 65536)

    // ana iş parçacığı
    private(set) var cur: Track?
    var next: Track?
    var prev: Track?
    private var dur: Double = 0
    private var sr: Double = 44100
    private(set) var playing = false
    private var wasPlayingBeforeInterruption = false
    private var fx: [String: Any] = [:]
    private var rate: Double = 1
    private var norm: Float = 0
    private var loadGen = 0
    private var tick: Timer?
    private var foreground = true
    private var info: [String: Any] = [:]
    private var artFor = ""

    init() {
        let base = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        dir = base.appendingPathComponent("sarkilar", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(interruption(_:)), name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        nc.addObserver(self, selector: #selector(routeChange(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(configChange), name: .AVAudioEngineConfigurationChange, object: engine)
        nc.addObserver(self, selector: #selector(configChange), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
        nc.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(resigned), name: UIApplication.didEnterBackgroundNotification, object: nil)
        setupRemote()
        let t = Timer(timeInterval: 0.1, repeats: true) { [weak self] _ in self?.poll() }
        RunLoop.main.add(t, forMode: .common); tick = t
        let p = DispatchSource.makeTimerSource(queue: q)
        p.schedule(deadline: .now(), repeating: .milliseconds(20), leeway: .milliseconds(4))
        p.setEventHandler { [weak self] in self?.fill() }
        p.resume(); pump = p
    }

    // MARK: üretici: dosya -> işleyici -> tampon
    private func fill() {
        guard let f = file else { return }
        while gp_room(dsp) {
            let n = min(65536, Int(gp_need(dsp))), pos = gp_input_pos(dsp), len = f.length
            for i in 0..<n { inL[i] = 0; inR[i] = 0 }
            var off = pos < 0 ? Int(min(Int64(n), -pos)) : 0
            var at = pos + Int64(off)
            while off < n && at < len {
                if f.framePosition != at { f.framePosition = at }
                guard let b = rbuf else { break }
                do { try f.read(into: b, frameCount: AVAudioFrameCount(min(n - off, Int(b.frameCapacity)))) } catch { break }
                let got = Int(b.frameLength); guard got > 0, let ch = b.floatChannelData else { break }
                let l = ch[0], r = f.processingFormat.channelCount > 1 ? ch[1] : ch[0]
                for i in 0..<got { inL[off + i] = l[i]; inR[off + i] = r[i] }
                off += got; at += Int64(got)
            }
            gp_process(dsp, inL, inR, Int32(n))
        }
    }

    private func connect(_ rate: Double) {
        guard rate != srcRate || srcNode == nil else { return }
        if let s = srcNode { engine.stop(); engine.detach(s) }
        let d = dsp, fmt = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 2)!
        let s = AVAudioSourceNode(format: fmt) { _, _, n, abl -> OSStatus in
            let b = UnsafeMutableAudioBufferListPointer(abl)
            guard b.count > 1, let l = b[0].mData?.assumingMemoryBound(to: Float.self), let r = b[1].mData?.assumingMemoryBound(to: Float.self) else { return noErr }
            gp_render(d, l, r, Int32(n)); return noErr
        }
        engine.attach(s); engine.connect(s, to: engine.mainMixerNode, format: fmt)
        srcNode = s; srcRate = rate; engine.prepare()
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
        guard let u = path(t.key), let f = try? AVAudioFile(forReading: u), f.length > 0 else { return nil }
        let fmt = f.processingFormat
        gp_set_playing(dsp, false)
        cur = t; sr = fmt.sampleRate; dur = Double(f.length) / sr; norm = 0; loadGen += 1
        connect(sr)
        let len = Double(f.length), s = sr
        let b = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: 16384)
        q.sync { file = f; rbuf = b; gp_open(dsp, s, len) }
        setFx(fx)
        info = [MPMediaItemPropertyTitle: t.title, MPMediaItemPropertyArtist: t.artist, MPMediaItemPropertyAlbumTitle: t.album]
        artFor = ""; setArt(t.art, key: t.key)
        pushInfo()
        analyze(u, key: t.key, id: t.id)
        store?.playerChanged()
        return dur
    }

    private func poll() {
        if playing && gp_ended(dsp) { finished() }
        guard foreground, cur != nil else { return }
        emit("tick", ["p": pos(), "on": playing, "lv": levels()])
    }
    func levels() -> [Float] { var o: [Float] = [0, 0, 0, 0]; if playing { gp_levels(dsp, &o) }; return o }

    private func finished() {
        if let n = next, path(n.key) != nil {
            let wasCur = cur
            if load(n) != nil { useFx(n); prev = wasCur; next = nil; start(); emit("advanced", ["id": n.id, "key": n.key, "dur": dur, "auto": true]); return }
        }
        playing = false; gp_set_playing(dsp, false); pushInfo()
        emit("ended", ["id": cur?.id ?? ""]); store?.playerChanged()
    }

    func duration() -> Double { dur }
    func pos() -> Double { cur == nil ? 0 : min(dur, max(0, gp_pos(dsp) / sr)) }

    private func startEngine() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .default, options: [])
        try? s.setActive(true)
        if !engine.isRunning { do { try engine.start() } catch { emit("log", ["m": "ses motoru başlamadı: \(error.localizedDescription)"]) } }
    }
    private func start() { startEngine(); playing = true; gp_set_playing(dsp, true); pushInfo(); emitState() }

    func play() {
        guard cur != nil else { return }
        if gp_ended(dsp) || pos() >= dur - 0.05 { q.sync { gp_seek(dsp, 0) } }
        start()
    }
    func pause() {
        wasPlayingBeforeInterruption = false
        guard playing else { return }
        playing = false; gp_set_playing(dsp, false); pushInfo(); emitState()
    }
    func toggle() { playing ? pause() : play() }
    func seek(_ t: Double) {
        guard cur != nil else { return }
        let f = max(0, min(dur - 0.05, t)) * sr
        q.sync { gp_seek(dsp, f) }
        q.async { self.fill() }
        pushInfo(); emitState()
    }

    func step(_ dir: Int) {
        if dir < 0 && pos() > 3 { seek(0); return }
        guard let t = dir > 0 ? next : prev, path(t.key) != nil else { emit("cmd", ["a": dir > 0 ? "nexttrack" : "previoustrack"]); return }
        let wasCur = cur
        if load(t) != nil {
            useFx(t)
            if dir > 0 { prev = wasCur; next = nil } else { next = wasCur; prev = nil }
            start()
            emit("advanced", ["id": t.id, "key": t.key, "dur": duration(), "auto": false])
        }
    }

    /// arka planda web uyurken de her şarkı kendi ayarıyla başlasın
    private func useFx(_ t: Track) { guard !t.fx.isEmpty, let s = store else { return }; var f = s.fx; for (k, v) in t.fx { f[k] = v }; s.fx = f; setFx(f) }
    func setDuck(_ v: Double) { gp_set_duck(dsp, Float(max(0, min(1, v)))) }

    // MARK: efektler
    func setFx(_ f: [String: Any]) {
        fx = f
        let num = { (k: String, d: Double) -> Float in (f[k] as? NSNumber)?.floatValue ?? Float(d) }
        let on = { (k: String) -> Bool in (f[k] as? NSNumber)?.boolValue ?? false }
        var p = GPParams()
        p.rate = num("rate", 1); p.semi = num("semi", 0); p.autoPitch = on("autoPitch"); p.formant = on("formant") && !p.autoPitch
        rate = Double(p.rate)
        let g = (f["eq"] as? [NSNumber])?.map { $0.floatValue } ?? []
        withUnsafeMutableBytes(of: &p.eq) { r in let e = r.bindMemory(to: Float.self); for i in 0..<10 { e[i] = i < g.count ? g[i] : 0 } }
        p.eqOn = on("eqOn"); p.preOn = on("preOn"); p.pre = num("pre", 0)
        p.rvbOn = on("rvbOn"); p.rvbMix = num("rvbMix", 0.3); p.rvbType = ["oda": 0, "gazino": 1, "hamam": 2, "konser": 3][f["rvbType"] as? String ?? ""] ?? 1
        p.echoOn = on("echoOn"); p.echoTime = num("echoTime", 0.32); p.echoFb = num("echoFb", 0.3); p.echoMix = num("echoMix", 0.25)
        p.tapeOn = on("tapeOn"); p.tapeWow = num("tapeWow", 0.5); p.tapeHiss = num("tapeHiss", 0.3)
        p.vinylOn = on("vinylOn"); p.vinyl = num("vinyl", 0.4); p.radioOn = on("radioOn"); p.d8On = on("d8On"); p.d8Speed = num("d8Speed", 0.12)
        p.karaokeOn = on("karaokeOn"); p.karaoke = num("karaoke", 0.9)
        p.rain = on("weatherOn") ? 0.09 * num("weatherAmt", 0.5) * num("_rain", 0) : 0
        p.night = on("_night"); p.normDb = on("normOn") ? norm : 0; p.xfade = num("xfade", 4)
        let done = p
        q.async { var x = done; gp_params(self.dsp, &x) }
        if playing { pushInfo() }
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
                self.norm = nv; self.setFx(self.fx); self.store?.setWave(id, Array(a.prefix(used)))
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

    private func pushInfo() {
        guard cur != nil else { return }
        let p = playing
        info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = pos()
        info[MPNowPlayingInfoPropertyPlaybackRate] = p ? rate : 0.0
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
    private func emitState() { store?.playerChanged(); emit("state", ["playing": playing, "pos": pos(), "dur": duration(), "id": cur?.id ?? ""]) }
    func snapshot() -> [String: Any] {
        ["id": cur?.id ?? "", "key": cur?.key ?? "", "pos": pos(), "dur": duration(), "playing": playing]
    }

    // MARK: iOS olayları
    @objc private func interruption(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, let t = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        if t == .began {
            if playing { playing = false; gp_set_playing(dsp, false); wasPlayingBeforeInterruption = true; pushInfo(); emitState() }
            emit("log", ["m": "iOS: ses kesintisi başladı"])
        } else {
            emit("log", ["m": "iOS: ses kesintisi bitti"])
            if wasPlayingBeforeInterruption { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.resumeAfterInterruption() } }
        }
    }
    private func resumeAfterInterruption() {
        guard wasPlayingBeforeInterruption, cur != nil else { return }
        wasPlayingBeforeInterruption = false; start()
        emit("log", ["m": "kesintiden sonra kendiliğinden devam"])
    }
    @objc private func becameActive() {
        foreground = true
        // Instagram/X'ten dönüş: iOS "devam et" demese de biz devam ederiz
        if wasPlayingBeforeInterruption { resumeAfterInterruption() }
        else if playing && !engine.isRunning { start() }
        emitState()
    }
    @objc private func resigned() { foreground = false }
    @objc private func routeChange(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt, let r = AVAudioSession.RouteChangeReason(rawValue: raw) else { return }
        if r == .oldDeviceUnavailable { DispatchQueue.main.async { self.wasPlayingBeforeInterruption = false; self.pause() } } // kulaklık çıkınca dur (iPhone kuralı)
    }
    @objc private func configChange() { DispatchQueue.main.async { if self.playing { self.start() } } }
}
