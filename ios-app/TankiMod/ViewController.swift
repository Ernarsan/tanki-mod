// Swift / iOS 16+ - Tanki Online mod wrapper.
// A self-contained WKWebView host that loads the game and injects the mod as a
// WKUserScript at document-start. Compile + sign with your own developer account;
// this app has no dependency on the original (encrypted) binary.
import UIKit
import WebKit

final class ViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        let console = ConsoleHandler()
        config.userContentController.add(console, name: "console")

        // the mod payload, injected before the game's main.js runs
        let script = WKUserScript(source: ModInjection.source,
                                  injectionTime: .atDocumentStart,
                                  forMainFrameOnly: true)
        config.userContentController.addUserScript(script)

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
        if let url = URL(string: link) { webView.load(URLRequest(url: url)) }
    }

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
        return nil
    }
}

private final class ConsoleHandler: NSObject, WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        // forward JS console.* to native log (no-op is safe)
    }
}
