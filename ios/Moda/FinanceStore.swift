import Foundation

@MainActor
final class FinanceStore: ObservableObject {
    static let shared = FinanceStore()

    enum RemoteReloadResult: Equatable {
        case success
        case failed(String)
        case cancelled
    }

    @Published private(set) var state: FinanceState
    @Published private(set) var isLoadingRemoteData = false
    @Published private(set) var hasCompletedInitialFetch = false
    @Published private(set) var remoteErrorMessage: String?
    @Published private(set) var lastRemoteSyncAt: Date?
    @Published private(set) var pendingRemoteChangeCount = 0

    private let fileName = "moda-finance-state.json"
    private let encoder: JSONEncoder
    private let decoder: JSONDecoder
    private let backend: BackendClient

    init(backend: BackendClient = BackendClient()) {
        encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        encoder.dateEncodingStrategy = .iso8601

        decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        self.backend = backend

        state = FinanceState.empty
        load()
    }

    /// 한 달 생활비 금액만 바꾼다. 지금까지의 기록은 그대로 둔다.
    func updateMonthlyBudget(_ amount: Int) {
        Task {
            await runRemoteMutation {
                state.today = try await backend.updateMonthlyBudget(max(amount, 0))
                try await refreshToday()
            }
        }
    }

    /// 이전 기록은 무시하고 오늘부터 이 생활비로 다시 시작한다. 데이터는 지우지 않는다.
    func restartTracking(monthlyBudget: Int) {
        Task {
            await runRemoteMutation {
                state.today = try await backend.restartTracking(monthlyBudget: max(monthlyBudget, 0))
                try await refreshToday()
            }
        }
    }

    func updateTransactionClassification(id: Transaction.ID, flow: Transaction.Flow, category: String?) {
        guard let index = state.transactions.firstIndex(where: { $0.id == id })
        else {
            return
        }

        state.transactions[index].flow = flow
        state.transactions[index].category = category
        save()
        Task {
            await runRemoteMutation {
                let transaction = try await backend.updateTransactionClassification(id: id, flow: flow, category: category)
                replaceTransaction(id: id, with: transaction)
            }
        }
    }

    /// 이 출금을 오늘 쓴 돈에서 뺄지 정한다. nil이면 자동 판단으로 되돌린다.
    func setTransactionExcluded(id: Transaction.ID, excluded: Bool?) {
        guard let index = state.transactions.firstIndex(where: { $0.id == id }) else {
            return
        }

        state.transactions[index].excluded = excluded
        state.transactions[index].isCounted = excluded.map { !$0 }
        save()
        Task {
            await runRemoteMutation {
                let transaction = try await backend.updateTransactionExcluded(id: id, excluded: excluded)
                replaceTransaction(id: id, with: transaction)
                try await refreshToday()
            }
        }
    }

    func selectPreviousMonth() {
        moveSelectedMonth(by: -1)
    }

    func selectNextMonth() {
        moveSelectedMonth(by: 1)
    }

    func expenses(on day: Date) -> Int {
        finalSpending(on: day)
    }

    func finalSpending(on day: Date) -> Int {
        transactions(on: day)
            .filter(\.isSpending)
            .reduce(0) { $0 + $1.amount }
    }

    func dailyTotals(on day: Date) -> (income: Int, expense: Int) {
        let dayTransactions = transactions(on: day)

        let expenses = dayTransactions
            .filter { $0.kind == .expense }
            .reduce(0) { $0 + $1.amount }
        let income = dayTransactions
            .filter { $0.kind == .income }
            .reduce(0) { $0 + $1.amount }

        return (income, expenses)
    }

    func transactions(on day: Date) -> [Transaction] {
        let calendar = Calendar.current
        return state.transactions
            .filter { calendar.isDate($0.date, inSameDayAs: day) }
            .sorted { $0.date > $1.date }
    }

    var todaySpentAmount: Int {
        state.today.spentAmount
    }

    var todayBudgetAmount: Int {
        state.today.dailyAmount
    }

    var todayAvailableBudgetAmount: Int {
        state.today.availableAmount
    }

    var todayBudgetUsage: Double {
        min(max(Double(state.today.usagePercent) / 100, 0), 1)
    }

