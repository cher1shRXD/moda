import Charts
import SwiftUI
import UIKit

struct ContentView: View {
    @EnvironmentObject private var store: FinanceStore
    @EnvironmentObject private var notifications: NotificationManager
    @State private var calendarDaySheet: CalendarDaySheet?
    @State private var selectedCalendarDay: Date?
    @State private var statusToast: StatusToast?
    @State private var statusToastID = UUID()
    @State private var startsNumberAnimation = false
    @State private var selectedTab: AppTab = {
        switch UserDefaults.standard.string(forKey: "ModaInitialTab") {
        case "stocks": return .stocks
        case "crypto": return .crypto
        default: return .budget
        }
    }()

    private enum AppTab: Hashable {
        case budget
        case stocks
        case crypto
    }

    var body: some View {
        let showsSkeleton = store.isLoadingRemoteData && !store.hasCompletedInitialFetch

        ZStack {
            AifiTheme.Color.background
                .ignoresSafeArea()

            TabView(selection: $selectedTab) {
            NavigationStack {
                ScrollView(showsIndicators: false) {
                    VStack(spacing: AifiTheme.Space.section) {
                        header
                            .staggeredEntrance(index: 0)
                        if showsSkeleton {
                            todayHeroSkeleton
                                .staggeredEntrance(index: 1)
                            monthlyMetricsSkeleton
                                .staggeredEntrance(index: 2)
                        } else if store.state.today.isConfigured {
                            todayHero
                                .staggeredEntrance(index: 1)
                            monthlyMetrics
                                .staggeredEntrance(index: 2)
                        } else {
                            WaitingForDepositCard(keyword: store.state.today.depositKeyword ?? "생활비")
                                .staggeredEntrance(index: 1)
                        }
                        Group {
                            if showsSkeleton {
                                reportPanelSkeleton
                            } else {
                                reportPanel
                            }
                        }
                            .staggeredEntrance(index: 5)
                    }
                    .padding(.horizontal, AifiTheme.Space.gutter)
                    .padding(.top, AifiTheme.Space.md)
                    .padding(.bottom, AifiTheme.Space.xxl)
                }
                .background(AifiTheme.Color.background.ignoresSafeArea())
                .navigationBarHidden(true)
                .onChange(of: store.state.selectedMonth) { _, _ in
                    selectedCalendarDay = nil
                    calendarDaySheet = nil
                }
                .refreshable {
                    await refresh()
                }
                .sheet(item: $calendarDaySheet) { sheet in
                    let totals = store.dailyTotals(on: sheet.date)

                    DailySpendingView(
                        date: sheet.date,
                        income: totals.income,
                        expense: totals.expense,
                        transactions: store.transactions(on: sheet.date),
                        onSetExcluded: { transaction, excluded in
                            store.setTransactionExcluded(id: transaction.id, excluded: excluded)
                        }
                    )
                    .presentationDetents([.height(320), .large])
                    .presentationDragIndicator(.visible)
                }
            }
            .tabItem {
                Label("생활비", systemImage: "wonsign.circle")
            }
            .tag(AppTab.budget)

            NavigationStack {
                StocksScreen(
                    portfolio: store.state.portfolio,
                    simulation: store.state.marketSimulation,
                    isLoading: showsSkeleton
                )
                .background(AifiTheme.Color.background.ignoresSafeArea())
                .navigationBarHidden(true)
                .refreshable {
                    await refresh()
                }
            }
            .tabItem {
                Label("주식", systemImage: "chart.line.uptrend.xyaxis")
            }
            .tag(AppTab.stocks)

            NavigationStack {
                CryptoScreen(
                    overview: store.state.cryptoOverview,
                    simulation: store.state.marketSimulation,
                    isLoading: showsSkeleton
                )
                .background(AifiTheme.Color.background.ignoresSafeArea())
                .navigationBarHidden(true)
                .refreshable {
                    await refresh()
                }
            }
            .tabItem {
                Label("코인", systemImage: "bitcoinsign.circle")
            }
            .tag(AppTab.crypto)
            }
            .onChange(of: store.remoteErrorMessage) { _, message in
                guard let message else { return }
                showStatusToast(message: message, kind: .failure)
            }
            .onChange(of: notifications.foregroundNotification) { _, notification in
                guard let notification else { return }
                handleForegroundNotification(notification)
            }
            .task {
                await store.loadRemoteDataIfNeeded()
                scheduleNumberAnimation()
            }

            GeometryReader { proxy in
                edgeFade(.top)
                    .frame(width: proxy.size.width + 160, height: 112)
                    .position(x: proxy.size.width / 2, y: 26)
            }
            .ignoresSafeArea()
            .allowsHitTesting(false)

            if let statusToast {
                VStack {
                    StatusToastView(toast: statusToast)
                        .padding(.horizontal, AifiTheme.Space.lg)
                        .padding(.top, AifiTheme.Space.xxl)
                    Spacer()
                }
                .transition(.move(edge: .top).combined(with: .opacity))
                .allowsHitTesting(false)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .tint(AifiTheme.Color.purple)
        .preferredColorScheme(.dark)
        .environment(\.countUpEnabled, startsNumberAnimation)
    }

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                Text("모다.")
                    .font(AifiTheme.Font.logo)
                    .fontWeight(.heavy)
                    .foregroundStyle(AifiTheme.Color.text)
            }

            Spacer()
        }
    }

    private func refresh() async {
        let refreshTask = Task {
            await store.reloadRemoteData()
        }
        showRefreshToast(await refreshTask.value)
    }

    private func showStatusToast(message: String, kind: StatusToast.Kind) {
        let normalizedMessage = message.lowercased()
        guard !normalizedMessage.contains("cancel"), !normalizedMessage.contains("취소") else {
            return
        }

        let id = UUID()
        statusToastID = id
        withAnimation(.spring(response: 0.32, dampingFraction: 0.9)) {
            statusToast = StatusToast(message: message, kind: kind)
        }

        DispatchQueue.main.asyncAfter(deadline: .now() + 2.4) {
            guard statusToastID == id else { return }
            withAnimation(.easeOut(duration: 0.2)) {
                statusToast = nil
            }
        }
    }

    private func showRefreshToast(_ result: FinanceStore.RemoteReloadResult) {
        switch result {
        case .success:
            showStatusToast(message: "동기화 완료", kind: .success)
        case .failed(let message):
            showStatusToast(message: "동기화 실패 · \(message)", kind: .failure)
        case .cancelled:
            break
        }
    }

    private func handleForegroundNotification(_ notification: NotificationManager.ForegroundNotification) {
        Task {
            let result = await store.reloadRemoteData()
            switch result {
            case .success:
                showStatusToast(message: "데이터 동기화 완료", kind: .success)
            case .failed(let message):
                showStatusToast(message: "동기화 실패 · \(message)", kind: .failure)
            case .cancelled:
                break
            }
        }
    }

    private func scheduleNumberAnimation() {
        guard !startsNumberAnimation else { return }

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.82) {
            startsNumberAnimation = true
        }
    }

    private var todayHero: some View {
        let available = store.todayAvailableBudgetAmount
        let usage = store.todayBudgetUsage
        let usagePercent = "\(Int((usage * 100).rounded()))%"

        return ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous)
                .fill(AifiTheme.Color.heroGradient)

            VStack(alignment: .leading, spacing: AifiTheme.Space.md) {
                VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                    Text("오늘 더 써도 괜찮은 금액")
                        .font(AifiTheme.Font.label)
                        .foregroundStyle(.white.opacity(0.72))

                    CountUpText(value: available)
                        .font(AifiTheme.Font.display)
                        .fontWeight(.bold)
                        .foregroundStyle(.white)
                        .lineLimit(1)
                        .minimumScaleFactor(0.58)
                        .contentTransition(.numericText())

                    Text(store.state.today.changeSummary)
                        .font(AifiTheme.Font.micro)
                        .foregroundStyle(.white.opacity(0.72))
                        .fixedSize(horizontal: false, vertical: true)
                }

                GeometryReader { proxy in
                    let fillWidth = min(proxy.size.width, max(8, proxy.size.width * usage))

                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(.white.opacity(0.22))

                        Capsule()
                            .fill(.white)
                            .frame(width: fillWidth)

                        HStack {
                            Spacer()
                            Text(usagePercent)
                                .font(AifiTheme.Font.microStrong)
                                .foregroundStyle(.white.opacity(0.9))
                                .padding(.trailing, AifiTheme.Space.sm)
                        }

                        HStack {
                            Spacer()
                            Text(usagePercent)
                                .font(AifiTheme.Font.microStrong)
                                .foregroundStyle(AifiTheme.Color.purple)
                                .padding(.trailing, AifiTheme.Space.sm)
                        }
                        .mask(alignment: .leading) {
                            Rectangle()
                                .frame(width: fillWidth)
                        }
                    }
                    .clipShape(Capsule())
                }
                .frame(height: 22)

                HStack {
                    Text("오늘 하루 예산")
                    Spacer()
                    Text(store.state.today.dailyAmount.wonText)
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(.white)
                }
                .font(AifiTheme.Font.caption)
                .foregroundStyle(.white.opacity(0.72))
            }
            .padding(AifiTheme.Space.card)
        }
    }

    private func edgeFade(_ edge: VerticalEdge) -> some View {
        Rectangle()
            .fill(edge == .top ? AifiTheme.Color.topEdgeFade : AifiTheme.Color.bottomEdgeFade)
            .blur(radius: edge == .top ? 5 : 8)
    }

    private var todayHeroSkeleton: some View {
        ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous)
                .fill(AifiTheme.Color.heroGradient)

            VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
                SkeletonBlock(width: 44, height: 14, cornerRadius: AifiTheme.Radius.small, opacity: 0.28)
                SkeletonBlock(width: 210, height: 56, cornerRadius: AifiTheme.Radius.tile, opacity: 0.34)
                Spacer(minLength: 22)
                SkeletonBlock(height: 22, cornerRadius: AifiTheme.Radius.small, opacity: 0.28)
            }
            .padding(AifiTheme.Space.xl)
        }
        .frame(minHeight: 184)
    }

    private var monthlyMetrics: some View {
        BudgetPaceCard(today: store.state.today)
    }

    private var monthlyMetricsSkeleton: some View {
        HStack(spacing: AifiTheme.Space.sm) {
            SkeletonBlock(height: 72, cornerRadius: AifiTheme.Radius.tile)
            SkeletonBlock(height: 72, cornerRadius: AifiTheme.Radius.tile)
        }
    }

    private var reportPanel: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
            HStack(alignment: .center) {
                Text("가계부")
                    .font(AifiTheme.Font.title)
                    .foregroundStyle(AifiTheme.Color.text)

                Spacer()

                monthControl
            }

            monthlyGraph
            WeekCalendarStrip(
                month: store.state.selectedMonth,
                selectedDay: $selectedCalendarDay,
                dailyChange: { day in
                    let totals = store.dailyTotals(on: day)
                    return totals.income - totals.expense
                }
            ) { day in
                calendarDaySheet = CalendarDaySheet(date: day)
            }
        }
        .cardSurface()
    }

    private var reportPanelSkeleton: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
            HStack {
                SkeletonBlock(width: 106, height: 22, cornerRadius: AifiTheme.Radius.small)
                Spacer()
                SkeletonBlock(width: 96, height: 32, cornerRadius: AifiTheme.Radius.tile)
            }

            VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
                SkeletonBlock(height: 190, cornerRadius: AifiTheme.Radius.card)

                HStack(spacing: AifiTheme.Space.xl) {
                    SkeletonBlock(height: 38, cornerRadius: AifiTheme.Radius.tile)
                    Rectangle()
                        .fill(AifiTheme.Color.stroke)
                        .frame(width: 1, height: 34)
                    SkeletonBlock(height: 38, cornerRadius: AifiTheme.Radius.tile)
                }
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: AifiTheme.Space.xs), count: 7), spacing: AifiTheme.Space.xs) {
                ForEach(0..<35, id: \.self) { index in
                    VStack(spacing: AifiTheme.Space.xs) {
                        SkeletonBlock(width: 16, height: 11, cornerRadius: AifiTheme.Radius.small)
                        SkeletonBlock(width: index % 4 == 0 ? 10 : 7, height: index % 4 == 0 ? 10 : 7, cornerRadius: AifiTheme.Radius.small)
                    }
                    .frame(height: 42)
                    .frame(maxWidth: .infinity)
                }
            }
        }
        .cardSurface()
    }

    private var monthControl: some View {
        HStack(spacing: AifiTheme.Space.xxs) {
            Button {
                store.selectPreviousMonth()
            } label: {
                Image(systemName: "play.fill")
                    .rotationEffect(.degrees(180))
            }
            .buttonStyle(AifiMiniButtonStyle())

            Text(store.state.selectedMonth.shortMonthTitle)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.text)
                .frame(minWidth: 34)

            Button {
                store.selectNextMonth()
            } label: {
                Image(systemName: "play.fill")
            }
            .buttonStyle(AifiMiniButtonStyle())
        }
    }

    private var monthlyGraph: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
            ZStack {
                Chart(monthSummaries) { summary in
                    AreaMark(
                        x: .value("월", summary.shortTitle),
                        y: .value("소비", summary.spentAmount)
                    )
                    .interpolationMethod(.catmullRom)
                    .foregroundStyle(AifiTheme.Color.chartFill)

                    LineMark(
                        x: .value("월", summary.shortTitle),
                        y: .value("소비", summary.spentAmount)
                    )
                    .interpolationMethod(.catmullRom)
                    .lineStyle(StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                    .foregroundStyle(AifiTheme.Color.purple)

                    PointMark(
                        x: .value("월", summary.shortTitle),
                        y: .value("소비", summary.spentAmount)
                    )
                    .symbolSize(42)
                    .foregroundStyle(AifiTheme.Color.purple)
                }
                .chartLegend(.hidden)
                .chartXAxis {
                    AxisMarks { value in
                        AxisValueLabel {
                            if let label = value.as(String.self) {
                                Text(label)
                                    .foregroundStyle(AifiTheme.Color.muted)
                                    .font(AifiTheme.Font.micro)
                            }
                        }
                    }
                }
                .chartYAxis {
                    AxisMarks(position: .leading) { value in
                        AxisValueLabel {
                            if let amount = value.as(Int.self) {
                                Text(compactWon(Double(amount)))
                                    .foregroundStyle(AifiTheme.Color.muted)
                                    .font(AifiTheme.Font.micro)
                            }
                        }
                    }
                }

                if monthSummaries.isEmpty {
                    EmptyGraphState()
                }
            }
            .frame(height: 190)

            if hasComparisonMetrics {
                comparisonSummary
            }
        }
    }

    /// 다시 시작한 뒤의 월별 소비. 오래된 것부터.
    private var monthSummaries: [TodayBudget.Month] {
        store.state.today.months.reversed()
    }

    private var comparisonSummary: some View {
        let last = store.state.today.completedMonths.first
        let current = store.state.today.months.first { $0.isCurrent }
        let delta = (current?.spentAmount ?? 0) - (last?.spentAmount ?? 0)

        return HStack(spacing: AifiTheme.Space.xl) {
            if let last {
                GraphMetric(
                    title: last.leftoverAmount >= 0 ? "지난달 남긴 돈" : "지난달 넘긴 돈",
                    amount: abs(last.leftoverAmount),
                    tint: last.leftoverAmount >= 0 ? AifiTheme.Color.purple : AifiTheme.Color.danger
                )

                if current != nil {
                    Rectangle()
                        .fill(AifiTheme.Color.stroke)
                        .frame(width: 1, height: 34)

                    GraphMetric(
                        title: "지난달 대비 소비",
                        amount: abs(delta),
                        prefix: delta >= 0 ? "+" : "-",
                        tint: delta > 0 ? AifiTheme.Color.danger : AifiTheme.Color.purple
                    )
                }
            }
        }
    }

    private var hasComparisonMetrics: Bool {
        !store.state.today.completedMonths.isEmpty
    }

}

