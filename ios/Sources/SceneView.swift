// Stuttgart manzarası: web sürümündeki motorun aynısı (manzara.html), Swift ekranlarının içinde.
import SwiftUI
import WebKit

final class SceneWeb: NSObject, WKNavigationDelegate {
    static let home = SceneWeb(), player = SceneWeb()
    static var scrolledAway = false
    let web: WKWebView
    private var loaded = false
    private override init() {
        let c = WKWebViewConfiguration(); c.suppressesIncrementalRendering = true
        web = WKWebView(frame: CGRect(x: 0, y: 0, width: 390, height: 320), configuration: c); super.init()
        web.isOpaque = false; web.backgroundColor = .clear; web.scrollView.backgroundColor = .clear; web.scrollView.contentInsetAdjustmentBehavior = .never
        web.isUserInteractionEnabled = false; web.scrollView.isScrollEnabled = false; web.accessibilityElementsHidden = true; web.navigationDelegate = self; load()
    }
    private func load() { if let u = Bundle.main.url(forResource: "manzara", withExtension: "html") { web.loadFileURL(u, allowingReadAccessTo: u.deletingLastPathComponent()) } }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { loaded = true; push() }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { loaded = false; load() }
    func run(_ s: String) { guard loaded else { return }; web.evaluateJavaScript(s + ";0") { _, e in
        #if targetEnvironment(simulator)
        if let e = e { print("MANZARA HATA", e) }
        #endif
    } }
    func push() { let s = Store.shared.sceneJSON; if !s.isEmpty { run("S(\(s))") } }
}
final class SceneSlot: UIView {
    let who: SceneWeb; private var timer: Timer?; private var was = false; private var hid = false
    init(_ w: SceneWeb) { who = w; super.init(frame: .zero); isUserInteractionEnabled = false; clipsToBounds = true }
    required init?(coder: NSCoder) { fatalError() }
    override func didMoveToWindow() {
        super.didMoveToWindow(); timer?.invalidate(); timer = nil
        guard window != nil else { return }
        who.web.frame = bounds; who.web.autoresizingMask = [.flexibleWidth, .flexibleHeight]; addSubview(who.web); was = true
        let t = Timer(timeInterval: 0.1, repeats: true) { [weak self] _ in self?.beat() }; RunLoop.main.add(t, forMode: .common); timer = t
    }
    private func beat() {       // Fernsehturm çalan şarkının vuruşuyla parlar
        let s = Store.shared; if who === SceneWeb.home { let h = s.showPlayer || SceneWeb.scrolledAway; if h != hid { hid = h; who.run("window.PAUSE=\(hid)") }; if hid { return } }
        guard s.playing || was, UIApplication.shared.applicationState == .active else { return }; was = s.playing
        let l: [Float] = s.player.levels(); let all: Float = l.reduce(Float(0), +) * 0.5
        who.run(String(format: "LV(%@,%.3f,%.3f)", s.playing ? "true" : "false", Double(l[0]), Double(all)))
    }
}
private struct SceneRep: UIViewRepresentable { let who: SceneWeb; func makeUIView(context: Context) -> SceneSlot { SceneSlot(who) }; func updateUIView(_ v: SceneSlot, context: Context) {} }

final class ScrollPos: ObservableObject { @Published var y: CGFloat = 0 }
/// Arşiv ve Listeler'in tepesindeki manzara; liste kayınca yukarı çekilip söner
struct SceneHeader: View {
    static let space: CGFloat = 132
    @EnvironmentObject var store: Store
    @ObservedObject var pos: ScrollPos
    var dim = false
    private var shift: CGFloat { pos.y * CGFloat(-0.7) }
    private var fade: Double { if dim { return 0.25 }; let k: Double = 1.0 - Double(pos.y) / 230.0; return k < 0 ? 0 : k }
    var body: some View {
        if store.sceneOn {
            SceneRep(who: .home).frame(height: 350).overlay(alignment: .top) { LinearGradient(colors: [Color.bg.opacity(0.55), .clear], startPoint: .top, endPoint: .bottom).frame(height: 170) }
                .offset(y: shift).opacity(fade).allowsHitTesting(false).accessibilityHidden(true)
        }
    }
}
struct SceneLabel: View {
    @EnvironmentObject var store: Store
    var body: some View { HStack(spacing: 5) { Text("Stuttgart").fontWeight(.semibold); Text(store.sceneLabel).foregroundStyle(.white.opacity(0.8)) }.font(.footnote).shadow(color: .black.opacity(0.7), radius: 4) }
}
struct PlayerScene: View { var body: some View { SceneRep(who: .player).allowsHitTesting(false).accessibilityHidden(true) } }
extension View {
    @ViewBuilder func follow(_ p: ScrollPos) -> some View {
        if #available(iOS 18.0, *) { onScrollGeometryChange(for: CGFloat.self) { ($0.contentOffset.y + $0.contentInsets.top).rounded() } action: { _, y in if min(400, max(0, y)) != p.y { p.y = min(400, max(0, y)); SceneWeb.scrolledAway = p.y > 230 } } } else { self }
    }
}
