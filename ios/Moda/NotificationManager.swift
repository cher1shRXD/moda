import SwiftUI
import UserNotifications

@MainActor
final class NotificationManager: ObservableObject {
    struct ForegroundNotification: Equatable {
        let id = UUID()
    }

    enum RegistrationStatus: Equatable {
        case idle
        case requestingPermission
        case denied
        case registering
        case registered
        case failed(String)

        var label: String {
            switch self {
            case .idle:
                return "대기 중"
            case .requestingPermission:
                return "권한 요청 중"
            case .denied:
                return "알림 권한 꺼짐"
            case .registering:
                return "APNs 등록 중"
            case .registered:
                return "APNs 등록 완료"
            case .failed:
                return "APNs 등록 실패"
            }
        }
    }

    static let shared = NotificationManager()

    @Published var registrationStatus: RegistrationStatus = .idle
    @Published var deviceToken: String?
    @Published var foregroundNotification: ForegroundNotification?

    private let tokenKey = "apnsDeviceToken"
    private let backend = BackendClient()

    private init() {
        deviceToken = UserDefaults.standard.string(forKey: tokenKey)
        if deviceToken != nil {
            registrationStatus = .registered
        }
    }

    func prepareRemoteNotifications() async {
        // 시뮬레이터에서 화면을 확인할 때 권한 팝업이 가리지 않게 한다. (-ModaScreenshotMode YES)
        if UserDefaults.standard.bool(forKey: "ModaScreenshotMode") { return }
        let settings = await UNUserNotificationCenter.current().notificationSettings()

        switch settings.authorizationStatus {
        case .notDetermined:
            await requestAuthorizationAndRegister()
        case .authorized, .provisional, .ephemeral:
            registrationStatus = .registering
            UIApplication.shared.registerForRemoteNotifications()
        case .denied:
            registrationStatus = .denied
        @unknown default:
            registrationStatus = .idle
        }
    }

    func requestAuthorizationAndRegister() async {
        if UserDefaults.standard.bool(forKey: "ModaScreenshotMode") { return }
        registrationStatus = .requestingPermission

        do {
            let granted = try await UNUserNotificationCenter.current().requestAuthorization(
                options: [.alert, .badge, .sound]
            )

            guard granted else {
                registrationStatus = .denied
                return
            }

            registrationStatus = .registering
            UIApplication.shared.registerForRemoteNotifications()
        } catch {
            registrationStatus = .failed(error.localizedDescription)
        }
    }

    func saveDeviceToken(_ token: String) {
        UserDefaults.standard.set(token, forKey: tokenKey)
        Task {
            await registerDeviceTokenWithServer(token)
        }
    }

    func showForegroundNotification() {
        foregroundNotification = ForegroundNotification()
    }

    private func registerDeviceTokenWithServer(_ token: String) async {
        do {
            _ = try await backend.registerDeviceToken(token, environment: apnsEnvironment)
        } catch {
            registrationStatus = .failed(error.localizedDescription)
        }
    }

    private var apnsEnvironment: String {
        guard let profileURL = Bundle.main.url(
            forResource: "embedded",
            withExtension: "mobileprovision"
        ),
              let profileData = try? Data(contentsOf: profileURL)
        else {
            return "production"
        }

        let profile = String(decoding: profileData, as: UTF8.self)
        return profile.range(
            of: "<key>aps-environment</key>\\s*<string>development</string>",
            options: .regularExpression
        ) != nil ? "sandbox" : "production"
    }
}
