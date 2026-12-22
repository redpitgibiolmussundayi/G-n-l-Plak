// Web tarafındaki arşiv, liste ve ayarların Swift ekranları için aynası.
import SwiftUI
import UIKit
import CoreImage

struct Song: Codable, Identifiable, Equatable {
    var id: String, title: String, artist: String, album: String, year: String
    var dur: Double, plays: Int, added: Double, cover: String, file: Bool
}
struct ListRow: Codable, Equatable { var t: String; var a: String; var id: String?; var img: String? }
struct SongList: Codable, Identifiable, Equatable { var id: String, name: String, image: String, spotify: Bool; var rows: [ListRow] }
struct Preset: Codable, Identifiable, Equatable { var id: String, n: String, d: String }
struct MyPreset: Codable, Identifiable, Equatable { var id: String; var name: String; var data: Data; init(name: String, data: Data) { id = UUID().uuidString; self.name = name; self.data = data } }
struct NowState: Codable, Equatable {
    var cur = "", loading = "", busy = "", shuffle = false, `repeat` = "off", radio = false, radioText = "", sleep = 0, connected = false
    var songFx: Bool? = true      // eski web sürümü göndermezse de çözülsün
    var next: [String] = [], mine: [String] = [], view = "lib", full = false
}
enum AppTab: String, Hashable { case lib, lists, sb, pool, acct; var web: Bool { self == .sb || self == .pool || self == .acct } }

