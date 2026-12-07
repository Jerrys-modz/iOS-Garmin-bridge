import ConnectIQ
import ExpoModulesCore

/// Holds the Garmin delegates. They need NSObject, which an Expo `Module` is not.
final class ConnectIQHost: NSObject, IQDeviceEventDelegate, IQAppMessageDelegate, IQUIOverrideDelegate {
  var onMessage: (([String: String]) -> Void)?
  var onStatus: ((IQDeviceStatus) -> Void)?

  func needsToInstallConnectMobile() {
    ConnectIQ.sharedInstance().showAppStoreForConnectMobile()
  }

  func deviceStatusChanged(_ device: IQDevice, status: IQDeviceStatus) {
    onStatus?(status)
  }

  func receivedMessage(_ message: Any, from app: IQApp) {
    guard let dict = message as? [AnyHashable: Any] else { return }
    var out: [String: String] = [:]
    for (key, value) in dict { out["\(key)"] = "\(value)" }
    onMessage?(out)
  }
}

public class ConnectIQBridgeModule: Module {
  private let host = ConnectIQHost()
  private var device: IQDevice?
  private var app: IQApp?
  private var appUuid: UUID?
  private let storeKey = "connectiq.device"

  public func definition() -> ModuleDefinition {
    Name("ConnectIQBridge")

    Events("onMessage", "onDeviceStatus")

    OnCreate {
      self.host.onMessage = { [weak self] message in
        self?.sendEvent("onMessage", message)
      }
      self.host.onStatus = { [weak self] status in
        self?.sendEvent("onDeviceStatus", ["connected": status == .connected])
      }
    }

    // urlScheme: the scheme Garmin Connect Mobile returns to; appId: the watch app's UUID.
    Function("configure") { (urlScheme: String, appId: String) in
      guard let uuid = UUID(uuidString: appId) else { return }
      self.appUuid = uuid
      ConnectIQ.sharedInstance().initialize(withUrlScheme: urlScheme, uiOverrideDelegate: self.host)
      if let saved = self.loadDevice() { self.use(device: saved) }
    }

    Function("showDeviceSelection") {
      ConnectIQ.sharedInstance().showConnectIQDeviceSelection()
    }

    // Returns the chosen device's name, or nil when the URL is not a selection response.
    Function("handleOpenURL") { (url: String) -> String? in
      guard let parsed = URL(string: url),
            let devices = ConnectIQ.sharedInstance().parseDeviceSelectionResponse(from: parsed) as? [IQDevice],
            let first = devices.first else { return nil }
      self.save(device: first)
      self.use(device: first)
      return first.friendlyName
    }

    AsyncFunction("getStatus") { () -> [String: Any] in
      guard let device = self.device else { return ["device": NSNull(), "connected": false] }
      let status = ConnectIQ.sharedInstance().getDeviceStatus(device)
      return ["device": device.friendlyName, "connected": status == .connected]
    }

    AsyncFunction("sendMessage") { (message: [String: String], promise: Promise) in
      guard let app = self.app else {
        promise.reject("E_NO_DEVICE", "No Garmin watch is selected")
        return
      }
      ConnectIQ.sharedInstance().sendMessage(message, to: app, progress: nil) { result in
        if result == .success {
          promise.resolve(nil)
        } else {
          promise.reject("E_SEND", NSStringFromSendMessageResult(result))
        }
      }
    }
  }

  private func use(device: IQDevice) {
    let ciq = ConnectIQ.sharedInstance()!
    if let old = self.app { ciq.unregisterForAppMessages(old, delegate: host) }
    if let old = self.device { ciq.unregisterForDeviceEvents(old, delegate: host) }
    self.device = device
    guard let uuid = appUuid else { return }
    let app = IQApp(uuid: uuid, storeUuid: uuid, device: device)
    self.app = app
    ciq.registerForDeviceEvents(device, delegate: host)
    if let app { ciq.registerForAppMessages(app, delegate: host) }
  }

  private func save(device: IQDevice) {
    if let data = try? NSKeyedArchiver.archivedData(withRootObject: device, requiringSecureCoding: true) {
      UserDefaults.standard.set(data, forKey: storeKey)
    }
  }

  private func loadDevice() -> IQDevice? {
    guard let data = UserDefaults.standard.data(forKey: storeKey) else { return nil }
    return try? NSKeyedUnarchiver.unarchivedObject(ofClass: IQDevice.self, from: data)
  }
}
