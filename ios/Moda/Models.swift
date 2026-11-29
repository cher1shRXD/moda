import Foundation

struct FinanceState: Codable, Equatable {
    var currentBalance: Int
    var today: TodayBudget
    var transactions: [Transaction]
    var selectedMonth: Date
    var portfolio: Portfolio? = nil
    var marketSimulation: MarketSimulation? = nil
    var cryptoOverview: CryptoOverview? = nil

    static var empty: FinanceState {
        let now = Date()
        let monthStart = Calendar.current.date(from: Calendar.current.dateComponents([.year, .month], from: now)) ?? now

        return FinanceState(currentBalance: 0, today: .empty, transactions: [], selectedMonth: monthStart)
    }

    init(currentBalance: Int, today: TodayBudget, transactions: [Transaction], selectedMonth: Date) {
        self.currentBalance = currentBalance
        self.today = today
        self.transactions = transactions
        self.selectedMonth = selectedMonth
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        currentBalance = (try? container.decodeIfPresent(Int.self, forKey: .currentBalance)) ?? 0
        // 예전 버전의 캐시는 today 형식이 달라서 비워두고 서버에서 다시 받는다.
        today = (try? container.decodeIfPresent(TodayBudget.self, forKey: .today)) ?? .empty
        transactions = (try? container.decodeIfPresent([Transaction].self, forKey: .transactions)) ?? []
        selectedMonth = (try? container.decodeIfPresent(Date.self, forKey: .selectedMonth)) ?? FinanceState.empty.selectedMonth
        portfolio = try? container.decodeIfPresent(Portfolio.self, forKey: .portfolio)
        marketSimulation = try? container.decodeIfPresent(MarketSimulation.self, forKey: .marketSimulation)
        cryptoOverview = try? container.decodeIfPresent(CryptoOverview.self, forKey: .cryptoOverview)
    }
}

/// 서버가 계산한 오늘 예산. 앱은 계산하지 않고 보여주기만 한다.
/// 오늘 하루 예산 = (이번 달 생활비 − 어제까지 쓴 돈) ÷ 남은 날
struct TodayBudget: Codable, Equatable {
    struct Month: Codable, Equatable, Identifiable {
        var id: String { month }
        var month: String
        var budgetAmount: Int
        var spentAmount: Int
        var leftoverAmount: Int
        var isCurrent: Bool

        var shortTitle: String {
            "\(Int(month.suffix(2)) ?? 0)월"
        }
    }

    var isConfigured: Bool
    var trackingStartAt: Date?
    var month: String
    var budgetAmount: Int
    /// deposit: 이번 달 생활비 입금 / provisional: 입금 전이라 지난달 금액 / manual: 직접 입력
    var budgetSource: String?
    var depositAmount: Int?
    var depositKeyword: String?
    var addedAmount: Int
    var spentThisMonth: Int
    var remainingBudget: Int
    var dailyAmount: Int
    var spentAmount: Int
    var availableAmount: Int
    var overspentAmount: Int
    var usagePercent: Int
    var remainingDays: Int
    var tomorrowDailyAmount: Int
    var averageDailySpending: Int
    var projectedLeftover: Int
    var yesterdayDailyAmount: Int?
    var changeSummary: String
    var months: [Month]

    static let empty = TodayBudget(
        isConfigured: false,
        trackingStartAt: nil,
        month: "",
        budgetAmount: 0,
        budgetSource: nil,
        depositAmount: nil,
        depositKeyword: nil,
        addedAmount: 0,
        spentThisMonth: 0,
        remainingBudget: 0,
        dailyAmount: 0,
        spentAmount: 0,
        availableAmount: 0,
        overspentAmount: 0,
        usagePercent: 100,
        remainingDays: 1,
        tomorrowDailyAmount: 0,
        averageDailySpending: 0,
        projectedLeftover: 0,
        yesterdayDailyAmount: nil,
        changeSummary: "계좌 흐름을 기다리고 있어요.",
        months: []
    )

    var completedMonths: [Month] {
        months.filter { !$0.isCurrent }
    }
}

/// 보유 종목 브리핑. 하루 예산과는 따로 본다.
struct Portfolio: Codable, Equatable {
    struct Holding: Codable, Equatable, Identifiable {
        var id: String { code }
        var code: String
        var name: String
        var averagePrice: Double
        var quantity: Int
        var price: Int?
        var dayChange: Int
        var dayChangeRate: Double
        var dayChangeAmount: Int
        var costAmount: Double
        var valueAmount: Double
        var profitAmount: Double
        var profitRate: Double
    }

    var holdings: [Holding]
    var costAmount: Double
    var valueAmount: Double
    var profitAmount: Double
    var profitRate: Double
    var dayChangeAmount: Int
    var dayChangeRate: Double
    var tradedAt: Date?
    var isMarketOpen: Bool
    var quoteError: Bool
}