/// 주식 탭: 보유 종목 브리핑과 단타 시뮬레이션. 생활비와는 따로 본다.
private struct StocksScreen: View {
    let portfolio: Portfolio?
    let simulation: MarketSimulation?
    let isLoading: Bool
    @State private var market = "KR"

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.section) {
                Text("주식")
                    .font(AifiTheme.Font.logo)
                    .fontWeight(.heavy)
                    .foregroundStyle(AifiTheme.Color.text)
                    .staggeredEntrance(index: 0)

                if isLoading {
                    SkeletonBlock(height: 260, cornerRadius: AifiTheme.Radius.card)
                    SkeletonBlock(height: 320, cornerRadius: AifiTheme.Radius.card)
                } else {
                    if let portfolio, !portfolio.holdings.isEmpty {
                        PortfolioCard(portfolio: portfolio)
                            .staggeredEntrance(index: 1)
                    }

                    if let simulation {
                        Picker("시장", selection: $market) {
                            Text("국내").tag("KR")
                            Text("미국").tag("US")
                        }
                        .pickerStyle(.segmented)
                        .staggeredEntrance(index: 2)

                        if let ai = simulation.strategies.first(where: { $0.isAi == true && $0.market == market }) {
                            AiTraderCard(strategy: ai, state: simulation.ai?.first { $0.market == market })
                                .staggeredEntrance(index: 3)
                        }

                        if market == "KR", let days = simulation.ai?.first(where: { $0.market == "KR" })?.daily {
                            AiProfitCalendarCard(days: days)
                                .staggeredEntrance(index: 4)
                        }

                        MarketSimulationCard(simulation: simulation, market: market)
                            .staggeredEntrance(index: 5)
                    }
                }
            }
            .padding(.horizontal, AifiTheme.Space.gutter)
            .padding(.top, AifiTheme.Space.md)
            .padding(.bottom, AifiTheme.Space.xxl)
            // 내용 폭을 화면 폭에 고정해서 가로로 밀리거나 튕기지 않게 한다.
            .containerRelativeFrame(.horizontal, alignment: .leading)
        }
        .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
    }
}

/// 코인 탭: 업비트 원화마켓 현황과 4시간 가상 매매. 주식과 시장이 달라서 따로 본다.
private struct CryptoScreen: View {
    let overview: CryptoOverview?
    let simulation: MarketSimulation?
    let isLoading: Bool

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.section) {
                Text("코인")
                    .font(AifiTheme.Font.logo)
                    .fontWeight(.heavy)
                    .foregroundStyle(AifiTheme.Color.text)
                    .staggeredEntrance(index: 0)

                if isLoading {
                    SkeletonBlock(height: 260, cornerRadius: AifiTheme.Radius.card)
                    SkeletonBlock(height: 320, cornerRadius: AifiTheme.Radius.card)
                } else {
                    if let overview, !overview.coins.isEmpty {
                        CryptoMarketCard(overview: overview)
                            .staggeredEntrance(index: 1)
                    }
                    if let simulation {
                        if let ai = simulation.strategies.first(where: { $0.isAi == true && $0.market == "CRYPTO" }) {
                            AiTraderCard(strategy: ai, state: simulation.ai?.first { $0.market == "CRYPTO" })
                                .staggeredEntrance(index: 2)
                        }
                        MarketSimulationCard(simulation: simulation, market: "CRYPTO")
                            .staggeredEntrance(index: 3)
                    }
                }
            }
            .padding(.horizontal, AifiTheme.Space.gutter)
            .padding(.top, AifiTheme.Space.md)
            .padding(.bottom, AifiTheme.Space.xxl)
            // 내용 폭을 화면 폭에 고정해서 가로로 밀리거나 튕기지 않게 한다.
            .containerRelativeFrame(.horizontal, alignment: .leading)
        }
        .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
    }
}

private struct CryptoMarketCard: View {
    let overview: CryptoOverview

