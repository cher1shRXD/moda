import Foundation

struct BackendConfiguration {
    private static let fallbackBaseURL = URL(string: "https://121.177.220.80.sslip.io")!

    var baseURL: URL
    var apiKey: String

    static var current: BackendConfiguration {
        let defaults = UserDefaults.standard
        let bundle = Bundle.main

        let apiKey = sanitizedSetting(
            defaults.string(forKey: "MODAServerAPIKey")
                ?? bundle.object(forInfoDictionaryKey: "MODAServerAPIKey") as? String
        ) ?? ""

        return BackendConfiguration(
            baseURL: configuredBaseURL(defaults: defaults, bundle: bundle),
            apiKey: apiKey
        )
    }

    private static func configuredBaseURL(defaults: UserDefaults, bundle: Bundle) -> URL {
        if let override = sanitizedSetting(defaults.string(forKey: "MODAServerBaseURL")),
           let url = URL(string: override),
           url.scheme != nil,
           url.host != nil {
            return url
        }

        let bundleBaseURL = sanitizedSetting(bundle.object(forInfoDictionaryKey: "MODAServerBaseURL") as? String)
        if let bundleBaseURL,
           let url = URL(string: bundleBaseURL),
           url.scheme != nil,
           url.host != nil {
            return url
        }

        let scheme = sanitizedSetting(bundle.object(forInfoDictionaryKey: "MODAServerScheme") as? String) ?? "https"
        let host = sanitizedSetting(bundle.object(forInfoDictionaryKey: "MODAServerHost") as? String)
        if let host,
           let url = URL(string: "\(scheme)://\(host)") {
            return url
        }

        return fallbackBaseURL
    }

    private static func sanitizedSetting(_ value: String?) -> String? {
        guard let value else { return nil }
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !trimmed.contains("$(") else { return nil }
        return trimmed
    }
}

struct BackendClient {
    private let configuration: BackendConfiguration
    private let session: URLSession
    private let decoder: JSONDecoder
    private let encoder: JSONEncoder

    init(configuration: BackendConfiguration = .current, session: URLSession = .shared) {
        self.configuration = configuration
        self.session = session

        decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom(Self.decodeISO8601Date)

        encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
    }

    func fetchSnapshot() async throws -> BackendSnapshot {
        try await send(path: "/snapshot", method: "GET")
    }

    func registerDeviceToken(_ token: String, environment: String) async throws -> BackendDeviceToken {
        try await send(
            path: "/apns/device-tokens",
            method: "POST",
            body: DeviceTokenPayload(token: token, environment: environment)
        )
    }

    func updateTransactionClassification(id: UUID, flow: Transaction.Flow?, category: String?) async throws -> BackendTransaction {
        try await send(
            path: "/transactions/\(id.uuidString.lowercased())",
            method: "PATCH",
            body: TransactionClassificationPayload(flow: flow, category: category)
        )
    }

    func fetchMarketSimulation() async throws -> MarketSimulation {
        try await send(path: "/market/summary", method: "GET")
    }

    func fetchPortfolio() async throws -> Portfolio {
        try await send(path: "/portfolio", method: "GET")
    }

    func updateMonthlyBudget(_ amount: Int) async throws -> TodayBudget {
        try await send(path: "/settings", method: "PUT", body: MonthlyBudgetPayload(monthlyBudget: amount))
    }

    /// 이전 기록을 무시하고 오늘부터 새로 계산한다.
    func restartTracking(monthlyBudget: Int) async throws -> TodayBudget {
        try await send(path: "/settings/restart", method: "POST", body: MonthlyBudgetPayload(monthlyBudget: monthlyBudget))
    }

    /// excluded: true면 지출 아님, false면 지출, nil이면 서버 자동 판단으로 되돌림
    func updateTransactionExcluded(id: UUID, excluded: Bool?) async throws -> BackendTransaction {
        try await send(
            path: "/transactions/\(id.uuidString.lowercased())",
            method: "PATCH",
            body: TransactionExcludedPayload(excluded: excluded)
        )
    }

