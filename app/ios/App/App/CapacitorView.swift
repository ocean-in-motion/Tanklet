import SwiftUI
import Capacitor
import WidgetKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        TankletViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Registers Tanklet's own native plugin once the web view is ready.
class TankletViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(TankletWidgetPlugin())
    }
}

/// The game calls TankletWidget.save(...) to hand the Home Screen widget
/// the player's name, skin color, needs and pixel art.
/// Everything is written to the shared App Group folder the widget reads.
@objc(TankletWidgetPlugin)
public class TankletWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public static let appGroup = "group.app.tanklet"
    public let identifier = "TankletWidgetPlugin"
    public let jsName = "TankletWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)
    ]

    @objc func save(_ call: CAPPluginCall) {
        guard let dir = FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: TankletWidgetPlugin.appGroup) else {
            call.reject("App Group \(TankletWidgetPlugin.appGroup) is not set up")
            return
        }
        let json = call.getString("json") ?? "{}"
        do {
            try Data(json.utf8).write(to: dir.appendingPathComponent("widget.json"), options: .atomic)
            for key in ["room", "tank"] {
                guard let url = call.getString(key) else { continue }
                let b64 = url.components(separatedBy: ",").last ?? url
                if let png = Data(base64Encoded: b64) {
                    try png.write(to: dir.appendingPathComponent("\(key).png"), options: .atomic)
                }
            }
        } catch {
            call.reject("Could not save widget data: \(error.localizedDescription)")
            return
        }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