/// 종가 매수 → 다음 거래일 매도 가상 매매 성적. AI는 익절·손절가와 매도 방식을 직접 정한다. 실제 주문은 하지 않는다.
struct MarketSimulation: Codable, Equatable {
    struct Pick: Codable, Equatable, Identifiable {
        var id: String { code }
        var code: String
        var name: String
        var status: String
        var signalPrice: Double
        var entryPrice: Double?
        var exitPrice: Double?
        var netReturn: Double?
        var isLeveraged: Bool
        var isInverse: Bool
        var changeRate: Double
        var reason: String?
        var confidence: Double?
        /// 매수가 대비 % (AI만)
        var takeProfit: Double?
        var stopLoss: Double?
        /// "open" 다음날 시가 매도, "close" 장중 대응 후 종가 매도
        var exitPlan: String?
        /// take_profit, stop_loss, open, close, slot
        var exitReason: String?
    }

    /// AI 하루 손익 (판 날 기준)
    struct AiDay: Codable, Equatable, Identifiable {
        struct Trade: Codable, Equatable, Identifiable {
            var id: String { code + (exitReason ?? "") + String(netProfit ?? 0) }
            var code: String
            var name: String
            var entryPrice: Double?
            var exitPrice: Double?
            var netReturn: Double?
            var netProfit: Double?
            var exitReason: String?
        }

        var id: String { date }
        var date: String
        var netProfit: Double
        var netReturn: Double
        var tradeCount: Int
        var winCount: Int
        var trades: [Trade]
    }

    struct StrategySummary: Codable, Equatable, Identifiable {
        var id: String
        var label: String
        var description: String
        var market: String
        var tradeCount: Int
        var dayCount: Int
        var winRate: Double?
        var averageNetReturn: Double?
        var cumulativeNetReturn: Double?
        var worstDay: Double?
        var bestDay: Double?
        var latestSignalDate: String?
        var latestPicks: [Pick]
        var latestPickCount: Int
        var isAi: Bool?
        var curve: [CurvePoint]?
    }

    struct CurvePoint: Codable, Equatable {
        var date: String
        var cumulative: Double
    }

    struct AiState: Codable, Equatable, Identifiable {
        var id: String { market }
        var market: String
        var enabled: Bool
        var latestDate: String?
        var marketView: String?
        var skipReason: String?
        var memoryVersion: Int
        var memory: String?
        var daily: [AiDay]?
    }

    var strategies: [StrategySummary]
    var ai: [AiState]?
}

/// 업비트 원화마켓 거래대금 상위 코인 현황
struct CryptoOverview: Codable, Equatable {
    struct Coin: Codable, Equatable {
        var market: String
        var name: String
        var price: Double
        var changeRate24h: Double
        var tradingValue24h: Double
        var flagged: Bool
    }

    var updatedAt: Date
    var coins: [Coin]
}

struct Transaction: Codable, Identifiable, Equatable {
    enum Kind: String, Codable {
        case income
        case expense
    }

    enum Flow: String, Codable, CaseIterable {
        case daily
        case variable
        case livingExpense
        case transfer
        case other

        var title: String {
            switch self {
            case .daily: return "일상 생활비"
            case .variable: return "변수 지출"
            case .livingExpense: return "생활비"
            case .transfer: return "이체"
            case .other: return "기타 입출금"
            }
        }
    }

    var id: UUID
    var date: Date
    var title: String
    var amount: Int
    var kind: Kind
    var flow: Flow?
    var category: String?
    /// nil이면 서버 자동 판단, true면 계산에서 빼기, false면 넣기
    /// (출금: 쓴 돈에 포함할지 / 입금: 이번 달 생활비에 더할지)
    var excluded: Bool?
    /// 서버가 판단한 결과
    var isCounted: Bool?
    /// 자동으로 뺀 이유: owner(내 계좌로 보냄), refund(같은 금액 취소·환불)
    var autoReason: String?
    var bankApi: JSONValue?

    var countsTowardBudget: Bool {
        if let isCounted { return isCounted }
        if let excluded { return !excluded }
        return kind == .expense
    }

    var isSpending: Bool {
        kind == .expense && countsTowardBudget
    }
}

enum JSONValue: Codable, Equatable {
    case string(String)
    case number(Double)
    case bool(Bool)
    case object([String: JSONValue])
    case array([JSONValue])
    case null

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()

        if container.decodeNil() {
            self = .null
        } else if let value = try? container.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? container.decode(Double.self) {
            self = .number(value)
        } else if let value = try? container.decode(String.self) {
            self = .string(value)
        } else if let value = try? container.decode([JSONValue].self) {
            self = .array(value)
        } else {
            self = .object(try container.decode([String: JSONValue].self))
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()

        switch self {
        case .string(let value):
            try container.encode(value)
        case .number(let value):
            try container.encode(value)
        case .bool(let value):
            try container.encode(value)
        case .object(let value):
            try container.encode(value)
        case .array(let value):
            try container.encode(value)
        case .null:
            try container.encodeNil()
        }
    }

    var objectValue: [String: JSONValue]? {
        if case .object(let value) = self {
            return value
        }

        return nil
    }

    var stringValue: String? {
        if case .string(let value) = self {
            return value
        }

        return nil
    }

    var numberValue: Double? {
        if case .number(let value) = self {
            return value
        }

        return nil
    }
}
