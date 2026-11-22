# Derivatives Signals and Scheduled/Unscheduled Events vs. 4h–1d Crypto Spot Returns

Context: an LLM paper-trading agent buys up to 3 top Upbit KRW coins at each 4h boundary and sells at the next one. It has no derivatives data. Usable inputs: last 4h return, 24h return, 24h range position, last 4h volume ÷ 30-candle average, 24h KRW value, BTC 4h/24h return.
Evidence labels: **[Strong]** = peer-reviewed or central-bank paper with a large sample. **[Moderate]** = careful practitioner research or a working paper. **[Weak]** = media, single analyst, or small sample. **[Folklore]** = widely repeated, little or no tested evidence.
Research date: 2026-11-22.

## 1. Funding rates, open interest, long/short ratios, liquidation cascades, futures basis

### Takeaway
The robust finding is about regimes and crash risk. High futures carry/basis (crowded leveraged longs) predicts crashes (BIS 2023, revised 2025). Extremely negative funding has come before multi-week rebounds, but the sample is small. No reliable source shows these signals predict the direction of the next 4h return. Liquidation cascades cannot be predicted one at a time. Long/short ratios have no tested evidence and are folklore. Our agent can only approximate "crowded leverage" through price and volume.

### Cited Findings
- **Crypto carry predicts crashes. [Strong]** This is BIS Working Paper 1087 "Crypto carry" (Schmeling, Schrimpf, Todorov), published Apr 2023 and revised Oct 2025. It covers BTC and ETH and finds that "a high crypto carry predicts future price crashes". Rising carry comes with a higher price for crash insurance. Carry averages above 10% a year (the PDF says about 7%/yr for Apr 2019–Jul 2024) and can reach 60% a year. It is driven by convenience yield, meaning leveraged trend-chasing by small investors plus scarce arbitrage capital. Interest-rate differentials explain very little of it. The paper tests basis, not perp funding, and the summary page gives no forecast horizon. — [BIS WP 1087](https://www.bis.org/publ/work1087.htm); [PDF](https://www.bis.org/publ/work1087.pdf)
- **Perp funding mechanics. [Moderate, theory/arbitrage]** "Fundamentals of Perpetual Futures" (He, Manela, Ross, von Wachter, arXiv 2212.06888) derives no-arbitrage bounds. In its BTC random-maturity arbitrage strategy, price convergence contributes about 37.6pp and funding payments about 14.9pp. This is about arbitrage profits, not spot direction. — [arXiv 2212.06888](https://arxiv.org/pdf/2212.06888)
- **Funding vs. price. [Weak]** One 2019 arXiv paper reports Granger causality between BitMEX funding and the BTC perp price using GARCH. It is a small study. — [arXiv 1912.03270](https://www.arxiv.org/abs/1912.03270)
- **Negative-funding regimes come before rebounds. [Weak–Moderate, practitioner]** K33 (May 2026) recorded a 67-day streak of negative 30-day average funding, the longest this decade. In its backtest, buying during negative-funding regimes won 83–96% of the time over 30–360 days, against 55–75% for random entries. The sample is only about 6 regimes since 2018, and the windows overlap. — [The Block, 2026-05-06](https://www.theblock.co/news/markets/2026-05-06-bitcoin-longest-negative-funding-streak-this-decade-k33-flags-short-squeeze-risk-400182)
- Funding in 2026 was partly negative because delta-neutral and institutional desks were supplying short perp inventory, not because traders were bearish. That weakens the reading "negative funding = fear = buy". — [Decrypt 2026](https://decrypt.co/366768/bitcoins-81k-rally-comes-amid-66-day-negative-funding-streak-heres-why); [Cointelegraph](https://cointelegraph.com/markets/bitcoin-funding-rate-stays-negative-even-as-btc-price-trades-above-75k-what-gives)
- **The only short-horizon test found. [Weak, unreviewed vendor backtest]** Jarvis Labs went spot long when funding turned negative, starting in 2020. The best variant held for **8 hours**: Sharpe 0.84, total return about 228%, max drawdown -14.8%, in the market about 14% of the time. — [Jarvis Labs thread](https://typefully.com/jlabsdigital/dissecting-funding-rate-model-BGOoArs)
- Glassnode, as reported by CoinDesk in Jan 2025, says brief negative funding "tends to occur during price bottoms". This is a qualitative claim. — [CoinDesk 2025-01-10](https://hotfix.coindesk.com/markets/2025/01/10/bitcoin-funding-rates-briefly-went-negative-usually-marks-a-local-bottom-van-straten)
- **Funding was elevated before the Oct 10, 2025 crash. [Moderate, case study]** Funding rose from about 10% to nearly 30% annualized by Oct 6, 2025. Open interest was high. — [FTI Consulting](https://www.fticonsulting.com/en/germany/insights/articles/crypto-crash-october-2025-leverage-met-liquidity)
- **Single cascades are unpredictable. [Weak, non-peer-reviewed preprint]** This study used Binance BTCUSDT perps from May 2022 to Oct 2025. Price showed a precursor in 5 of 7 cascades but not in the 2 tariff-shock cascades. Taker-flow variance compressed before 6 cascades, which the author calls a "population-level precursor", not a reliable alarm for any one crash. — [CryptoSlate summary](https://cryptoslate.com/?p=551122)
- **After liquidation spikes. [Weak, single analyst]** K33's Vetle Lunde found BTC tends to underperform for 30 days after peak liquidation spikes, with negative median returns. Some spikes do mark local bottoms. — [CryptoSlate/K33](https://cryptoslate.com/?p=484200)
- An open-interest "washout" (Mar 2025) is framed as leverage reset. This is descriptive only. — [The Block 2025-03-11](https://www.theblock.co/news/markets/2025-03-11-open-interest-for-bitcoin-and-ethereum-futures-plummets-potentially-indicating-a-washout-of-leverage-345641)
- **Long/short ratio. [Folklore]** I found no academic or rigorous practitioner study showing that the exchange long/short account ratio predicts 4h–1d returns.

### Inferences
- Translation to our inputs, rule (a). Crowded leverage usually shows up as a strong 24h rally, a close near the top of the 24h range, and rising volume. Treat **24h return in the top tail (e.g., > +15% for alts) together with range position > 0.9 and volume ratio > 3** as "crowded, crash-prone". Do not chase it, or cut its size. This follows the BIS carry–crash link, but BIS horizons are not 4h, so this is an inferred caution, not a tested edge.
- Rule (a), liquidation flush proxy. A sharp fall (BTC 4h ≤ -3% and the coin 4h ≤ -6%) with a volume ratio ≥ 3 resembles a long-liquidation flush. The evidence is split: flushes sometimes mark local bottoms, but 30-day forward returns are skewed negative (K33). At most, allow a small mean-reversion entry, and only if BTC's 4h return has stopped falling. Never add to it.
- Rule (b). The agent cannot see funding or open interest, so assume leverage is high whenever price has trended strongly for several days. Cap position size per coin.
- Folklore list: "high long/short ratio, so fade it"; "open interest rising with price is healthy"; "funding flipping positive is a buy signal at 4h". None of these is tested at our horizon.

### Gaps
- I found no peer-reviewed test of funding rate or open interest predicting **4h** spot returns. The SSRN papers I saw cited ("Arbitrage in Perpetual Contracts" SSRN 5262988; "Funding Rate Mechanism" SSRN 6185958) could not be accessed.
- I found no Kaiko, Glassnode, or Coinglass study with out-of-sample tests for liquidation-heatmap or long/short signals.

## 2. Macro events: FOMC, CPI, payrolls, and US session open

### Takeaway
Volatility, volume, and spreads clearly rise around CPI, FOMC, and NFP, with the biggest effect in the first hour. Direction is not reliably predictable. One NY Fed report finds BTC returns were orthogonal to macro news, at least before the ETFs. After FOMC in 2025, BTC drifted lower in media tallies, but those cover about 8–10 meetings. US equity hours now carry a large share of BTC variance.

### Cited Findings
- **BTC orthogonal to macro news. [Strong, NY Fed Staff Report 1052, intraday data]** BTC returns show no systematic response to monetary or macro announcements, unlike other US asset classes. The sample is pre-ETF. — [NY Fed SR1052](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr1052.pdf)
- **Microstructure reaction. [Moderate]** Using CoinDesk intraday data for 2015–2025, volatility, volume, and bid-ask spreads rise significantly around FOMC, CPI, and NFP, and the effect lasts up to about 30 minutes. — [RWA Times summary](https://rwatimes.substack.com/p/how-do-cryptocurrencies-price-economic)
- **CPI and Fed decisions have the largest effect. [Weak–Moderate, Volmex study]** In hourly data, BTC realized volatility rises by about 107 points in the hour after a CPI release. — [Volmex PDF](https://volmex.finance/Macroeconomic%20Announcements%20Fuel%20Volatility%20An%20In-Depth%20Analysis.pdf)
- **FOMC volatility timing. [Weak, Interdax]** Hourly data show abnormal volatility in the hour **before** the FOMC statement and in the hour of the event. — [Medium/Interdax](https://medium.com/interdax/how-do-fomc-announcements-affect-bitcoin-9f975de87cb3)
- **Example of an intraday reversal (2024-06-12).** BTC spiked above $70k after a soft CPI, then gave almost all of it back the same afternoon after Powell sounded hawkish. — [Kitco](https://www.kitco.com/news/article/2024-06-12/crypto-volatility-spikes-mixed-signals-positive-cpi-overshadowed-hawkish)
- **Post-FOMC drift in 2025. [Weak, small n]** Seven-day returns after 2025 meetings ranged from +6.9% to -8%, and rate-cut meetings did worst. One analyst says BTC fell after 8 of the last 9 meetings, averaging -11% over 7 days. In 2024, by contrast, BTC rallied after the September and November cuts. — [Cointelegraph](https://cointelegraph.com/news/short-the-dip-and-buy-the-rip-what-fomc-outcomes-reveal-about-bitcoin-price-action); [Stocktwits](https://stocktwits.com/news-articles/markets/cryptocurrency/bitcoin-price-fed-fomc-meeting-history-post-fed-selloff-crypto-analysts-split/cZNRtKKRJRq); [CryptoSlate](https://cryptoslate.com/bitcoin-traders-dump-coins-within-48-hours-of-fed-meetings-as-new-data-reveals-systematic-fomc-weakness/)
- CoinGecko's 2025 table of 48-hour FOMC moves (e.g., -27%) looks implausible for a 48-hour window. Do not use it. — [CoinGecko](https://www.coingecko.com/learn/fomc-meetings-impact-on-crypto)
- **US session effect. [Moderate]** For 2022–2025, BTC's most volatile hour moves with US daylight-saving time: 14:00 UTC in summer, 15:00 UTC in winter. On US market holidays, the share of variance during US hours drops from about 55.7% to about 41.9%. — [CryptoSlate summary](https://cryptoslate.com/?p=561774)
- Coinbase research (pre-2024) puts peak volume at 9–10am ET, about double the Asia and Europe opens. — [Coinbase Institutional](https://www.coinbase.com/institutional/research-insights/research/market-intelligence/trading-activity-from-a-us-lens)
- **Hourly returns. [Moderate, NYDIG 2021]** Hourly returns show "little of note", so the patterns are in volatility, not drift. — [NYDIG](https://nydig.com/research/the-temporalities-of-bitcoin-returns)
- Realized volatility is highest at the opens of the three major stock markets. — [Southampton eprint](https://eprints.soton.ac.uk/429352/)

### Inferences
- Mapping to KST 4h candles (my own calculation). I assume Upbit 240-minute candles are UTC-aligned, so they start at 01, 05, 09, 13, 17, 21 KST. Check this against the app's candle timestamps.
  - US CPI and NFP come out at 08:30 ET, which is 21:30 KST in summer and 22:30 KST in winter. That falls in the **21:00–01:00 KST candle**, as does the NYSE open (22:30 or 23:30 KST).
  - FOMC comes out at 14:00 ET, which is 03:00 KST in summer and 04:00 KST in winter, plus the press conference 30 minutes later. That falls in the **01:00–05:00 KST candle**.
- Rule (b), unknown-risk caution. On CPI, NFP, and FOMC dates, cut size or skip new entries in the candle that contains the release. Treat a large move in the 1–2h before a release as noise. The agent needs a static event calendar for this, which is not a market-data input.
- Rule (a). The 21:00 KST candle has structurally higher volatility. Use wider stop or position assumptions there, or a smaller size.
- Direction after macro releases is not reliably predictable. Avoid rules like "buy after a soft CPI".

### Gaps
- I found no ETF-era (2024–2026) peer-reviewed event study of 4h returns around CPI, NFP, or FOMC. No data covered the Korea-time session.

## 3. Crypto events: ETF flows, halving, token unlocks, hacks, delistings, stablecoin depegs

### Takeaway
ETF flows follow price; they do not lead it (next-day correlation about 0.09). Token unlocks are reliably negative on average, but the effect builds over weeks. Hacks and depegs cause sharp drops over hours that partly reverse within days. On Upbit, delisting or investment-warning notices cause immediate, outsized drops in the affected coin, sometimes over 30–70%.

### Cited Findings
- **ETF flows. [Moderate, DWF Labs, reported Oct 2026]** The correlation between daily flows and next-day BTC returns is about 0.09, and about 0.03 at one week. For IBIT alone it is 0.08 next-day and 0.04 at five days. Flows track sentiment that already happened. The sample has only 8 major corrections. — [Cointelegraph](https://cointelegraph.com/news/bitcoin-etf-flows-follow-price-trends-dwf-labs); [Forklog](https://forklog.com/en/dwf-labs-questions-whether-etf-flows-predict-bitcoins-future-price-moves/)
- A Bitcoin Magazine/Nasdaq backtest claims a flow-following strategy beats buy-and-hold by about 40%. **[Weak / unverified]** — [Nasdaq](https://www.nasdaq.com/articles/easy-bitcoin-etf-flow-strategy-beats-buy-and-hold-40)
- Around FOMC, ETF flows have mostly been outflows or modest inflows since Jan 2024 (CoinGlass via Cointelegraph). **[Weak]** — [Cointelegraph](https://cointelegraph.com/news/short-the-dip-and-buy-the-rip-what-fomc-outcomes-reveal-about-bitcoin-price-action)
- **Token unlocks. [Moderate, Keyrock, Dec 2024, more than 16,000 events]** About 90% of unlocks push prices down. Team unlocks are the worst, with average drops up to 25%. Larger unlocks produce drops about 2.4 times bigger and more volatility. Weakness often starts about 30 days before the unlock, and prices stabilize within about 2 weeks after it. Ecosystem unlocks average +1.18%. — [Keyrock](https://keyrock.com/from-locked-to-liquidity-what-16000-token-unlocks-teach-us/); [CryptoSlate](https://cryptoslate.com/90-of-token-unlocks-drive-prices-down-declines-begin-a-month-ahead/)
- **Bybit hack (2025-02-21, about $1.5B). [Moderate, Kaiko and Coin Metrics]** In the hours after the announcement, BTC fell about 3% and ETH about 7%. The selling picked up only after the CEO confirmed the hack, more than an hour after it happened. ETH went from about $2,850 to $2,600 and closed the gap over the weekend. — [Kaiko](https://research.kaiko.com/insights/bybit-hack-by-the-numbers); [Coin Metrics](https://coinmetrics.substack.com/p/state-of-the-network-issue-300). Axios says the "market shrugs". — [Axios](https://www.axios.com/2025/02/25/market-shrugs-at-bybit-crypto). Glassnode says the hack made an existing downtrend worse (BTC -13.6% for the month, from the broader market). — [Glassnode](https://insights.glassnode.com/the-week-onchain-week-08-2025)
- **USDC depeg (2023-03-10 to 03-13, SVB). [Moderate]** $3.3B of USDC reserves were at SVB, and USDC fell to about $0.88–0.90. BTC implied volatility jumped across venues from Mar 10. BTC dipped slightly on Mar 9–10, then rebounded. BTC/USDC pairs showed dislocations, such as a Binance BTC/USDC print at $50k on Mar 12. — [Deribit Insights](https://insights.deribit.com/industry/weekly-commentary-unsettlement/); [Kaiko](https://research.kaiko.com/insights/the-aftermath-what-happened-to-usdc); [Cointelegraph](https://cointelegraph.com/markets/bitcoin-price-flash-spikes-to-50k-on-binance-after-usd-coin-peg-snaps)
- **USDe local depeg (2025-10-10).** USDe traded in the mid-$0.60s on Binance only, while it stayed near $1 elsewhere. Binance's margin engine used that local price, which triggered liquidations. — [FTI Consulting](https://www.fticonsulting.com/en/germany/insights/articles/crypto-crash-october-2025-leverage-met-liquidity)
- **Upbit/DAXA delistings and warnings. [Weak, news anecdotes; no systematic study found]**
  - June 2021: Upbit put 25 coins on its warning list and volume fell about 90% month over month. Paycoin fell 39% in a day.
  - Nov 2022: WEMIX fell about 70% in a day after DAXA's delisting decision, and was down -66% after a court denied an injunction.
  - 2026: STORJ -2%, JASMY -5%, TT -6.6% after a delisting announcement that followed a prior warning (smaller because it was expected).
  — [Daum/2021](https://v.daum.net/v/20210615190303726); [Asiae WEMIX](https://www.asiae.co.kr/en/article/2022112510022331376); [Coingape](https://coingape.com/upbit-announces-storj-jasmy-and-tt-delisting-after-warning-review/)
- **Halving.** I found no source in this research round (see Gaps).

### Inferences
- Rule (b), hard filter. Exclude any coin carrying an Upbit **투자유의 (investment warning)** or delisting notice. That status isn't in the agent's market-data inputs, but it is critical. If the platform can expose the Upbit market-warning flag, use it. This is the most important event filter for this strategy.
- Rule (a), hack or depeg proxy. If BTC's 4h return is ≤ -3% and the 4h volume ratio is ≥ 3 with no prior trend, it may be an exogenous shock. Past cases (Bybit, USDC) partly reversed within 1–3 days, but the downside can keep going if the shock is systemic (Oct 2025 kept falling into December). Default to skipping new longs for one candle. Do not buy the first candle.
- ETF flows: ignore them for 4h timing. Even if the agent had the data, the evidence says flows lag price.
- Unlocks work over weeks. At 4h they matter only as a slow negative drift on specific alts. Low priority without a calendar.

### Gaps
- Halving: no 4h–1d event-study source was retrieved. Treat it as irrelevant at 4h. It is pre-announced and folklore centers on multi-month effects.
- No systematic Upbit event study of warnings or delistings, and no study of Upbit new-listing pumps (outside this scope).
- No study of ETH ETF flows (launched Jul 2024) and short-horizon returns was found.

## 4. Weekend and low-liquidity effects, and flash crashes (incl. Oct 10–11, 2025)

### Takeaway
Weekend BTC liquidity is structurally thin. Weekday volume is about double weekend volume, and the weekend share has fallen to about 13–16%. The largest liquidation event on record (Oct 10, 2025, over $19B, about 85% longs) hit during a Friday-night US shock. Order books went nearly empty for minutes, alts fell much more than BTC, and BTC kept falling for about 2 months. Thin liquidity makes gap and wick risk worse inside a 4h hold.

### Cited Findings
- **Weekend liquidity. [Moderate, Kaiko]** In H1 2024, weekend share was about 16% of BTC volume, down from 28% in 2019. An earlier record low was 13%. — [Axios/Kaiko 2024-07-02](https://www.axios.com/2024/07/02/charted-weekend-volume-slumps-crypto); [The Block 2024-02-27](https://www.theblock.co/news/markets/2024-02-27-bitcoin-weekend-trading-279353)
- In 2025–2026, weekday volume runs at about double weekend volume and the gap is widening. About 47% of volume trades in US weekday hours. 1% depth is about $30M on Binance and $16–20M on Coinbase. — [CryptoSlate/Kaiko 2026](https://cryptoslate.com/how-institutions-made-bitcoin-a-weekday-market-so-retail-takes-on-all-the-weekend-risk/)
- Weekend liquidity is worse on Coinbase than on Binance, and bank-hours mismatches since 2023 contribute. — [Kaiko](https://research.kaiko.com/insights/where-did-weekend-crypto-traders-go)
- **Oct 10, 2025 crash: scale. [Moderate, multiple sources]**
  - Coinglass counts over $19B liquidated in 24h and calls that conservative. About 1.6M traders were hit, mostly on Hyperliquid, Bybit, and Binance. It was about 9 times any prior day.
  - Longs were about $16.7B and shorts about $2.5B.
  - BTC briefly fell below $110k. Total market cap fell by about $350–450B.
  - Open interest fell 43%, from $217B to $123B, by Oct 11.
  — [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained); [KuCoin](https://www.kucoin.com/news/flash/crypto-market-sees-19-15b-liquidation-event-on-october-10-2025); [Cointelegraph](https://cointelegraph.com/news/19b-crypto-market-crash-leverage-china-tariffs)
- **Oct 10 crash: trigger and mechanics.** The trigger was a 100% China tariff threat. BTC top-of-book depth fell more than 90% on key venues, and spreads went from single-digit bp to double-digit percent at extremes. Market makers pulled out, interfaces froze, and ADL closed hedged shorts. — [FTI Consulting](https://www.fticonsulting.com/en/germany/insights/articles/crypto-crash-october-2025-leverage-met-liquidity)
- **Oct 10 crash: order books. [Moderate, Kaiko]** Books looked "empty for several minutes" on major BTC venues. Kraken printed $100k while Kaiko's reference rate stayed at or above $104k. BTC 1% depth went from about $8M before the crash to about $3M at the trough and only about $6M six months later. — [Kaiko](https://research.kaiko.com/insights/cryptos-pricing-problem-laid-bare); [Whale Alert/Kaiko](https://whale-alert.io/stories/b3a4016c6bb5b0/Kaiko-Liquidity-for-BTC-ETH-XRP-and-SOL-still-impaired-six-months-after-Oct-10-flash-crash-XRP-liquidity-has-not-recovered-to-pre-crash-levels)
- Altcoin 0.5% depth fell from about $15.5M to about $10M (CoinDesk Research). DOGE was among the worst hit. — [Datawallet summary](https://www.datawallet.com/crypto/october-10-crypto-crash-explained); [FTI](https://www.fticonsulting.com/en/germany/insights/articles/crypto-crash-october-2025-leverage-met-liquidity)
- **Oct 10 crash: aftermath.** The sell-off went on into December. About 2 months later BTC was down about 30% from its early-October ATH, open interest was down more than 40%, and ETFs saw outflows. — [FTI](https://www.fticonsulting.com/en/germany/insights/articles/crypto-crash-october-2025-leverage-met-liquidity)
- **Day and hour seasonality.** Volatility and volume follow systematic day-of-week and hour-of-day patterns for BTC and ETH. The return seasonality claims are weaker. — [arXiv 2109.12142](https://arxiv.org/pdf/2109.12142v1); [NYDIG](https://nydig.com/research/the-temporalities-of-bitcoin-returns)

### Inferences
- Rule (b). On weekends, especially the late-Friday ET candles (Saturday 05:00–13:00 KST) and holiday periods, cut per-coin size and prefer the highest 24h-KRW-value coins. Thin books plus 24/7 trading mean a US-hours shock hits crypto first.
- Rule (a), liquidity floor. Require a minimum 24h KRW value. Wicks fall hardest on thin alts, so in a cascade a 3-coin basket of thin alts can lose several times BTC's move inside one 4h candle.
- Rule (a), stress regime. If BTC's 24h return is ≤ -7% or BTC's 4h return is ≤ -4%, treat it as a stress regime. Hold cash or BTC only, and do not rotate into high-beta alts. In past post-cascade periods (Oct 2025, plus K33's 30-day study) BTC kept drifting lower.
- Folklore: "weekend pumps get dumped Monday" and "CME gap fills" were not supported by any source found here.
- Agent-relevant caveat: Upbit's KRW market can decouple from global prices (kimchi premium). Global wicks may come through to Upbit damped or delayed (the WEMIX 2022 case showed Upbit holding up better than other exchanges). This is unverified for Oct 10.

### Gaps
- I could not verify the exact UTC timing of the Oct 10 cascade, and Kaiko's own Oct 13 and 17 debriefs redirect to a login page. I also found no Upbit-specific (KRW market) data for Oct 10–11.
- I found no rigorous study of weekend versus weekday 4h return differences after the ETFs launched.