    var body: some View {
        let majors = ["KRW-BTC", "KRW-ETH"].compactMap { code in overview.coins.first { $0.market == code } }
        let breadth = overview.coins.filter { $0.changeRate24h > 0 }.count

        StockCard(title: "업비트 시장", trailing: "24시간 · 거래대금 상위") {
            HStack(spacing: AifiTheme.Space.sm) {
                ForEach(majors, id: \.market) { coin in
                    VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                        Text(coin.name)
                            .font(AifiTheme.Font.micro)
                            .foregroundStyle(AifiTheme.Color.muted)
                        Text(compactWon(coin.price))
                            .font(AifiTheme.Font.metric)
                            .foregroundStyle(AifiTheme.Color.text)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                        HStack(spacing: AifiTheme.Space.xxs) {
                            Image(systemName: coin.changeRate24h >= 0 ? "arrowtriangle.up.fill" : "arrowtriangle.down.fill")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundStyle(stockTint(coin.changeRate24h))
                            Text(signedPercent(coin.changeRate24h))
                                .font(AifiTheme.Font.captionStrong)
                                .foregroundStyle(AifiTheme.Color.text)
                        }
                    }
                    .tileSurface()
                }
            }

            // 상위 30개 중 오른 코인 비율
            VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                HStack {
                    Text("상위 \(overview.coins.count)개 중 상승")
                        .font(AifiTheme.Font.microStrong)
                        .foregroundStyle(AifiTheme.Color.muted)
                    Spacer()
                    Text("\(breadth)개")
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(AifiTheme.Color.text)
                }
                GeometryReader { proxy in
                    HStack(spacing: 2) {
                        Capsule()
                            .fill(AifiTheme.Color.stockUp)
                            .frame(width: max(0, (proxy.size.width - 2) * Double(breadth) / Double(max(overview.coins.count, 1))))
                        Capsule()
                            .fill(AifiTheme.Color.stockDown)
                    }
                }
                .frame(height: 8)
            }

            VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                Text("거래대금 상위 10개 · 24시간 등락")
                    .font(AifiTheme.Font.microStrong)
                    .foregroundStyle(AifiTheme.Color.muted)
                DivergingBarList(items: overview.coins.prefix(10).map {
                    DivergingBarList.Item(id: $0.market, label: $0.name + ($0.flagged ? " · 유의" : ""), value: $0.changeRate24h)
                }, digits: 2)
            }
        }
    }
}

/// 보유 종목 색. 다크 배경에서 색각 이상 구분까지 검증한 3색. 빨강·파랑은 오름·내림 전용이라 쓰지 않는다.
private enum HoldingPalette {
    static let colors: [Color] = [Color(hex: "#7C5CFF"), Color(hex: "#1FA39A"), Color(hex: "#C27E10")]

    static func color(_ index: Int) -> Color {
        index < colors.count ? colors[index] : AifiTheme.Color.muted
    }
}

private func stockTint(_ value: Double) -> Color {
    if value > 0 { return AifiTheme.Color.stockUp }
    if value < 0 { return AifiTheme.Color.stockDown }
    return AifiTheme.Color.muted
}

private func signedPercent(_ rate: Double, digits: Int = 2) -> String {
    "\(rate > 0 ? "+" : "")\(String(format: "%.\(digits)f", rate))%"
}

private func signedWonText(_ amount: Double) -> String {
    let value = Int(amount.rounded())
    return "\(value > 0 ? "+" : value < 0 ? "-" : "")\(abs(value).wonText)"
}

private func compactWon(_ amount: Double) -> String {
    let value = abs(amount)
    if value >= 100_000_000 { return String(format: "%.1f억", amount / 100_000_000) }
    if value >= 10_000 { return "\(Int((amount / 10_000).rounded()).formatted())만" }
    return "\(Int(amount.rounded()))원"
}

private func shortStockName(_ name: String) -> String {
    name.replacingOccurrences(of: #"^(KODEX|TIGER|ACE|RISE|SOL|PLUS)\s*"#, with: "", options: .regularExpression)
}

private func exitReasonLabel(_ reason: String) -> String? {
    switch reason {
    case "take_profit": return "익절"
    case "stop_loss": return "손절"
    case "open": return "시가 매도"
    case "close": return "종가 매도"
    case "slot": return "다음 칸 매도"
    default: return nil
    }
}

private func trimmedPercent(_ value: Double) -> String {
    let text = String(format: "%.2f", value)
        .replacingOccurrences(of: #"\.?0+$"#, with: "", options: .regularExpression)
    return "\(text)%"
}

/// 국내 AI 트레이더의 하루하루 손익. 가계부 달력을 그대로 쓰고, 날을 누르면 그날 판 종목을 본다.
private struct AiProfitCalendarCard: View {
    let days: [MarketSimulation.AiDay]
    @State private var month = Date()
    @State private var selectedDay: Date?
    @State private var sheetDay: MarketSimulation.AiDay?

    private static let keyFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(identifier: "Asia/Seoul")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }()

    private var byDate: [String: MarketSimulation.AiDay] {
        Dictionary(days.map { ($0.date, $0) }, uniquingKeysWith: { first, _ in first })
    }

    private var monthDays: [MarketSimulation.AiDay] {
        let prefix = String(Self.keyFormatter.string(from: month).prefix(7))
        return days.filter { $0.date.hasPrefix(prefix) }
    }

    var body: some View {
        let monthProfit = monthDays.reduce(0) { $0 + $1.netProfit }
        let wins = monthDays.filter { $0.netProfit > 0 }.count
        let losses = monthDays.filter { $0.netProfit < 0 }.count

        VStack(alignment: .leading, spacing: AifiTheme.Space.md) {
            HStack(alignment: .center) {
                Text("AI 손익 달력")
                    .font(AifiTheme.Font.title)
                    .foregroundStyle(AifiTheme.Color.text)
                Spacer()
                monthControl
            }

            if monthDays.isEmpty {
                Text(days.isEmpty ? "첫 매도가 끝나면 여기에 하루 손익이 쌓여요." : "이 달에는 정리한 매매가 없어요.")
                    .font(AifiTheme.Font.caption)
                    .foregroundStyle(AifiTheme.Color.muted)
            } else {
                HStack(alignment: .firstTextBaseline, spacing: AifiTheme.Space.sm) {
                    Text(signedWonText(monthProfit))
                        .font(AifiTheme.Font.title)
                        .foregroundStyle(stockTint(monthProfit))
                        .monospacedDigit()
                    Text("수익 \(wins)일 · 손실 \(losses)일")
                        .font(AifiTheme.Font.caption)
                        .foregroundStyle(AifiTheme.Color.muted)
                }
            }

            WeekCalendarStrip(
                month: month,
                selectedDay: $selectedDay,
                dailyChange: { day in Int((byDate[Self.keyFormatter.string(from: day)]?.netProfit ?? 0).rounded()) },
                amountColor: { amount in stockTint(Double(amount)) }
            ) { day in
                sheetDay = byDate[Self.keyFormatter.string(from: day)]
            }
        }
        .cardSurface()
        .sheet(item: $sheetDay) { day in
            AiDaySheetView(day: day)
                .presentationDetents([.medium, .large])
                .presentationDragIndicator(.visible)
        }
    }

    private var monthControl: some View {
        HStack(spacing: AifiTheme.Space.xxs) {
            Button {
                shiftMonth(-1)
            } label: {
                Image(systemName: "play.fill")
                    .rotationEffect(.degrees(180))
            }
            .buttonStyle(AifiMiniButtonStyle())

            Text(month.shortMonthTitle)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.text)
                .frame(minWidth: 34)

            Button {
                shiftMonth(1)
            } label: {
                Image(systemName: "play.fill")
            }
            .buttonStyle(AifiMiniButtonStyle())
        }
    }

    private func shiftMonth(_ value: Int) {
        selectedDay = nil
        month = Calendar.current.date(byAdding: .month, value: value, to: month) ?? month
    }
}

private struct AiDaySheetView: View {
    let day: MarketSimulation.AiDay

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
                VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                    Text(day.date)
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(AifiTheme.Color.muted)
                    Text("AI 트레이더 손익")
                        .font(AifiTheme.Font.title)
                        .foregroundStyle(AifiTheme.Color.text)
                }

                HStack(alignment: .firstTextBaseline, spacing: AifiTheme.Space.sm) {
                    Text(signedWonText(day.netProfit))
                        .font(AifiTheme.Font.sheetAmount)
                        .foregroundStyle(stockTint(day.netProfit))
                        .monospacedDigit()
                    Text(signedPercent(day.netReturn * 100))
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(stockTint(day.netReturn))
                }

                Text("\(day.tradeCount)종목 정리 · \(day.winCount)개 수익")
                    .font(AifiTheme.Font.caption)
                    .foregroundStyle(AifiTheme.Color.muted)

                VStack(spacing: AifiTheme.Space.md) {
                    ForEach(day.trades) { trade in
                        HStack(alignment: .center, spacing: AifiTheme.Space.sm) {
                            VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                                Text(shortStockName(trade.name))
                                    .font(AifiTheme.Font.captionStrong)
                                    .foregroundStyle(AifiTheme.Color.text)
                                    .lineLimit(1)
                                Text(tradeDetail(trade))
                                    .font(AifiTheme.Font.micro)
                                    .foregroundStyle(AifiTheme.Color.muted)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.8)
                            }
                            Spacer()
                            VStack(alignment: .trailing, spacing: AifiTheme.Space.xxs) {
                                Text(signedWonText(trade.netProfit ?? 0))
                                    .font(AifiTheme.Font.captionStrong)
                                    .foregroundStyle(stockTint(trade.netProfit ?? 0))
                                    .monospacedDigit()
                                Text(signedPercent((trade.netReturn ?? 0) * 100))
                                    .font(AifiTheme.Font.micro)
                                    .foregroundStyle(AifiTheme.Color.muted)
                            }
                        }
                    }
                }
                .padding(.top, AifiTheme.Space.sm)
            }
            .padding(.horizontal, AifiTheme.Space.gutter)
            .padding(.top, AifiTheme.Space.xxl)
            .padding(.bottom, AifiTheme.Space.lg)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(AifiTheme.Color.background)
        .preferredColorScheme(.dark)
    }

    private func tradeDetail(_ trade: MarketSimulation.AiDay.Trade) -> String {
        let reason = trade.exitReason.flatMap(exitReasonLabel) ?? "매도"
        guard let entry = trade.entryPrice, let exit = trade.exitPrice else { return reason }
        return "\(reason) · \(Int(entry.rounded()).formatted()) → \(Int(exit.rounded()).formatted())"
    }
}

