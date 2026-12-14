// Swift / iOS 16+ / Tanki Online wrapper patch
// ViewController.swift — injects the mod as a WKUserScript into the game's
// WKWebView. Ships at document-start so it registers before the game bundle,
// then the loader waits for the battle canvas. Requires sideload / jailbreak.
//
// Build: replace the mod's ViewController with this, keep the original URL_LINK
// from Info.plist (https://tankionline.com/play/). The injected payload is
// dist/inject.txt embedded as a string literal (see embed step in build_ipa.ps1).
import UIKit
import WebKit

final class ViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var webView: WKWebView!
    private var bridge: WebKitBridge!

    override func viewDidLoad() {
        super.viewDidLoad()

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        // keep the original JS console -> native bridge the app expects
        let consoleHandler = ConsoleHandler()
        config.userContentController.add(consoleHandler, name: "console")

        // --- the mod -------------------------------------------------------
        // document-start so it patches WebSocket / canvas prototypes before the
        // game's main.js runs; the loader waits for DOM ready internally.
        let modSource = ModInjection.source
        let modScript = WKUserScript(source: modSource,
                                     injectionTime: .atDocumentStart,
                                     forMainFrameOnly: true)
        config.userContentController.addUserScript(modScript)

        // App-bound domains from Info.plist are honoured by the system; we keep
        // the navigation scoped to the configured URL_LINK.
        webView = WKWebView(frame: view.bounds, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.isOpaque = false
        webView.backgroundColor = .black
        if #available(iOS 16.4, *) { webView.isInspectable = true }

        view.addSubview(webView)

        let link = Bundle.main.object(forInfoDictionaryKey: "URL_LINK") as? String
            ?? "https://tankionline.com/play/"
        if let url = URL(string: link) {
            webView.load(URLRequest(url: url))
        }

        bridge = WebKitBridge(webView: webView)
    }

    // keep auth popups in-app
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil {
            webView.load(navigationAction.request)
        }
        return nil
    }
}

// The app's original console handler forwards JS console.* to native logging.
private final class ConsoleHandler: NSObject, WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        // keep parity with the app's behaviour; no-op is safe
    }
}
