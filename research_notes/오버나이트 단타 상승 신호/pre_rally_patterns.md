# Price/Volume Patterns Said to Precede Short-Term Stock Rises: Evidence vs. Folklore (and Decay)

Scope: 1-day to 1-week predictors relevant to an agent that BUYS AT THE CLOSE and SELLS AT THE NEXT OPEN (captures only the close-to-open / overnight return). Universes: Nasdaq-100, KOSPI200, KOSDAQ, Korean ETFs (incl. leveraged/inverse).

Evidence-strength legend: **Strong** = peer-reviewed top journal + replicated/out-of-sample; **Moderate** = peer-reviewed but limited replication, or mainly small-cap; **Weak** = single study, working paper, practitioner backtest; **Folklore** = popular claim with no rigorous support or with rigorous negative results.

Source note: most findings below came from abstracts, repositories, and summaries retrieved in this session (Nov 2026), not full-text tables. Items marked "(training knowledge, not re-verified)" are canonical citations whose DOI links I supply from memory. Practitioner sources (Alpha Architect, Quantpedia, CXO, StockCharts) are labelled.

---

## 1. Short-term reversal vs. momentum, and the overnight/intraday split

### Takeaway
Classic 1-day/1-week/1-month reversal (losers bounce) is real but is mostly compensation for providing liquidity. It is concentrated in illiquid, small, low-turnover stocks and high-VIX periods, and it is weak after costs in large caps unless you use residual (factor/industry-adjusted) versions. In large, liquid, high-turnover stocks, last month's winners tend to keep winning (short-term momentum). Whether reversal profits are earned overnight or intraday is disputed. For a close-to-open holder, the best-supported overnight-specific facts are these: momentum-type profits accrue overnight (Lou-Polk-Skouras), and high-attention stocks get positive overnight returns followed by intraday reversal (Berkman et al.).