/// 이름·값 한 줄 + 아래에 막대. 양수와 음수가 같은 눈금을 쓰고, 0 기준선 위치는 데이터 범위에 맞춘다.
/// 모든 섹션은 같은 카드 표면을 쓴다. 카드 안에 또 카드를 넣지 않는다 (타일 한 단계까지만).
private struct CardSurface: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(AifiTheme.Space.card)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(AifiTheme.Color.panel, in: RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous))
    }
}

/// 카드 안의 한 단계 아래 표면
private struct TileSurface: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(AifiTheme.Space.sm)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(AifiTheme.Color.panelSoft, in: RoundedRectangle(cornerRadius: AifiTheme.Radius.tile, style: .continuous))
    }
}

private extension View {
    func cardSurface() -> some View { modifier(CardSurface()) }
    func tileSurface() -> some View { modifier(TileSurface()) }
}

private struct DivergingBarList: View {
    struct Item: Identifiable {
        let id: String
        let label: String
        let value: Double
        var highlighted = false
    }

    let items: [Item]
    var digits = 1

    var body: some View {
        let maxPositive = max(items.map(\.value).max() ?? 0, 0)
        let maxNegative = max(-(items.map(\.value).min() ?? 0), 0)
        let span = max(maxPositive + maxNegative, 0.0001)
        let zero = maxNegative / span

        VStack(spacing: AifiTheme.Space.sm) {
            ForEach(items) { item in
                VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                    HStack {
                        Text(item.label)
                            .font(item.highlighted ? AifiTheme.Font.captionStrong : AifiTheme.Font.caption)
                            .foregroundStyle(AifiTheme.Color.text)
                            .lineLimit(1)
                            .minimumScaleFactor(0.75)
                        Spacer(minLength: 8)
                        Text(signedPercent(item.value, digits: digits))
                            .font(AifiTheme.Font.captionStrong)
                            .foregroundStyle(AifiTheme.Color.text)
                    }

                    GeometryReader { proxy in
                        let width = proxy.size.width
                        let length = max(abs(item.value) / span * width, 3)
                        ZStack(alignment: .leading) {
                            Capsule().fill(AifiTheme.Color.panelSoft)
                            UnevenRoundedRectangle(
                                topLeadingRadius: item.value < 0 ? 4 : 0,
                                bottomLeadingRadius: item.value < 0 ? 4 : 0,
                                bottomTrailingRadius: item.value >= 0 ? 4 : 0,
                                topTrailingRadius: item.value >= 0 ? 4 : 0
                            )
                            .fill(stockTint(item.value))
                            .frame(width: length)
                            .offset(x: item.value >= 0 ? width * zero : width * zero - length)
                            Rectangle()
                                .fill(AifiTheme.Color.muted)
                                .frame(width: 1, height: 12)
                                .offset(x: width * zero)
                        }
                    }
                    .frame(height: 8)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }
}

private struct StockCard<Content: View>: View {
    let title: String
    var trailing: String? = nil
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.md) {
            HStack(alignment: .firstTextBaseline) {
                Text(title)
                    .font(AifiTheme.Font.title)
                    .foregroundStyle(AifiTheme.Color.text)
                Spacer()
                if let trailing {
                    Text(trailing)
                        .font(AifiTheme.Font.micro)
                        .foregroundStyle(AifiTheme.Color.muted)
                }
            }
            content
        }
        .cardSurface()
    }
}

/// 오늘·전체 수익 같은 숫자 하나를 큰 글씨 + 색 화살표로
private struct DeltaTile: View {
    let title: String
    let amount: Double
    let rate: Double

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text(title)
                .font(AifiTheme.Font.micro)
                .foregroundStyle(AifiTheme.Color.muted)
            HStack(spacing: AifiTheme.Space.xxs) {
                Image(systemName: amount > 0 ? "arrowtriangle.up.fill" : amount < 0 ? "arrowtriangle.down.fill" : "minus")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(stockTint(amount))
                Text(signedPercent(rate))
                    .font(AifiTheme.Font.metric)
                    .foregroundStyle(AifiTheme.Color.text)
            }
            Text(signedWonText(amount))
                .font(AifiTheme.Font.micro)
                .foregroundStyle(AifiTheme.Color.muted)
        }
        .tileSurface()
        .accessibilityElement(children: .combine)
    }
}

private struct PortfolioCard: View {
    let portfolio: Portfolio

    var body: some View {
        StockCard(title: "보유 종목", trailing: statusText) {
            HStack(alignment: .center, spacing: AifiTheme.Space.lg) {
                ZStack {
                    Chart(Array(portfolio.holdings.enumerated()), id: \.element.code) { index, holding in
                        SectorMark(
                            angle: .value("평가금액", holding.valueAmount),
                            innerRadius: .ratio(0.66),
                            angularInset: 1.5
                        )
                        .cornerRadius(4)
                        .foregroundStyle(HoldingPalette.color(index))
                    }
                    .chartLegend(.hidden)

                    VStack(spacing: AifiTheme.Space.xxs) {
                        Text("평가")
                            .font(AifiTheme.Font.micro)
                            .foregroundStyle(AifiTheme.Color.muted)
                        Text(compactWon(portfolio.valueAmount))
                            .font(AifiTheme.Font.label)
                            .foregroundStyle(AifiTheme.Color.text)
                            .minimumScaleFactor(0.7)
                    }
                }
                .frame(width: 128, height: 128)
                .accessibilityLabel("평가금액 \(Int(portfolio.valueAmount).wonText)")

                VStack(alignment: .leading, spacing: AifiTheme.Space.sm) {
                    ForEach(Array(portfolio.holdings.enumerated()), id: \.element.code) { index, holding in
                        HStack(spacing: AifiTheme.Space.xs) {
                            Circle()
                                .fill(HoldingPalette.color(index))
                                .frame(width: 9, height: 9)
                            VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                                Text(shortStockName(holding.name))
                                    .font(AifiTheme.Font.captionStrong)
                                    .foregroundStyle(AifiTheme.Color.text)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.75)
                                Text("\(weightText(holding)) · \(holding.quantity)주")
                                    .font(AifiTheme.Font.micro)
                                    .foregroundStyle(AifiTheme.Color.muted)
                            }
                        }
                    }
                }
            }

            HStack(spacing: AifiTheme.Space.sm) {
                DeltaTile(title: "오늘", amount: Double(portfolio.dayChangeAmount), rate: portfolio.dayChangeRate)
                DeltaTile(title: "전체 수익", amount: portfolio.profitAmount, rate: portfolio.profitRate)
            }

            VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                Text("종목별 수익률")
                    .font(AifiTheme.Font.microStrong)
                    .foregroundStyle(AifiTheme.Color.muted)

                DivergingBarList(items: portfolio.holdings.map {
                    DivergingBarList.Item(id: $0.code, label: shortStockName($0.name), value: $0.profitRate)
                })
            }
        }
    }

    private func weightText(_ holding: Portfolio.Holding) -> String {
        guard portfolio.valueAmount > 0 else { return "-" }
        return "\(Int((holding.valueAmount / portfolio.valueAmount * 100).rounded()))%"
    }

    private var statusText: String {
        if portfolio.quoteError { return "일부 시세 없음" }
        if portfolio.isMarketOpen { return "장중" }
        guard let tradedAt = portfolio.tradedAt else { return "장 마감" }
        return "\(tradedAt.formatted(.dateTime.month().day())) 종가"
    }
}

/// 쌓인 밤 수를 잡음(100밤)·판단 가능(500밤) 기준선과 함께 보여준다.
private struct DataCollectionGauge: View {
    let nights: Int
    // 주식: 500밤·100밤 / 코인: 4시간 칸 2,000회·540회 (리서치의 최소 표본)
    var target = 500.0
    var noiseLine = 100.0
    var unit = "밤"

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            HStack(alignment: .firstTextBaseline) {
                Text("쌓인 데이터")
                    .font(AifiTheme.Font.microStrong)
                    .foregroundStyle(AifiTheme.Color.muted)
                Spacer()
                Text("\(nights)\(unit) / \(Int(target).formatted())\(unit)")
                    .font(AifiTheme.Font.captionStrong)
                    .foregroundStyle(AifiTheme.Color.text)
            }

            GeometryReader { proxy in
                let width = proxy.size.width
                ZStack(alignment: .leading) {
                    Capsule().fill(AifiTheme.Color.panelSoft)
                    Capsule()
                        .fill(AifiTheme.Color.purple)
                        .frame(width: max(6, width * min(Double(nights) / target, 1)))
                    Rectangle()
                        .fill(AifiTheme.Color.muted.opacity(0.7))
                        .frame(width: 2, height: 16)
                        .offset(x: width * noiseLine / target - 1)
                }
            }
            .frame(height: 10)

            GeometryReader { proxy in
                Text("\(Int(noiseLine))\(unit)까지는 잡음")
                    .font(AifiTheme.Font.micro)
                    .foregroundStyle(AifiTheme.Color.muted)
                    .fixedSize()
                    .offset(x: max(proxy.size.width * noiseLine / target - 40, 0))
            }
            .frame(height: 14)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("쌓인 데이터 \(nights)\(unit), 판단에 필요한 \(Int(target))\(unit) 중")
    }
}

private struct AiTraderCard: View {
    let strategy: MarketSimulation.StrategySummary
    let state: MarketSimulation.AiState?
    @State private var showsReasons = false
    @State private var showsMemory = false