    func categorySpendingSummaries(for month: Date) -> [CategorySpendingSummary] {
        let calendar = Calendar.current
        let monthStart = startOfMonth(for: month)
        let transactionsInMonth = state.transactions.filter {
            calendar.isDate($0.date, equalTo: monthStart, toGranularity: .month)
        }
        let currentAmounts = classifiedFlowAmounts(in: transactionsInMonth)
        let currentTransactions = Dictionary(grouping: transactionsInMonth.map { transaction -> (ClassificationKey, Transaction) in
            (classificationKey(for: transaction), transaction)
        }, by: { $0.0 }).mapValues { $0.map(\.1) }
        let comparisonMonths = Set(state.transactions.compactMap { transaction -> Date? in
            let transactionMonth = startOfMonth(for: transaction.date)
            guard transactionMonth < monthStart else { return nil }
            return transactionMonth
        })
        .sorted()
        let monthlyCategoryAmounts = comparisonMonths.map { comparisonMonth in
            classifiedFlowAmounts(in: state.transactions.filter {
                calendar.isDate($0.date, equalTo: comparisonMonth, toGranularity: .month)
            })
        }
        let maxAmount = max(currentAmounts.values.map { abs($0.netAmount) }.max() ?? 0, 1)

        return currentAmounts
            .map { key, flow in
                let averageAmount: Int?
                if monthlyCategoryAmounts.isEmpty {
                    averageAmount = nil
                } else {
                    let total = monthlyCategoryAmounts.reduce(0) { sum, amounts in
                        sum + amounts[key, default: .empty].netAmount
                    }
                    averageAmount = Int((Double(total) / Double(monthlyCategoryAmounts.count)).rounded())
                }

                return CategorySpendingSummary(
                    flow: key.flow,
                    category: key.category,
                    amount: flow.netAmount,
                    expenseAmount: flow.expenseAmount,
                    incomeAmount: flow.incomeAmount,
                    transactions: currentTransactions[key, default: []].sorted { $0.date > $1.date },
                    averageAmount: averageAmount,
                    share: Double(abs(flow.netAmount)) / Double(maxAmount)
                )
            }
            .sorted {
                if abs($0.amount) == abs($1.amount) {
                    return $0.id < $1.id
                }

                return abs($0.amount) > abs($1.amount)
            }
    }

    func loadRemoteDataIfNeeded() async {
        guard !hasCompletedInitialFetch else { return }
        _ = await reloadRemoteData()
    }

    func reloadRemoteData() async -> RemoteReloadResult {
        guard pendingRemoteChangeCount == 0 else {
            let message = "서버에 반영되지 않은 변경사항이 있어요."
            remoteErrorMessage = message
            hasCompletedInitialFetch = true
            return .failed(message)
        }

        isLoadingRemoteData = true
        remoteErrorMessage = nil
        defer {
            isLoadingRemoteData = false
            hasCompletedInitialFetch = true
        }

        do {
            let snapshot = try await backend.fetchSnapshot()
            apply(snapshot: snapshot)
            // 시세를 못 가져와도 하루 예산 동기화는 실패로 보지 않는다.
            if let portfolio = try? await backend.fetchPortfolio() {
                state.portfolio = portfolio
            }
            if let simulation = try? await backend.fetchMarketSimulation() {
                state.marketSimulation = simulation
            }
            lastRemoteSyncAt = Date()
            pendingRemoteChangeCount = 0
            save()
            return .success
        } catch where error.isCancellation {
            return .cancelled
        } catch {
            let message = error.localizedDescription
            remoteErrorMessage = message
            return .failed(message)
        }
    }

    func dismissRemoteError() {
        remoteErrorMessage = nil
    }

    private func runRemoteMutation(_ operation: () async throws -> Void) async {
        do {
            try await operation()
            lastRemoteSyncAt = Date()
            pendingRemoteChangeCount = max(pendingRemoteChangeCount - 1, 0)
            remoteErrorMessage = nil
        } catch where error.isCancellation {
        } catch {
            pendingRemoteChangeCount += 1
            remoteErrorMessage = error.localizedDescription
        }
    }

    private func apply(snapshot: BackendSnapshot) {
        let previousPortfolio = state.portfolio
        let previousSimulation = state.marketSimulation
        state = FinanceState(
            currentBalance: snapshot.balance.currentBalance,
            today: snapshot.today,
            transactions: snapshot.transactions.map(\.transaction),
            selectedMonth: state.selectedMonth
        )
        state.portfolio = previousPortfolio
        state.marketSimulation = previousSimulation
    }

