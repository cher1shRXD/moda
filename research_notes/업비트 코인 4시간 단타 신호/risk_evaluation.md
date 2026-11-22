# Risk Management and Evaluation for a 4-Hour-Holding Upbit KRW Crypto Paper-Trading Agent

Scope: an LLM paper-trading agent that holds up to 3 top Upbit KRW coins for 4h per cycle (6 cycles/day), fee 0.05% per side. Research date: 2026-11-22. Evidence labels: **[Strong]** peer-reviewed or widely replicated; **[Moderate]** peer-reviewed but single study, or a well-known working paper; **[Weak]** preprint, thesis, practitioner piece, or news; **[Inference]** my own arithmetic or reasoning from cited facts.

## 1. Distribution of 4h returns (BTC vs altcoins), fat tails, volatility clustering, flash crashes, intra-4h drawdowns

### Takeaway
Intraday crypto returns are heavy-tailed, and their volatility clusters strongly. Kurtosis rises as the sampling interval gets shorter, so a 4h bar has fatter tails than a daily bar. Altcoins fall much harder than BTC in market-wide crashes. Upbit KRW pairs also carry their own local-liquidity crash risk: BTC/KRW fell about 30% within an hour in December 2024 while the global price fell about 2%. No published study gives 4h-specific statistics for altcoins or for Upbit, so the agent must measure them itself from Upbit candles.