    var body: some View {
        StockCard(title: "AI 트레이더", trailing: state.map { "교훈 메모 v\($0.memoryVersion)" }) {
            if let view = state?.marketView {
                Label {
                    Text(view)
                        .font(AifiTheme.Font.caption)
                        .foregroundStyle(AifiTheme.Color.text)
                        .lineLimit(3)
                        .fixedSize(horizontal: false, vertical: true)
                } icon: {
                    Image(systemName: "sparkles")
                        .foregroundStyle(AifiTheme.Color.purple)
                }
            }

            if strategy.latestPicks.isEmpty {
                Text(strategy.market == "CRYPTO" ? "다음 4시간 칸이 시작되면 첫 코인을 골라요." : "다음 장 마감 15분 전에 첫 종목을 골라요.")
                    .font(AifiTheme.Font.caption)
                    .foregroundStyle(AifiTheme.Color.muted)
            } else {
                VStack(spacing: AifiTheme.Space.sm) {
                    ForEach(strategy.latestPicks) { pick in
                        AiPickRow(pick: pick)
                    }
                }

                DisclosureGroup(isExpanded: $showsReasons) {
                    VStack(alignment: .leading, spacing: AifiTheme.Space.sm) {
                        ForEach(strategy.latestPicks) { pick in
                            VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                                Text(shortStockName(pick.name))
                                    .font(AifiTheme.Font.microStrong)
                                    .foregroundStyle(AifiTheme.Color.text)
                                Text(pick.reason ?? "-")
                                    .font(AifiTheme.Font.micro)
                                    .foregroundStyle(AifiTheme.Color.muted)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    .padding(.top, AifiTheme.Space.xs)
                } label: {
                    Text("고른 이유")
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(AifiTheme.Color.text)
                }
            }

            DisclosureGroup(isExpanded: $showsMemory) {
                Text(state?.memory ?? "첫 결과가 나오면 스스로 교훈을 적기 시작해요.")
                    .font(AifiTheme.Font.micro)
                    .foregroundStyle(AifiTheme.Color.muted)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, AifiTheme.Space.xs)
            } label: {
                Text("교훈 메모")
                    .font(AifiTheme.Font.captionStrong)
                    .foregroundStyle(AifiTheme.Color.text)
            }
        }
        .tint(AifiTheme.Color.muted)
    }
}

private struct AiPickRow: View {
    let pick: MarketSimulation.Pick

    var body: some View {
        HStack(spacing: AifiTheme.Space.sm) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                HStack(spacing: AifiTheme.Space.xs) {
                    Text(shortStockName(pick.name))
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(AifiTheme.Color.text)
                        .lineLimit(1)
                        .minimumScaleFactor(0.75)
                    if pick.isLeveraged || pick.isInverse {
                        Text(pick.isInverse ? "인버스" : "레버리지")
                            .font(AifiTheme.Font.microStrong)
                            .foregroundStyle(AifiTheme.Color.muted)
                            .padding(.horizontal, AifiTheme.Space.xs)
                            .padding(.vertical, 2)
                            .background(AifiTheme.Color.panelSoft, in: Capsule())
                    }
                }

                if let planText {
                    Text(planText)
                        .font(AifiTheme.Font.micro)
                        .foregroundStyle(AifiTheme.Color.muted)
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                }

                // 확신도 막대
                GeometryReader { proxy in
                    ZStack(alignment: .leading) {
                        Capsule().fill(AifiTheme.Color.panelSoft)
                        Capsule()
                            .fill(AifiTheme.Color.purple)
                            .frame(width: proxy.size.width * (pick.confidence ?? 0))
                    }
                }
                .frame(height: 6)
                .accessibilityLabel("확신도 \(Int(((pick.confidence ?? 0) * 100).rounded()))%")
            }

            Text(resultText)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(pick.netReturn == nil ? AifiTheme.Color.muted : AifiTheme.Color.text)
                .padding(.horizontal, AifiTheme.Space.sm)
                .padding(.vertical, AifiTheme.Space.xs)
                .background(resultBackground, in: Capsule())
                .frame(minWidth: 76, alignment: .trailing)
        }
    }

    private var planText: String? {
        var parts: [String] = []
        if let takeProfit = pick.takeProfit, let stopLoss = pick.stopLoss {
            parts.append("익절 +\(trimmedPercent(takeProfit)) · 손절 -\(trimmedPercent(stopLoss))")
        }
        if let exitPlan = pick.exitPlan {
            parts.append(exitPlan == "open" ? "시가 매도" : "장중 대응")
        }
        if let reason = pick.exitReason.flatMap(exitReasonLabel) {
            parts.append("→ \(reason)")
        }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    private var resultText: String {
        if let netReturn = pick.netReturn { return signedPercent(netReturn * 100) }
        switch pick.status {
        case "pending": return "종가 대기"
        case "open": return "보유 중"
        case "void": return "미체결"
        default: return "-"
        }
    }

    private var resultBackground: Color {
        guard let netReturn = pick.netReturn else { return AifiTheme.Color.panelSoft }
        return stockTint(netReturn).opacity(0.22)
    }
}

private struct MarketSimulationCard: View {
    let simulation: MarketSimulation
    let market: String

    private var items: [MarketSimulation.StrategySummary] {
        simulation.strategies.filter { $0.market == market }
    }

    var body: some View {
        StockCard(title: "전략 성적", trailing: "비용 차감 · 가상 매매") {
            if market == "CRYPTO" {
                DataCollectionGauge(nights: items.map(\.dayCount).max() ?? 0, target: 2000, noiseLine: 540, unit: "회")
            } else {
                DataCollectionGauge(nights: items.map(\.dayCount).max() ?? 0)
            }

            curveChart

            rankingChart
        }
    }

    // 누적 수익 곡선: AI vs 기준선 vs 가장 잘한 규칙
    @ViewBuilder
    private var curveChart: some View {
        let series = curveSeries
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text("누적 수익")
                .font(AifiTheme.Font.microStrong)
                .foregroundStyle(AifiTheme.Color.muted)

            if series.allSatisfy({ $0.points.count < 2 }) {
                ZStack {
                    RoundedRectangle(cornerRadius: AifiTheme.Radius.tile, style: .continuous)
                        .fill(AifiTheme.Color.panelSoft)
                    VStack(spacing: AifiTheme.Space.xs) {
                        Image(systemName: "chart.line.uptrend.xyaxis")
                            .font(.system(size: 22, weight: .semibold))
                            .foregroundStyle(AifiTheme.Color.muted)
                        Text("결과가 이틀 이상 쌓이면 곡선이 그려져요")
                            .font(AifiTheme.Font.micro)
                            .foregroundStyle(AifiTheme.Color.muted)
                    }
                }
                .frame(height: 150)
            } else {
                Chart {
                    ForEach(series) { line in
                        ForEach(line.points, id: \.date) { point in
                            LineMark(
                                x: .value("날짜", point.date),
                                y: .value("누적 수익", point.cumulative * 100)
                            )
                            .foregroundStyle(by: .value("전략", line.label))
                            .lineStyle(StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                            .interpolationMethod(.monotone)
                        }
                    }
                    RuleMark(y: .value("0", 0))
                        .lineStyle(StrokeStyle(lineWidth: 1, dash: [3, 3]))
                        .foregroundStyle(AifiTheme.Color.stroke)
                }
                .chartForegroundStyleScale(domain: series.map(\.label), range: series.map(\.color))
                .chartLegend(position: .top, alignment: .leading)
                .chartXAxis(.hidden)
                .chartYAxis {
                    AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { value in
                        AxisGridLine().foregroundStyle(AifiTheme.Color.stroke)
                        AxisValueLabel {
                            if let number = value.as(Double.self) {
                                Text("\(Int(number))%")
                                    .font(AifiTheme.Font.micro)
                                    .foregroundStyle(AifiTheme.Color.muted)
                            }
                        }
                    }
                }
                .frame(height: 170)
            }
        }
    }

    // 전략별 누적 수익 순위 막대
    @ViewBuilder
    private var rankingChart: some View {
        let ranked = items
            .filter { $0.cumulativeNetReturn != nil }
            .sorted { ($0.cumulativeNetReturn ?? 0) > ($1.cumulativeNetReturn ?? 0) }
        let waiting = items.count - ranked.count

        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text("전략 순위")
                .font(AifiTheme.Font.microStrong)
                .foregroundStyle(AifiTheme.Color.muted)

            if !ranked.isEmpty {
                DivergingBarList(items: ranked.map {
                    DivergingBarList.Item(
                        id: $0.id,
                        label: rankLabel($0),
                        value: ($0.cumulativeNetReturn ?? 0) * 100,
                        highlighted: $0.isAi == true
                    )
                }, digits: 2)
            }

            if waiting > 0 {
                HStack(spacing: AifiTheme.Space.xs) {
                    ForEach(0..<waiting, id: \.self) { _ in
                        Capsule()
                            .fill(AifiTheme.Color.panelSoft)
                            .frame(width: 18, height: 6)
                    }
                    Text("\(waiting)개 전략 결과 대기")
                        .font(AifiTheme.Font.micro)
                        .foregroundStyle(AifiTheme.Color.muted)
                }
            }
        }
    }

    private func rankLabel(_ strategy: MarketSimulation.StrategySummary) -> String {
        let label = strategy.label
            .replacingOccurrences(of: "코스피200 ", with: "")
            .replacingOccurrences(of: "나스닥100 ", with: "")
            .replacingOccurrences(of: " (리서치 가설 A)", with: " A")
            .replacingOccurrences(of: " (리서치 가설 B)", with: " B")
        return strategy.isAi == true ? "★ \(label)" : label
    }

    private struct CurveSeries: Identifiable {
        var id: String { label }
        let label: String
        let color: Color
        let points: [MarketSimulation.CurvePoint]
    }

    private var curveSeries: [CurveSeries] {
        let ai = items.first { $0.isAi == true }
        let baseline = items.first { $0.id.hasSuffix("_all") }
        let best = items
            .filter { $0.isAi != true && !$0.id.hasSuffix("_all") && ($0.curve?.count ?? 0) > 0 }
            .max { ($0.cumulativeNetReturn ?? -.infinity) < ($1.cumulativeNetReturn ?? -.infinity) }

        var result: [CurveSeries] = []
        if let ai { result.append(CurveSeries(label: "AI", color: HoldingPalette.color(0), points: ai.curve ?? [])) }
        if let baseline { result.append(CurveSeries(label: "기준선", color: AifiTheme.Color.muted, points: baseline.curve ?? [])) }
        if let best { result.append(CurveSeries(label: "최고 규칙", color: HoldingPalette.color(1), points: best.curve ?? [])) }
        return result
    }
}

/// 이번 달 생활비를 막대 하나로: 쓴 돈 / 남은 돈, 그리고 오늘까지 써도 되는 지점(시간 표시)
private struct BudgetPaceCard: View {
    let today: TodayBudget