final class Store: ObservableObject {
    static let shared = Store()
    let player = Player()
    @Published var songs: [Song] = [] { didSet { byId = Dictionary(songs.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a }) } }
    @Published var lists: [SongList] = []
    @Published var presets: [Preset] = []
    @Published var now = NowState()
    @Published var fx: [String: Any] = [:]
    @Published var playing = false
    @Published var loadedId = ""
    @Published var wave: [Float] = []
    @Published var toast: String?
    @Published var tab: AppTab = .lib
    @Published var showPlayer = false
    @Published var editing: Song?
    @Published var ready = false
    @Published var coverTick = 0
    @Published var sceneOn = UserDefaults.standard.object(forKey: "manzaraAcik") as? Bool ?? true
    @Published var sceneLabel = ""
    private(set) var sceneJSON = UserDefaults.standard.string(forKey: "manzara") ?? ""
    private(set) var byId: [String: Song] = [:]
    var js: (String) -> Void = { _ in }
    var goHome: () -> Void = {}
    private var pending: [String] = []
    private var fxTouch = Date.distantPast
    private var toastWork: DispatchWorkItem?

    private let cache: URL
    init() {
        cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("ekran", isDirectory: true)
        try? FileManager.default.createDirectory(at: cache, withIntermediateDirectories: true)
        // web yüklenmeden önce son bilinen arşivi göster
        songs = read("songs") ?? []; lists = read("lists") ?? []; presets = read("presets") ?? []
        byId = Dictionary(songs.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
        player.store = self
    }
    private func read<T: Decodable>(_ n: String) -> T? { (try? Data(contentsOf: cache.appendingPathComponent(n + ".json"))).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }

    var current: Song? { byId[loadedId.isEmpty || (!now.loading.isEmpty) ? now.cur : loadedId] ?? byId[now.cur] }

    // MARK: web -> Swift
    func web(_ k: String, _ v: Any) {
        func dec<T: Decodable>(_ t: T.Type) -> T? { (try? JSONSerialization.data(withJSONObject: v)).flatMap { d in try? JSONDecoder().decode(T.self, from: d) } }
        func save() { if let d = try? JSONSerialization.data(withJSONObject: v) { try? d.write(to: cache.appendingPathComponent(k + ".json")) } }
        switch k {
        case "songs": if let x = dec([Song].self) { songs = x; save() }
        case "lists": if let x = dec([SongList].self) { lists = x; save() }
        case "presets": if let x = dec([Preset].self) { presets = x; save() }
        case "now": if let x = dec(NowState.self) { if x != now { now = x } }
            if !ready { ready = true; pending.forEach(js); pending = [] }
        case "toast": if let s = v as? String { say(s) }
        case "tab": if let s = v as? String, let t = AppTab(rawValue: s) { if tab != t { tab = t }; showPlayer = false }
        case "player": showPlayer = true
        case "scene": if let d = v as? [String: Any], let j = try? JSONSerialization.data(withJSONObject: d), let s = String(data: j, encoding: .utf8) {
            sceneJSON = s; UserDefaults.standard.set(s, forKey: "manzara"); let o = d["mode"] as? String != "off"; UserDefaults.standard.set(o, forKey: "manzaraAcik"); if o != sceneOn { sceneOn = o }
            sceneLabel = d["label"] as? String ?? ""; SceneWeb.home.push(); SceneWeb.player.push() }
        case "sceneLife": if let k = v as? String, ["car", "plane", "birds"].contains(k) { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { SceneWeb.player.run("Scene.lifeTest('\(k)')") } }
        case "cover": if let d = v as? [String: Any], let id = d["id"] as? String, let ver = d["ver"] as? String { Covers.shared.got(id: id, ver: ver, b64: d["d"] as? String ?? "") ; coverTick += 1 }
        default: break
        }
    }
    /// Parmak kadrandayken web'den gelen eski değer geri zıplatmasın
    func fxFromWeb(_ f: [String: Any]) -> Bool {
        if Date().timeIntervalSince(fxTouch) > 0.5 { fx = f; return true }
        fxSync?.cancel(); let w = DispatchWorkItem { [weak self] in self?.act("fxSync") }; fxSync = w; DispatchQueue.main.asyncAfter(deadline: .now() + 0.7, execute: w); return false
    }
    private var fxSync: DispatchWorkItem?
    private var fxOut: [String: Any] = [:]
    private var fxTimer: Timer?
    func setWave(_ id: String, _ w: [Float]) {
        let k = 8; guard w.count > k * 4 else { wave = []; return }      // saniyede 50 değer: yakınlaştırınca da ayrıntı var
        let n = w.count / k; var o = [Float](repeating: 0, count: n); for i in 0..<n { var e: Float = 0; for j in 0..<k { e += w[i * k + j] * w[i * k + j] }; o[i] = sqrt(e / Float(k)) }
        let m = max(0.01, o.max() ?? 1); wave = o.map { $0 / m }
    }
    func playerChanged() {
        if playing != player.playing { playing = player.playing }
        let id = player.cur?.id ?? ""; if loadedId != id { loadedId = id; wave = [] }
    }
    func say(_ s: String) { withAnimation(.spring(duration: 0.35)) { toast = s }; toastWork?.cancel(); let w = DispatchWorkItem { [weak self] in withAnimation { self?.toast = nil } }; toastWork = w; DispatchQueue.main.asyncAfter(deadline: .now() + 2.6, execute: w) }

    // MARK: Swift -> web
    func act(_ name: String, _ args: [Any] = []) {
        if name != "fx" { flushFx() }      // şarkı değişmeden önce son ayar yerine ulaşsın
        guard let d = try? JSONSerialization.data(withJSONObject: args), let j = String(data: d, encoding: .utf8) else { return }
        let c = "window.gpUI && gpUI.act('\(name)', \(j))"
        if ready { js(c) } else { pending.append(c); goHome() }
    }
    func play(_ id: String, _ queue: [String]) { Haptic.light(); now.cur = id; now.loading = id; act("play", [id, queue]) }
    func toggle() { Haptic.medium(); if player.cur != nil && now.loading.isEmpty && (now.cur.isEmpty || player.cur?.id == now.cur) { player.toggle() } else { act("toggle") } }
    func step(_ d: Int) { Haptic.light(); if now.radio { act("step", [d]) } else { player.step(d) } }
    func num(_ k: String, _ d: Double = 0) -> Double { (fx[k] as? NSNumber)?.doubleValue ?? d }
    func on(_ k: String) -> Bool { (fx[k] as? NSNumber)?.boolValue ?? false }
    /// Kaydırırken web'e saniyede en çok 7 kez haber ver
    func flushFx() { fxTimer?.invalidate(); fxTimer = nil; guard !fxOut.isEmpty else { return }; let w = fxOut; fxOut = [:]; act("fx", [w]) }
    /// Ses ayarı: önce motora (anında), sonra web'e (kayıt için)
    func set(_ patch: [String: Any], raw: Bool = false) {
        var p = patch
        let wasAuto = on("autoPitch"), auto = (p["autoPitch"] as? Bool) ?? wasAuto
        if raw {}
        else if auto && p["semi"] != nil && p["rate"] == nil && p["autoPitch"] == nil { p["autoPitch"] = false }
        else if auto { p["semi"] = (1200 * log2(max(0.25, (p["rate"] as? Double) ?? num("rate", 1)))).rounded() / 100 }
        else if wasAuto && p["semi"] == nil { p["semi"] = 0.0 }
        if p["preset"] == nil { p["preset"] = "custom" }
        fxTouch = Date(); var f = fx; for (k, v) in p { f[k] = v }; fx = f; player.setFx(f)
        for (k, v) in patch { fxOut[k] = v }; fxOut["preset"] = p["preset"]
        if fxTimer == nil { fxTimer = Timer.scheduledTimer(withTimeInterval: 0.15, repeats: false) { [weak self] _ in self?.flushFx() } }
    }
}