### Cited Findings
- 1-week (Lehmann 1990) and 1-month (Jegadeesh 1990) reversal: past losers outperform past winners over the next week/month. Strong historically. (training knowledge, not re-verified) — [Jegadeesh 1990 JF](https://doi.org/10.1111/j.1540-6261.1990.tb05110.x); [Lehmann 1990 QJE](https://doi.org/10.2307/2937816)
- Nagel (RFS 2012, 25(7):2005-2039) treats reversal-strategy returns as the return to liquidity provision. The expected return is strongly time-varying and predictable with the VIX, and it spikes in turmoil (2007-09). Even industry-portfolio reversal, which earns little unconditionally, earns high returns and Sharpe ratios when VIX is high. Strong. — [NBER w17653](https://www.nber.org/papers/w17653); [RePEc RFS](https://econpapers.repec.org/RePEc:oup:rfinst:v:25:y:2012:i:7:p:2005-2039)
- Medhat & Schmeling (RFS 2022, 35(3):1480-1526) double-sort last month's return by share turnover. Low-turnover stocks show significant short-term REVERSAL, while high-turnover stocks show short-term MOMENTUM that is as profitable and persistent as standard momentum. Short-term momentum survives transaction costs and is strongest among the largest, most liquid, most covered stocks. Strong (top journal; the horizon is 1 month, not 1 day). — [RePEc](https://econpapers.repec.org/RePEc:oup:rfinst:v:35:y:2022:i:3:p:1480-1526.); [CEPR DP15857](https://repec.cepr.org/repec/cpr/ceprdp/DP15857.pdf); practitioner summary [Alpha Architect](https://alphaarchitect.com/short-term-momentum/)
- Residual reversal (Blitz, Huij, Lansdorp & Verbeek, JFM 2013): reversal on factor-model residual returns earns about 2x the risk-adjusted return of conventional reversal. It is significant NET of trading costs even when restricted to large caps post-1990. Moderate-Strong. — [IDEAS](https://ideas.repec.org/a/eee/finmar/v16y2013i3p477-504.html)
- Da, Liu & Schaumburg (NY Fed SR 513): of the reversal profit, only the within-industry residual component tied to "nonfundamental" price changes is significant. Over 1982-2009 a residual-based reversal earns about 3x the standard strategy. Moderate. — [NY Fed SR513](https://www.newyorkfed.org/research/staff_reports/sr513.html)
- Intra-industry reversal earns 0.97%/month (1968-2010) vs. 0.63% for unconditional reversal. Industries themselves show momentum, not reversal. Moderate. — [NUS working paper](https://web2-bschool.nus.edu.sg/wp-content/uploads/media_rp/publications/BwXb81392625636.pdf); industry momentum original: [Moskowitz & Grinblatt 1999 JF](https://doi.org/10.1111/0022-1082.00146) (training knowledge, not re-verified)
- Lou, Polk & Skouras (JFE 2019, 134(1):192-213), 14 strategies: profits sit either entirely overnight or entirely intraday, usually with opposite signs. Momentum (and, per the abstract, reversal) profits are earned overnight. Institutions trade intraday and against momentum, while individuals trade overnight. Strong. — [LSE PDF](https://personal.lse.ac.uk/polk/research/TugOfWar.pdf); [RePEc](https://econpapers.repec.org/RePEc:eee:jfinec:v:134:y:2019:i:1:p:192-213)
- Conflicting results on reversal timing: Miwa finds short-term reversal comes mainly from INTRADAY returns (which reverse the next week), not overnight. It is stronger in illiquid stocks and volatile markets and is not strengthened by news (practitioner summary of an SSRN paper). — [Quantpedia](https://quantpedia.com/short-term-return-reversals-and-intraday-transactions/). Barardehi, Bogousslavsky & Muravyev (1926-2019): sorting on past INTRADAY returns gives short-term reversal and momentum, while sorting on past OVERNIGHT returns gives only long-term reversal. Overnight returns are news-driven and intraday returns trading-driven. Moderate. — [Illinois Experts](https://experts.illinois.edu/en/publications/what-drives-momentum-and-reversal-evidence-from-day-and-night-sig/)
- Berkman, Koch, Tuttle & Zhang (JFQA 2012, 47(4):715-741, sample 1996-2008): returns are positive overnight and reverse intraday because the opening price is high relative to intraday prices, driven by attention-driven retail buying at the open. The effect is stronger for high-attention stocks (big prior-day moves or volume). Preliminary magnitudes are about +10 bp overnight and -7 bp intraday on average. High-attention, low-institutional-ownership stocks show +0.2-0.3% overnight and -0.2-0.4% intraday (secondary summary). Strong. — [Cambridge JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/paying-attention-overnight-returns-and-the-hidden-cost-of-buying-at-the-open/F9AAD159B512C651F09D5D52011D88E0); [KU PDF](https://kuscholarworks.ku.edu/bitstream/1808/10965/1/Koch_Paying%20Attention.pdf); [CXO (practitioner)](https://www.cxoadvisory.com/calendar-effects/the-lure-of-trading-at-the-open/)
- An overnight-to-intraday "gap-fade" (gap-up stocks give back part of the gain intraday) is strongest in small, illiquid stocks and looks like a structural feature of opening price formation rather than an exploitable inefficiency. Weak (master's thesis). — [Turku thesis](https://www.utupub.fi/bitstreams/88057d2a-1ee8-4c05-9592-c535a21b502c/download)
- Practitioner test: an overnight-only SPY strategy's historic gains are almost totally eliminated by even small trading costs. Weak (practitioner). — [CXO](https://www.cxoadvisory.com/calendar-effects/the-lure-of-trading-at-the-open/)
- Korea, overnight vs. intraday:
  - Individual investors' trades respond NEGATIVELY to overnight returns (contrarian / "daytime reversal"), while domestic and foreign institutions are positive-feedback traders (Ham, Ryu, Webb & Yu, FRL 2023). Moderate. — [IDEAS](https://ideas.repec.org/a/eee/finlet/v54y2023ics1544612323001526.html)
  - US market returns are positively correlated with the Korean overnight return and negatively with the Korean intraday return, attributed to contrarian individuals (Park & Yi 2011, cited). Moderate. — [Durham repository](https://durham-repository.worktribe.com/OutputFile/1402814)
  - KOSPI200 futures overreaction to the S&P 500 (2000-2009) disappeared after overnight futures were introduced in 2009, so this effect decayed. Moderate. — same source
  - Korean firms with high overnight returns outperform low-overnight-return firms in the SHORT term but underperform in the long term (Sustainability 2019). Moderate-Weak. — [MDPI](https://www.mdpi.com/2071-1050/11/13/3718)

### Inferences
- For a close-to-open holder, "buy today's loser for a bounce" is not well supported in Nasdaq-100 or KOSPI200 names. Reversal is a liquidity-provision premium that lives mostly in illiquid stocks and high-VIX regimes. It may be realized intraday rather than overnight (Miwa), and its gross edge is a few bp/day against costs.
- The overnight-specific evidence (LPS 2019, Berkman 2012, Korea 2019/2023) points the other way. High-attention, high-turnover, recent-winner stocks tend to have positive close-to-open returns, and the giveback comes intraday after the open. This fits "buy at close, sell at open" better than reversal does, but the edge is thin (tens of bp at best) and partly an artifact of opening-auction pricing.
- In Korea, retail contrarianism during the day and institutional positive feedback suggest that intraday dips in strong stocks get bought by retail. This is not a direct close-to-open signal.

### Gaps
- No exact daily overnight-return magnitudes for Nasdaq-100 or KOSPI200 subsets were found. The LPS anomaly-by-anomaly tables were not read.
- Post-2015 evidence on 1-day reversal in large caps specifically was not located.
- The conflict between Miwa (intraday reversal) and LPS (overnight reversal profits) is unresolved; the two use different horizons and definitions.

---

## 2. Volume signals: high-volume return premium, abnormal volume, volume x return

### Takeaway
Abnormally high volume over a day or week predicts higher subsequent returns (high-volume return premium, HVRP) in the US over roughly 50 days, attributed to visibility and investor recognition. The effect is small per day and was documented mainly at weekly-or-longer horizons. Korean evidence is mixed: one early study found HVRP (stronger in large caps), a later one a LOW-volume premium, and another found that abnormal-volume event days are followed by REVERSALS. Volume is better used as a conditioner (turnover splits reversal vs. momentum) than as a standalone buy trigger.

### Cited Findings
- Gervais, Kaniel & Mingelgrin (JF 2001, 56(3):877-919), NYSE: extreme abnormal volume over a day or week is followed by significantly higher returns over the next ~50 days. The premium is not explained by risk and is consistent with Merton's (1987) investor-recognition / visibility hypothesis. Strong (original). — [RePEc](https://econpapers.repec.org/RePEc:bla:jfinan:v:56:y:2001:i:3:p:877-919); [Wharton WP](https://rodneywhitecenter.wharton.upenn.edu/wp-content/uploads/2014/04/9901.pdf)
- Kaniel, Ozoguz & Starks (2012): HVRP is generally observed across developed markets. Moderate. — cited in [arXiv 2512.14134](https://arxiv.org/html/2512.14134v1)
- HVRP is linked to economic fundamentals (JFE 2021, 140(1):325-345). Moderate. — [IDEAS](https://ideas.repec.org/a/eee/jfinec/v140y2021i1p325-345.html)
- Korea:
  - An et al. (2006), KOSPI 2001-2003: HVRP verified, stronger in large caps. Weak-Moderate. — cited in [arXiv 2512.14134](https://arxiv.org/html/2512.14134v1)
  - Chae & Kang (2019): a LOW-volume return premium in Korea, contradicting global evidence (cited, not verified). Weak. — same source; also [KAIST record](https://dspace.kaist.ac.kr/handle/10203/265619)
  - KOSPI distribution sector, 2004-2022: abnormally LARGE event-day volume is followed by REVERSALS of the event-day return, while abnormally small volume shows no clear drift. Weak. — [KoreaScience](https://www.koreascience.or.kr/article/JAKO202308156805283.pdf)
  - 2020-2024 preprint: institutional buying intensity (scaled by market cap) predicts returns monotonically (top quartile about +10-12% CAR over 50 days), while retail flow intensity predicts nothing. Weak (non-peer-reviewed). — [arXiv 2512.14134](https://arxiv.org/html/2512.14134v1)
- Lee & Swaminathan (JF 2000): past trading volume predicts the magnitude and persistence of price momentum. High-volume winners have weaker future returns over longer horizons, and low-volume losers stronger ones ("momentum life cycle"). Horizon is months, not days. Strong (original). (training knowledge, not re-verified) — [Lee & Swaminathan 2000 JF](https://doi.org/10.1111/0022-1082.00280)
- Turnover as conditioner at the 1-month horizon (Medhat & Schmeling 2022): high turnover gives momentum and low turnover gives reversal, strongest in large liquid stocks (see Section 1). Strong. — [RePEc](https://econpapers.repec.org/RePEc:oup:rfinst:v:35:y:2022:i:3:p:1480-1526.)
- Attention: high-attention stocks (large prior-day volume or returns) get retail buying at the open, which produces higher overnight returns that reverse intraday (Berkman et al. 2012). Strong. — [Cambridge JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/paying-attention-overnight-returns-and-the-hidden-cost-of-buying-at-the-open/F9AAD159B512C651F09D5D52011D88E0)

### Inferences
- A volume ratio above about 2x the 20-day average on a day the stock closes UP is the closest observable proxy to "high attention + high turnover." The literature suggests this favors continuation over the next ~1 day overnight (attention buying at the open) and possibly weeks (HVRP). Expect noise per trade and a small average effect.
- In Korea, an abnormal-volume spike may be followed by reversal (KOSPI sector study; the low-volume premium). Validate the sign locally before relying on it, and do not port the US HVRP sign blindly to KOSDAQ.

### Gaps
- No study was found that measures HVRP specifically on the next close-to-open return.
- Korean HVRP/LVRP magnitudes and KOSDAQ-specific results were not retrieved.

---

## 3. Volatility contraction then breakout (NR7, inside days, Bollinger squeeze); 52-week high; new-high breakouts

### Takeaway
No peer-reviewed evidence was found that NR7, inside days, or Bollinger squeezes predict DIRECTIONAL returns in equities. Volatility compression does tend to precede volatility expansion (volatility clustering and mean reversion), but expansion is not direction. 52-week-high proximity (George & Hwang 2004) is a robust intermediate-horizon (6-12 month) momentum predictor, not a demonstrated 1-day signal, and short-horizon evidence after hitting new highs is mixed, including reversals in some markets.

### Cited Findings
- NR4/NR7 "contraction before expansion" claims appear only on trading-platform indicator pages and in trader anecdotes. Folklore (untested). — [TradingView NR7 ideas](https://www.tradingview.com/ideas/nr7)
- One practitioner backtest (StockCharts / Art's Charts, 2017) of a Bollinger-squeeze system on S&P 1500 stocks, using a trend filter plus a StochRSI trigger, claimed outperformance over buy-and-hold. The author himself concludes "caveat emptor." It is a single in-sample backtest with no multiple-testing control. Weak/Folklore. — [StockCharts](https://stockcharts.com/articles/arthurhill/2017/03/systemtrader---testing-a-bollinger-band-squeeze-system-for-stocks-in-the-sp-1500-.html)
- George & Hwang (JF 2004): nearness to the 52-week high predicts future returns better than past returns. Long stocks near their 52-week high and short those far from it; about 0.45%/month in the US (as cited later). Horizon is intermediate (months). Strong (for months). — [Alpha Architect (practitioner)](https://alphaarchitect.com/2014/11/the-secret-to-momentum-is-the-52-week-high); [SUFE abstract](https://academicnewsletter.sufe.edu.cn/info/361244)
- Short-horizon after 52-week highs: the Saudi market shows short-term REVERSALS after stocks reach 52-week highs. An informal trading write-up claims buying new 52-week highs gives poor results in 5-10 day windows (unverified). Weak. — [Brunel repository](https://bura.brunel.ac.uk/bitstream/2438/31239/1/FullText.pdf); [TradingView write-up (informal)](https://jp.tradingview.com/chart/DJA/CS3bA7T1-52-Week-High-Effect)

### Inferences
- Treat "squeeze then breakout" as folklore for direction. A narrow-range day mainly implies that tomorrow's range is likely wider, which raises gap risk for an overnight holder.
- Nearness to the 52-week high can be a mild tie-breaker favoring continuation, consistent with momentum accruing overnight (LPS). It is not a 1-day trigger, and the agent's feature set cannot compute it anyway (no 52-week data in the allowed features).

### Gaps
- No rigorous academic test of NR7 or inside days on equities was found. Absence of evidence after targeted searching is itself informative.
- No study of 1-day returns after a fresh 52-week-high breakout in US large caps or Korea was found.

---

## 4. Large single-day moves: next-day behavior; news vs. no-news; MAX/lottery

### Takeaway
Big moves WITH public news or information tend to drift in the same direction, especially bad news. Big moves WITHOUT news tend to reverse. Both effects are concentrated in smaller, illiquid stocks. Stocks with extreme recent single-day gains (high MAX) subsequently UNDERPERFORM over the following month: lottery demand or overreaction. For an overnight holder, chasing a no-news, extreme up-day in a small or lottery-like stock is the worst-supported trade. A news-backed up-move in a liquid stock is the better-supported one.

### Cited Findings
- Chan (JFE 2003, 70(2):223-260), ~1,557 stocks, 1980-99: stocks with bad public news keep drifting down (weaker drift for good news). Extreme moves with no identifiable news tend to REVERSE. Both persist after risk adjustment but appear mainly in smaller, more illiquid stocks. Strong (with a small-cap caveat). — [RePEc](https://econpapers.repec.org/RePEc:eee:jfinec:v:70:y:2003:i:2:p:223-260); [Jackson & Johnson 2006 summary](https://timothyjohnson.web.illinois.edu/papers/JB_2006.pdf)
- Savor (JFE 2012, 106(3):635-659): major price events accompanied by information (proxied by at least one analyst report) are followed by DRIFT, while no-information events REVERSE. Moves in the same direction as analyst recommendations show momentum, and moves against them reverse. The CFA digest cites 35% abnormal returns for a portfolio strategy (unverified, horizon not daily). Strong. — [RePEc](https://econpapers.repec.org/RePEc:eee:jfinec:v:106:y:2012:i:3:p:635-659); [CFA digest](https://rpc.cfainstitute.org/research/cfa-digest/2013/02/stock-returns-after-major-price-shocks-the-impact-of-information-digest-summary); [Wharton draft](https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Draft20111215p_edited.pdf)
- Bali, Cakici & Whitelaw (JFE 2011, 99): stocks with the highest maximum daily return over the past month have significantly NEGATIVE subsequent risk-adjusted returns. The effect is driven by the low returns of high-MAX stocks, which have low institutional ownership and attract individuals. Strong. — [Alpha Architect (practitioner)](https://alphaarchitect.com/hot-off-the-jfe-press-maxing-out-your-returns/); [Fong chapter](https://econpapers.repec.org/RePEc:pal:palchp:978-1-137-38173-6_7)
- Gorman, Akhtar, Durand & Gould (2022): post-high-MAX underperformance is general and does not depend on stocks being lottery-like ex-ante, which points to overreaction. Moderate. — [IDEAS](https://ideas.repec.org/a/now/jnlcfr/104.00000123.html)
- Price limits (relevant to Korea's ±30% daily limit) distort MAX. A modified MAX may proxy arbitrage risk (Hung & Yang 2018). Moderate. — [RePEc FinMar](https://econpapers.repec.org/RePEc:eee:finmar:v:41:y:2018:i:c:p:77-91); [Oregon State](https://business.oregonstate.edu/faculty-and-research/research/publications-list/max-effect-lottery-stocks-price-limits-and-limits)
- Analyst revisions immediately after large price shocks are associated with momentum, implying the original move was information-based. Moderate. — [core.ac.uk](https://core.ac.uk/download/132270865.pdf)

### Inferences
- The agent cannot see news directly. Plausible proxies are high trading value or volume (information plus attention) and large-cap status. A huge up-move on modest volume in a small KOSDAQ name is closer to "no-news / lottery," which argues for avoiding it.
- The MAX effect works at a 1-month horizon against high-MAX stocks. Overnight, attention buying can still lift the open (Berkman), so the two effects work on different horizons. The defensible stance is to avoid holding extreme-day KOSDAQ lottery names beyond the next open, and not to treat them as a source of overnight alpha.

### Gaps
- Next-day (close-to-open) returns after big up days in Nasdaq-100 or KOSPI200, split by news, were not found.
- Korean MAX-effect magnitudes were not retrieved.

---

## 5. Alpha decay, data snooping, replication, and costs

### Takeaway
Published anomalies lose roughly a quarter of their returns out-of-sample and about half (around 58%) after publication in the US. Most anomalies fail stricter t-hurdles once microcaps are neutralized. Expected post-2005 anomaly returns net of spreads are near zero on average. High-turnover strategies, including short-term reversal, rarely survive costs. Interestingly, the post-publication decline was not found in 38 non-US markets.

### Cited Findings
- McLean & Pontiff (JF 2016), 97 predictors: returns are about 26% lower out-of-sample and about 58% lower post-publication, attributed to both data mining and informed arbitrage. Strong. — [HU Berlin (Jacobs & Müller)](https://www.wiwi.hu-berlin.de/en/Professorships/bwl/finance/seminars/papers-fin-acc-res-seminars/17s/jacobs.pdf); [Pontiff Ivey PDF](https://ivey.uwo.ca/media/3775549/pontiff.pdf); (training knowledge, not re-verified) [JF DOI](https://doi.org/10.1111/jofi.12365)
- Jacobs & Müller: 241 anomalies in 39 markets. The US matches McLean-Pontiff, but none of the 38 international markets shows a reliable post-publication decline. Moderate-Strong. This is relevant to Korea: published anomalies may decay less there, but costs and limits still apply. — [HU Berlin PDF](https://www.wiwi.hu-berlin.de/en/Professorships/bwl/finance/seminars/papers-fin-acc-res-seminars/17s/jacobs.pdf)
- Post-publication deterioration exceeds publication bias by about 24 bp/month. Moderate. — [Fed FEDS 2020-039](https://www.federalreserve.gov/econres/feds/files/2020039pap.pdf)
- Harvey, Liu & Zhu (RFS 2016, 29(1):5-68): given hundreds of tested factors, a new factor needs t > ~3.0, and most claimed findings are likely false. Strong. — [NBER w20592](https://nber.org/papers/w20592); [SSRN](https://papers.ssrn.com/abstract=2513152)
- Hou, Xue & Zhang (RFS 2020, 33(5)): with NYSE breakpoints and value weighting (microcaps neutralized), 65% of 452 anomalies fail |t| >= 1.96 and 82% fail t >= 2.78. Only 43% fail if microcaps "run amok," so many anomalies live in microcaps. Strong. — [IDEAS](https://ideas.repec.org/a/oup/rfinst/v33y2020i5p2019-2133..html); [Chen & Zimmermann reply, FEDS 2021-037](https://www.federalreserve.gov/econres/feds/files/2021-037pap.pdf)
- Chen & Velikov: accounting for effective spreads, post-publication effects, and modern trading technology, the expected anomaly return post-2005 is a negligible ~8 bp/month, even before price impact and short fees. Strong. — [Fed FEDS 2020-039](https://www.federalreserve.gov/econres/feds/files/2020039pap.pdf)
- Novy-Marx & Velikov (RFS 2016): most anomalies with turnover below 50%/month earn significant net spreads with cost mitigation, but few with higher turnover do. A buy/hold spread (stricter entry than exit) is the most effective mitigation. Short-term reversal is a high-turnover strategy. Strong. — [NBER w20721](https://www.nber.org/papers/w20721); [PDF](https://mysimon.rochester.edu/novy-marx/research/ToAatTC.pdf)
- Exceptions reported to survive costs: short-term momentum among high-turnover large caps (Medhat & Schmeling 2022), and residual reversal net of costs in large caps post-1990 (Blitz et al. 2013). Moderate-Strong. — [RePEc M&S](https://econpapers.repec.org/RePEc:oup:rfinst:v:35:y:2022:i:3:p:1480-1526.); [IDEAS Blitz](https://ideas.repec.org/a/eee/finmar/v16y2013i3p477-504.html)
- A Korean example of decay: the KOSPI200 futures overreaction to the S&P 500 vanished after overnight futures were introduced in 2009. Moderate. — [Durham repository](https://durham-repository.worktribe.com/OutputFile/1402814)
- Replication database: Open Source Asset Pricing (Chen & Zimmermann) provides open signal code and returns for checking any anomaly. — [openassetpricing.com](https://www.openassetpricing.com/) (training knowledge, not re-verified)

### Inferences
- A daily close-to-open strategy turns over about 100% per day, which is far above the 50%/month threshold where Novy-Marx & Velikov find anomalies stop surviving costs. Any rule must clear about 2x the half-spread plus fees and taxes. Korean equity sell-side transaction tax (around 0.15-0.2% in 2024-2026; training knowledge, verify current rate) is a large hurdle. ETFs are exempt from the transaction tax, which is a material structural advantage for ETF overnight trading in Korea.
- What still works after decay (best-supported): conditioning on turnover (momentum in high-turnover large caps), residual/industry-adjusted reversal (weekly or monthly, not daily), the information-vs-no-information distinction for big moves, and the overnight vs. intraday clientele split.

### Gaps
- Post-2020 OOS evidence for daily reversal specifically was not found.
- Korean anomaly decay beyond Jacobs-Müller's cross-country result was not found.

---

## 6. Popular technical analysis (MA rules, RSI, MACD, candlesticks, chart patterns)

### Takeaway
Simple moving-average and trading-range rules looked profitable on the DJIA up to 1986 (BLL 1992). After a data-snooping correction and out-of-sample (1987-1996), they lost their power in major US indices. Lo-Mamaysky-Wang (2000) found that some chart patterns carry statistically incremental information about return distributions, but not demonstrated trading profits. Candlestick patterns fail rigorous tests on large US stocks. RSI-oversold and MACD-cross have no credible peer-reviewed support as standalone large-cap predictors. Folklore.

### Cited Findings
- Brock, Lakonishok & LeBaron (1992): 26 simple MA and trading-range rules on the DJIA appeared to predict returns. The authors themselves warned that the dangers of data snooping are immense. Moderate (in-sample). — cited in [Sullivan-Timmermann-White PDF](https://bashtage.github.io/kevinsheppard.com/files/teaching/mfe/advanced-econometrics/Sullivan_Timmermann_White.pdf)
- Sullivan, Timmermann & White (JF 1999, 54(5):1647-1691): the expanded universe of rules on 100 years of DJIA data was tested with a White's Reality Check bootstrap. Out-of-sample (1987-1996) the rules were not successful, and they lost predictive power for major US indices after the mid-1980s. Strong (negative). — [RePEc](https://econpapers.repec.org/RePEc:bla:jfinan:v:54:y:1999:i:5:p:1647-1691); [LSE](https://researchonline.lse.ac.uk/id/eprint/119144)
- Lo, Mamaysky & Wang (JF 2000), US stocks 1962-1996, kernel-regression pattern detection: several technical patterns provide incremental distributional information. Traditional head-and-shoulders may not be optimal, and statistical significance does not equal trading profit. Moderate (statistical, not economic). — [NBER w7613](https://www.nber.org/papers/w7613); [MIT](https://web.mit.edu/Alo/www/Papers/techanal.html); [CFA digest](https://rpc.cfainstitute.org/-/media/documents/article/cfa-digest/2001/dig-v31-n1-811-pdf.pdf)
- Candlesticks: Marshall, Young & Rose tested 28 signals with 10-day holding periods on DJIA stocks (1992-2002). Bootstrap tests found no predictive value, and the strategies are not profitable for large US stocks. Strong (negative). A Taiwan study found some value, which is market-specific. — [Massey PDF](https://mro.massey.ac.nz/bitstreams/7afc8049-23a1-4fe9-ac3a-792d6403ef1c/download); [IDEAS JFT](https://ideas.repec.org/a/ris/jofitr/0834.html); [CXO "Candlesticks? Fiddlesticks!" (practitioner)](https://www.cxoadvisory.com/technical-trading/candlesticks-fiddlesticks/); 1-day candlesticks on DJIA-30: [Applied Economics 2016](https://ideas.repec.org/a/taf/applec/v48y2016i35p3345-3354.html)
- RSI oversold / MACD cross: no peer-reviewed large-cap evidence surfaced in this session. Folklore. Note that "RSI oversold" is mechanically a short-horizon reversal signal, so any real edge it has is the illiquidity-concentrated reversal premium from Section 1.

### Inferences
- Do not encode RSI, MACD, or candlestick rules as alpha. If used at all, treat them as restatements of reversal or momentum, which are better measured directly by the 5-day return and intraday change.

### Gaps
- No rigorous post-2010 test of RSI or MACD on Nasdaq-100 or KOSPI200 was found.

---

## Candidate rules (decision-time features only; exit at next open)

Allowed features: intraday change % (open-to-close or prior-close-to-close), position in the day's high-low range (close location value, CLV = (close - low) / (high - low)), volume ratio vs. 20-day average (VR), 5-day return (R5), trading value (TV), leveraged/inverse flag (LEV).

These are HYPOTHESES consistent with the literature above, not validated rules. Each needs a local backtest with realistic open-auction slippage, fees, and Korean transaction tax. Use a stricter entry than the minimum (Novy-Marx & Velikov buy/hold-spread logic).

1. **Liquidity gate (always on).** Trade only names in the top tier of trading value: Nasdaq-100 constituents; KOSPI200 / large ETFs above a TV threshold (e.g., at least ₩10bn/day). Exclude small KOSDAQ names. Rationale: reversal, news/no-news effects, the gap-fade, and most anomalies live in small, illiquid stocks (Chan 2003; Hou-Xue-Zhang 2020; Miwa), and costs kill high-turnover signals (Novy-Marx & Velikov 2016; Chen & Velikov). Strength: Strong.
2. **"Attention + strength" continuation (primary long candidate).** Intraday change between +1% and +5%, CLV ≥ 0.8 (closing near the high), VR ≥ 1.5-2.0, R5 > 0 but not extreme (e.g., R5 < +12%). Rationale: high-turnover winners show short-term momentum in large caps (Medhat & Schmeling 2022), momentum profits accrue overnight (LPS 2019), and high-attention stocks get opening-auction buying (Berkman 2012), so selling AT the open is exactly where that buying lands. Strength: Moderate. Expected edge is small (bp to tens of bp).
3. **Avoid extreme / lottery days.** Skip if intraday change ≥ +8% (US) or near the price limit (Korea, ±30%), or if the up-day comes on low VR (< 1.0) in a mid/small cap. Rationale: MAX effect (Bali-Cakici-Whitelaw 2011), no-news big moves reverse (Chan 2003; Savor 2012), price limits distort these signals (Hung & Yang 2018). Strength: Moderate-Strong for avoidance.
4. **No "buy the dip" overnight in large caps by default.** Large intraday drops (≤ -3%) with CLV ≤ 0.2 are NOT a long signal unless (a) VR is low (low-turnover reversal per Medhat & Schmeling) and (b) the market is in a high-VIX regime (Nagel 2012). Even then, reversal may be realized intraday rather than overnight (Miwa). Strength: Moderate (conditional). Paper-trade separately as an experimental bucket.
5. **Leveraged/inverse ETFs (LEV = true).** Do not treat the end-of-day rebalancing flow (buying into strong-up closes, selling into down closes) as overnight alpha. Its price pressure lands at the close, so a close buyer pays for it and may face partial reversal at the open. Evidence is disputed: Cheng & Madhavan vs. a "spurious" critique noting that LETFs are about 2% of end-of-day volume. — [Fed FEDS 2013-48](https://www.federalreserve.gov/pubs/feds/2013/201348/201348pap.pdf); [UVA thesis](https://libraetd.lib.virginia.edu/public_view/1n79h438n). Also penalize for volatility decay and wide overnight gaps. Prefer unlevered index ETFs for any overnight beta. Korean ETFs avoid the stock transaction tax, which is a structural plus. Strength: Weak-Moderate.
6. **Ignore folklore features.** No NR7, inside-day, squeeze, RSI, MACD, or candlestick triggers (Sections 3 and 6). Strength: Strong negative evidence or no evidence.
7. **Korea sign check before deployment.** Korean evidence shows individual-investor contrarian daytime trading, a possible low-volume premium, and reversal after abnormal-volume days in one sector study. Run rule 2 separately on KOSPI200 vs. Nasdaq-100 and require t > 3 (Harvey-Liu-Zhu) on out-of-sample paper results before trusting it. Strength: methodological.
8. **Decay discipline.** Assume any backtested edge shrinks about 50% live (McLean-Pontiff). Require gross expected edge > 2x round-trip cost. Re-evaluate monthly and retire a rule if its rolling 3-month net return is ≤ 0.