    var body: some View {
        let budget = max(today.budgetAmount, 1)
        let spentRatio = Double(today.spentThisMonth) / Double(budget)
        let paceRatio = elapsedRatio
        let isAhead = spentRatio > paceRatio + 0.02

        VStack(alignment: .leading, spacing: AifiTheme.Space.sm) {
            HStack(alignment: .firstTextBaseline) {
                Text("이번 달 생활비")
                    .font(AifiTheme.Font.title)
                    .foregroundStyle(AifiTheme.Color.text)
                Spacer()
                Text("\(today.remainingDays)일 남음")
                    .font(AifiTheme.Font.micro)
                    .foregroundStyle(AifiTheme.Color.muted)
            }

            Label {
                Text(sourceText)
                    .font(AifiTheme.Font.micro)
                    .foregroundStyle(AifiTheme.Color.muted)
            } icon: {
                Image(systemName: sourceIcon)
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(today.budgetSource == "deposit" ? AifiTheme.Color.purple : AifiTheme.Color.muted)
            }

            GeometryReader { proxy in
                let width = proxy.size.width
                ZStack(alignment: .leading) {
                    Capsule().fill(AifiTheme.Color.panelSoft)
                    Capsule()
                        .fill(spentRatio > 1 ? AifiTheme.Color.danger : AifiTheme.Color.purple)
                        .frame(width: max(12, width * min(spentRatio, 1)))
                    // 오늘까지 고르게 썼다면 여기까지
                    Rectangle()
                        .fill(AifiTheme.Color.text)
                        .frame(width: 2, height: 20)
                        .offset(x: min(max(width * paceRatio - 1, 0), width - 2))
                }
            }
            .frame(height: 12)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("이번 달 생활비 \(Int((spentRatio * 100).rounded()))% 사용, 기간은 \(Int((paceRatio * 100).rounded()))% 지남")

            HStack(spacing: AifiTheme.Space.md) {
                legend(color: spentRatio > 1 ? AifiTheme.Color.danger : AifiTheme.Color.purple, title: "쓴 돈", value: today.spentThisMonth.wonText)
                legend(color: AifiTheme.Color.panelSoft, title: today.remainingBudget >= 0 ? "남은 돈" : "넘긴 돈", value: abs(today.remainingBudget).wonText)
                Spacer(minLength: 0)
                HStack(spacing: AifiTheme.Space.xxs) {
                    Rectangle().fill(AifiTheme.Color.text).frame(width: 2, height: 10)
                    Text("오늘 기준")
                        .font(AifiTheme.Font.micro)
                        .foregroundStyle(AifiTheme.Color.muted)
                }
            }

            HStack(spacing: AifiTheme.Space.xs) {
                Image(systemName: today.projectedLeftover >= 0 ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                    .foregroundStyle(today.projectedLeftover >= 0 ? AifiTheme.Color.purple : AifiTheme.Color.danger)
                Text(today.projectedLeftover >= 0
                     ? "이대로면 \(today.projectedLeftover.wonText) 남아요"
                     : "이대로면 \(abs(today.projectedLeftover).wonText) 넘겨요")
                    .font(AifiTheme.Font.captionStrong)
                    .foregroundStyle(AifiTheme.Color.text)
                Spacer(minLength: 0)
                if isAhead {
                    Text("평소보다 빠름")
                        .font(AifiTheme.Font.microStrong)
                        .foregroundStyle(AifiTheme.Color.danger)
                }
            }
            .tileSurface()
        }
        .cardSurface()
    }

    private var sourceText: String {
        let keyword = today.depositKeyword ?? "생활비"
        switch today.budgetSource {
        case "deposit":
            var text = "'\(keyword)' 입금 \((today.depositAmount ?? 0).wonText) 기준"
            if today.addedAmount > 0 { text += " + 추가 \(today.addedAmount.wonText)" }
            return text
        default:
            return "아직 '\(keyword)' 입금 전이라 지난달 \(today.budgetAmount.wonText) 기준"
        }
    }

    private var sourceIcon: String {
        switch today.budgetSource {
        case "deposit": return "arrow.down.circle.fill"
        case "provisional": return "clock"
        default: return "pencil"
        }
    }

    private func legend(color: Color, title: String, value: String) -> some View {
        HStack(spacing: AifiTheme.Space.xs) {
            Circle()
                .fill(color)
                .overlay(Circle().stroke(AifiTheme.Color.muted, lineWidth: 1))
                .frame(width: 8, height: 8)
            VStack(alignment: .leading, spacing: AifiTheme.Space.xxs) {
                Text(title)
                    .font(AifiTheme.Font.micro)
                    .foregroundStyle(AifiTheme.Color.muted)
                Text(value)
                    .font(AifiTheme.Font.captionStrong)
                    .foregroundStyle(AifiTheme.Color.text)
            }
        }
    }

    /// 이번 달 계산 기간(다시 시작한 날 또는 1일 ~ 말일) 중 오늘 시작까지 지난 비율
    private var elapsedRatio: Double {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Seoul") ?? .current
        let now = Date()
        guard let interval = calendar.dateInterval(of: .month, for: now) else { return 0 }
        // 오늘 하루까지 포함해서 본다. 오늘 예산만큼 쓰면 막대 끝이 표시선에 닿는다.
        let todayEnd = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now
        let start = max(interval.start, today.trackingStartAt.map { calendar.startOfDay(for: $0) } ?? interval.start)
        let total = interval.end.timeIntervalSince(start)
        guard total > 0 else { return 0 }
        return min(max(todayEnd.timeIntervalSince(start) / total, 0), 1)
    }
}

/// 첫 생활비 입금 전 화면. 금액을 입력받지 않고, 입금이 들어오면 자동으로 시작한다.
private struct WaitingForDepositCard: View {
    let keyword: String

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.md) {
            Image(systemName: "arrow.down.circle")
                .font(.system(size: 28, weight: .semibold))
                .foregroundStyle(AifiTheme.Color.purple)

            VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                Text("첫 생활비를 기다리고 있어요")
                    .font(AifiTheme.Font.title)
                    .foregroundStyle(AifiTheme.Color.text)

                Text("주거래 통장에서 받는분 메모를 '\(keyword)'로 보내면, 들어온 날부터 기록을 시작해요. 그 금액이 그달 생활비가 돼요.")
                    .font(AifiTheme.Font.caption)
                    .foregroundStyle(AifiTheme.Color.muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .cardSurface()
    }
}

private struct CalendarDaySheet: Identifiable {
    let date: Date

    var id: Date { date }
}


private struct DailySpendingView: View {
    let date: Date
    let income: Int
    let expense: Int
    let transactions: [Transaction]
    let onSetExcluded: (Transaction, Bool?) -> Void

    var body: some View {
        let netChange = income - expense

        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.lg) {
                VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
                    Text(date.formatted(.dateTime.month().day()))
                        .font(AifiTheme.Font.captionStrong)
                        .foregroundStyle(AifiTheme.Color.muted)

                    Text("계좌 흐름")
                        .font(AifiTheme.Font.title)
                        .foregroundStyle(AifiTheme.Color.text)
                }

                CountUpText(value: abs(netChange), prefix: netChange >= 0 ? "+" : "-")
                    .font(AifiTheme.Font.sheetAmount)
                    .foregroundStyle(AifiTheme.Color.purple)

                VStack(spacing: AifiTheme.Space.sm) {
                    DailyAmountRow(title: "출금", amount: expense)
                    DailyAmountRow(title: "입금", amount: income)
                }
                .padding(.top, 2)

                if !transactions.isEmpty {
                    VStack(spacing: AifiTheme.Space.xxl) {
                        ForEach(transactions) { transaction in
                            DailyTransactionRow(transaction: transaction) { excluded in
                                onSetExcluded(transaction, excluded)
                            }
                        }
                    }
                    .padding(.top, AifiTheme.Space.xxl)
                }
            }
            .padding(.horizontal, AifiTheme.Space.gutter)
            .padding(.top, AifiTheme.Space.xxl)
            .padding(.bottom, AifiTheme.Space.lg)
        }
        .safeAreaPadding(.bottom, 18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(AifiTheme.Color.background)
        .preferredColorScheme(.dark)
    }
}

private struct DailyTransactionRow: View {
    let transaction: Transaction
    let onSetExcluded: (Bool?) -> Void

    var body: some View {
        HStack(alignment: .top, spacing: AifiTheme.Space.md) {
            VStack(alignment: .leading, spacing: AifiTheme.Space.sm) {
                Text(transaction.title)
                    .font(AifiTheme.Font.transactionTitle)
                    .foregroundStyle(AifiTheme.Color.text)
                    .lineLimit(1)
                    .minimumScaleFactor(0.72)

                HStack(spacing: AifiTheme.Space.xs) {
                    Text(transaction.date.formatted(.dateTime.hour().minute()))
                        .font(AifiTheme.Font.transactionMeta)
                        .foregroundStyle(AifiTheme.Color.muted)

                    countingMenu
                }
            }

            Spacer(minLength: 16)

            VStack(alignment: .trailing, spacing: AifiTheme.Space.sm) {
                Text(amountText)
                    .font(AifiTheme.Font.transactionAmount)
                    .foregroundStyle(transaction.kind == .income ? AifiTheme.Color.purple : AifiTheme.Color.text)
                    .lineLimit(1)
                    .minimumScaleFactor(0.72)

                if let balanceText {
                    Text(balanceText)
                        .font(AifiTheme.Font.transactionMeta)
                        .foregroundStyle(AifiTheme.Color.muted)
                        .lineLimit(1)
                        .minimumScaleFactor(0.78)
                }
            }
        }
    }