extension Store {
    static let fxKeys = ["rate", "semi", "formant", "autoPitch", "preOn", "pre", "eqOn", "eq", "eqPreset", "rvbOn", "rvbType", "rvbMix", "echoOn", "echoTime", "echoFb", "echoMix", "tapeOn", "tapeWow", "tapeHiss", "vinylOn", "vinyl", "radioOn", "d8On", "d8Speed", "karaokeOn", "karaoke"]
    func snapshot() -> Data { (try? JSONSerialization.data(withJSONObject: fx.filter { Store.fxKeys.contains($0.key) })) ?? Data() }
    func apply(_ p: MyPreset) { guard var f = (try? JSONSerialization.jsonObject(with: p.data)) as? [String: Any] else { return }; f["preset"] = "my-" + p.id; set(f, raw: true) }
}

enum Haptic {
    static func light() { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
    static func medium() { UIImpactFeedbackGenerator(style: .medium).impactOccurred() }
    static func tick() { UISelectionFeedbackGenerator().selectionChanged() }
}

final class Covers {
    private static let ci = CIContext(options: [.cacheIntermediates: false])
    private let soft = NSCache<NSString, UIImage>()
    /// arka plan için bir kez bulanıklaştırılmış küçük kapak (canlı blur her karede GPU yiyordu)
    func blurred(_ s: Song) -> UIImage? {
        guard let i = image(s, small: true) else { return nil }
        let k = (s.id + s.cover) as NSString; if let b = soft.object(forKey: k) { return b }
        guard let c = CIImage(image: i) else { return nil }
        let e = c.extent, o = c.clampedToExtent().applyingGaussianBlur(sigma: Double(e.width) * 0.16).applyingFilter("CIColorControls", parameters: ["inputSaturation": 1.4]).cropped(to: e)
        guard let g = Covers.ci.createCGImage(o, from: e) else { return nil }
        let u = UIImage(cgImage: g); soft.setObject(u, forKey: k); return u
    }
    static let shared = Covers()
    private let mem = NSCache<NSString, UIImage>(); private var asked = Set<String>(); private let dir: URL
    init() { dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("kapak", isDirectory: true); try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true) }
    private func name(_ id: String, _ ver: String) -> String { (id + "-" + ver).map { $0.isLetter || $0.isNumber || $0 == "-" ? String($0) : "_" }.joined() }
    func image(_ s: Song, small: Bool) -> UIImage? {
        guard !s.cover.isEmpty else { return nil }
        let n = name(s.id, s.cover), k = (n + (small ? "s" : "")) as NSString
        if let i = mem.object(forKey: k) { return i }
        if let i = UIImage(contentsOfFile: dir.appendingPathComponent(n).path) { let r = small ? (i.preparingThumbnail(of: CGSize(width: 168, height: 168)) ?? i) : i; mem.setObject(r, forKey: k); return r }
        if asked.insert(n).inserted { DispatchQueue.main.async { Store.shared.act("cover", [s.id, s.cover]) } }
        return nil
    }
    func got(id: String, ver: String, b64: String) { if let d = Data(base64Encoded: b64), d.count > 50 { try? d.write(to: dir.appendingPathComponent(name(id, ver))) } }
}
