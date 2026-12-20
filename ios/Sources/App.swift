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
    private var info: [String: Any] = [:]
    private var playing = false
    private var downloadURL: URL?
    private var artKey = ""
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
        setupAudio()
        setupRemote()
        hapSelect.prepare(); hapLight.prepare()
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in   // ne olursa olsun 4 sn sonra görünür
            guard let w = self?.web, w.alpha < 1 else { return }
            UIView.animate(withDuration: 0.3) { w.alpha = 1 }
        }
        web.load(URLRequest(url: WebVC.home))
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(interruption(_:)), name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        nc.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(mediaReset), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
    }

    // MARK: ses oturumu
    private func setupAudio() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .default, options: [])
        try? s.setActive(true)
    }

    @objc private func interruption(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        if type == .began {
            js("window.gpNative && gpNative.log('iOS: ses kesintisi başladı')")
        } else {
            // kesinti bitti (arama kapandı, diğer uygulama sesi bıraktı): oturumu geri al, müzik devam etsin
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
                try? AVAudioSession.sharedInstance().setActive(true)
                self.js("window.gpNative && gpNative.log('iOS: ses kesintisi bitti'); typeof Engine !== 'undefined' && Engine.nativeBack && Engine.nativeBack(true)")
            }
        }
    }

    @objc private func becameActive() {
        // Instagram/X'ten dönüş: iOS sesi kendiliğinden geri vermez, biz isteriz
        setupAudio()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
            self.js("typeof Engine !== 'undefined' && Engine.nativeBack && Engine.nativeBack(false)")
        }
    }

    @objc private func mediaReset() {
        setupAudio()
        js("typeof Engine !== 'undefined' && Engine.nativeBack && Engine.nativeBack(true)")
    }

    private func js(_ s: String) {
        DispatchQueue.main.async { self.web?.evaluateJavaScript(s, completionHandler: nil) }
    }

    // MARK: kilit ekranı oynatıcısı
    private func setupRemote() {
        let cc = MPRemoteCommandCenter.shared()
        cc.playCommand.addTarget { [weak self] _ in self?.cmd("play"); return .success }
        cc.pauseCommand.addTarget { [weak self] _ in self?.cmd("pause"); return .success }
        cc.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            self.cmd(self.playing ? "pause" : "play"); return .success
        }
        cc.nextTrackCommand.addTarget { [weak self] _ in self?.cmd("nexttrack"); return .success }
        cc.previousTrackCommand.addTarget { [weak self] _ in self?.cmd("previoustrack"); return .success }
        cc.changePlaybackPositionCommand.addTarget { [weak self] e in
            guard let e = e as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self?.cmd("seekto", arg: "{seekTime:\(e.positionTime)}"); return .success
        }
        cc.skipForwardCommand.isEnabled = false
        cc.skipBackwardCommand.isEnabled = false
        cc.seekForwardCommand.isEnabled = false
        cc.seekBackwardCommand.isEnabled = false
    }

    private func cmd(_ a: String, arg: String = "{}") {
        js("window.gpNative && gpNative.cmd('\(a)', \(arg))")
    }

    private func pushInfo() {
        info[MPNowPlayingInfoPropertyPlaybackRate] = playing ? 1.0 : 0.0
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func setArt(_ src: String) {
        guard src != artKey else { return }
        artKey = src
        let apply: (UIImage?) -> Void = { img in
            DispatchQueue.main.async {
                guard self.artKey == src else { return }
                if let img = img {
                    self.info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: img.size) { _ in img }
                } else {
                    self.info.removeValue(forKey: MPMediaItemPropertyArtwork)
                }
                self.pushInfo()
            }
        }
        if src.hasPrefix("data:"), let comma = src.firstIndex(of: ",") {
            let b64 = String(src[src.index(after: comma)...])
            apply(Data(base64Encoded: b64).flatMap { UIImage(data: $0) })
        } else if let u = URL(string: src), u.scheme == "https" {
            URLSession.shared.dataTask(with: u) { d, _, _ in apply(d.flatMap { UIImage(data: $0) }) }.resume()
        } else {
            apply(nil)
        }
    }

    // sayfadan gelen mesajlar (navigator.mediaSession köprüsü)
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any], let t = d["t"] as? String else { return }
        switch t {
        case "meta":
            info[MPMediaItemPropertyTitle] = d["title"] as? String ?? ""
            info[MPMediaItemPropertyArtist] = d["artist"] as? String ?? ""
            info[MPMediaItemPropertyAlbumTitle] = d["album"] as? String ?? ""
            pushInfo()
            setArt(d["art"] as? String ?? "")
        case "state":
            playing = (d["s"] as? String) == "playing"
            if playing { try? AVAudioSession.sharedInstance().setActive(true) }
            pushInfo()
        case "pos":
            let dur = (d["d"] as? NSNumber)?.doubleValue ?? 0
            let p = (d["p"] as? NSNumber)?.doubleValue ?? 0
            if dur.isFinite && dur > 0 { info[MPMediaItemPropertyPlaybackDuration] = dur }
            if p.isFinite { info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = p }
            pushInfo()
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
        set playbackState(v) { if (v === st) return; st = v; post({ t: 'state', s: v }); },
        setPositionState: function (p) { if (p) post({ t: 'pos', d: +p.duration || 0, p: +p.position || 0, r: +p.playbackRate || 1 }); },
        setActionHandler: function (a, f) { handlers[a] = f; },
        setMicrophoneActive: function () {}, setCameraActive: function () {}
      };
      try { Object.defineProperty(navigator, 'mediaSession', { value: ms, configurable: true }); } catch (e) {}
      if (!window.MediaMetadata) window.MediaMetadata = function (o) { o = o || {}; this.title = o.title; this.artist = o.artist; this.album = o.album; this.artwork = o.artwork || []; };
      var logs = [];
      window.gpNative = {
        on: true,
        cmd: function (a, x) { var f = handlers[a]; if (f) { try { f(Object.assign({ action: a }, x || {})); } catch (e) {} } },
        log: function (m) { try { if (typeof Engine !== 'undefined' && Engine.log) Engine.log(m); else logs.push(m); } catch (e) {} },
        logs: logs
      };
    })();
    """
}