### Cited Findings
- Using 10-minute BTC/USD data from 2019 to 2022, the study finds heavy tails, which a q-Gaussian fits well. The autocorrelation of absolute returns decays as a power law, meaning volatility clustering is long-memory. It also finds two distinct regimes with abrupt changes in volatility. **[Moderate]** (Fractal and Fractional 2025 / arXiv) — [arXiv 2402.11930](https://arxiv.org/abs/2402.11930v2)
- For BTC/USDT, the higher the sampling frequency, the larger the kurtosis. Excess kurtosis at the 1-hour frequency is reported as 29.74, and returns cluster. **[Moderate]** (arXiv working paper, 2020) — [arXiv 2010.07402](https://arxiv.org/pdf/2010.07402)
- Bitcoin's return multifractality is consistently found and varies over time, according to a 2025 review. **[Weak-Moderate]** — [MDPI Fractal Fract. 9(10):635](https://mdpi.com/2504-3110/9/10/635)
- In the crash of 10 Oct 2025, about $19-20B was liquidated within 24h. BTC fell about 12-14% (about $122k to about $105k at the worst point). Altcoins fell far more: SOL dropped over 40% at one point, TON about 80% briefly, and WLD about 70%. Commentators blame market makers pulling liquidity from altcoins, which left thin books and price "air pockets". **[Weak]** (news and industry analysis) — [CryptoSlate](https://cryptoslate.com/weekend-crypto-black-friday-liquidation-cascade-what-actually-happened/); [FTI Consulting](https://www.fticonsulting.com/en/canada/insights/articles/crypto-crash-october-2025-leverage-met-liquidity); [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained)
- Upbit-specific flash crash on 3 Dec 2024 (martial law declaration):
  - BTC/KRW on Upbit fell about 30-34% within about 30-60 minutes, to about $62k-equivalent, while global prices fell only about 2%.
  - The Korea premium hit about -14.67.
  - Traders said liquidity providers "disappeared".
  - Upbit and Bithumb had outages and later compensated users about $2.5M.
  - **[Weak]** (news) — [CoinDesk](https://hotfix.coindesk.com/markets/2024/12/03/bitcoin-xrp-briefly-wick-down-30-on-south-korean-exchanges-as-martial-law-declared); [BeInCrypto](https://beincrypto.com/political-crisis-rocks-south-korea-crypto-market); [Cointelegraph (compensation)](https://cointelegraph.com/news/south-korean-crypto-exchanges-compensate-martial-law-downtime)
- Korean retail on Upbit favours high-volatility altcoins. There is a reported recurring "9 a.m." altcoin pump pattern (09:00 KST is the Upbit daily candle reset) driven by retail coordination. **[Weak]** (practitioner research) — [4Pillars](https://research.4pillars.io/en/research/the-tale-of-the-tail-in-the-korea-cex); [TechFlow](https://www.techflowpost.com/en-US/article/14496)
- Upbit held about 70% of Korean volume in 2025, per Kaiko via a secondary summary. **[Weak]** — [KuCoin news summary](https://www.kucoin.com/news/flash/upbit-dominates-south-korea-s-crypto-liquidity-research-shows)

### Inferences
- **[Inference]** Square-root-of-time scaling gives a rough per-4h volatility (there are 2,190 4h bars per year, √2190 ≈ 46.8). Because 4h kurtosis is high, this formula understates how often large moves occur.

  | Asset | Annual vol | Per-4h σ |
  |---|---|---|
  | BTC | 40-60% | about 0.9-1.3% |
  | Large altcoins | 70-120% | about 1.5-2.6% |

  Under a normal model a 5σ 4h move should be essentially impossible. In practice such moves happen several times a year.
- **[Inference]** Intra-4h adverse excursion is the real risk for a fixed 4h hold. A position can be down 10-30% mid-bar during a local liquidity vacuum (Dec 2024) or a global liquidation cascade (Oct 2025). Altcoins took 3-6x BTC's drawdown in Oct 2025.
- **[Inference]** Long-memory volatility clustering means the volatility of the last 24h is a usable forecast of the volatility of the next 4h. This is what makes volatility-based sizing and pausing worthwhile. The agent's 24h range (high-low) is a usable range-based volatility proxy.
- **[Inference]** Upbit KRW prices can decouple from global prices (Korea premium swings, local-only crashes). BTC 4h/24h returns measured on Upbit KRW already include this local risk, which is desirable for this agent.

### Gaps
- No peer-reviewed study gives 4h-bar statistics (kurtosis, tail index, frequency of large moves) for Upbit KRW altcoins, or a count of flash crashes per year. Compute these from Upbit 240-minute candles.
- No systematic study of intra-4h maximum adverse excursion for crypto was found.

## 2. Position sizing: volatility targeting, equal-weight vs inverse-vol, max concurrent positions, altcoin-BTC correlation in selloffs

### Takeaway
Volatility scaling reliably lowers the probability of extreme returns and the volatility of volatility across asset classes. For bitcoin, practitioner evidence suggests it adds about +0.4 to the Sharpe ratio. Within crypto, diversification fails on the downside: during crashes the coins move together as one block around BTC and ETH. Holding 3 coins is therefore closer to one large bet than to three independent ones. Size positions by inverse volatility and cap total exposure, rather than relying on diversification.

### Cited Findings
- Across 60+ assets, volatility targeting consistently reduces the likelihood of extreme returns and the volatility of volatility. Sharpe gains are concentrated in risk assets that show a leverage effect, such as equities. **[Strong]** (Harvey, Hoyle, Korgaonkar, Rattray, Sargaison, Van Hemert, JPM 2018) — [Duke PDF](https://people.duke.edu/~charvey/Research/Published_Papers/P135_The_impact_of.pdf)
- Man Group, 21 Mar 2025:
  - Scaling bitcoin ex-ante to 30% volatility (Sep 2012 to Dec 2024) added "around 40 Sharpe points in each instance", whatever half-life the volatility estimate used.
  - It also improved the left tail (expected shortfall) and the volatility of volatility.
  - Transaction costs are not specified.
  - At current 30-60% volatility, expected BTC drawdowns are "up to 50%", versus about 70% when volatility was near 130%.
  - **[Weak-Moderate]** (practitioner) — [Man Institute](https://www.man.com/insights/crypto-too-hot-to-handle)
- Volatility management for crypto momentum (Financial Markets and Portfolio Management, 2025):
  - It reduces momentum crashes and lifts weekly average raw returns by more than 200% over plain momentum in most specifications, with significant risk-adjusted intercepts.
  - It does **not** significantly change the tail-risk power-law exponents.
  - **[Moderate]** — [Springer s11408-025-00474-9](https://link.springer.com/article/10.1007/s11408-025-00474-9)
- A blog analysis claims volatility-managed crypto portfolios had more than 3x the Sharpe and 1/3 the drawdown of equal-weight ones. **[Weak]** — [Medium/Coinmonks](https://medium.com/coinmonks/whats-vol-got-to-do-with-it-886b57c2d762)
- Tail dependence among the 13 largest coins (daily returns, late 2021 to 2025, 89 rolling windows):
  - The crash (lower-tail) dependence graph is nearly complete and stable over time. The rally graph thins out.
  - Token categories merge into one block centred on a BTC-ETH core.
  - Standard (Gaussian) risk models underestimate market-wide crash probabilities by about **8x**.
  - Conclusion: diversification within crypto fails on the downside.
  - **[Weak-Moderate]** (arXiv preprint, Jun 2026) — [arXiv 2606.16840](https://arxiv.org/abs/2606.16840)
- The same paper notes the literature is split on whether the lower or the upper tail is stronger, depending on method and sample. The BTC-ETH lower tail has become more tightly linked since 2017. — [arXiv 2606.16840](https://arxiv.org/pdf/2606.16840)
- Industry commentary reports BTC-ETH correlation of about 0.69 to 0.73 and BTC-XRP about 0.75 to 0.77 over short windows, and suggests rolling beta to BTC as an early warning. **[Weak]** — [Cointelegraph](https://cointelegraph.com/news/without-bitcoin-what-happens-to-ether-and-xrp)
- Gaussian and constant-covariance assumptions are routinely violated in crypto (heavy tails, regime shifts). **[Weak-Moderate]** — [arXiv 2511.13239](https://arxiv.org/pdf/2511.13239v2)

### Inferences
- **[Inference]** With crash correlation near 1, 3 positions at full weight behave like a single position of about 3x the size in a selloff. Total exposure should be capped so that a joint shock of about -10% on altcoins (Oct-2025-like) costs less than about 3-4% of equity. That implies about 30-40% of equity in altcoins in the worst regime.
- **[Inference]** Inverse-volatility weighting beats equal weighting here, because altcoin volatility is often 1.5-3x BTC's. Equal KRW weights would concentrate risk in the most volatile coin.
- **[Inference]** A fourth or fifth concurrent position adds little diversification in a crash. Three is a reasonable maximum, and dropping to 1-2 in stress regimes is justified.
- **[Inference]** Volatility targeting does not remove gap and flash risk. The Springer finding (tail exponents unchanged) and the Dec-2024 Upbit wick both show this. A hard per-position notional cap is still needed.

### Gaps
- No peer-reviewed, out-of-sample, after-cost study of volatility targeting at an intraday (4h) horizon in crypto was found.
- No study measures Upbit KRW altcoin-to-BTC conditional correlation in selloffs at 4h frequency.

## 3. Drawdown and losing-streak rules, regime filters (BTC trend, high-volatility regime)

### Takeaway
Trend filters and volatility regimes do reduce drawdowns in crypto backtests, but the evidence is mostly preprints, and optimised parameters are unstable. No rigorous evidence was found that "pause after N losses" rules add value on their own. Their main job here is survival and reducing operational risk. The best-supported filter is "reduce or skip when BTC is falling hard or volatility is extreme". That fits with crash co-movement and volatility clustering.

### Cited Findings
- BTC moving-average trend following with windows of 1-1000 hours, tested walk-forward:
  - It reports high annualised returns.
  - The best parameter sets are unstable: "small perturbations around maxima cause drastic shifts in Sharpe ratio".
  - It assumes negligible fees and slippage.
  - **[Weak]** (arXiv 2020) — [arXiv 2009.12155](https://arxiv.org/abs/2009.12155v1)
- A 2026 preprint on EMA crossovers with walk-forward optimisation reports lower volatility and drawdown than buy-and-hold. A multi-component crypto trend system reports a -12.7% max drawdown. **[Weak]** — [arXiv 2602.11708](https://arxiv.org/html/2602.11708v1); [arXiv 2602.10785](https://arxiv.org/pdf/2602.10785v1)
- A cross-sectional crypto trend factor (CTREND, 3,000+ coins) is resilient to transaction costs despite high turnover. Its horizon is daily or weekly, not intraday. **[Strong-Moderate]** (JFQA) — [Cambridge JFQA](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/S0022109024000747)
- Intraday hourly Kraken data, 2016-2025:
  - BTC shows conditional reversal in 12h sessions, while ETH combines a positive overnight drift with daytime reversal.
  - The cost scenarios (0-2 bp) are illustrative and exclude slippage.
  - **[Weak-Moderate]** (MDPI JRFM 2025) — [MDPI JRFM 19(9):692](https://www.mdpi.com/1911-8074/19/9/692)
- On days with abnormal one-day moves (BTC, ETH, LTC, 2015-2019), hourly returns are significantly higher or lower in the direction of the move, consistent with intraday momentum on extreme days. **[Weak-Moderate]** (Caporale & Plastun, Brunel WP) — [Brunel WP](https://www.brunel.ac.uk/economics-finance-and-accounting/research/pdf/1917-Oct-GMC-Momentum-effect-in-the-Cryptocurrency-Market-after-One-day-Abnormal-Returns.pdf)
- Volatility management reduces momentum crashes in crypto (see section 2). **[Moderate]** — [Springer](https://link.springer.com/article/10.1007/s11408-025-00474-9)
- When BTC volatility neared 130%, drawdowns of about 70% followed. Drawdown depth scales with the volatility regime. **[Weak-Moderate]** — [Man Institute](https://www.man.com/insights/crypto-too-hot-to-handle)

### Inferences
- **[Inference]** A BTC regime filter built from the allowed features (BTC 24h return, BTC 4h return) fits the crash-co-movement finding. When BTC is falling sharply, altcoin longs carry heightened joint downside. Since Upbit spot is long-only, the only defensive move is to hold KRW.
- **[Inference]** Losing-streak math: with a true win rate of 50%, a run of at least 6 straight losses within 500 trades is very likely (the expected longest run is about log2(500) ≈ 9). Pausing on short streaks would therefore trigger often on pure noise. Streak rules should be keyed to drawdown depth, not streak length.
- **[Inference]** Pausing when the running drawdown exceeds a threshold is mainly a "strategy may be broken" check. Use it to trigger review rather than as an alpha source.
- **[Inference]** The instability of optimised trend parameters argues for few, coarse, pre-registered thresholds (for example, BTC 24h below -5%) rather than tuned values.

### Gaps
- No rigorous study of drawdown-based or losing-streak pause rules (stop-trading rules) in crypto was found.
- No 4h-horizon study of a BTC trend filter applied to altcoin selection on Upbit was found.

## 4. Transaction cost drag at 6 round trips per day; break-even edge; turnover-heavy crypto strategies after costs

### Takeaway
At 0.05% per side, each full round trip costs at least 0.10%, plus spread and slippage. Fully churning the book every cycle costs about 0.6% of equity per day, roughly 1.5-2x the typical expected 4h return of large coins. The literature shows that crypto technical rules often survive data-snooping adjustments at low or zero costs. Intraday edges, however, are unstable, decay over time, and are very sensitive to moderate costs. The single biggest lever is to avoid trading when the signal hasn't changed: keep a held coin rather than selling and re-buying it.

### Cited Findings
- A study of about 15,000 technical rules on BTC and other coins finds predictability across rule classes. Break-even costs are well above typical crypto costs, and many rules stay significant after multiple-testing corrections. **[Moderate]** (Annals of Operations Research) — [Springer s10479-019-03357-1](https://link.springer.com/article/10.1007/s10479-019-03357-1)
- A test of 6,406 rules across markets finds results "very sensitive to the introduction of moderate transaction costs", and markets "turn unpredictable in the last years of the sample". **[Moderate]** (FMPM 2023) — [Springer s11408-023-00433-2](https://link.springer.com/content/pdf/10.1007/s11408-023-00433-2.pdf)
- A thesis testing 3,312 intraday rules on 5-minute BTC/USD finds rules that are profitable after snooping and cost adjustments, but whose profitability "is highly unstable and declines over time". **[Weak]** (Erasmus thesis) — [Erasmus thesis](https://thesis.eur.nl/pub/41546/Bakker.pdf)
- The hourly session study uses illustrative 0-2 bp costs that exclude slippage. That is far below Upbit's 5 bp per side, so its net results do not transfer. **[Weak-Moderate]** — [MDPI JRFM](https://www.mdpi.com/1911-8074/19/9/692)
- CTREND survives costs despite high turnover, but its horizon is weekly. **[Strong-Moderate]** — [JFQA](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/S0022109024000747)
- Upbit spot KRW pairs cannot be shorted, so reversal or short legs cannot be implemented. **[Weak]** (thesis) — [Erasmus thesis](https://thesis.eur.nl/pub/59629/Final_Thesis_Draft_494850-1-.pdf)

### Inferences
- **[Inference]** Break-even per trade:
  - Fee round trip = 0.10%.
  - Assumed spread plus slippage for top Upbit KRW coins (not measured here; check against order books):
    - BTC/ETH: about 0.01-0.03% each side.
    - Mid-cap alts: about 0.03-0.10%.
  - Total break-even is therefore **about 0.12-0.30% gross per 4h trade**.
  - With 4h σ of 1-2.5%, that is a required information ratio per trade of about 0.05-0.15σ. This is a large edge for a 4h horizon.
- **[Inference]** Daily drag if every one of 6 cycles fully rotates the book (3 slots at 1/3 each, or one full book turnover) is 6 × 0.10% = 0.6% per day. That is about 219% per year in simple terms, or about 89% of capital per year compounded (1 - 0.994^365). Even with 50% turnover per cycle, drag is about 0.3% per day.
- **[Inference]** Rules that cut costs:
  - Hold through the next cycle when the coin is still selected, instead of selling and re-buying.
  - Require a margin (hysteresis) before replacing an incumbent: a new coin must rank clearly better, not just slightly.
  - Use limit orders where paper simulation allows.
  - Count each realised side as 0.05% plus estimated slippage.

### Gaps
- No published measurement of Upbit spread and slippage by coin and time of day was found. Estimate it from the Upbit orderbook API during paper trading.
- No study was found of after-cost performance of 4h-rebalanced crypto strategies at about 10 bp round-trip cost.

## 5. Statistical evaluation: trades needed to separate skill from luck, deflated Sharpe, Harvey-Liu multiple testing, overlapping observations, crypto backtest pitfalls

### Takeaway
At a 4h horizon, even a strategy with a strong annualised Sharpe (about 3) needs roughly 900 independent cycles (about 150 days at 6 per day) to reach t ≈ 2. It needs roughly 2,000 cycles (about 1 year) to reach t ≈ 3, the Harvey-Liu-Zhu hurdle for a tested-many-times idea. The 3 concurrent positions are highly correlated, so they do not count as 3 independent observations. Survivorship and delisting bias in crypto is very large (about 62% per year for equal-weighted portfolios) and can wipe out apparent anomalies.

### Cited Findings
- The Deflated Sharpe Ratio (Bailey & López de Prado, JPM 2014) corrects the Sharpe ratio for selection bias from multiple trials and for non-normal returns (skewness, kurtosis). **[Strong]** — [SSRN 2460551](https://papers.ssrn.com/abstract=2460551)
  - Standard forms, reproduced from the original papers; this session did not re-fetch the formula text.
  - Probabilistic Sharpe Ratio:
    PSR(SR*) = Φ( (SR − SR*) · √(n−1) / √(1 − γ₃·SR + ((γ₄−1)/4)·SR²) ).
    SR is per period (not annualised), γ₃ is skewness, γ₄ is kurtosis (not excess), and n is the number of observations.
  - DSR is PSR with SR* set to the expected maximum Sharpe ratio across N independent trials:
    E[max SR] ≈ √V[SR] · ((1−γ)·Φ⁻¹(1−1/N) + γ·Φ⁻¹(1−1/(N·e))), where γ ≈ 0.5772 (Euler-Mascheroni).
  - Minimum track record length:
    MinTRL = 1 + (1 − γ₃·SR + ((γ₄−1)/4)·SR²) · (z_α / (SR − SR*))².
- Required track length rises as the threshold Sharpe approaches the observed one, as returns become more negatively skewed or fat-tailed, and as the confidence level rises. **[Weak-Moderate]** — [arXiv 2101.07217](https://arxiv.org/pdf/2101.07217)
- MinTRL tests SR > 0 for a single strategy. MinBTL (minimum backtest length) is the separate measure that accounts for multiple testing. **[Weak]** — [arXiv 2608.23808](https://arxiv.org/pdf/2608.23808)
- Harvey, Liu & Zhu (RFS 2016): given the volume of factor mining, a new finding should clear **t > 3.0**, and "most claimed research findings in financial economics are likely false". A 2026 NBER follow-up derives a lower bound of about 3.0 for the minimum t-statistic. **[Strong]** — [NBER w20592](https://www.nber.org/papers/w20592); [NBER w34898 (2026)](https://www.nber.org/system/files/working_papers/w34898/w34898.pdf)
- Harvey & Liu, "Backtesting" (JPM 2015) converts the Sharpe ratio to a t-ratio, adjusts it for the number of tests, and converts it back. The haircut is nonlinear: high Sharpe ratios are penalised moderately, marginal ones heavily, and a flat 50% haircut is wrong. **[Strong]** — [Duke PDF](https://people.duke.edu/~charvey/Research/Published_Papers/P120_Backtesting.PDF)
- Survivorship and delisting bias in crypto. **[Moderate]** for the first two items; the last is a thesis.
  - Across 3,904 coins (2014-2021), delisting bias is 0.93% per year for value-weighted and **62.19% per year for equal-weighted** portfolios. The size premium is overstated by 50% in survivor-only samples. — [U. St. Gallen](https://alexandria.unisg.ch/handle/20.500.14171/108037)
  - 44% of coins are abandoned at least temporarily, 71% of those are later resurrected, and 18% fail permanently. — [Gandal et al., UCL](https://discovery-pp.ucl.ac.uk/10133233/1/Rise_and_Fall__0420_.pdf)
  - Crypto momentum disappears on survivor coins. — [U. Vaasa](https://osuva.uwasa.fi/items/a1ada573-de45-4b2c-bad7-d7e0db8e189a)
  - Survival bias drives diversification results "at their very core". — [Sun & Kristoufek WP](https://ies.fsv.cuni.cz/sites/default/files/uploads/files/wp_2021_31_sun_kristoufek.pdf)
- There is no standard definition of a "dead coin". One rule (Feder et al. 2018) treats a coin as dead when average daily volume is 1% or less of its historical peak. **[Moderate]** — [MDPI JRFM 15(7):304](https://www.mdpi.com/1911-8074/15/7/304)
- Optimised crypto trend parameters are fragile: small perturbations cause drastic Sharpe changes, which is a hallmark of overfitting. **[Weak]** — [arXiv 2009.12155](https://arxiv.org/abs/2009.12155v1)

### Inferences
- **[Inference]** Sample-size arithmetic. Per-cycle net mean μ, per-cycle σ, t = (μ/σ)·√n.

  | Per-cycle edge (μ) | Per-cycle σ | Per-cycle SR | Cycles for t=2 | Cycles for t=3 |
  |---|---|---|---|---|
  | 0.10% | 1.5% | 0.067 (about 3.1 annualised at 2,190 cycles/yr) | about 900 (about 150 days) | about 2,000 (about 340 days) |
  | 0.05% | 1.5% | 0.033 | about 3,600 (about 1.6 years) | about 8,100 |

  At per-cycle SR of about 0.07, the kurtosis term (γ₄−1)/4·SR² is small: with γ₄ = 20 it raises MinTRL by only about 2%. Negative skew matters more, since −γ₃·SR enters linearly.
- **[Inference]** Unit of observation. The 3 concurrent positions are highly correlated (section 2), so the right unit is the **portfolio return per 4h cycle**, not the individual trade. Consecutive cycles that hold the same coin are serially dependent. Use Newey-West standard errors or a block bootstrap (block length of about 6 cycles = 1 day) rather than iid t-tests.
- **[Inference]** Overlapping features. The 24h return and 24h range features overlap across consecutive 4h cycles. Any test that regresses the next 4h return on them gets serially correlated regressors, which inflates naive t-statistics.
- **[Inference]** Multiple testing for an LLM agent. Each prompt, feature-weighting or threshold variant tried counts as a trial N in the DSR. With N = 20 variants and per-cycle SR std of about 1/√n, the expected maximum noise Sharpe after 900 cycles is about 0.067 per cycle. That is about the same as the "good" strategy above. So a variant chosen as best of 20 needs about 2x the sample to be trusted.
- **[Inference]** Paper trading avoids look-ahead and survivorship bias going forward. Any backtest built on today's "top Upbit KRW coins" list, however, is survivor-biased. Upbit delists or adds "investment caution" (유의 종목) designations to coins regularly. Rebuild the universe point-in-time each cycle from 24h KRW value.

### Gaps
- No paper was found that applies DSR or MinTRL specifically to intraday crypto strategies or LLM trading agents.
- No Upbit-specific delisting dataset or count of delistings was retrieved in this session.

## 6. Concrete rules for the agent (synthesis; uses only the allowed features)

Allowed features: last 4h return (r4h), 24h return (r24h), 24h range position (pos24 = (price − low24)/(high24 − low24)), volume ratio (vr), 24h KRW value (val24), BTC 4h/24h return (btc4h, btc24h). Volatility proxy: range24 = (high24 − low24)/price. That ratio is implied by the range-position inputs; if only pos24 is available, use |r24h| as a crude substitute. All thresholds are **[Inference]** starting points to be pre-registered, not optimised.

### Universe and eligibility
1. Each cycle, rank coins point-in-time by val24 and consider only the top 10-15 KRW pairs. Exclude any coin with val24 below about ₩10B (thin book, high slippage).
2. Exclude coins whose r4h is above +8% or below −8% (likely flash or air-pocket bars, where the 4h σ is unreliable), and coins with r24h above +25% (blow-off risk).

### Position sizing (inverse-volatility, total cap)
3. Raw weight w_i = k / range24_i, scaled so that each position's expected 4h risk is about 0.5% of equity. As a rule of thumb, 4h σ ≈ range24 / 3.5 (assumption; calibrate on Upbit data).
4. Per-coin cap: **25% of equity** (BTC/ETH up to 35%).
5. Maximum **3 concurrent positions** and **60% of equity** in total in the normal regime. The rest stays in KRW.
6. Since crashes are correlated, treat the 3 positions as one bet. Size so that a joint −10% shock costs at most 4% of equity, which caps altcoin exposure at about 40% when range24 is high.

### Regime filters (BTC as the market state)
7. **Risk-off:** if btc24h ≤ −5% or btc4h ≤ −2.5%, open **no new positions** and allow at most 1 existing position. Keep BTC/ETH only if their own r4h > 0.
8. **High volatility:** if BTC range24 ≥ 8% (about 2x normal), halve all weights and allow at most 2 positions.
9. **Local dislocation guard:** if any top-3 coin has r4h ≤ −10% while btc4h > −3% (a Korea-only or exchange-specific move, Dec 2024 type), skip the cycle entirely.
10. **Neutral or positive:** if btc24h > −2% and BTC range24 is normal, use the full regime from rules 3-5.

### Cost control (turnover discipline)
11. Book every simulated side at 0.05% fee **plus** estimated slippage: 0.02% for BTC/ETH, 0.05-0.10% for alts, or a measured value from the orderbook API.
12. **Hold, don't churn:** if a held coin is still in the selected set, keep it. No sell and re-buy.
13. **Replacement hysteresis:** replace an incumbent only if the challenger's score beats it by a pre-set margin. The minimum required expected edge is at least 0.25% gross, which is about 2x the round-trip cost.
14. Target average turnover of 50% or less of the book per cycle. Report gross vs net PnL and cost drag per day.

### Pause rules (survival and "is it broken?" checks)
15. **Daily loss stop:** if equity is down 3% or more from the start of the KST day, stop opening positions for the rest of that day.
16. **Drawdown tiers** from the equity peak:

    | Drawdown | Action |
    |---|---|
    | −8% | Halve sizes |
    | −12% | Max 1 position, BTC/ETH only |
    | −15% | Full pause for 24h (6 cycles), then restart at half size and review |

17. **Streak rule (secondary):** after 6 consecutive losing *cycles* (portfolio level), skip 1 cycle. Streaks alone are weak evidence (section 3), so this is a cool-down, not a verdict.
18. **Data/exchange anomaly:** if Upbit data is stale, an order or price gap exceeds 5% from the last trade, or a 유의 종목 (investment caution) or delisting notice appears, close or avoid that coin.

### Evaluation (skill vs luck)
19. **Unit of evaluation** = net portfolio return per 4h cycle, including idle cycles counted as 0. Track a benchmark of the same exposure in BTC (and equal-weight top 3 by val24) over the same cycles.
20. **Minimum sample:**
    - Make no judgement of skill before **at least 540 cycles (90 days)**.
    - Treat the strategy as "plausibly skilled" only if the net t-stat is at least 2 at **at least 900 cycles (about 150 days)**.
    - Treat it as "trusted" only if t ≥ 3 (Harvey-Liu-Zhu) or DSR ≥ 0.95 at **at least about 2,000 cycles (about 1 year)**.
    - Use Newey-West or block-bootstrap standard errors.
21. **Count every variant:** log each prompt, threshold or feature change as a new trial. Feed the cumulative trial count N into the DSR, and reset the sample clock when the strategy changes materially.
22. **Kill criteria:** kill or redesign if any of these holds:
    - After 540 cycles, net mean ≤ 0 and the gross edge is below the cost estimate.
    - Excess return over the BTC benchmark has t < 0 after 900 cycles.
    - Max drawdown exceeds 1.5x the drawdown predicted by the volatility target.
23. **Regime breakdown:** report performance separately for the risk-off, high-vol and normal regimes and for alts vs BTC/ETH. Edge confined to one bull regime is not skill.
