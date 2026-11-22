# Short-Horizon Crypto Return Predictability (hours to ~1 week): Momentum vs Reversal, Timing, Volume/Volatility, Alpha Decay — for a 4h Upbit KRW paper-trading agent

Research date: 2026-11-22. Evidence-strength labels: **strong** = peer-reviewed, multiple samples or replications; **moderate** = single peer-reviewed study or consistent working papers; **weak** = single preprint, practitioner blog, thesis, or abstract-only verification; **folklore** = trader lore with no study found. Most sources were checked at abstract/snippet level only; exact coefficients usually could not be verified. Those are listed under Gaps instead of being guessed.

---

## 1. Intraday / time-series momentum in crypto (magnitudes, horizons, samples, post-cost, recency)

### Takeaway
Time-series momentum at daily-to-weekly horizons is the best-documented short-horizon effect in crypto (Liu & Tsyvinski, RFS 2021), but its samples end around 2018–2020. Intraday evidence is two-sided. Wen, Bouri, Xu & Zhao (2022) find both intraday momentum and intraday reversal in BTC (2013–2020), and which one shows up depends on regime (jumps, FOMC, liquidity, COVID). I found no peer-reviewed study showing that a 4h-hold time-series momentum rule survives realistic costs on 2022–2026 data.

### Cited Findings
- Liu & Tsyvinski, "Risks and Returns of Cryptocurrency" (NBER w24877, 2018; RFS 34(6):2689–2727, 2021). Crypto returns are driven by crypto-specific factors, mainly **time-series momentum** and **investor-attention proxies** (e.g., Google searches). Momentum is significant at **daily and weekly** frequencies for BTC, ETH, and XRP. Sample is roughly 2011–2018. The exact one-week coefficient was not verified. Strength: **strong** for 2011–2018 daily/weekly, untested here for 4h. — [NBER w24877](https://nber.org/papers/w24877); [RFS record](https://econpapers.repec.org/RePEc:oup:rfinst:v:34:y:2021:i:6:p:2689-2727.); [SSRN](https://papers.ssrn.com/abstract=3226806)
- Wen, Bouri, Xu & Zhao (2022), "Intraday return predictability in the cryptocurrency markets: Momentum, reversal, or both," *North American Journal of Economics and Finance* 62, 101733. Uses high-frequency BTC from 2013-03-03 to 2020-05-31, with ETH, LTC, and XRP also examined. Finds **both intraday momentum and intraday reversal**, and the pattern changes with large intraday jumps, FOMC releases, liquidity, and COVID-19. Momentum is attributed to late-informed investors. Reversal, which the authors call distinctive to crypto, is attributed to overreaction to non-fundamental information and overconfidence. Market-timing strategies on these predictors beat always-long and buy-and-hold in "economic value", but the abstract gives no figures and no explicit cost treatment. Strength: **moderate**. — [IDEAS/RePEc](https://ideas.repec.org/a/eee/ecofin/v62y2022ics1062940822000833.html); [EconBiz](https://www.econbiz.de/Record/intraday-return-predictability-in-the-cryptocurrency-markets-momentum-reversal-or-both/10013534113)
- Shen, Urquhart & Wang (2022), "Bitcoin intraday time-series momentum," *Financial Review*. The **first half-hour return positively predicts the last half-hour return** of the BTC "day", with the day defined by using trading volume as a proxy for market trading time. The authors attribute this to liquidity provision, not late-informed trading. Exchanges covered include Bitfinex, Bitstamp, CEX.IO, Coinbase, and Kraken. This mirrors the equity result of Gao et al. (2018) on SPY. I could not fetch the magnitudes (R², timing-strategy returns). Strength: **moderate**. — [Birmingham record](https://research.birmingham.ac.uk/en/publications/bitcoin-intraday-time-series-momentum/); [Reading CentAUR](https://centaur.reading.ac.uk/100181)
- Caporale & Plastun (CESifo WP 2019; later published in *Financial Markets and Portfolio Management*). Covers BTC, ETH, and LTC from 2015 to 2019. On days with large positive or negative abnormal daily returns, **hourly returns are higher (lower) than on normal days**, with some momentum within that day. Two cases show contrarian behaviour instead. Strength: **weak–moderate**, since the sample is old and only three coins. — [Springer](https://link.springer.com/doi/10.1007/s11408-020-00357-1); [CESifo WP](https://cesifo.org/en/publications/2019/working-paper/momentum-effects-cryptocurrency-market-after-one-day-abnormal)
- A *Ledger* paper reports **negative autocorrelation of returns at the 1h, 2h, and 4h intraday horizons**, i.e., reversal at exactly the agent's horizon. I did not verify the sample or date from the snippet. Strength: **weak**. — [Ledger (Pitt)](https://ledger.pitt.edu/ojs/ledger/article/download/213/212/1232)
- A 2026 arXiv survey of peer-reviewed BTC prediction studies reports that **at hourly frequency no model significantly outperforms the random walk**, while a random forest on technical indicators does beat it at daily frequency. Strength: **moderate** as a meta-summary. — [arXiv 2606.00071](https://arxiv.org/pdf/2606.00071)
- Han, Kang & Ryu (cited in search snippets) conclude that under realistic assumptions the evidence for **time-series momentum is strong** while the evidence for **cross-sectional momentum is weak**. Strength: **moderate**, abstract-level only. — [HSE publication record](https://publications.hse.ru/en/view/811744977)

### Inferences
- The 4h horizon sits between the regime where reversal (bid-ask bounce and overreaction at 1–4h) and momentum (daily/weekly TSMOM) are documented. The likely net effect at 4h is small and regime-dependent: momentum on information-driven or attention-driven moves, reversal on isolated, liquidity-driven spikes.
- The academic magnitudes come from 2011–2020 samples, when crypto was less efficient. Any edge in 2022–2026 should be assumed smaller (see Section 5).

### Gaps
- The exact coefficients and R² for Liu & Tsyvinski (daily/weekly TSMOM), Shen–Urquhart–Wang (half-hour), and Wen et al. (sampling interval, strategy Sharpe) could not be retrieved because full texts were paywalled or blocked.
- I found no peer-reviewed study testing 4h-candle TSMOM on Upbit KRW pairs or on 2022–2026 data.

---

## 2. Cross-sectional momentum vs short-term reversal among altcoins; BTC lead-lag

### Takeaway
In the cross-section, **1-day reversal dominates in the broad, illiquid universe, but the largest and most liquid coins show daily momentum** (Zaremba et al. 2021). Weekly cross-sectional momentum (Liu–Tsyvinski–Wu) and multi-horizon trend signals (CTREND, JFQA 2025) survive costs among big coins. Reversal reappears beyond about 1 month. Lagged returns of other coins, notably BTC, predict altcoins, but the documented predictive window is minutes, not hours.

### Cited Findings
- Zaremba, Bilgin, Long, Mercik & Szczygielski (2021), "Up or down? Short-term reversal, momentum, and liquidity effects in cryptocurrency markets," *International Review of Financial Analysis*. Uses daily data on **more than 3,600 coins**. Coins with a **low previous-day return significantly outperform** those with a high previous-day return (reversal). However, **"the handful of largest and most tradeable coins exhibit daily momentum rather than a reversal."** Strength: **strong–moderate**. This is directly relevant because the agent's top-30-by-value universe sits in the liquid regime. — [AMiner](https://aminer.org/pub/628d19b35aee126c0f369100/up-or-down-short-term-reversal-momentum-and-liquidity-effects-in-cryptocurrency); [X-MOL IRFA record](https://www.x-mol.com/paper/1442395529393532928) (exact volume/pages not verified)
- Liu, Tsyvinski & Wu, "Common Risk Factors in Cryptocurrency" (NBER w25882, 2019; *Journal of Finance* 2022). The market, size, and **momentum** factors span the cross-section. Long–short momentum earns about **3% per week**: 2.7% (1-week lookback), 3.3% (2-week), 4.1% (3-week), and 2.5% (4-week). Small-minus-big earns more than 3% per week. Sample is roughly 2014–2018, weekly rebalanced, before costs. Strength: **strong** for that period. — [NBER w25882](https://www.nber.org/papers/w25882.pdf); [Cowles PDF](https://cowles.yale.edu/sites/default/files/2022-10/LiuTsyvinskiWu2019%20COMMON%20RISK%20FACTORS.pdf); figures as summarized in [Erasmus thesis](https://thesis.eur.nl/pub/59629/Final_Thesis_Draft_494850-1-.pdf)
- Fieberg, Liedtke, Poddig, Walker & Zaremba, "A Trend Factor for the Cross Section of Cryptocurrency Returns," *JFQA* 60(7):3116–3153 (2025). **CTREND** aggregates price and volume technical indicators across horizons with machine learning, over more than 3,000 coins. It is not subsumed by known factors, is robust across subperiods and market states, **"survives the impact of transaction costs and persists in big and liquid coins."** Strength: **strong**. Note that it rebalances weekly with daily-or-longer signals, not 4h. — [Cambridge JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/trend-factor-for-the-cross-section-of-cryptocurrency-returns/4C1509ACBA33D5DCAF0AC24379148178); [JFQA WP PDF](https://jfqa.org/wp-content/uploads/2024/09/24955-trend-factor-cross-section-crypto-returns.pdf)
- Dobrynskaya (2023, *Journal of Alternative Investments*) studies the 2,000 largest coins from 2014 to 2020. She finds **positive momentum up to 2–4 weeks and significant reversal beyond about 1 month**. Strength: **moderate**. — as summarized in [search snippet / HSE record](https://publications.hse.ru/en/articles/811744977)
- Peng & Shams (2024, *China Accounting and Finance Review*) report a strong size effect, a **distinctive reversal effect**, and an illiquidity premium, and argue that the reversal challenges momentum. Strength: **moderate**. — [CAFR PDF](https://research.usq.edu.au/download/448ba51f55d384fe690327821d236d1e3d144b4eaaf32ac1a59aa49b54567ddd/979923/cafr-06-2024-0077en.pdf)
- An earlier study cited in search results finds **dominance of short-term contrarian over momentum effects** in crypto strategies. Strength: **weak–moderate**. — [Brunel FullText](https://bura.brunel.ac.uk/bitstream/2438/20686/6/FullText.pdf)
- MAX (lottery) effect, with conflicting results. Grobys & Junttila (20 altcoins, 2016–2019) find **high-MAX coins underperform**. A 2025 intraday study of the top 100 coins finds that a 1-SD rise in MAX corresponds to a **0.043% lower subsequent return**. Zhang instead finds **"MAX momentum"**, where high-max coins keep outperforming, with the effect varying by sentiment and market state. Strength: **contested**. — [IRFA 2021 record, possibly Grobys & Junttila; verify](https://ideas.repec.org/a/eee/finana/v77y2021ics1057521921001630.html); [Zhang, Reading CentAUR](https://centaur.reading.ac.uk/99101/1/MAX%20Momentum.R1.pdf); [Springer FI article](https://link.springer.com/10.1186/s40854-021-00291-9); [Emerald SEF 2024](https://ideas.repec.org/a/eme/sefpps/sef-07-2024-0461.html)
- **Lead-lag.** Guo, Sang, Tu & Wang, "Cross-cryptocurrency return predictability," *Journal of Economic Dynamics and Control* 163 (2024), 104863, using Binance data. **Lagged returns of other cryptocurrencies significantly predict focal coins**, which the authors explain as slow information diffusion under limited attention. The SSRN version (Dec 2021) uses **minute data**, with **predictive power lasting up to about 10 minutes**. Its OOS long–short portfolio earns **2.16% per day after costs**. Treat that figure with caution: minute-frequency execution, with taker fees much lower than retail fees. Strength: **moderate–strong** for minutes; **not evidence for 4h**. — [IDEAS](https://ideas.repec.org/a/eee/dyncon/v163y2024ics0165188924000551.html); [Bristol](https://research-information.bris.ac.uk/en/publications/cross-cryptocurrency-return-predictability/); [SMU INK](https://ink.library.smu.edu.sg/lkcsb_research/6901)
- Kurihara & Matsumoto (Tokyo Tech) study high-frequency **BTC→altcoin price transmission** and build a lag strategy using BTC's preceding returns. They report that an ML version consistently beats buy-and-hold. Strength: **weak–moderate**, and costs were not verified. — [Tokyo Tech T2R2](https://t2r2.star.titech.ac.jp/rrws/file/CTT100941776/ATD100000413/)
- A "seesaw effect" in crypto return cross-predictability (*Journal of Empirical Finance* 74, 2023) gives further evidence of cross-coin predictability. I did not verify its details. — [IDEAS](https://ideas.repec.org/a/eee/empfin/v74y2023ics0927539823000956.html)

### Inferences
- For a top-30 liquid universe, the literature leans toward **mild continuation of 1-day moves** (Zaremba's large-coin momentum, LTW weekly momentum, CTREND) and toward **reversal of extreme moves in small or illiquid names**. The Upbit top-30 by 24h value often includes freshly pumped small caps, which are high-turnover but not high-cap. Those may behave like the illiquid, reversal-prone group even though they rank high on 24h value.
- The BTC→alt lag is documented at minutes. By a 4h boundary, most of that diffusion is probably priced in. Using BTC 4h return as a direct "catch-up" signal is therefore weakly supported. Using BTC 4h/24h as a **regime filter** (avoid longs when BTC is falling) is better motivated, given high crypto co-movement (LTW market factor).

### Gaps
- No study found on whether altcoins catch up to BTC over 4h–24h horizons in 2022–2026.
- I could not check whether Zaremba's "largest coins" momentum holds at intraday (4h) frequency, or after 2020.

---

## 3. Time-of-day, session, weekday/weekend, and candle-reset effects

### Takeaway
**Volume and volatility** have robust intraday seasonality tied to equity-market hours (US/London overlap) that is growing over time. **Return** seasonality is mostly not persistent (Baur et al. 2019). The best-known return anomaly, BTC strong at about 21:00–23:00 UTC (06:00–08:00 KST), is practitioner evidence, reported gross of costs, and it suffered in 2022–2023. Weekend liquidity has fallen sharply since 2023, to about 16% of BTC volume in H1 2024. I found no study of a UTC 00:00, Upbit 09:00 KST, or 4h-boundary effect on returns at the 4h-candle level. The closest work is a 2026 preprint on clock-time (quarter-hour) effects in Binance perps.

### Cited Findings
- Baur, Cahill, Godfrey & Liu (2019), *Finance Research Letters* 31:78–92, "Bitcoin time-of-day, day-of-week and month-of-year effects in returns and trading volume." Uses more than 15 million observations from 7 exchanges. They find **time-specific return anomalies but no persistent effects across time**, and the working-paper version concludes BTC markets are efficient in this respect. Strength: **strong** (negative result). — [UWA record](https://research-repository.uwa.edu.au/en/publications/bitcoin-time-of-day-day-of-week-and-month-of-year-effects-in-retu/); [RePEc](https://econpapers.repec.org/RePEc:eee:finlet:v:31:y:2019:i:c:p:78-92)
- Eross, McGroarty, Urquhart & Wolfe (2019), "The intraday dynamics of bitcoin," *Research in International Business and Finance*. Uses 4 years of Bitstamp data. **Volume rises through the day and falls from about 16:00 UTC to midnight**, and realized volatility is roughly flat but **highest at the opens of the three major stock markets**. Strength: **moderate**. — [Southampton ePrints](https://eprints.soton.ac.uk/429352/)
- An arXiv paper on intraday BTC/ETH (2109.12142, 2021) finds regular **hour-of-day and within-hour patterns in volatility and volume that have grown stronger over the years**, attributed to algorithmic trading and in part to perpetual-futures funding times. Liquidity **peaks when US and London equities are both open** and is thinnest when CME BTC futures are closed. Strength: **moderate**. — [arXiv 2109.12142](https://arxiv.org/pdf/2109.12142v1); [ar5iv](https://ar5iv.labs.arxiv.org/html/2109.12142)
- Catania & Sandholdt (2019): intraday volume and volatility patterns **differ between Bitstamp (EU) and Coinbase (US)**, each following its own region's clock. Implication: Upbit KRW likely has its own **KST-driven** pattern. Strength: **moderate**. — as cited in [arXiv 2109.12142](https://arxiv.org/pdf/2109.12142v1)
- Quantpedia (practitioner) examined Gemini hourly BTC from 2015 to Feb 2022. **The 22:00 and 23:00 UTC hours have the highest returns** (several significant at 5%), and 03:00–04:00 UTC are weakest but not significant. The rule **buy 21:00 UTC, sell 23:00 UTC** returned about 33% annualized with about −22% max drawdown in the original. An extended-data rerun showed 40.64% annualized, Calmar 1.79, and max drawdown −22.7%, with **a poor patch in 2022–2023**. Transaction costs: **"Not Reported"**. Strength: **weak (practitioner, gross)**. — [Quantpedia article](https://quantpedia.com/are-there-seasonal-intraday-or-overnight-anomalies-in-bitcoin/); [Quantpedia "Seasonality of Bitcoin"](https://quantpedia.com/the-seasonality-of-bitcoin/); [strategy page](https://quantpedia.com/strategies/intraday-seasonality-in-bitcoin)
- An independent backtest of the same 21:00–23:00 UTC window got about 40% CAGR, about 22% volatility, and about −23% max drawdown, but the author concluded after a **Monte Carlo permutation test that it is not a sound strategy**. Strength: **weak** (blog), but an informative data-snooping warning. — [notp1ssed GitHub](https://notp1ssed.github.io/portfolio/assets/docs/001_Seasonality_Backtest.html)
- "The Quarter-Hour Effect" (arXiv 2607.09426, 2026 preprint) studies 6 Binance perpetuals. It finds volatility and volume bursts at 1-minute, 5-minute, and **quarter-hour marks**, linked to algorithmic trading. **Opening returns are predictable out of sample**, and **opening order imbalance predicts returns over 4–12 hours**, with weaker effects at finer clock frequencies. The abstract gives no sample period, effect sizes, or cost results. Strength: **weak** (preprint), but it is the only evidence I found that clock-boundary order flow predicts returns at a 4h horizon. — [arXiv 2607.09426](https://arxiv.org/abs/2607.09426)
- **Weekend effect (practitioner, Kaiko).** Weekend share of BTC volume hit an all-time low of **about 16% in H1 2024, versus a 28% peak in 2019**. In 2024 only **11% of US BTC volume traded on weekends, versus 15% offshore**. Kaiko links this to spot-ETF hours and the March 2023 loss of crypto-friendly banks' 24/7 rails, which hurt market makers. Coinbase weekend spreads widened from Q2 2023. Strength: **moderate** (practitioner data). — [Decrypt citing Kaiko](https://decrypt.co/219288/bitcoin-crypto-weekend-trading-liquidity-kaiko?amp=1); [The Block](https://www.theblock.co/news/markets/2024-02-27-bitcoin-weekend-trading-279353); [Axios](https://www.axios.com/2024/07/02/charted-weekend-volume-slumps-crypto); [Bloomberg](https://www.bloomberg.com/news/articles/2024-06-29/-boring-bitcoin-sends-weekend-trading-volume-to-all-time-lows); [Kaiko research](https://research.kaiko.com/insights/where-did-weekend-crypto-traders-go)
- A CryptoSlate piece citing Kaiko data through April 2026 says weekday institutional hours now hold about 47% of volume, and argues that weekend thinness amplified drawdowns. The second point is the article's interpretation. Strength: **weak**. — [CryptoSlate](https://cryptoslate.com/how-institutions-made-bitcoin-a-weekday-market-so-retail-takes-on-all-the-weekend-risk/)

### Inferences
- **Mapping to the agent's KST boundaries** (UTC = KST − 9):
  - The 01:00 KST entry runs 16:00–20:00 UTC (US afternoon, volume declining).
  - The 05:00 KST entry runs 20:00–24:00 UTC. It contains Quantpedia's 21–23 UTC "strong hours", which are gross, decayed, and possibly snooped.
  - The 09:00 KST entry runs 00:00–04:00 UTC. That is the UTC daily candle open and the Upbit daily candle reset, and it contains the "weak" 03–04 UTC hours.
  - The 13:00 KST entry runs 04:00–08:00 UTC (Asia afternoon / Europe pre-open).
  - The 17:00 KST entry runs 08:00–12:00 UTC (Europe).
  - The 21:00 KST entry runs 12:00–16:00 UTC (US open and the London/US overlap, peak liquidity and volatility).
- Expect **the largest 4h moves, and the tightest effective spreads, in the 21:00 KST window**, and the thinnest liquidity on weekend nights KST. Slippage assumptions should be higher on weekends and in the 01:00/05:00 KST slots.
- Clock-time return anomalies should be treated as **folklore-to-weak** for decision-making. Use them for slippage and position-size adjustment, not as entry signals.
- **Folklore (no study found):** "pump at the Upbit 09:00 KST reset", "4h-candle close manipulation", "Asia pumps, US dumps". I found no academic or practitioner evidence on any of these.

### Gaps
- No study on Upbit-specific KST intraday return seasonality, the 09:00 KST reset, or 4h-candle-boundary returns.
- No 2024–2026 peer-reviewed update of hour-of-day return effects.

---

## 4. Volume/turnover spikes, volatility compression and breakout, range position

### Takeaway
Evidence for these features at a 4h horizon is **thin**. **Abnormal volume tends to predict lower, not higher, subsequent returns** in crypto when short-selling is constrained, as on Upbit spot. That fits Korean retail evidence that high-volume surges are followed by weak returns, and that Upbit new-listing buyers lose. "Volatility compression then breakout" and "position in the 24h range" have no direct academic test that I could find (folklore/practitioner). Indirect support for range position comes only from trend/technical-indicator aggregates (CTREND) and from the MAX literature, which is contested.

### Cited Findings
- Garfinkel et al., "The Negative Abnormal Volume–Return Relation" (crypto, Binance; Univ. of Iowa working paper). There is a **negative relation between abnormal volume and expected returns**, consistent with disagreement plus short-sale constraints (Miller-type overpricing). **The effect appears only when short-selling is constrained and disappears once margin trading is enabled.** Horizon is daily or longer, cross-section. Strength: **moderate** (working paper). Upbit KRW spot has **no shorting**, so the constrained case applies. — [Iowa PDF](https://biz.uiowa.edu/faculty/jgarfinkel/pubs/crypto_divop.pdf); [Iowa repository](https://iro.uiowa.edu/esploro/outputs/workingPaper/The-Negative-Abnormal-Volume-Return-Relation/9984414059502771)
- An arXiv paper on Korean markets (2512.14134, Dec 2025) finds that retail investors show an inverted pattern consistent with noise trading, and that **high-volume surges are followed by weak subsequent returns for retail-driven trades**. It also cites a competing literature in which retail net buying positively predicts returns. Strength: **weak–moderate**, and I did not verify whether it covers crypto or equities. — [arXiv 2512.14134](https://arxiv.org/pdf/2512.14134v1)
- Four Pillars (practitioner, 2025) studied all new KRW listings in 2025: 59 on Upbit and 144 on Bithumb. The **equal-weight portfolio of first-day buyers returned about −69.5% (Upbit) and −69.1% (Bithumb)**, and only 2 Upbit listings ended positive (KITE +232.8%, BARD +9.3%). A MEXC repost dates the same figures to 2024, so treat the date as uncertain. Strength: **moderate** (practitioner, full-population). — [Four Pillars](https://research.4pillars.io/en/research/2025-korean-cex-listings-post-mortem); [Odaily](https://www.odaily.news/en/post/5209720); [MEXC](https://www.mexc.com/news/908357)
- DeSpread (2023): Upbit retail strongly prefers **high-upside altcoins** over majors. Strength: **weak–moderate** (practitioner survey/data). — [CoinDesk](https://hotfix.coindesk.com/markets/2023/10/27/south-korean-investors-prefer-altcoins-to-majors-tron-to-ethereum-despread-research)
- Upbit volume swings are large: **+273% in an August 2026 re-entry episode** (The Block). TokenPost describes Upbit's own sentiment tool flagging altcoins whose volume exceeds the 3-day average by more than 500%. That shows volume-spike detection is common on the platform, not that it predicts returns. — [The Block](https://theblock.co/news/markets/2026-08-21-upbit-trading-volume-spikes-412435); [TokenPost](https://tokenpost.com/news/investing/20833)
- CTREND (JFQA 2025) uses **price and volume** technical indicators, including moving-average and volume-based signals, and survives costs among big coins at weekly rebalancing. This is indirect support that price location relative to recent history carries information. Strength: **strong**, but not 4h. — [Cambridge JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/trend-factor-for-the-cross-section-of-cryptocurrency-returns/4C1509ACBA33D5DCAF0AC24379148178)
- Intraday **volatility and volume clustering** is robust (arXiv 2109.12142; Eross et al. 2019), so volume spikes predict **higher near-term volatility** more reliably than they predict direction. — [arXiv 2109.12142](https://arxiv.org/pdf/2109.12142v1); [Southampton](https://eprints.soton.ac.uk/429352/)
- One study reports volume predicts BTC returns only outside bull and bear periods. A thesis finds no daily or weekly volume–return relation. Strength: **weak**. — [arXiv 2210.00883](https://arxiv.org/pdf/2210.00883); [Erasmus thesis](https://thesis.eur.nl/pub/67561/426360dw.pdf)

### Inferences
- On Upbit spot (no shorting, retail-dominated, altcoin-heavy), **a large 4h volume spike combined with a big positive 4h return near the top of the 24h range** is the profile most associated in the literature with subsequent underperformance: disagreement or overpricing, the MAX-underperformance branch, and listing/pump decay. Treat it as a **"do not chase" flag** unless BTC confirms and the move is broad.
- **Moderate** volume elevation (about 1.5–3× average) with a positive return in a liquid major is closer to the "large coins show daily momentum" regime (Zaremba).
- "Volatility compression then breakout" cannot be measured with the allowed features except crudely (low |24h return| plus a 4h break near range extremes). Treat it as **folklore**.

### Gaps
- No study found testing range position (close relative to the 24h high/low) as a 4h predictor in crypto.
- No study found on volume-ratio thresholds (for example, more than 3× the 30-bar average) at 4h.
- I could not verify the arXiv 2512.14134 asset class.

---

## 5. Alpha decay, data snooping, and what survives realistic costs

### Takeaway
Most documented short-horizon crypto anomalies come from 2013–2020 samples, are reported gross, and show decay or regime dependence in recent data, for example the Quantpedia hour effect in 2022–2023. Effects that survive costs in peer-reviewed work are weekly-rebalanced, multi-horizon, among liquid coins (CTREND), or minute-level microstructure needing institutional execution (Guo et al.). With a 0.10% round-trip fee plus slippage, and up to 6 rebalances per day, the agent faces a cost hurdle that most 4h signals in the literature are not shown to clear.

### Cited Findings
- Baur et al. (2019): calendar and time-of-day anomalies are **time-varying with no persistent pattern**, which is the textbook signature of snooping or decay. — [RePEc](https://econpapers.repec.org/RePEc:eee:finlet:v:31:y:2019:i:c:p:78-92)
- Quantpedia hour strategy: **drawdown in 2022–2023** after strong 2015–2021 results. An independent **permutation test rejects it**, and costs are not reported. — [Quantpedia](https://quantpedia.com/the-seasonality-of-bitcoin/); [notp1ssed](https://notp1ssed.github.io/portfolio/assets/docs/001_Seasonality_Backtest.html)
- Han, Kang & Ryu: under realistic assumptions, **cross-sectional momentum evidence is weak**. Dong et al. (2022), as cited there, find 1–6-month momentum not significantly positive while 1-month reversal is. — [HSE record](https://publications.hse.ru/en/view/811744977)
- Grobys & Junttila suggest MAX may proxy for volatility, which would make it **transient** in crypto. — [Springer FI](https://link.springer.com/10.1186/s40854-021-00291-9)
- CTREND **survives transaction costs in big, liquid coins** despite high turnover (weekly). This is the strongest post-cost short-horizon evidence. — [Cambridge JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/trend-factor-for-the-cross-section-of-cryptocurrency-returns/4C1509ACBA33D5DCAF0AC24379148178)
- Guo et al.: about 2.16% per day OOS after costs, but the predictive power lasts only about 10 minutes, so it is **not reachable** at 4h decision intervals. — [IDEAS](https://ideas.repec.org/a/eee/dyncon/v163y2024ics0165188924000551.html)
- 2026 arXiv survey: **hourly BTC forecasts do not beat the random walk** in peer-reviewed tests. — [arXiv 2606.00071](https://arxiv.org/pdf/2606.00071)
- Weekend and off-hours liquidity has structurally declined (Kaiko 2024), raising effective costs in thin windows. — [Decrypt/Kaiko](https://decrypt.co/219288/bitcoin-crypto-weekend-trading-liquidity-kaiko?amp=1)

### Inferences (cost arithmetic; not sourced, derived from the task's fee assumption)
- Round trip = 0.05% × 2 = **0.10% in fees**. With slippage of about 0.02–0.05% per side for BTC/ETH-class books, and about 0.1–0.3% per side for thin or pumped alts (an assumption to calibrate against Upbit orderbook depth), the hurdle is about **0.15–0.7% per 4h trade**.
- Trading every 4h slot means 6 round trips per day. At a 0.2% average cost, that is **about 1.2% per day, roughly 36% per month, of cost drag**. Any rule must have **expected 4h edge well above about 0.2–0.3%**, or must **sit in cash most slots**. The default action should be "no trade."
- Because the literature effects are small, regime-dependent, and decayed, the LLM agent should be **selective (0–1 coin in most slots)** rather than always filling 3 slots.

### Gaps
- No public study of realized 4h returns after costs on Upbit KRW top-30.
- No published Upbit slippage or orderbook-depth statistics were found for calibration.

---

## Candidate rules for the 4h agent (decision-time features ONLY)

Features: `r4h` = last 4h return; `r24h` = 24h return; `pos` = position in 24h high–low range (0 = low, 1 = high); `vr` = last 4h volume ÷ average of previous 30 4h candles; `val24` = 24h KRW trading value; `btc4h`, `btc24h`. Exit always at the next 4h boundary.

These are **hypotheses grounded in the evidence above, not validated strategies**. Thresholds are starting points to paper-test, not estimates from any paper. The strength of each rule's evidential basis is in brackets.

**R0. Default to cash (cost discipline)** [strong basis: Section 5 arithmetic and decay evidence]
- Only buy when at least one positive rule fires and no veto fires. Expect most slots to have 0–1 buy. Never fill 3 slots just because there is capacity.

**R1. BTC regime gate (veto)** [moderate: market-factor co-movement in LTW; TSMOM in Liu–Tsyvinski]
- If `btc24h < −2%` AND `btc4h < 0`, do not open new longs.
- If `btc4h < −1.5%` regardless of 24h, do not open new longs.
- Rationale: in a long-only, no-short book, most altcoin variance is market beta. The documented BTC→alt lag lives at minutes, so BTC weakness is a risk filter, not an alt "catch-up" buy signal.

**R2. Liquid-coin continuation (primary long signal)** [moderate: Zaremba 2021 large-coin daily momentum; LTW weekly momentum; Liu–Tsyvinski TSMOM; CTREND]
- Candidate if all of the following hold:
  - `val24` is in the top ~10 of the universe (liquid regime, where momentum rather than reversal is documented);
  - `0 < r24h ≤ +8%`;
  - `0 < r4h ≤ +3%`;
  - `0.6 ≤ pos ≤ 0.9`, i.e., strong but not at the extreme high;
  - `1.2 ≤ vr ≤ 3`, i.e., participation without a blow-off;
  - `btc24h ≥ 0`.
- Rank candidates by `r24h` and take at most 1–2.

**R3. Blow-off / pump veto (do-not-chase)** [moderate: negative abnormal-volume relation under short-sale constraints (Garfinkel et al.); Upbit listing/pump decay (Four Pillars); MAX underperformance (Grobys–Junttila; contested by Zhang)]
- Exclude a coin if **any** of the following hold:
  - `vr > 5`;
  - `r4h > +6%`;
  - `r24h > +20%`;
  - `pos > 0.95` AND `vr > 3`.
- This applies especially to coins outside the top ~10 by `val24`, whose top-30 rank may come from a pump rather than size.

**R4. Liquid oversold reversal (secondary, small size)** [weak–moderate: 1–4h negative autocorrelation (Ledger); 1-day reversal (Zaremba, broad universe); Wen et al. reversal regime]
- Candidate only if all of the following hold:
  - `val24` is in the top ~15;
  - `r4h ≤ −3%`;
  - `pos ≤ 0.15`;
  - `vr ≥ 2` (capitulation-like flow);
  - BTC is **not** falling: `btc4h ≥ −0.5%` and `btc24h ≥ −3%`. The drop must be idiosyncratic, not market-wide.
- Maximum 1 position. Skip if the coin's `r24h < −15%`, since that suggests news or a delisting-type event and falling-knife risk.
- Note the conflict: Zaremba finds the largest coins show momentum, not reversal. R4 is therefore the more speculative rule. Track it separately.

**R5. Avoid idiosyncratic outperformance against a weak BTC** [weak: inference from co-movement plus overreaction literature]
- If `r4h > +3%` while `btc4h < −0.5%`, do not chase. Isolated moves against the market in retail-heavy alts more often fit the "non-fundamental overreaction leads to reversal" story (Wen et al.).

**R6. Volatility-compression breakout (experimental; folklore-grade)** [weak/folklore]
- Candidate if all of the following hold:
  - `|r24h| ≤ 2%` (quiet day);
  - `r4h ≥ +1.5%`;
  - `pos ≥ 0.85` (breaking to the top of a tight range);
  - `1.5 ≤ vr ≤ 4`;
  - `btc4h ≥ 0`;
  - top ~15 by `val24`.
- Paper-trade it only with minimal weight and log it separately, because there is no academic support at 4h.

**R7. Time-slot sizing (not a signal)** [moderate for liquidity patterns (arXiv 2109.12142, Eross 2019, Kaiko); weak/snooped for returns (Quantpedia)]
- Assume higher slippage, and reduce to at most 1 position, on **weekend** slots and on the **01:00 and 05:00 KST** entries (16:00–24:00 UTC, the declining-volume US evening).
- The **21:00 KST** entry (12:00–16:00 UTC, London/US overlap) has the best liquidity but the highest volatility.
- Do **not** treat the 05:00 KST slot (which contains the 21–23 UTC "BTC strong hours") or the 09:00 KST reset as alpha. That is practitioner, gross-of-cost, decayed, and permutation-rejected evidence, or folklore.

**Logging for alpha-decay control** [strong basis: Section 5]
- For each rule, log gross and net 4h returns, the hit rate, and the average return relative to the 0.10% fee plus estimated slippage.
- Disable a rule if its rolling net mean over the last ~60–100 trades is ≤ 0.
- Compare every rule against a "same-slot BTC buy" benchmark and a "no-trade" benchmark.