    private func send<Response: Decodable>(path: String, method: String) async throws -> Response {
        try await send(path: path, method: method, body: Optional<String>.none)
    }

    private func send<RequestBody: Encodable, Response: Decodable>(
        path: String,
        method: String,
        body: RequestBody?
    ) async throws -> Response {
        let cleanPath = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let base = configuration.baseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: "\(base)/\(cleanPath)") else {
            throw BackendClientError.invalidResponse
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 12
        request.cachePolicy = .reloadIgnoringLocalCacheData
        guard !configuration.apiKey.isEmpty else {
            throw BackendClientError.missingAPIKey
        }

        request.setValue(configuration.apiKey, forHTTPHeaderField: "X-MODA-API-KEY")
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try encoder.encode(body)
        }

        let (data, response) = try await session.data(for: request)
        guard let httpResponse = response as? HTTPURLResponse else {
            throw BackendClientError.invalidResponse
        }
        guard (200..<300).contains(httpResponse.statusCode) else {
            let message = (try? decoder.decode(BackendErrorResponse.self, from: data).message)
                ?? String(data: data, encoding: .utf8)
            throw BackendClientError.requestFailed(statusCode: httpResponse.statusCode, message: message)
        }

        do {
            return try decoder.decode(Response.self, from: data)
        } catch {
            throw BackendClientError.decodingFailed
        }
    }

    private static func decodeISO8601Date(from decoder: Decoder) throws -> Date {
        let container = try decoder.singleValueContainer()
        let value = try container.decode(String.self)

        let fractionalFormatter = ISO8601DateFormatter()
        fractionalFormatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

        let standardFormatter = ISO8601DateFormatter()
        standardFormatter.formatOptions = [.withInternetDateTime]

        if let date = fractionalFormatter.date(from: value)
            ?? standardFormatter.date(from: value) {
            return date
        }

        throw DecodingError.dataCorruptedError(
            in: container,
            debugDescription: "Invalid ISO-8601 date: \(value)"
        )
    }
}

enum BackendClientError: LocalizedError {
    case missingAPIKey
    case invalidResponse
    case decodingFailed
    case requestFailed(statusCode: Int, message: String?)

    var errorDescription: String? {
        switch self {
        case .missingAPIKey:
            return "앱 서버 API 키가 설정되지 않았어요."
        case .invalidResponse:
            return "서버 응답을 읽을 수 없어요."
        case .decodingFailed:
            return "서버 데이터 형식이 앱과 맞지 않아요."
        case .requestFailed(let statusCode, let message):
            return "서버 요청 실패 (\(statusCode)) \(message ?? "")"
        }
    }
}

private struct BackendErrorResponse: Decodable {
    let message: String?
}

struct BackendSnapshot: Decodable {
    let balance: BackendBalance
    let today: TodayBudget
    let transactions: [BackendTransaction]
}

struct BackendBalance: Decodable {
    let currentBalance: Int
    let minimumBalance: Int
    let updatedAt: Date
}

struct BackendTransaction: Decodable {
    let id: UUID
    let externalId: String?
    let date: Date
    let title: String
    let amount: Int
    let kind: Transaction.Kind
    let flow: Transaction.Flow?
    let category: String?
    let excluded: Bool?
    let isCounted: Bool?
    let autoReason: String?
    let bankApi: JSONValue?
    let createdAt: Date
    let updatedAt: Date
}

struct BackendDeviceToken: Decodable {
    let id: UUID
    let token: String
    let environment: String
    let createdAt: Date
    let updatedAt: Date
}

private struct TransactionClassificationPayload: Encodable {
    let flow: Transaction.Flow?
    let category: String?
}

private struct MonthlyBudgetPayload: Encodable {
    let monthlyBudget: Int
}

private struct TransactionExcludedPayload: Encodable {
    let excluded: Bool?

    enum CodingKeys: String, CodingKey {
        case excluded
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        // nil도 명시적으로 null로 보내야 서버가 자동 판단으로 되돌린다.
        try container.encode(excluded, forKey: .excluded)
    }
}

private struct DeviceTokenPayload: Encodable {
    let token: String
    let environment: String
}
