// Gönül Plak – iPhone kabuğu.
// Uygulamanın kendisi GitHub Pages'taki web sürümü; bu kabuk ona Safari'nin vermediği hakları verir:
// - ses dokunuş beklemeden başlayabilir (Instagram/X'ten dönünce kendiliğinden devam)
// - iOS ses oturumu kesintileri (arama, başka uygulama) yakalanır, bitince müzik geri gelir
// - kilit ekranı / Denetim Merkezi oynatıcısı yerel olarak yönetilir
import UIKit
import WebKit
import AVFoundation
import MediaPlayer

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.backgroundColor = WebVC.bg
        w.rootViewController = WebVC()
        w.makeKeyAndVisible()
        window = w
        application.beginReceivingRemoteControlEvents()
        return true
    }
}

/// WKUserContentController mesaj işleyicisini zayıf tutar (yoksa sayfa ile denetleyici birbirini bırakmaz).
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.userContentController(c, didReceive: m) }
}

final class WebVC: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    static let home = URL(string: "https://redpitgibiolmussundayi.github.io/G-n-l-Plak/")!
    static let bound: Set<String> = ["redpitgibiolmussundayi.github.io", "accounts.spotify.com", "challenge.spotify.com"]
    static let bg = UIColor(red: 0x13 / 255.0, green: 0x0B / 255.0, blue: 0x0F / 255.0, alpha: 1)

    private var web: WKWebView!
    private let player = Player()
    private var downloadURL: URL?
    private let hapLight = UIImpactFeedbackGenerator(style: .light)
    private let hapMedium = UIImpactFeedbackGenerator(style: .medium)
    private let hapSoft = UIImpactFeedbackGenerator(style: .soft)
    private let hapRigid = UIImpactFeedbackGenerator(style: .rigid)
    private let hapSelect = UISelectionFeedbackGenerator()
    private let hapNote = UINotificationFeedbackGenerator()

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func loadView() {
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []       // asıl mesele: ses dokunuşsuz başlayabilir
        c.limitsNavigationsToAppBoundDomains = true            // service worker (çevrimdışı çalışma) için gerekli
        c.websiteDataStore = .default()
        let uc = WKUserContentController()
        uc.add(WeakHandler(self), name: "gp")
        uc.addUserScript(WKUserScript(source: WebVC.bridgeJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController = uc

        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = WebVC.bg
        web.scrollView.backgroundColor = WebVC.bg
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsBackForwardNavigationGestures = false
        web.allowsLinkPreview = false                          // uzun basınca web önizlemesi çıkmasın, uygulama gibi dursun
        web.scrollView.keyboardDismissMode = .interactive
        web.alpha = 0                                          // ilk açılışta beyaz/yarım sayfa görünmesin, yüklenince yumuşakça belirsin
        web.customUserAgent = nil
        if #available(iOS 16.4, *) { web.isInspectable = true }
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        player.emit = { [weak self] t, d in self?.send(t, d) }
        UIApplication.shared.beginReceivingRemoteControlEvents()
        web.load(URLRequest(url: WebVC.home))
        hapSelect.prepare(); hapLight.prepare()
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in   // ne olursa olsun 4 sn sonra görünür
            guard let w = self?.web, w.alpha < 1 else { return }
            UIView.animate(withDuration: 0.3) { w.alpha = 1 }
        }
    }

    private func js(_ s: String) {
        DispatchQueue.main.async { self.web?.evaluateJavaScript(s, completionHandler: nil) }
    }

    /// yerel oynatıcıdan web'e olay: gpN.ev(tür, veri)
    private func send(_ t: String, _ d: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: d), let json = String(data: data, encoding: .utf8) else { return }
        js("window.gpN && gpN.ev('\(t)', \(json))")
    }

    private func track(_ d: [String: Any]) -> Track? {
        guard let key = d["key"] as? String, let id = d["id"] as? String else { return nil }
        return Track(key: key, id: id, title: d["title"] as? String ?? "", artist: d["artist"] as? String ?? "", album: d["album"] as? String ?? "", art: d["art"] as? String ?? "")
    }

    // sayfadan gelen mesajlar
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any], let t = d["t"] as? String else { return }
        let num = { (k: String) -> Double in (d[k] as? NSNumber)?.doubleValue ?? 0 }
        switch t {
        case "hello":
            send("hello", ["keys": player.keys(), "cur": player.snapshot()])
        case "put":
            player.put(key: d["key"] as? String ?? "", i: Int(num("i")), n: Int(num("n")), ext: d["ext"] as? String ?? "mp3", b64: d["d"] as? String ?? "")
        case "load":
            var r: [String: Any] = ["rq": d["rq"] ?? 0]
            if let tr = track(d) {
                if player.cur?.key == tr.key && d["keep"] as? Bool == true { r["dur"] = player.duration(); r["kept"] = true }
                else if let dur = player.load(tr) { r["dur"] = dur }
            }
            send("res", r)
        case "play": player.play()
        case "pause": player.pause()
        case "seek": player.seek(num("v"))
        case "duck": player.setDuck(num("v"))
        case "fx": if let f = d["fx"] as? [String: Any] { player.setFx(f) }
        case "near":
            player.next = (d["next"] as? [String: Any]).flatMap { track($0) }
            player.prev = (d["prev"] as? [String: Any]).flatMap { track($0) }
        case "meta":
            player.setMeta(title: d["title"] as? String ?? "", artist: d["artist"] as? String ?? "", album: d["album"] as? String ?? "", art: d["art"] as? String ?? "")
        case "hap":
            switch d["k"] as? String ?? "light" {
            case "medium": hapMedium.impactOccurred()
            case "heavy": hapMedium.impactOccurred(intensity: 1.0)
            case "soft": hapSoft.impactOccurred()
            case "rigid": hapRigid.impactOccurred()
            case "select": hapSelect.selectionChanged(); hapSelect.prepare()
            case "success": hapNote.notificationOccurred(.success)
            case "warning": hapNote.notificationOccurred(.warning)
            case "error": hapNote.notificationOccurred(.error)
            default: hapLight.impactOccurred()
            }
        default: break
        }
    }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        guard w.alpha < 1 else { return }
        UIView.animate(withDuration: 0.35, delay: 0, options: [.curveEaseOut]) { w.alpha = 1 }
    }

    // MARK: gezinme
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.shouldPerformDownload { decisionHandler(.download); return }
        guard let u = a.request.url, let scheme = u.scheme?.lowercased() else { decisionHandler(.allow); return }
        if scheme == "http" || scheme == "https" {
            let host = u.host ?? ""
            if !WebVC.bound.contains(host) && (a.targetFrame?.isMainFrame ?? true) {
                UIApplication.shared.open(u)   // dış bağlantılar Safari'de / kendi uygulamasında açılır
                decisionHandler(.cancel); return
            }
            decisionHandler(.allow); return
        }
        if ["blob", "data", "about"].contains(scheme) { decisionHandler(.allow); return }
        UIApplication.shared.open(u)          // tel:, mailto:, maps: …
        decisionHandler(.cancel)
    }

    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(r.canShowMIMEType ? .allow : .download)
    }

    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { w.alpha = 1; offline(e) }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) {}

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        // iOS sayfayı bellekten attıysa yeniden yükle (yoksa beyaz ekran kalır)
        w.load(URLRequest(url: WebVC.home))
    }

    private func offline(_ e: Error) {
        let ns = e as NSError
        if ns.domain == NSURLErrorDomain && ns.code == NSURLErrorCancelled { return }
        let html = """
        <html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>
        <body style='background:#130b0f;color:#f5e7d0;font:17px -apple-system;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center'>
        <div><p style='font-size:22px;font-weight:600'>Gönül Plak açılamadı</p><p>İnternet bağlantısını kontrol et.</p>
        <p><a href='\(WebVC.home.absoluteString)' style='color:#ff3f6d'>Tekrar dene</a></p></div></body></html>
        """
        web.loadHTMLString(html, baseURL: nil)
    }

    // yeni pencere isteği (target=_blank / window.open)
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url {
            if let h = u.host, WebVC.bound.contains(h) { w.load(a.request) } else { UIApplication.shared.open(u) }
        }
        return nil
    }

    // MARK: alert / confirm / prompt (yoksa sayfadaki onay pencereleri sessizce "hayır" döner)
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Tamam", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Vazgeç", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "Tamam", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: p, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Vazgeç", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "Tamam", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }

    // MARK: indirmeler (yedek, dışa aktarılan şarkı): paylaş menüsüyle "Dosyalara kaydet"
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("indirilen", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent(suggestedFilename.isEmpty ? "gonulplak-dosya" : suggestedFilename)
        try? FileManager.default.removeItem(at: url)
        downloadURL = url
        completionHandler(url)
    }

    func downloadDidFinish(_ d: WKDownload) {
        guard let url = downloadURL else { return }
        DispatchQueue.main.async {
            let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            vc.popoverPresentationController?.sourceView = self.view
            self.present(vc, animated: true)
        }
    }

    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        js("window.gpNative && gpNative.log('indirme başarısız: \(e.localizedDescription.replacingOccurrences(of: "'", with: " "))')")
    }

    // sayfa içi navigator.mediaSession -> yerel kilit ekranı; yerel tuşlar -> sayfadaki işleyiciler
    static let bridgeJS = """
    (function () {
      var mark = function () { if (document.documentElement) { document.documentElement.classList.add('ios-app'); return true; } return false; };
      if (!mark()) { var mo = new MutationObserver(function () { if (mark()) mo.disconnect(); }); mo.observe(document, { childList: true }); }
      var post = function (m) { try { window.webkit.messageHandlers.gp.postMessage(m); } catch (e) {} };
      var handlers = {}, meta = null, st = 'none';
      var ms = {
        get metadata() { return meta; },
        set metadata(v) {
          meta = v;
          if (!v) return;
          var art = '';
          try { var a = v.artwork && v.artwork[0]; if (a && a.src) art = new URL(a.src, location.href).href; } catch (e) {}
          post({ t: 'meta', title: v.title || '', artist: v.artist || '', album: v.album || '', art: art });
        },
        get playbackState() { return st; },
        set playbackState(v) { st = v; },
        setPositionState: function () {},
        setActionHandler: function (a, f) { handlers[a] = f; },
        setMicrophoneActive: function () {}, setCameraActive: function () {}
      };
      try { Object.defineProperty(navigator, 'mediaSession', { value: ms, configurable: true }); } catch (e) {}
      if (!window.MediaMetadata) window.MediaMetadata = function (o) { o = o || {}; this.title = o.title; this.artist = o.artist; this.album = o.album; this.artwork = o.artwork || []; };
      var logs = [];
      var evq = [];
      window.gpN = { ev: function (t, d) { evq.push([t, d]); }, q: evq };
      window.gpNative = {
        on: true, audio: 2,
        cmd: function (a, x) { var f = handlers[a]; if (f) { try { f(Object.assign({ action: a }, x || {})); } catch (e) {} } },
        log: function (m) { try { if (typeof Engine !== 'undefined' && Engine.log) Engine.log(m); else logs.push(m); } catch (e) {} },
        logs: logs
      };
    })();
    """
}