    /// 목표나 거래를 바꾼 뒤 서버가 다시 계산한 오늘 예산을 받아온다.
    private func refreshToday() async throws {
        let snapshot = try await backend.fetchSnapshot()
        apply(snapshot: snapshot)
        save()
    }

    private func replaceTransaction(id: Transaction.ID, with backendTransaction: BackendTransaction) {
        guard let index = state.transactions.firstIndex(where: { $0.id == id }) else {
            return
        }

        state.transactions[index] = backendTransaction.transaction
        save()
    }

    private func moveSelectedMonth(by value: Int) {
        let calendar = Calendar.current

        guard let nextMonth = calendar.date(byAdding: .month, value: value, to: state.selectedMonth) else {
            return
        }

        state.selectedMonth = calendar.date(from: calendar.dateComponents([.year, .month], from: nextMonth)) ?? nextMonth
        save()
    }

    private func load() {
        guard let data = try? Data(contentsOf: storeURL) else {
            save()
            return
        }

        do {
            state = try decoder.decode(FinanceState.self, from: data)
            // 앱을 열 때는 항상 이번 달부터 보여준다.
            state.selectedMonth = Calendar.current.date(from: Calendar.current.dateComponents([.year, .month], from: Date())) ?? Date()
        } catch {
            state = .empty
            save()
        }
    }

    private func save() {
        do {
            let data = try encoder.encode(state)
            try FileManager.default.createDirectory(
                at: storeURL.deletingLastPathComponent(),
                withIntermediateDirectories: true
            )
            try data.write(to: storeURL, options: [.atomic])
        } catch {
            assertionFailure("Failed to save finance state: \(error)")
        }
    }

    private var storeURL: URL {
        let directory = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return directory.appendingPathComponent(fileName)
    }

    private func startOfMonth(for date: Date) -> Date {
        Calendar.current.date(from: Calendar.current.dateComponents([.year, .month], from: date)) ?? date
    }

    private func classifiedFlowAmounts(in transactions: [Transaction]) -> [ClassificationKey: CategoryFlowAmount] {
        transactions
            .map { transaction -> (ClassificationKey, Transaction) in
                (classificationKey(for: transaction), transaction)
            }
            .reduce(into: [ClassificationKey: CategoryFlowAmount]()) { amounts, entry in
                let (key, transaction) = entry
                var flow = amounts[key, default: .empty]

                switch transaction.kind {
                case .expense:
                    flow.expenseAmount += transaction.amount
                case .income:
                    flow.incomeAmount += transaction.amount
                }

                amounts[key] = flow
            }
            .filter { $0.value.expenseAmount > 0 || $0.value.incomeAmount > 0 }
    }

    private func normalizedCategory(_ category: String?) -> String {
        let trimmed = category?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if trimmed.isEmpty || trimmed == "정산" || trimmed == "미용" {
            return "기타"
        }

        return trimmed
    }

    private func classificationKey(for transaction: Transaction) -> ClassificationKey {
        guard let flow = transaction.flow else {
            return ClassificationKey(flow: nil, category: "미분류")
        }
        let category: String
        switch flow {
        case .daily, .variable:
            category = normalizedCategory(transaction.category)
        case .livingExpense, .transfer, .other:
            category = flow.title
        }
        return ClassificationKey(flow: flow, category: category)
    }
}

private extension Error {
    var isCancellation: Bool {
        if self is CancellationError {
            return true
        }

        if let urlError = self as? URLError, urlError.code == .cancelled {
            return true
        }

        let nsError = self as NSError
        if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled {
            return true
        }

        let description = localizedDescription.lowercased()
        return description.contains("cancel") || description.contains("취소")
    }
}

private struct CategoryFlowAmount {
    var expenseAmount: Int
    var incomeAmount: Int

    static let empty = CategoryFlowAmount(expenseAmount: 0, incomeAmount: 0)

    var netAmount: Int {
        expenseAmount - incomeAmount
    }
}

private struct ClassificationKey: Hashable {
    let flow: Transaction.Flow?
    let category: String
}

private extension BackendTransaction {
    var transaction: Transaction {
        Transaction(
            id: id,
            date: date,
            title: title,
            amount: amount,
            kind: kind,
            flow: flow,
            category: category,
            excluded: excluded,
            isCounted: isCounted,
            autoReason: autoReason,
            bankApi: bankApi
        )
    }
}