    private var countingMenu: some View {
        Menu {
            if transaction.kind == .expense {
                Button("소비") { onSetExcluded(false) }
                Button("소비에서 제외") { onSetExcluded(true) }
            } else {
                Button("이번 달 생활비에 더하기") { onSetExcluded(false) }
                Button("생활비에 안 더하기") { onSetExcluded(true) }
            }
            if transaction.excluded != nil {
                Button("자동으로 판단") { onSetExcluded(nil) }
            }
        } label: {
            HStack(spacing: AifiTheme.Space.xxs) {
                Text(countingLabel)
                Image(systemName: "chevron.down")
                    .font(.system(size: 8, weight: .bold))
            }
            .font(AifiTheme.Font.microStrong)
            .foregroundStyle(highlightsCounting ? AifiTheme.Color.purple : AifiTheme.Color.muted)
            .padding(.horizontal, AifiTheme.Space.xs)
            .padding(.vertical, AifiTheme.Space.xxs)
            .background(AifiTheme.Color.panelSoft.opacity(0.8), in: Capsule())
        }
        .menuOrder(.fixed)
        .accessibilityLabel("생활비 계산에 넣을지")
    }

    private var countingLabel: String {
        switch (transaction.kind, transaction.countsTowardBudget) {
        case (.expense, true): return "소비"
        case (.income, true): return transaction.autoReason == "budget" && transaction.excluded == nil ? "생활비" : "생활비 추가"
        case (.income, false) where transaction.autoReason == "refund": return "취소·환불"
        case (.income, false): return "계산 안 함"
        case (.expense, false):
            switch transaction.autoReason {
            case "owner": return "내 계좌 이동"
            case "refund": return "취소됨"
            default: return "소비에서 제외"
            }
        }
    }

    private var highlightsCounting: Bool {
        transaction.kind == .income ? transaction.countsTowardBudget : !transaction.countsTowardBudget
    }

    private var amountText: String {
        switch transaction.kind {
        case .income:
            transaction.amount.wonText
        case .expense:
            "-\(transaction.amount.wonText)"
        }
    }

    private var balanceText: String? {
        transaction.bankApi?.objectValue?["balance"]?.numberValue.map { Int($0).wonText }
    }
}

private struct DailyAmountRow: View {
    let title: String
    let amount: Int

    var body: some View {
        HStack {
            Text(title)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.muted)

            Spacer()

            CountUpText(value: amount)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.text)
        }
    }
}

private struct StatusToast: Equatable {
    enum Kind: Equatable {
        case success
        case failure
    }

    let message: String
    let kind: Kind
}

private struct StatusToastView: View {
    let toast: StatusToast

    private var iconName: String {
        switch toast.kind {
        case .success:
            return "checkmark"
        case .failure:
            return "exclamationmark"
        }
    }

    private var tint: Color {
        switch toast.kind {
        case .success:
            return AifiTheme.Color.purple
        case .failure:
            return AifiTheme.Color.danger
        }
    }

    var body: some View {
        HStack(spacing: AifiTheme.Space.sm) {
            ZStack {
                Circle()
                    .fill(tint)

                Image(systemName: iconName)
                    .font(.system(size: 11, weight: .heavy))
                    .foregroundStyle(.white)
            }
            .frame(width: 24, height: 24)

            Text(toast.message)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.text)
                .lineLimit(1)
                .minimumScaleFactor(0.78)
        }
        .fixedSize(horizontal: true, vertical: false)
        .padding(.leading, AifiTheme.Space.xs)
        .padding(.trailing, AifiTheme.Space.lg)
        .padding(.vertical, AifiTheme.Space.xs)
        .background(AifiTheme.Color.panel, in: Capsule())
        .overlay {
            Capsule()
                .stroke(AifiTheme.Color.stroke)
        }
        .shadow(color: .black.opacity(0.28), radius: 14, y: 8)
    }
}

private struct EmptyGraphState: View {
    var body: some View {
        VStack(spacing: AifiTheme.Space.xs) {
            Image(systemName: "chart.xyaxis.line")
                .font(.system(size: 20, weight: .semibold))
                .foregroundStyle(AifiTheme.Color.purple.opacity(0.82))

            Text("아직 흐름 없음")
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(AifiTheme.Color.text)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AifiTheme.Color.panelSoft.opacity(0.42), in: RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous)
                .stroke(AifiTheme.Color.stroke)
        }
    }
}

private struct MetricPill: View {
    let title: String
    let value: String

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text(title)
                .font(AifiTheme.Font.caption)
                .foregroundStyle(AifiTheme.Color.muted)

            Text(value)
                .font(AifiTheme.Font.metric)
                .foregroundStyle(AifiTheme.Color.text)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardSurface()
    }
}

private struct FlowCard: View {
    let title: String
    let value: String
    let tint: Color

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text(title)
                .font(AifiTheme.Font.caption)
                .foregroundStyle(AifiTheme.Color.muted)

            Text(value)
                .font(AifiTheme.Font.metric)
                .foregroundStyle(tint)
                .lineLimit(1)
                .minimumScaleFactor(0.62)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(AifiTheme.Space.lg)
        .background(AifiTheme.Color.panelSoft, in: RoundedRectangle(cornerRadius: AifiTheme.Radius.card, style: .continuous))
    }
}

private struct GraphMetric: View {
    let title: String
    let amount: Int
    var prefix = ""
    let tint: Color

    var body: some View {
        VStack(alignment: .leading, spacing: AifiTheme.Space.xs) {
            Text(title)
                .font(AifiTheme.Font.micro)
                .foregroundStyle(AifiTheme.Color.muted)

            CountUpText(value: amount, prefix: prefix)
                .font(AifiTheme.Font.captionStrong)
                .foregroundStyle(tint)
                .lineLimit(1)
                .minimumScaleFactor(0.72)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct CountUpText: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.countUpEnabled) private var countUpEnabled
    @State private var progress: Double = 0

    let value: Int
    var prefix = ""
    var suffix = "원"

    var body: some View {
        ZStack(alignment: .leading) {
            Text(finalText)
                .hidden()

            Text("")
                .modifier(CountUpTextModifier(
                    progress: progress,
                    targetText: targetText,
                    prefix: displayPrefix,
                    suffix: suffix
                ))
                .contentTransition(.numericText())
        }
        .monospacedDigit()
        .onAppear {
            if countUpEnabled {
                startCountUp()
            }
        }
        .onChange(of: value) { _, _ in
            if countUpEnabled {
                startCountUp()
            }
        }
        .onChange(of: countUpEnabled) { _, isEnabled in
            if isEnabled {
                startCountUp()
            } else {
                progress = 0
            }
        }
    }

    private var targetText: String {
        abs(value).formatted(.number)
    }

    private var displayPrefix: String {
        if value < 0 { return "-" }
        return prefix
    }

    private var finalText: String {
        "\(displayPrefix)\(targetText)\(suffix)"
    }

    private func startCountUp() {
        if reduceMotion {
            progress = 1
        } else {
            var transaction = SwiftUI.Transaction()
            transaction.disablesAnimations = true
            withTransaction(transaction) {
                progress = 0
            }

            DispatchQueue.main.async {
                withAnimation(.easeOut(duration: 1.08)) {
                    progress = 1
                }
            }
        }
    }
}

private struct CountUpTextModifier: @preconcurrency AnimatableModifier {
    var progress: Double
    let targetText: String
    let prefix: String
    let suffix: String

    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func body(content: Content) -> some View {
        Text("\(prefix)\(animatedText)\(suffix)")
    }

    private var animatedText: String {
        targetText.map { character in
            guard let targetDigit = character.wholeNumberValue else {
                return String(character)
            }

            let currentDigit = Int((Double(targetDigit) * progress).rounded())
            return String(min(currentDigit, targetDigit))
        }
        .joined()
    }
}

private struct CountUpEnabledKey: EnvironmentKey {
    static let defaultValue = true
}

private extension EnvironmentValues {
    var countUpEnabled: Bool {
        get { self[CountUpEnabledKey.self] }
        set { self[CountUpEnabledKey.self] = newValue }
    }
}

private struct SkeletonBlock: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isHighlighted = false

    var width: CGFloat?
    var height: CGFloat
    var cornerRadius: CGFloat
    var opacity: Double = 1

    var body: some View {
        RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
            .fill(
                LinearGradient(
                    colors: [
                        AifiTheme.Color.skeleton,
                        AifiTheme.Color.skeletonHighlight.opacity(isHighlighted ? 1 : 0.42),
                        AifiTheme.Color.skeleton
                    ],
                    startPoint: .leading,
                    endPoint: .trailing
                )
            )
            .opacity(opacity)
            .frame(width: width, height: height)
            .frame(maxWidth: width == nil ? .infinity : nil)
            .onAppear {
                guard !reduceMotion else { return }
                withAnimation(.easeInOut(duration: 1.15).repeatForever(autoreverses: true)) {
                    isHighlighted = true
                }
            }
    }
}

private struct StaggeredEntranceModifier: ViewModifier {
    @State private var isVisible = false

    let index: Int
    let step: Double
    let offset: CGFloat

    func body(content: Content) -> some View {
        content
            .opacity(isVisible ? 1 : 0)
            .offset(y: entranceOffset)
            .onAppear(perform: start)
    }

    private var entranceOffset: CGFloat {
        isVisible ? 0 : offset
    }

    private func start() {
        guard !isVisible else { return }

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.08 + Double(index) * step) {
            withAnimation(.spring(response: 0.64, dampingFraction: 0.9)) {
                isVisible = true
            }
        }
    }
}

private struct WeekCalendarStrip: View {
    let month: Date
    @Binding var selectedDay: Date?
    let dailyChange: (Date) -> Int
    var amountColor: ((Int) -> Color)? = nil
    let onSelect: (Date) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            LazyVGrid(columns: columns, spacing: AifiTheme.Space.xxs) {
                ForEach(days, id: \.self) { day in
                    Button {
                        selectedDay = day
                        onSelect(day)
                    } label: {
                        DayDot(day: day, amount: dailyChange(day), tint: amountColor)
                    }
                    .buttonStyle(CalendarDayButtonStyle())
                }
            }
        }
    }

    private var columns: [GridItem] {
        Array(repeating: GridItem(.flexible(), spacing: 0), count: 7)
    }

    private var days: [Date] {
        let calendar = Calendar.current
        guard
            let range = calendar.range(of: .day, in: .month, for: month),
            let monthStart = calendar.date(from: calendar.dateComponents([.year, .month], from: month))
        else {
            return []
        }

        return range.compactMap { day in
            calendar.date(byAdding: .day, value: day - 1, to: monthStart)
        }
    }

}

private struct DayDot: View {
    let day: Date
    let amount: Int
    var tint: ((Int) -> Color)? = nil

