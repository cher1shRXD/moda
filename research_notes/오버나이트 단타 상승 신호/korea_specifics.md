# Korea-Specific Factors for a Close-to-Open (Overnight) Strategy: KOSPI200, Korean-Listed ETFs, 급등주

Scope: buy at the KRX 15:30 closing auction (decision at 15:15 KST), sell at the KRX 09:00 opening auction. Researched 2026-11-21. Evidence strength: **strong** = official rule text / peer-reviewed with clear result; **moderate** = peer-reviewed abstract only, or reputable securities-firm/major news with data; **weak** = single blog/news, folklore, or small sample. News items are used only for rule changes and are labeled "(news)".

## 1. Foreign/institutional net buying (외국인·기관 순매수) and next-day returns; are intraday flow estimates usable at 15:15?

### Takeaway
Older Korean studies consistently find that prior-day foreign (and institutional) net buying intensity predicts a **positive close-to-open (overnight) return**, while its effect fades or reverses after the open. This aligns directly with a close-to-open holding window, but the evidence is from 2003–2011 data. Intraday flow figures exist at 15:15 only as broker-aggregated **estimates (잠정/추정)**. Official figures are confirmed in the evening, so treat any 15:15 flow feature as noisy.

### Cited Findings
- Kim & Byun (2011), KOSPI daily data from 2003-01-02 to 2011-04-30. Returns were split into close-to-close, close-to-open and open-to-close. The prior day's (t-1) net purchase intensity of both foreigners and institutions had a **positive effect on the close-to-open return**, in the full period and in both the pre- and post-crisis subperiods. The Korean abstract says the foreign effect disappears once the open forms, and institutional net buying has a negative effect on open-to-close. Note: the English abstract contradicts itself on open-to-close, so cite only the close-to-open result. Strength: moderate (abstract-level). — [KoreaScience, 경영과정보연구 30(4), 2011](https://koreascience.kr/article/JAKO201103750648232.page)
- A 2010 재무관리연구 paper (search-snippet level, not fully verified) found foreign net buying more strongly related to the **overnight** (close-to-open) return than to the daytime return, with higher explanatory power for overnight return variance. Strength: weak–moderate. — [KoreaScience JAKO201033359740350](https://koreascience.kr/article/JAKO201033359740350.pdf)
- A 2004–2010 daily-trade study (search snippet) treats foreigners as informed/momentum traders, with prices tending to keep rising after foreign net buying. Strength: weak (snippet only). — [Hanyang ScholarWorks KCI_FI001728636](https://scholarworks.bwise.kr/hanyang/bitstream/2021.sw.hanyang/163889/1/KCI_FI001728636.pdf)
- Ham, Ryu, Webb & Yu (2023, Finance Research Letters 54) report the following. Korean overnight and daytime returns are **negatively related** overall, but the link is nonlinear: overnight returns relate positively to later daytime returns after good overnight news and negatively after bad news. **Individual investors trade against overnight returns**, while domestic and foreign institutions are **positive-feedback** traders. Strength: moderate–strong (peer-reviewed; sample period not on the abstract page). — [IDEAS/RePEc](https://ideas.repec.org/a/eee/finlet/v54y2023ics1544612323001526.html)
- A Daishin Securities report (2026-04-23), as summarized by search, said top foreign and pension-fund net-buy stocks may show higher later returns. However, following them **after the fact did not clearly improve returns**. Strength: weak–moderate (summary not fully verified). — [Daishin report PDF](https://stock.pstatic.net/stock-research/invest/15/20260423_invest_664266000.pdf)
- **Intraday flow data availability:**
  - Kiwoom HTS screens [1052]/[1053] "장중투자자별매매(잠정)" are updated periodically at set times during the session. Kiwoom describes them as **estimates aggregated from member firms resident at the exchange**, for reference only. Two foreign-flow bases exist: exchange data (on-exchange trades only) and the foreign-ownership-limit system (on- plus off-exchange). — [Kiwoom 1052](https://download.kiwoom.com/hero4_help_new/1052.htm), [Kiwoom 1053](https://download.kiwoom.com/hero4_help_new/1053.htm)
  - Mirae Asset's "외국인/기관 장중매매현황 추정" screen says same-day numbers are estimates, replaced by official exchange data at about **18:00**. — [Mirae Asset 0266](https://securities.miraeasset.com/kairos/0266.htm)
  - Strength: strong for "estimates only, finalized in the evening." No official KRX publication schedule for intraday 잠정치 was found.

### Inferences
- The key Korean finding (lagged foreign net buying leads to a positive next open) is about flow measured on day t-1 and the return from close t-1 to open t. That is exactly a close-to-open trade, which makes flow a natural candidate feature. However:
  - (a) the evidence is 15+ years old, and the market has since changed: Nextrade, ETF growth, and retail leverage;
  - (b) at 15:15 only partial-day estimates are available, missing the closing auction and the full day;
  - (c) the Daishin note warns that naive following doesn't reliably add returns.
- Ham et al. imply that a stock's late-day move driven by institutional positive feedback may carry overnight, while moves driven by retail contrarian trading do not.
- Practical approach: use the 15:15 foreign+institutional estimated net buy as a **secondary, sign-only filter** (e.g., require ≥ 0 for long candidates), not as a primary ranking variable.

### Gaps
- No post-2015 (±30% limit era) or post-Nextrade Korean study on flow and overnight returns was found.
- No official KRX timetable for intraday investor-flow 잠정치. Brokers (Kiwoom, Mirae) refresh at set times, but the exact times were not found.
- No study measuring how much 15:15 estimates differ from final daily figures.

## 2. US-to-Korea spillover; Korean-listed US-index ETFs at the open (NAV/iNAV, LP quoting)

### Takeaway
Overnight US information is priced mostly at or very near the Korean open. That makes the KOSPI's close-to-open gap largely a bet on the next US session plus Nasdaq futures and USD/KRW, which are unknowable at 15:15. US-Korea co-movement varies a lot over time: it was low or negative in H2 2024 and strong in 2025–26 because of the semiconductor/AI weighting. ETF LPs are **exempt from quoting** during 08:30–09:00, 09:00–09:05 and 15:20–15:30. So both the entry (closing auction) and exit (opening auction) prices of ETFs can deviate sharply from NAV, especially for thin and single-stock leveraged ETFs.

### Cited Findings
- A 2010 Korean KOSPI200 study found an information spillover from the overnight US market to the Korean market, and significant open-to-close **price reversals** in KOSPI200 futures. Strength: moderate. — [KoreaScience JAKO201006755715664](https://koreascience.kr/article/JAKO201006755715664.page)
- Older Korean work (a 2002 study cited in later literature) found that S&P 500 information affected only the **first ~10 minutes** of Korean trading and not afterward. Strength: weak (old, second-hand). — [KoreaScience JAKO201033359740350](https://koreascience.kr/article/JAKO201033359740350.pdf)
- A Durham working paper on East Asian markets found Korean overnight returns **negatively correlated** with the following intraday return. It attributes this overreaction-reversal to contrarian individual investors and tests a KOSPI200-futures strategy on it. Strength: moderate. — [Durham repository](https://durham-repository.worktribe.com/OutputFile/1402814)
- KRX-compiled correlations (news): KOSPI vs S&P 500 was **−0.266 in H2 2024** (lowest since H2 2021 at −0.646), versus **0.867 in H1 2024** (Nasdaq 0.795). The measurement method was not specified. Strength: moderate for the fact; method unclear. — [Segye 2024-11-17](https://www.segye.com/newsView/20241117508615)
- (news, 2025-11) KOSPI–Nasdaq co-movement hit its highest in 1 year 3 months, with semiconductors' larger KOSPI weight making Korea more sensitive to overnight US big tech. — [Herald 2025-11-25](https://www.heraldk.com/article/2025112516395146930)
- (news, 2026-07) Bloomberg: the 60-day KOSPI–Nasdaq100 correlation was 0.46, near a 2-year high and about 3x its 5-year average of 0.16. The same coverage reported a one-day KOSPI drop of about 9% on AI-demand fears, and Korea is described as a pre-US-open AI sentiment gauge. — [Newsis 2026-07-29](https://mobile.newsis.com/view/NISX20260729_0003728347); [Newsis 2026-07-28](https://www.newsis.com/view/NISX20260728_0003726523)
- **ETF LP quoting exemptions:** LPs have **no quoting obligation** during the call-auction periods and the first 5 minutes after the open. — [Samsung Asset Management ETF guide](https://www.samsungfund.com/etf/insight/guide/view04.do)
  - Specific windows (news, 2026-06-09): **08:30–09:00, 09:00–09:05, 15:20–15:30**. Strength: strong (issuer guide plus consistent news). — [MT 2026-06-09](https://www.mt.co.kr/stock/2026/06/09/2026060915455245306)
- **Single-stock leveraged ETF incidents (news, 2026):**
  - Korea's first single-stock leveraged ETFs listed **2026-05-27**.
  - On 2026-06-08, the ACE SK하이닉스단일종목레버리지 ETF **rose 49.7% while SK Hynix fell 7.68%**, with a deviation of up to 90.18%. Large market buy orders hit the closing auction during the LP exemption. The next day, 2026-06-09, Hynix rose 15.91% but the ETF **fell 27.03%** as the distortion unwound.
  - Similar smaller cases: PLUS 삼성전자단일종목레버리지 on 2026-05-29, and KODEX 반도체레버리지 on its listing day.
  - Source: [MT 2026-06-09](https://www.mt.co.kr/stock/2026/06/09/2026060915455245306)
- (news, 2026-06/07) An ETF quoted a deviation of 86% during an LP quote gap. Regulators are considering tighter LP management, such as more weight on deviation in quarterly LP evaluations. — [Newsis 2026-06-09](https://www.newsis.com/view/NISX20260609_0003661923); [Newsis 2026-07-05](https://www.newsis.com/view/NISX20260705_0003696284)

### Inferences
- For a close-to-open strategy on Korean-listed **US-index ETFs**, the next-morning price is set mainly by the US session that runs after the Korean close (~23:30–06:00 KST). The trade is then essentially an unconditional long on the next US session plus FX, minus the auction deviation cost on both legs. A 15:15 Korean signal has little information about that. Evidence of edge: none found.
- Because LPs need not quote at 15:20–15:30 or 08:30–09:05, **entering an ETF at the closing auction and exiting at the opening auction exposes both legs to the worst-liquidity windows**. For ETFs, prefer limit orders near iNAV, or shift the exit to ≥ 09:05, when LP obligations resume. If the paper-trading agent must use the 09:00 open, model a deviation penalty: larger for leveraged, sector and single-stock ETFs, smaller for KOSPI200 ETFs. KRX also classifies KOSPI200/inverse ETFs with the tighter VI bands (see section 4).
- Because US-Korea correlation regimes shift (−0.27 to 0.87 within one year), any rule using a US proxy should be regime-aware: rolling 60-day correlation.

### Gaps
- No recent (post-2020) regression quantifying the share of KOSPI open-gap variance explained by the prior S&P 500/Nasdaq/SOX/Nasdaq-futures/USD-KRW moves was found.
- No KRX statistics on opening-auction price vs iNAV deviations for US-index ETFs.
- No verified source on whether the deviation rules (괴리율 1%/2% LP obligation thresholds) changed in 2026.

## 3. Nextrade (NXT, launched 2025-03-04): sessions, eligibility, effect on KRX open/close and the overnight gap

### Takeaway
NXT runs a pre-market from 08:00 to 08:50 and an after-market from 15:30/15:40 to 20:00 for a limited set of large stocks (~600–800). It pauses during the KRX opening and closing auctions, so the **KRX 09:00 opening and 15:30 closing auction prices remain the official reference prices**. Since 2026-09-14, KRX itself runs a continuous after-market from 16:00 to 20:00 for all stocks except ETFs/ETNs and market-warning names. Price discovery for news arriving after 15:30 now partly happens in the evening, and NXT pre-market prices are an early (noisy, sometimes manipulated) read on the KRX open.

### Cited Findings
- **NXT session table (Shinhan Securities guide):**
  - Pre-market 08:00–08:50: continuous trading; limit, best-favorable and best-priority limit orders.
  - Main session 09:00:30–15:20.
  - After-market 15:30–20:00: single-price auction 15:30–15:40, continuous 15:40–20:00.
  - NXT pauses (cancel-only) during the KRX opening and closing auctions.
  - Strength: strong (broker official guide). — [Shinhan NXT guide v2](https://open.shinhansec.com/mobilealpha/html/CS/NXTPolicyGuide_v2.html)
- **Effect on the KRX opening auction:** the indicative-price display was shortened to **08:50–09:00 (10 minutes)** from 08:40–09:00. NXT-eligible stocks were excluded from KRX's old after-hours single-price session. — same source
- **Price limits:** ±30% of the previous day's close, the same on both venues.
  - Dynamic VI: KRX switches to a 2-minute call auction; NXT halts for 2 minutes.
  - Static VI applies on KRX only.
  - Circuit breakers: KRX halts 20 minutes at −8% and −15% and closes the market at −20%; NXT halts 30 minutes.
  - Source: [Shinhan NXT guide v2](https://open.shinhansec.com/mobilealpha/html/CS/NXTPolicyGuide_v2.html)
- **SOR routing:**
  - 08:00–08:50: NXT only; orders in non-eligible stocks are rejected.
  - 08:50–09:00:30: KRX.
  - 09:00:30–15:20: better of the two venues.
  - 15:20–15:30: KRX.
  - 15:30–20:00: NXT only.
  - Fees: NXT maker 0.0013% / taker 0.0018% vs KRX 0.0023%.
  - Source: [Shinhan NXT guide v2](https://open.shinhansec.com/mobilealpha/html/CS/NXTPolicyGuide_v2.html)
- **Eligibility:**
  - Selection is based on KOSPI/KOSDAQ major index membership, market cap and trading value, up to ~800 stocks. — [Shinhan guide](https://open.shinhansec.com/mobilealpha/html/CS/NXTPolicyGuide_v2.html)
  - (news, 2026-02) The list was cut from 700 to 650 to respect the "15% rule": NXT's 6-month average volume must stay ≤ 15% of KRX's. — [SBS Biz](https://biz.sbs.co.kr/amp/article/20000290867)
  - (news, 2026-09) About 600 stocks. — [MT 2026-09-13](https://www.mt.co.kr/stock/2026/09/13/2026091115014844655)
  - The exact current count conflicts across sources.
  - No source shows ETFs as NXT-eligible.
- **KRX after-market (news, rule change):**
  - Launched **2026-09-14**, running **16:00–20:00** with continuous trading. It replaces the 10-minute single-price auctions of the old 16:00–18:00 session.
  - Covers about 2,800 KOSPI/KOSDAQ stocks; excludes market-warning (투자경고 etc.) and 정리매매 stocks; **ETFs/ETNs are excluded** for now.
  - Limit, best-limit and best-favorable orders only, no market orders.
  - ±30% of the daily reference price; VI and short-selling rules apply; sidecar applies only to the regular session.
  - **The after-market close is not an official closing price.** Settlement is T+2.
  - The NXT after-market moved its start to 15:40. NXT after-market volume fell 42.3% on KRX's first day.
  - Source: [MT 2026-09-13](https://www.mt.co.kr/stock/2026/09/13/2026091115014844655); [Asiae EN 2026-09-15](https://view.asiae.co.kr/en/article/2026091518034132669)
- (news) VI fired massively on the KRX after-market's first day. Reported counts differ: 1,637 vs 2,037. — [Asiae EN](https://view.asiae.co.kr/en/article/2026091518034132669)
- (news) In the NXT pre-market, SK Hynix has twice opened limit-up, and Doosan Enerbility, Kia and Hanwha Aerospace hit limit-down at the pre-market open. **Manipulation with orders of about 1 share in thin liquidity** has been flagged. Strength: moderate (news). — [Shinhan Group insight](https://shinhangroup.com/kr/archive/insight/extend/detail/32955)

### Inferences
- Exit leg: the KRX 09:00 opening auction collects orders from 08:30. For NXT-eligible stocks, evening and pre-market trading lets part of the overnight move happen before 09:00, but the KRX open stays the reference. For a paper-trading agent, the "official open" should be the KRX opening auction print, not the NXT 08:00 price.
- Entry leg: a stock bought at the 15:30 KRX close can be marked (or sold) in the evening after-market. Optional rule: use the KRX/NXT after-market as a **stop or early-exit** venue on bad after-close news. Liquidity is thin and VI frequent, though.
- NXT pre-market prices at 08:00–08:50 are a **free signal for exit-order pricing** (e.g., setting a limit for the 09:00 auction). But 1-share manipulation means a volume-weighted or trimmed reading is needed.
- ETF strategies are unaffected by the after-markets (ETFs are not eligible). Their only overnight price formation is the KRX opening auction.

### Gaps
- No empirical study (KRX, 자본시장연구원 or academic) found yet on how NXT changed overnight gap size, opening-auction volume or price efficiency. The search returned only rule descriptions and anecdotes.
- The current (Nov 2026) NXT eligible-stock count is unclear (sources say 600, 650, 700 and ≤800).
- Whether the closing auction's share of daily volume changed after NXT was not found.

## 4. KRX opening (08:30–09:00) and closing (15:20–15:30) call auctions; random end; VI; ±30% limits

### Takeaway
Both the 15:30 close and the 09:00 open are single-price call auctions:
- Opening auction: orders accepted 08:30–09:00; indicative price shown from 08:50 since March 2025.
- Closing auction: 15:20–15:30, with a random end of up to 30 seconds.
- Static VI (±10% from the last single-price reference) and dynamic VI apply. The dynamic VI band is **tighter in the closing auction** (KOSPI200 ±2%, others ±4%).
- The daily limit is ±30% of the base price (since 2015-06-15).

Decision at 15:15 means the order must be sent before 15:20 or during the closing auction itself.

### Cited Findings
- Call auctions run at 08:30–09:00 (pre-open) and 15:20–15:30 (pre-close). The pre-close auction ends at a **random time within up to 30 seconds** (random end). Strength: moderate (broker/educational source; consistent with KRX practice). — [bullstory explainer](https://bullstory.io/blog/동시호가-뜻-시간-총정리-장-시작마감-각각-다르다); [KB Think VI guide](https://kbthink.com/stock/vi.html)
- **KRX official (Global KRX VI page):**
  - Static VI applies in both the opening and closing auctions; dynamic VI applies in the closing auction. A VI triggers a **2-minute call auction**, and a VI during an auction extends it.
  - Dynamic VI thresholds:

    | Instrument | Continuous trading | Closing auction |
    |---|---|---|
    | KOSPI200 constituents | 3% | 2% |
    | General KOSPI/KOSDAQ stocks | 6% | 4% |
    | ETF/ETN on KOSPI200/100/50, KRX100, inverse, bond | 3% | 2% |
    | ETF/ETN leveraged, sector, foreign-index, commodity | 6% | 4% |

  - Static VI is 10% for KOSPI200 constituents and KOSPI200-type ETFs (the table extract was ambiguous for other classes).
  - On the last trading day of equity derivatives (expiry), underlying stocks get a **1% dynamic VI** in the closing auction.
  - No daily limit on the number of VIs.
  - Strength: strong. — [Global KRX VI rules](https://global.krx.co.kr/contents/GLB/06/0602/0602010204/GLB0602010204T9.jsp)
- Static VI reference: the base price before the open is set, and the last single-price auction price after it. Static VI is commonly described as ±10% vs the previous close. Sources differ slightly. — [Daol Securities guide](https://www.daolsecurities.com/customer/guide/stockRelieve.jsp)
- Price limits widened from **±15% to ±30% on 2015-06-15** (KOSPI and KOSDAQ). Goals: reduce manipulation and the "magnet effect" near limits. Strength: strong (widely documented). — [Hankyung/economist.co.kr 2015](https://economist.co.kr/article/view/ecn201505240025); [Maeil 2015-06-12](https://www.imaeil.com/page/view/2015061205470792255)
- Academic: a Hanyang repository study compares KOSPI volatility under the 15% and 30% regimes, and a 2022 EGARCH study examines the widening effect on volatility. Next-day return findings were not available from the abstracts. — [Hanyang repository](https://repository.hanyang.ac.kr/handle/20.500.11754/168542); [Kyobo Scholar](https://scholar.kyobobook.co.kr/article/detail/4010036976637)
- A KAIST master's thesis (2021) used 809 KOSPI stocks, 2011–2020. It found **no first-30-minute momentum** and a **reversal in the last 30 minutes** before the close. Strength: moderate (thesis). — [KAIST KOASAS](https://koasas.kaist.ac.kr/handle/10203/294938)

### Inferences
- The tighter closing-auction dynamic VI (±2%/±4%) means a large closing-auction order in a thin stock can trigger a VI, extend the auction and move the fill. For paper trading, use the official close as the fill, but cap position size relative to typical closing-auction volume.
- A late-day reversal (KAIST) suggests the 15:15 price may differ systematically from the 15:30 close. The 15:15 "intraday change %" feature is measured about 15 minutes before the fill, so the fill-price gap must be in the backtest.
- Expiry days (see section 7) have a 1% closing-auction VI for derivative underlyings, which produces noisier closes.

### Gaps
- No KRX source found on the exact opening-auction order acceptance window post-NXT (assumed 08:30–09:00; SOR routes to KRX from 08:50) or on whether a random end applies to the opening auction too.
- No Korean study on closing-auction imbalance and next-open returns.

## 5. Surge stocks (상한가 / large up days, 테마주, KOSDAQ retail, 투자경고/위험)

### Takeaway
No rigorous Korean study quantifying "next-day open return after 상한가" in the ±30% era was found. Most of what traders believe here is **community folklore**. Market-warning designations come after surges and are followed by weak 20-day performance (descriptive only). Recent limit-up KOSDAQ stocks are often loss-making theme names.

### Cited Findings
- (Folklore/column, 2003, ±15% era) Operators push a stock to limit-up, then use fake (허수) orders the next morning to make it open limit-up and dump shares. The column advises avoiding stocks that open limit-up after a limit-up day. **No statistics.** Strength: weak/folklore. — [Kyunghyang 2003](https://www.khan.co.kr/article/200304091853051)
- (news, 2026-08) Of 11 KOSDAQ stocks that hit limit-up on one day, **8 had Q1 operating losses**, and some had disclosures warning of possible 관리종목 designation. The surges were attributed to themes and short-term money rather than earnings. Strength: weak–moderate (single-day anecdote). — [Herald 2026-08-11](https://www.heraldk.com/article/2026081102401407533)
- (news, 2026-09, Economist Korea data analysis) From 2022 through Aug 2026, there were **1,548 투자경고/투자위험 designations**. **68% (1,050) were lower 20 trading days later.** The **119 투자위험 stocks fell 15.6% on average** over 20 days. This is descriptive, with no causal or abnormal-return adjustment. Retail investors often absorbed foreign/institutional selling. Strength: moderate. — [Economist Korea 2026-09-20](https://economist.co.kr/article/view/ecn202609200002)
- **Rule changes (news):**
  - In 2026-04, KRX removed the 100% cash margin requirement for 투자경고/위험 stocks. — [Economist Korea](https://economist.co.kr/article/view/ecn202609200002)
  - In 2025-12, SK Hynix (≈₩420tn market cap) was designated 투자경고. KRX said it would review moving the criteria to **excess return vs the index** and excluding top market-cap stocks. — [Newsis 2025-12-12](https://www.newsis.com/view/NISX20251212_0003438848); [SBS Biz](https://biz.sbs.co.kr/amp/article/20000278243)
- **Academic (related designation):**
  - KOSDAQ 투자주의 환기종목 designations show **negative CAR** at disclosure, with significant differences persisting 4–10 days. — [Chung & Lee 2013, CAU ScholarWorks](https://scholarworks.bwise.kr/cau/handle/2019.sw.cau/19336?mode=full)
  - A 2023 study (2011-04 to 2022-11) finds investor sentiment contracts sharply after designation. — [Kyobo Scholar](https://scholar.kyobobook.co.kr/article/detail/4010037099937)
  - Strength: moderate.
- **Overnight × volatility:**
  - Korean stocks with both **high overnight returns and high idiosyncratic volatility show strong negative future returns** (2023). — [KoreaScience JAKO202332543309190](https://koreascience.kr/article/JAKO202332543309190.pdf)
  - Another study finds high overnight returns are followed by **higher returns over 2–3 days but lower returns long-term**. — [MDPI Sustainability 11(13) 3718](https://www.mdpi.com/2071-1050/11/13/3718)
  - Strength: moderate (abstract/summary level).
- **Market-warning stages:** stocks under market management (e.g., 투자경고) are excluded from the KRX after-market. — [MT 2026-09-13](https://www.mt.co.kr/stock/2026/09/13/2026091115014844655)
- The KRX VI page lists "short-term overheated issues" (단기과열종목) and stocks scheduled for delisting as VI exemptions. Short-term overheated designation switches trading to single-price auctions. — [Global KRX](https://global.krx.co.kr/contents/GLB/06/0602/0602010204/GLB0602010204T9.jsp)

### Inferences
- **Folklore to treat skeptically:** "상한가 다음날 시초가 갭상승," "점상 다음날 시가 매도," and "테마 2등주." No verified Korean statistics support or refute them in the ±30% era, so they must be validated in the agent's own backtest before use.
- A surge stock bought at a limit-up close faces a structural issue. At the limit, the closing auction is one-sided (buy queue). Fills are rationed, and paper fills at the close are **optimistic**. Model a partial or no fill when the close equals the upper limit.
- Momentum over 2–3 days after high overnight returns and reversal for high-volatility names suggest **excluding the most volatile, warning-designated names**. Any surge-stock rule should favor KOSPI/large-cap surges with strong trading value over small KOSDAQ theme names.
- Given the 15.6% average 20-day decline for 투자위험 and the 68% decline rate after warnings, a hard filter is warranted: exclude 투자주의/경고/위험, 단기과열 and 관리종목 at decision time.

### Gaps
- No peer-reviewed post-2015 Korean study on the next-day open after 상한가 or after a +X% day.
- No data on the frequency of 상한가 continuation (연상) vs gap-down in the ±30% era.
- No found evidence on how NXT/KRX after-market trading changes surge-stock overnight gaps.

## 6. Costs and rules as of 2025–2026

### Takeaway
Selling stocks in 2026 costs **0.20% tax on both KOSPI and KOSDAQ** (KOSPI: 0.05% securities transaction tax + 0.15% 농특세; KOSDAQ: 0.20% STT). This was raised from 2025 levels after the planned cuts were reversed. ETF sells are exempt from STT. With commissions and spread/auction slippage, the round-trip hurdle for stocks is roughly 0.25%+ per trade, versus about 0.02–0.1% + spread for ETFs. Leveraged ETPs require a cash deposit plus mandatory KOFIA online education, and the 2026 rules are tighter.

### Cited Findings
- **2026 STT, applying to sells executed on or after 2026-01-01:**
  - KOSPI: 0.05% STT + 0.15% 농특세 = **0.20%**, up from 0.15% (농특세 only) in 2025.
  - KOSDAQ and K-OTC: a single **0.20%** rate.
  - The government's earlier plan to abolish the KOSPI STT and cut KOSDAQ to 0.15% in 2026 was withdrawn.
  - The tax revenue effect over 2026–2030 is estimated at ₩11.5tn by MOEF and ₩12.8tn by NABO.
  - Strength: strong (multiple news + official estimates). — [Economist Korea 2025-12-22](https://economist.co.kr/article/view/ecn202512220061); [The Fact](https://news.tf.co.kr/read/economy/2278747.htm); [Tax Times](https://www.taxtimes.co.kr/news/article.html?no=272624)
- One blog headline claims "2026 KOSPI 0.05%, KOSDAQ 0.20%." This omits the 0.15% 농특세 on KOSPI and is misleading. — [studygov blog](https://studygov.kr/blog/0337-2026-stock-transaction-tax/)
- **ETF taxation:**
  - ETFs (legally beneficiary certificates) are **exempt from STT**. — [KB Asset Management tax guide](https://kbam.co.kr/insights/guide/etf-tax-guide-domestic-vs-other-types); [KB Think ETF tax](https://kbthink.com/etf/etf-tax.html)
  - Domestic-equity ETFs: capital gains are tax-free; distributions are taxed at 15.4%.
  - Other ETFs (US-index, overseas, bond, commodity, **leveraged/inverse** per some sources): gains are taxed at **15.4% as dividend income**, on the lesser of the realized gain and the increase in the tax-base price (과표기준가).
  - Strength: moderate–strong. Note: the classification of domestic leveraged/inverse KOSPI200 ETFs is commonly "domestic equity" (gains tax-free) in issuer guides. One summary lumped "leveraged" into the taxable group. Verify per product.
- **ISA:**
  - General ISA: tax-free up to ₩2m net income (₩4m for 서민형); the excess is taxed at 9.9% separately. Korean-listed overseas-index ETFs are allowed in the existing ISA.
  - The new 2026 "생산적금융 ISA" reportedly **cannot hold domestic-listed foreign-index ETFs**.
  - Strength: moderate (news/columns). — [Asiae 2026-08-19](https://view.asiae.co.kr/article/2026081915244676925); [Daum/금쏭달쏭 2026-08-06](https://v.daum.net/v/20260806085510391)
- **Leveraged ETP access rules (FSC/KOFIA; news):**
  - Domestic leveraged ETF/ETN: **₩10m basic deposit + KOFIA online education** (since 2020). — [Bizwatch 2025-04-10](https://news.bizwatch.co.kr/article/market/2025/04/10/0019); [Mirae Asset 2020](https://securities.miraeasset.com/public/mw/blog/html/20200916195431.html)
  - **2026-05-22:** the ₩10m deposit was extended to **overseas-listed** leveraged ETF/ETNs. — [Herald 2026-05-19](https://www.heraldk.com/article/2026051918101764619); [Herald 2026-05-20](https://www.heraldk.com/article/2026052005390064971)
  - **2026-07-31 (moved forward):** the deposit for **single-stock leveraged** products (domestic and overseas) rose to **₩30m, cash only** (no substitute securities), with +1 hour of advanced education on top of the 2 hours. New listings were temporarily paused. — [MTN 2026-07-16](https://news.mtn.co.kr/news-detail/2026071616232262750); [MTN 2026-07-24](https://news.mtn.co.kr/news-detail/2026072408143493525)
  - Education for domestic and overseas leverage/derivatives was integrated from 12-15 (year per 2025-11 report). — [Bizwatch 2025-11-17](https://news.bizwatch.co.kr/article/market/2025/11/17/0025)
  - Strength: moderate (news on regulator decisions; FSC press release list at [fsc.go.kr](https://www.fsc.go.kr/po010103/87403?srchKey=sj)).
- **Exchange fees:** KRX trading fee 0.0023%; NXT maker 0.0013% / taker 0.0018%. — [Shinhan NXT guide](https://open.shinhansec.com/mobilealpha/html/CS/NXTPolicyGuide_v2.html)
- (news) Securities transaction tax receipts were up 4.5x in H1 2026 on a hot market. — [Newsis 2026-07-31](https://www.newsis.com/view/NISX20260731_0003731197)

### Inferences
- For individual stocks, a 0.20% sell tax plus about 0.015% ×2 commission (assumed; see Gaps) plus auction slippage means a stock overnight trade needs an **expected gross close-to-open return of about +0.3%** to break even. Many published "overnight premium" effects are smaller than this, so stock rules should be highly selective.
- ETFs avoid the 0.20% tax. That makes **KOSPI200 / sector / leveraged ETFs the cheapest overnight vehicle** in Korea. However, auction-period LP exemptions (section 2) can cost more than the tax in thin products.
- Leveraged ETF access requires real-account prerequisites. A paper-trading agent should flag leveraged/inverse instruments and note that live replication needs a ₩10m deposit plus education, or ₩30m cash for single-stock leveraged products.

### Gaps
- No authoritative 2026 figure for typical online brokerage commissions was found. The commonly cited ~0.015% (MTS standard) and promotional "~0.0036% incl. 유관기관 fees" are unverified here.
- The exact 2026 tax classification of domestic leveraged/inverse KOSPI200 ETFs should be confirmed with the NTS or issuers.
- Whether the ₩30m single-stock leveraged deposit is still in force in Nov 2026 was not confirmed.

## 7. Calendar effects (선물옵션 동시만기일, KOSPI200 정기변경, 배당락, MSCI)

### Takeaway
KOSPI200 constituents change semi-annually (June and December), effective after the futures/options expiry (second Thursday of the quarter-end month). Expiry-day closing auctions face program-trading imbalances and a 1% closing-auction VI. Broker studies show index-inclusion inflow effects and a small pre-rebalance reversal. December dividend-ex effects and MSCI rebalancing evidence were not found in this pass.

### Cited Findings
- KRX rebalances KOSPI200 in **June and December**. Changes are announced about a month ahead and applied the day after the futures/options simultaneous expiry. One source says applied "on" the expiry and another "the day after"; the "day after" phrasing is more common.
  - (news, 2025-11-18) Seven new constituents for Dec 2025, including Hanwha Engine and LG CNS. — [MT 2025-11-18](https://www.mt.co.kr/article/2025111816232470990)
  - (news, 2026-11-18) Hyosung and Daeduck Electronics are being added, **effective 2026-12-11**. — [MTN 2026-11-18](https://news.mtn.co.kr/article/2026111816262536506); [Asiae 2025-04-30](https://view.asiae.co.kr/article/2025043015484870797)
- Mirae Asset analysis of the 2025 rebalance: names with **inflow intensity ≥1% averaged +53%**, versus +25% for all inclusions, over its measurement window. Strength: moderate (broker research, specific window). — [Mirae Asset PDF](https://securities.miraeasset.com/bbs/download/2144177.pdf?attachmentId=2144177)
- Shinhan analysis: included (excluded) names tend to **dip (rebound) slightly just before the rebalance date**, linked to short interest. Excluded stocks historically beat the index a month later: +14.6% vs +3.7% in a 2021 example. Strength: weak–moderate. — [Ajunews 2021-06-10](https://www.ajunews.com/view/20210610141725095)
- Index inclusion also allows short selling. One estimate puts KOSPI200-tracking money at about ₩40tn. — [Economist Korea 2022](https://economist.co.kr/article/view/ecn202205090077)
- **Expiry days:** underlying stocks of equity derivatives get a **1% dynamic VI in the closing auction** on the last trading day. — [Global KRX](https://global.krx.co.kr/contents/GLB/06/0602/0602010204/GLB0602010204T9.jsp)

### Inferences
- On expiry and rebalance days, the 15:30 close is distorted by index and program flows, and the next open often partially reverses them. The agent should **skip or down-weight new overnight entries on 동시만기일 and the rebalance effective day**, unless explicitly trading the inclusion effect.
- Late-December 배당락: historically, Korean firms with a Dec-31 record date go ex-dividend on the last trading day minus 1. A close-to-open position held over that date will show a mechanical gap-down roughly equal to the dividend. However, the 2023+ dividend-procedure reform lets many firms set record dates after the dividend decision, which reduces December clustering. This is **unverified in this pass**.

### Gaps
- No source fetched on the 2023–2025 배당절차 개선 adoption rate or late-December ex-dividend gap size.
- No Korean data on MSCI quarterly/semi-annual rebalancing effects on the KRX close (MSCI rebalances at the end of Feb/May/Aug/Nov; closing-auction volume spikes are commonly reported but not verified here).
- No study on overnight returns around 동시만기일.

## 8. Candidate rules using 15:15 KST decision-time features (exit at next KRX 09:00 official open)

These are **hypotheses to backtest**, derived from the evidence above, not validated strategies. Features available at 15:15: intraday change % (vs prior close), position in the day's high-low range `pos = (P − L)/(H − L)`, volume ratio vs 20-day average (projected to full day or raw), 5-day return, trading value (₩), leveraged/inverse flag.

### Takeaway
The Korean evidence favors:
- (a) large, liquid names with institutional/foreign positive-feedback buying, holding near the day's high;
- (b) avoiding extreme small-cap surges, warning-designated names and limit-up closes;
- (c) ETFs for cost reasons, with care around LP-exempt auction windows;
- (d) skipping expiry/rebalance days.

### Cited Findings
- Basis for each rule element:
  - Foreign/institutional flow and the next-open link: [Kim & Byun 2011](https://koreascience.kr/article/JAKO201103750648232.page)
  - Institutional positive feedback vs retail contrarian trading: [Ham et al. 2023](https://ideas.repec.org/a/eee/finlet/v54y2023ics1544612323001526.html)
  - High overnight × high idiosyncratic volatility leads to negative future returns: [KoreaScience 2023](https://koreascience.kr/article/JAKO202332543309190.pdf)
  - Warning designations precede declines: [Economist Korea](https://economist.co.kr/article/view/ecn202609200002)
  - 0.20% sell tax: [Economist Korea](https://economist.co.kr/article/view/ecn202512220061)
  - LP exemption windows: [MT](https://www.mt.co.kr/stock/2026/06/09/2026060915455245306)
  - Expiry VI: [KRX](https://global.krx.co.kr/contents/GLB/06/0602/0602010204/GLB0602010204T9.jsp)
  - Last-30-minute reversal: [KAIST](https://koasas.kaist.ac.kr/handle/10203/294938)

### Inferences
Candidate rules (R = rule; all exits at the next KRX 09:00 opening-auction print):

**Universe and hard filters (apply to all rules)**
- Exclude 투자주의/경고/위험, 단기과열, 관리종목, and stocks with a trading halt or VI active at 15:15.
- Exclude stocks at or within 1 tick of the upper limit, where fills are unrealistic.
- Exclude on 동시만기일 (second Thursday of Mar/Jun/Sep/Dec) and KOSPI200 rebalance effective days.
- Exclude MSCI rebalance days (end of Feb/May/Aug/Nov).
- Stocks: require trading value ≥ ₩30bn at 15:15 (KOSPI200 names) or ≥ ₩50bn (KOSDAQ), to limit closing-auction impact.
- Stocks must clear about 0.3% cost. ETFs must clear about 0.05% plus a deviation penalty.

**R1 — Large-cap "strong close" (KOSPI200 stocks)**
- Entry: intraday change between +1.5% and +6%, `pos` ≥ 0.80, volume ratio ≥ 1.5×, 5-day return between 0% and +15% (not overextended).
- Optional filter: 15:15 estimated foreign+institutional net buy ≥ 0.
- Rationale: institutional positive feedback, and the lagged-flow link to a positive close-to-open return.

**R2 — Surge-stock continuation, restricted (KOSPI/KOSDAQ 급등주)**
- Entry: intraday change between +10% and +20% (not limit-up), `pos` ≥ 0.85, volume ratio ≥ 3×, trading value ≥ ₩50bn, 5-day return ≤ +40% (avoid pre-warning territory).
- Size small.
- Rationale: 2–3 day overnight momentum. Folklore of a 상한가 next-day gap is not used because it is unverified.
- Skip if the stock is KOSDAQ with high idiosyncratic volatility and 5-day return > +40%.

**R3 — Anti-rule / short-list (do NOT buy)**
- Intraday change ≥ +15% with `pos` ≤ 0.6, i.e., a fading surge that closes off the highs. This is consistent with the high-volatility reversal finding and retail contrarian dynamics.
- Any stock with 5-day return ≥ +60%, which is likely near 투자경고 criteria.

**R4 — KOSPI200 ETF / leveraged ETF momentum**
- Entry for a KOSPI200 2x leveraged ETF (`leveraged=true`): KOSPI200 intraday change ≥ +1%, `pos` ≥ 0.8, volume ratio ≥ 1.2×.
- Mirror the rule for inverse ETFs: KOSPI200 ≤ −1% and `pos` ≤ 0.2 → buy the inverse ETF.
- Use limit orders at iNAV ± 0.3%. Model the opening auction exit with a penalty, or prefer exit at ≥ 09:05 when live, because LPs are exempt until 09:05.
- Flag: real-world use needs a ₩10m deposit plus education.

**R5 — Korean-listed US-index ETFs**
- Default: no trade, because the overnight outcome depends on the US session after 15:30 and no 15:15 Korean feature is evidenced to predict it.
- If traded at all, use only a regime filter (60-day KOSPI–Nasdaq correlation) and treat it as beta exposure, not signal.

**R6 — Position and risk**
- Cap any stock position at ≤ 1% of its 20-day average closing-auction volume.
- Leveraged ETFs count 2× toward exposure.
- Optionally use the KRX (16:00–20:00, stocks only) or NXT (15:40–20:00) after-market as an early-exit venue if after-close news gaps a holding by ≤ −5%. Paper fills there should assume thin liquidity.

### Gaps
- None of R1–R6 has been tested on Korean data in any source found. Thresholds are judgment-based starting points for the agent's own backtest.
- Need Korean evidence on whether `pos` near the high and volume ratio predict close-to-open returns specifically. No Korean study on these exact features was found.
