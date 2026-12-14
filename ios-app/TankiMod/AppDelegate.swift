// Tanki Online - mod wrapper app entry point.
// Swift / iOS 16+. This is a self-contained WKWebView host that loads the game
// and injects the mod as a WKUserScript. It does NOT depend on the original
// signed binary; it is a clean host you compile yourself and sign with your own
// certificate (Xcode free/paid account or a sideload tool).
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = ViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