    var body: some View {
        VStack(spacing: AifiTheme.Space.xxs) {
            Text(day, format: .dateTime.day())
                .font(AifiTheme.Font.microStrong)
                .foregroundStyle(dayColor)

            Text(amountText)
                .font(AifiTheme.Font.calendarAmount)
                .foregroundStyle(amountColor)
                .lineLimit(1)
                .minimumScaleFactor(0.42)
                .monospacedDigit()
                .opacity(amount == 0 ? 0 : 1)
        }
        .padding(.horizontal, 1)
        .padding(.vertical, AifiTheme.Space.xxs)
        .frame(maxWidth: .infinity)
        .frame(height: 48)
        .background(
            cellBackground,
            in: RoundedRectangle(cornerRadius: AifiTheme.Radius.tile, style: .continuous)
        )
    }

    private var cellBackground: Color {
        if Calendar.current.isDateInToday(day) { return AifiTheme.Color.purple.opacity(0.10) }
        return Color.clear
    }

    private var dayColor: Color {
        return Calendar.current.isDateInToday(day) ? AifiTheme.Color.text : AifiTheme.Color.muted
    }

    private var amountText: String {
        if amount == 0 { return "0원" }

        let sign = amount > 0 ? "+" : "-"
        let absoluteAmount = abs(amount)
        if absoluteAmount >= 100_000 {
            return "\(sign)\(absoluteAmount / 10_000)만"
        }

        return "\(sign)\(absoluteAmount.wonText)"
    }

    private var amountColor: Color {
        if let tint { return tint(amount) }
        if amount > 0 { return AifiTheme.Color.purple }
        if amount < 0 { return AifiTheme.Color.text }
        return AifiTheme.Color.muted
    }
}

private struct CalendarDayButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.82 : 1)
            .animation(.snappy(duration: 0.14), value: configuration.isPressed)
    }
}

private struct AifiCapsuleButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(AifiTheme.Font.captionStrong)
            .foregroundStyle(AifiTheme.Color.text.opacity(configuration.isPressed ? 0.62 : 1))
            .padding(.horizontal, AifiTheme.Space.md)
            .padding(.vertical, AifiTheme.Space.sm)
            .background(AifiTheme.Color.purple.opacity(0.18), in: Capsule())
    }
}

private struct AifiIconButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 18, weight: .bold))
            .foregroundStyle(AifiTheme.Color.text.opacity(configuration.isPressed ? 0.52 : 1))
            .frame(width: 34, height: 34)
            .contentShape(Circle())
    }
}

private struct AifiAmountChipStyle: ButtonStyle {
    let isSelected: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(AifiTheme.Font.captionStrong)
            .foregroundStyle(AifiTheme.Color.text.opacity(configuration.isPressed ? 0.58 : 1))
            .frame(maxWidth: .infinity)
            .padding(.vertical, AifiTheme.Space.sm)
            .background(chipBackground, in: Capsule())
    }

    private var chipBackground: Color {
        isSelected ? AifiTheme.Color.purple.opacity(0.28) : AifiTheme.Color.panel
    }
}

private struct AifiActionButtonStyle: ButtonStyle {
    enum Kind {
        case filled
        case plain
    }

    let kind: Kind

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(AifiTheme.Font.label)
            .foregroundStyle(AifiTheme.Color.text)
            .frame(maxWidth: .infinity)
            .padding(.vertical, AifiTheme.Space.md)
            .background(background(isPressed: configuration.isPressed), in: Capsule())
    }

    private func background(isPressed: Bool) -> AnyShapeStyle {
        switch kind {
        case .filled:
            return AnyShapeStyle(AifiTheme.Color.purple.opacity(isPressed ? 0.72 : 1))
        case .plain:
            return AnyShapeStyle(AifiTheme.Color.panel.opacity(isPressed ? 0.64 : 1))
        }
    }
}

private struct AifiMiniButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(AifiTheme.Font.captionStrong)
            .foregroundStyle(AifiTheme.Color.muted.opacity(configuration.isPressed ? 0.52 : 0.9))
            .frame(width: 30, height: 32)
            .contentShape(Rectangle())
    }
}

private enum AifiTheme {
    enum Color {
        static let background = SwiftUI.Color(hex: "#101114")
        static let panel = SwiftUI.Color(hex: "#1A1D24")
        static let panelSoft = SwiftUI.Color(hex: "#151820")
        static let stroke = SwiftUI.Color.white.opacity(0.10)
        static let text = SwiftUI.Color(hex: "#F6F7FA")
        static let muted = SwiftUI.Color(hex: "#8C93A3")
        static let purple = SwiftUI.Color(hex: "#7C5CFF")
        static let danger = SwiftUI.Color(hex: "#FF5C7A")
        // 국내 증시 관례: 오르면 빨강, 내리면 파랑
        static let stockUp = SwiftUI.Color(hex: "#FF5C5C")
        static let stockDown = SwiftUI.Color(hex: "#4D8DFF")
        static let skeleton = SwiftUI.Color.white.opacity(0.075)
        static let skeletonHighlight = SwiftUI.Color.white.opacity(0.15)
        static let heroGradient = LinearGradient(
            colors: [
                SwiftUI.Color(hex: "#A18DFF"),
                SwiftUI.Color(hex: "#7C5CFF"),
                SwiftUI.Color(hex: "#4A31C8")
            ],
            startPoint: UnitPoint(x: 0.12, y: 0.04),
            endPoint: UnitPoint(x: 0.92, y: 1.0)
        )
        static let purpleGradient = LinearGradient(
            colors: [SwiftUI.Color(hex: "#7C5CFF"), SwiftUI.Color(hex: "#7C5CFF").opacity(0.46)],
            startPoint: .leading,
            endPoint: .trailing
        )
        static let chartFill = LinearGradient(
            colors: [SwiftUI.Color(hex: "#7C5CFF").opacity(0.34), SwiftUI.Color(hex: "#7C5CFF").opacity(0.02)],
            startPoint: .bottom,
            endPoint: .top
        )
        static let topEdgeFade = LinearGradient(
            colors: [
                background,
                background.opacity(0.96),
                background.opacity(0.56),
                background.opacity(0)
            ],
            startPoint: .top,
            endPoint: .bottom
        )
        static let bottomEdgeFade = LinearGradient(
            colors: [
                background.opacity(0),
                background.opacity(0.52),
                background.opacity(0.96),
                background
            ],
            startPoint: .top,
            endPoint: .bottom
        )
    }

    enum Font {
        private static func wantedSans(_ name: String, size: CGFloat) -> SwiftUI.Font {
            SwiftUI.Font.custom(name, size: size)
        }

        static let logo = wantedSans("Jua-Regular", size: 44)
        static let display = wantedSans("Jua-Regular", size: 56)
        static let sheetAmount = wantedSans("WantedSans-Black", size: 38)
        static let title = wantedSans("WantedSans-Bold", size: 20)
        static let metric = wantedSans("WantedSans-Bold", size: 18)
        static let sheetTitle = wantedSans("WantedSans-Bold", size: 16)
        static let goalTitle = wantedSans("WantedSans-SemiBold", size: 14)
        static let goalValue = wantedSans("WantedSans-SemiBold", size: 14)
        static let goalMeta = wantedSans("WantedSans-Medium", size: 11)
        static let goalRemaining = wantedSans("WantedSans-SemiBold", size: 13)
        static let body = wantedSans("WantedSans-Medium", size: 15)
        static let label = wantedSans("WantedSans-Bold", size: 15)
        static let caption = wantedSans("WantedSans-Medium", size: 13)
        static let captionStrong = wantedSans("WantedSans-Bold", size: 13)
        static let badge = wantedSans("WantedSans-Bold", size: 12)
        static let transactionTitle = wantedSans("WantedSans-Bold", size: 17)
        static let transactionAmount = wantedSans("WantedSans-Bold", size: 17)
        static let transactionMeta = wantedSans("WantedSans-Medium", size: 13)
        static let micro = wantedSans("WantedSans-Medium", size: 11)
        static let microStrong = wantedSans("WantedSans-Bold", size: 11)
        static let calendarAmount = wantedSans("WantedSans-Bold", size: 8)
    }

    /// 간격은 이 값들만 쓴다 (4pt 단위).
    /// 화면 좌우 20 · 섹션 사이 24 · 카드 안쪽 20 · 카드 제목→내용 16 · 카드 안 묶음 사이 16 · 묶음 안 8 · 라벨↔값 4
    enum Space {
        static let xxs: CGFloat = 4
        static let xs: CGFloat = 8
        static let sm: CGFloat = 12
        static let md: CGFloat = 16
        static let lg: CGFloat = 20
        static let xl: CGFloat = 24
        static let xxl: CGFloat = 32

        static let gutter: CGFloat = 20
        static let section: CGFloat = 24
        static let card: CGFloat = 20
    }

    /// 모서리는 세 단계만: 작은 칩 8 · 카드 안의 타일 14 · 카드 24
    enum Radius {
        static let small: CGFloat = 8
        static let tile: CGFloat = 14
        static let card: CGFloat = 24
    }
}

private extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&value)

        let red: UInt64
        let green: UInt64
        let blue: UInt64

        switch cleaned.count {
        case 3:
            red = (value >> 8) * 17
            green = ((value >> 4) & 0xF) * 17
            blue = (value & 0xF) * 17
        default:
            red = value >> 16
            green = (value >> 8) & 0xFF
            blue = value & 0xFF
        }

        self.init(
            red: Double(red) / 255,
            green: Double(green) / 255,
            blue: Double(blue) / 255
        )
    }
}

private extension View {
    func staggeredEntrance(
        index: Int,
        step: Double = 0.12,
        offset: CGFloat = 34
    ) -> some View {
        modifier(StaggeredEntranceModifier(
            index: index,
            step: step,
            offset: offset
        ))
    }
}

private extension Int {
    var wonText: String {
        "\(formatted(.number))원"
    }
}

private extension Date {
    var monthTitle: String {
        formatted(.dateTime.year().month(.wide))
    }

    var shortMonthTitle: String {
        formatted(.dateTime.month(.abbreviated))
    }
}
