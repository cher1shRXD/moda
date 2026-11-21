# Scheduled Events and Risk Management for Overnight (Close-to-Next-Open) Holding — US Nasdaq-100 and Korean KOSPI200/ETFs/Surge Stocks

Research date: 2026-11-21. Evidence strength tags: **[strong]** = peer-reviewed and replicated / official data; **[moderate]** = single peer-reviewed study or well-cited working paper; **[weak]** = working paper with no replication, news, practitioner or blog; **[folklore]** = widely repeated, little or no rigorous support.

---

## Q1. Earnings announcements: returns and gap risk of holding into earnings (US and Korea)

### Takeaway
Holding a stock into a scheduled earnings release earns a small *average* premium (Frazzini & Lamont, Barber et al.), and because most US releases now come after the close or before the open, that premium and the event's large two-sided gap both land in the close-to-open window. For a one-night strategy the expected premium (tens of bp at most) is tiny next to the gap variance, so the main effect of holding into earnings is **far more variance**, not reliable edge. Exclude it by default or size it as a separate, very small bucket.

### Cited Findings
- Frazzini & Lamont (NBER WP 13090, 2007): stock prices tend to rise around scheduled earnings dates. Monthly strategies built on expected announcement months earned excess returns of 7% to 18% per year. The authors attribute this to small-investor buying when the announcement grabs attention. **[strong: published, widely replicated]** — [NBER](https://www.nber.org/papers/w13090); [paper PDF](https://pages.stern.nyu.edu/~afrazzin/pdf/The%20earnings%20announcement%20premium%20and%20trading%20volume%20-%20Frazzini%20and%20Lamont.pdf); [NBER Digest 2008](https://www.nber.org/digest/mar08/stocks-rise-around-earnings-announcements)
- Barber, De George, Lehavy & Trueman, global study of 46 countries: attention to firms rises around earnings releases, and they find no evidence that higher systematic or idiosyncratic risk drives the premium. **[strong]** — [Barber et al. (TAU seminar PDF)](https://en-coller.tau.ac.il/sites/nihul_en.tau.ac.il/files/media_server/Recanati/management/seminars/account/barber.pdf)
- "The Disappearing Earnings Announcement Premium" (2020 conference paper) reports that the premium has weakened in recent data, and its evidence fits uncertainty-based explanations better than limited-attention ones. **[weak–moderate: conference paper]** — [IIMB ARC 2020](https://www.iimb.ac.in/ARC2020/Papers/The_Disappearing_Earnings_Announcement_Premium.pdf)
- Recent working paper (SSRN 4765828, 2024): most US earnings announcements now come after the close, which links post-earnings overnight trading to a higher overnight risk premium and a pronounced average overnight drift after earnings. Overnight is defined as 4:00pm close to 9:30am open. **[weak: working paper, read via a scraped copy]** — [Scribd copy of SSRN 4765828](https://www.scribd.com/document/721180055/SSRN-id4765828)
- Overnight returns are especially large after extreme absolute earnings surprises, and intraday trading often reverses part of the overnight move after large negative surprises. **[weak–moderate]** — [same source cluster, SSRN 3293638 copy](https://www.scribd.com/document/721180051/SSRN-id3293638)
- Hourly decompositions of US equity returns find the opening return is mainly tied to macro and earnings announcements. **[moderate]** — [FMG DP961 (2026-07)](https://www.fmg.ac.uk/sites/default/files/2026-07/DP961.pdf)
- Savor & Wilson (2011 draft) relate the earnings announcement premium to systematic risk: announcing firms earn a premium. **[moderate–strong: draft version retrieved; published version's venue not verified this session]** — [Wharton draft](https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Draft20111215p_edited.pdf)
- Korea: 잠정실적 (preliminary earnings, 공정공시) are often filed right at or just after the 15:30 close. Korean news cases (Samsung Card, SK hynix, Shinsegae) attribute sharp declines to releases made "장 마감 직후/직전" (just after or before the close), with foreign and institutional investors selling together. The timestamps in these articles are inconsistent. **[weak: news]** — [JKN news 949505](https://news.jkn.co.kr/post/949505); [JKN 949418](https://news.jkn.co.kr/post/949418)
- Kim (2018, koreascience) studies post-announcement drift after 잠정실적 disclosures and finds that results depend on how the disclosure timing is defined. **[moderate]** — [koreascience JAKO201823965854148](https://koreascience.or.kr/article/JAKO201823965854148.pdf)

### Inferences
- For close-to-open, earnings nights are bimodal, high-variance events. An annual premium of a few percent spread over about 4 announcement nights means a mean edge of tens of bp per event, which sits against per-event gap standard deviations of several percent for single stocks (implied-move levels; see Gaps). The edge-to-risk ratio per event is poor, and one bad gap can erase many normal nights.
- Nasdaq-100 mega-caps (NVDA, AAPL, MSFT, etc.) also move QQQ on their earnings nights, so even "index-only" positions carry concentrated earnings gap risk on those dates.
- Korean 잠정실적 for large caps (Samsung Electronics, LG Electronics) cluster in the first week or so after quarter end (early January, April, July, October). This is a calendar regularity worth encoding, but it was not verified in this session.

### Gaps
- No source found in this session gives the distribution of earnings-night overnight gaps (median absolute move, 1st and 99th percentiles) for Nasdaq-100 names, or option-implied earnings move statistics. This data should be pulled from vendor data.
- No academic study found of next-day *open* reactions to Korean 잠정실적 released after 15:30. Korean after-hours single-price trading (시간외 단일가, 16:00–18:00) partly absorbs the news before the next open. The 2026 KRX extension of trading to 20:00 (see Q5) may change this.

---

## Q2. Macro events: FOMC, CPI/jobs, BOK — how overnight returns behave

### Takeaway
Equity returns on US macro announcement days have historically been much higher than on other days (Savor & Wilson). Most of this comes from FOMC, where the gain arrived *before* the 2pm announcement (Lucca & Moench). The pre-FOMC drift has since weakened (Kurov et al.), and option-based work suggests the realized premia are inflated by ex-post good luck. CPI and NFP come out at 8:30 ET, *inside* the US overnight window, so a close-to-open hold takes the full CPI/NFP surprise. An FOMC decision comes out at 2pm ET, intraday, so the US overnight window sees only the post-FOMC continuation. For Korea, US events land during the Korean overnight window, which makes the US session itself the dominant overnight event for KOSPI.

### Cited Findings
- Savor & Wilson (JFQA 2013), 1958–2009: excess market returns average **11.4 bp on CPI/PPI/employment/FOMC announcement days vs 1.1 bp on other days**, and over 60% of the cumulative annual equity premium is earned on announcement days. **[strong]** — [IDEAS/JFQA](https://ideas.repec.org/a/cup/jfinqa/v48y2013i02p343-375_00.html)
- An NBER WP covering 1961–2023 finds **10.68 bp on announcement days vs 0.93 bp on non-announcement days**. **[moderate]** — [NBER w31923](https://www.nber.org/system/files/working_papers/w31923/w31923.pdf)
- Lucca & Moench (NY Fed SR512 / JF 2015): about **80% of annual realized US excess stock returns since 1994** came in the 24h pre-FOMC window. Their 2018 update reports nearly 50 bp from the open of the day before to the announcement over 1994–Mar 2011. **[strong for the original sample]** — [NY Fed SR512](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr512.pdf)
- Lucca & Moench Liberty Street update (2018-11-26), Apr 2011–Jun 2018: press-conference meetings showed about **40 bp** of drift from the prior day's open to about lunchtime on announcement day, plus about 30 bp more by the end of the press conference. Meetings without a press conference showed **no significant drift**. The drift started earlier (morning of the prior day). They say whether it persists "remains to be seen" now that every meeting has a press conference (since 2019). **[moderate]** — [Liberty Street Economics 2018](https://libertystreeteconomics.newyorkfed.org/2018/11/the-pre-fomc-announcement-drift-more-recent-evidence.html)
- Kurov, Wolfe & Gilbert (Finance Research Letters, 2020): the pre-FOMC drift has **declined** for announcements with and without press conferences. **[moderate]** — [Skidmore PDF](https://www.skidmore.edu/economics/documents/KurovWolfeGilbert-TheDisappearingPre-FOMC-Announce-Drift-200914.pdf)
- Ernst, Gilbert & Hrdlicka argue there is "nothing unusual" about macro announcement days. Knox & Londono (Fed Board), using option-implied premia, find FOMC, NFP and CPI premia are likely **inflated by ex-post good news** and are a much smaller share of expected returns than realized-return studies imply. **[moderate]** — [Rutgers/Samadi event premia](https://business.rutgers.edu/sites/default/files/documents/mehrdad-samadi.pdf); [UW Samadi 2024](https://foster.uw.edu/wp-content/uploads/2024/07/Samadi_eventpremia_UW.pdf); [AEA 2026 paper](https://www.aeaweb.org/conference/2026/program/paper/Nny5ieGN)
- Treasury-market work finds a drift on the day *before* FOMC that comes earlier than the equity drift. **[moderate]** — [NBER f118768](https://conference.nber.org/conf_papers/f118768/f118768.pdf)

### Inferences
- **US close-to-open:** buying at the close on the evening before FOMC day captures the overnight part of any residual pre-FOMC drift, but the drift has weakened since about 2015. Treat it as a mild tilt at most **[moderate→weak today]**. Buying at the close *on* FOMC day means holding the post-decision overnight repricing. No specific evidence found.
- **CPI/NFP nights (the close the evening before an 8:30 ET release):** the announcement premium is earned around the release, but the variance is large and two-sided. It is acceptable for diversified index ETFs at normal size and should be avoided for leveraged ETFs and high-beta single names.
- **Korea:** KOSPI's close-to-open window (15:30 KST → 09:00 KST) contains the entire US cash session plus US 8:30 ET data releases. US CPI/NFP/FOMC nights are therefore the highest-variance Korean overnight windows. BOK decisions are announced during Korean trading hours (morning), so they fall intraday, not overnight. This timing was not verified this session.

### Gaps
- No found study measures *overnight* (close-to-open) returns specifically on the night before CPI/NFP, or BOK decision effects on KOSPI overnight returns.
- No post-2020 update by Lucca & Moench was found. Post-2020 evidence on whether the drift exists is limited to Kurov et al.

---

## Q3. Index rebalancing and expiries: closing pressure and next-day reversal

### Takeaway
Close-to-open holders are on the receiving end of closing-auction price pressure. Large institutional flows at the close (index rebalances, expiries, leveraged-ETF rebalancing) push the close away from fundamental value, and that move tends to **reverse by the next open/day** (Baltussen–Da–Soebhag; Barbon et al.; expiry studies). If the close was pushed *up* by flow, buying it means buying a temporarily inflated price and suffering the reversal. If it was pushed *down* by flow (e.g., deletions, sell imbalances), buying the close captures a mechanical rebound. Korean evidence on 동시만기/정기변경 is older and mixed.

### Cited Findings
- Baltussen, Da & Soebhag (2025 WP, "End-of-Day Reversal"): the last minutes of trading, especially the closing auction, are dominated by large institutional flows that create temporary price pressure, and the last-half-hour return contains a transitory component that **reverts the next day**. They call end-of-day reversal "an extremely robust stylized fact" and attribute part of it to market-maker hedging demand. **[moderate: new WP, strong authors]** — [Notre Dame PDF](https://www3.nd.edu/~zda/EOD.pdf); [AEA 2025](https://www.aeaweb.org/conference/2025/program/paper/N7rsBN2N)
- NY Fed SR917: **order imbalances at the US close are followed by overnight price reversals**, consistent with market-maker inventory models. **[moderate–strong]** — [NY Fed SR917](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr917.pdf)
- Barbon, Beckmeyer, Buraschi & Moerke (SSRN 3925725, 2021): leveraged-ETF and equity-options rebalancing flows create end-of-day momentum followed by mean reversion. The effects are mechanical, not informational, and fade by the next open. **[moderate]** — [SSRN 3925725](https://papers.ssrn.com/abstract=3925725); [St. Gallen PDF](https://www.alexandria.unisg.ch/server/api/core/bitstreams/5a99db31-0d37-4f86-9502-8cb0f3bff4fe/content)
- Fed FEDS 2013-48: LETF rebalancing implies about **6.9 bp of price impact per 1% S&P 500 move** in an average large-cap stock. **[moderate]** — [Fed FEDS 2013-48](https://www.federalreserve.gov/pubs/feds/2013/201348/201348pap.pdf)
- Stoll & Whaley (FAJ 1987): quarterly futures expirations showed a **next-morning reversal of about 0.4%** of the index level, which they described as modest relative to spreads. **[strong historically, old data]** — [CFA Institute FAJ 1987](https://rpc.cfainstitute.org/research/financial-analysts-journal/1987/program-trading-and-expiration-day-effects); 1991 follow-up: [FAJ 1991](https://rpc.cfainstitute.org/research/financial-analysts-journal/1991/expiration-day-effects-what-has-changed)
- Expiry studies elsewhere: underlying assets tend to fall the day before expiration and **reverse significantly the next trading day** (Vipul 2005, India). Evidence for Dow/S&P/Nasdaq is mixed, and no effect was found in Sweden. **[moderate, mixed]** — [Brunel witching paper](https://www.brunel.ac.uk/economics-finance-and-accounting/research/pdf/2117-Oct-GMC-Witching.pdf)
- SEC analysis of PM-settled index option pilots examines transitory volatility and price reversal around the close on expiry. **[strong: official]** — [SEC PDF](https://www.sec.gov:443/files/analysis_of_pm_cash_settled_index_option_pilots.pdf)
- Practitioner: index adds and deletes show short-term distortions around the close that reverse shortly after, and rebalances swell closing-auction volume. **[weak: practitioner]** — [Alpha Architect](https://alphaarchitect.com/end-of-trading/)
- Korea, Park & Lim (KDI 2003, "Wag the Dog?"): **daily** data showed no KOSPI200 expiry-day effect, but **high-frequency** data reveal abnormal returns, volatility, volume and price reversal on expiry days. **[moderate, old]** — [koreascience](https://koreascience.or.kr/article/JAKO200325758343243.page?lang=ko); [KDI JEP](https://www.kdi.re.kr/eng/research/jepView?art_no=984)
- Korea, individual-stock expiry effects (재무관리연구 2007). **[moderate]** — [koreascience JAKO200733337682348](https://koreascience.kr/article/JAKO200733337682348.pdf)
- Korea, KOSPI200 constituent changes (재무관리연구 2009): additions support the **price-pressure hypothesis** with rising volume before inclusion, and deletions show pronounced long-run price reactions. **[moderate]** — [koreascience JAKO200920149325697](https://koreascience.kr/article/JAKO200920149325697.page?lang=ko)
- Korean practitioner notes (Yuanta 2021, Newsis 2025-09-11) say recent 동시만기 shocks have been limited and driven by spread/roll-over and program trading. **[weak]** — [Yuanta research 2021-03-10](https://ssl.pstatic.net/imgstock/upload/research/invest/1615333926273.pdf); [Newsis 2025-09-11](https://mobile.newsis.com/view/NISX20250911_0003324738)
- Nasdaq.com (2025): commentary that LETF rebalancing clustered near the close amplifies moves in semiconductor and tech stocks. **[weak]** — [Nasdaq](https://www.nasdaq.com/articles/leveraged-etfs-trigger-volatility-market-rebalancing-intensifies)

### Inferences
- **Rule of thumb:** on rebalance and expiry days, an unusual last-30-minute *rally* in a name (especially an index add, or a high-beta name on a big up day with heavy LETF exposure) is a **negative** overnight signal for buy-at-close. An unusual closing *selloff* driven by flow (deletions, sell imbalances) is a mildly positive overnight signal.
- Key calendar items to encode (from general market knowledge, verify against the official calendars): US quarterly triple/quad witching (3rd Friday of Mar/Jun/Sep/Dec), S&P quarterly rebalances on the same days, Nasdaq-100 annual reconstitution (effective after the 3rd Friday of December), Russell reconstitution (June). Korean 선물옵션 동시만기 is the 2nd Thursday of Mar/Jun/Sep/Dec, and KOSPI200 정기변경 takes effect around June/December expiries. Monthly option expiries apply in both markets.
- A Friday-close entry on a witching day also adds weekend risk (Q4).

### Gaps
- No study found that directly tests 동시만기일 + 정기변경 closing pressure and *next-open* reversal in Korea with post-2015 data. No KRX or 자본시장연구원 report on this was retrieved.
- No quantified Nasdaq-100 annual reconstitution close-to-open reversal was found.

---

## Q4. Ex-dividend days, weekend/holiday (Monday) effect, turn-of-the-month

### Takeaway
An ex-dividend date mechanically lowers the opening reference price by roughly the dividend. A close-to-open hold across an ex-date shows a "loss" in price terms that is offset only if the dividend accrues to the holder (it does if the stock was held at the record-date cutoff), but data feeds and paper-trading engines often mis-score it. Korea's year-end 배당락 used to be a known index-level drop, and the 2023–2024 dividend-procedure reforms are spreading it across dates. The weekend (Friday close → Monday open) is historically the *weak* overnight window. Turn-of-the-month evidence was not retrieved this session.

### Cited Findings
- Weekend/Monday: most of the historical negative "Monday" return sits in the **Friday-close-to-Monday-open** window, so it is a weekend effect more than a Monday-session effect. **[strong historically; practitioner summary of academic literature]** — [Damodaran slides 2025](https://pages.stern.nyu.edu/~adamodar/pdfiles/invphilslides25/session10.pdf)
- US intraday data 2007–2022: only Monday *afternoon* returns (not morning) reverse over the rest of the week. **[moderate]** — [Finance Research Letters 2024 (IDEAS)](https://ideas.repec.org/a/eee/finlet/v65y2024ics1544612324005555.html)
- 24-hour decomposition: the overnight drift shows up on **every weekday, every month, and every year** of the sample, and the opening return is largest on Thursdays and Fridays. **[moderate]** — [NBER conf f78239](https://conference.nber.org/conf_papers/f78239/f78239.pdf)
- Lou, Polk & Skouras ("A Tug of War"): overnight vs intraday returns reflect investor clienteles. The overnight-intraday spread for momentum varies by about 2%/month. **[strong: JFE 2019]** — [LSE PDF](https://personal.lse.ac.uk/polk/research/TugOfWar.pdf)
- Korea dividends: an FSC reform (Jan 2023) lets firms set the dividend record date *after* the board/AGM decides the amount, but it applies only if the articles of incorporation are amended. As of Dec 2024, 1,008 listed firms (about 42%) had amended. Of 321 firms paying year-end dividends, 109 (about 34%) actually used the new procedure. The capital markets act amendment for quarterly dividends passed on 2024-12-27 and took effect on promulgation. **[strong: official data via secondary summary]** — [tilnote summary (2026-11)](https://tilnote.io/pages/6afa492058258d5dd1ca5453); [KB Think](https://kbthink.com/stock/dividend.html)
- Korea year-end flows: financial-investment (금융투자) program buying before 배당락 and selling after was a recurring pattern, and 2024 commentary expected it to shrink as record dates moved. Late-2025 news still reported "배당락 fear" and sharp drops in high-yield names. **[weak: commentary/news]** — [Investing.com KR analysis](https://kr.investing.com/analysis/article-200450375); [Investing.com KR 200446180](https://kr.investing.com/analysis/article-200446180); [TF news](https://news.tf.co.kr/read/economy/2275901.htm); [Newsis 2023-12-26](https://www.newsis.com/view/NISX20231226_0002570439)
- US moved to **T+1 settlement on 2024-05-28**, so the ex-dividend date and record date are now the same day. **[strong]** — [tilnote summary](https://tilnote.io/pages/6afa492058258d5dd1ca5453)

### Inferences
- **Paper-trading accounting rule:** for every hold across an ex-date, credit the dividend (or compare total-return prices), otherwise the agent will learn a false "ex-div night = loss" pattern. The ex-date open drop is not a tradeable signal **[strong: mechanical]**.
- Treat dividend-capture-overnight as **[folklore]** as an alpha source. The price adjustment roughly offsets the dividend, and taxes (Korea 15.4% withholding) make it net negative for taxable accounts.
- Avoid high-yield Korean names on the night across their 배당락 unless the dividend is credited. Check each firm's DART filing for its actual record date, because post-reform dates vary (often Feb–Apr).
- Friday-close entries carry about 2.5 days of news risk for one "overnight" observation. Size Friday and pre-holiday entries smaller, or skip them. The Korean equivalent is long holidays (설/추석), during which US markets trade several sessions.

### Gaps
- Turn-of-the-month overnight evidence (Ariel 1987; Lakonishok & Smidt 1988; later updates) was not retrieved, so no cited claim is possible here.
- No quantified 2024/2025 KOSPI year-end 배당락 index impact was found.
- No found study measures holiday (pre-holiday) overnight returns in Korea.

---

## Q5. Overnight gap risk: fat tails, worst cases for single stocks vs index ETFs vs leveraged ETFs

### Takeaway
Overnight returns carry the *equity premium* in the US (most long-run returns accrue close-to-open) but are jump-dominated. Worst-case overnight gaps are about −5% to −10% for broad Korean indices (2024-08-05, 2026-07-28), larger for single stocks on news, and roughly ×2–3 for 2x/3x leveraged ETFs, with no intraday stop possible across the gap. Korean overnight returns behave differently from US ones: high overnight returns predict *lower* subsequent returns for high-IVOL stocks, which is directly relevant to "surge stock" picks.

### Cited Findings
- Korea, 2024-08-05 "Black Monday": KOSPI fell **more than 8%**, the KOSPI200 futures sell sidecar triggered (futures −5.08%, the first since Mar 2020), and a KOSDAQ circuit breaker triggered at 13:56. Korea Times says both markets hit circuit breakers, which conflicts with other sources. A buy-sidecar triggered on the 8-06 rebound. **[strong: event facts, minor source conflict]** — [Korea Times](https://www.koreatimes.co.kr/www/biz/2024/08/175_379999.html); [Kyunghyang](https://www.khan.co.kr/article/202408051126001); [Asiae rebound 2024-08-06](https://view.asiae.co.kr/en/article/2024080609574285205)
- Korea, 2025-04-07 (US tariff shock): KOSPI sell sidecar at about 09:12, the first since Aug 2024, and KOSPI −4% intraday to about 2,360. **[strong: event facts]** — [Asiae 2025-04-07](https://www.asiae.co.kr/en/article/2025040709225036574); [Asiae intraday](https://www.asiae.co.kr/en/article/2025040711183417126)
- Korea, **2026-07-28**: KOSPI closed **−10.84%** (−732.09 pts to 6,023.66), its fourth-largest percentage drop ever. KOSDAQ fell −7.72%. Sell sidecars triggered at about 09:06 (KOSPI) and 09:14 (KOSDAQ), followed by circuit breakers on both markets. Foreigners net sold about ₩4.99tn, with Samsung Electronics and SK hynix down sharply. The opening gap size is not reported. **[strong: event facts]** — [Asiae 2026-07-28](https://view.asiae.co.kr/en/article/2026072815564980992); further 2026 events: [Asiae 2026-07-07 "sixth circuit breaker of the year" (headline)](https://view.asiae.co.kr/en/article/2026070715521320192); [Asiae 2026-07-08 >5% plunge](https://view.asiae.co.kr/en/article/2026070813533067200); [Asiae 2026-07-29](https://view.asiae.co.kr/en/article/2026072916105116367)
- Korea overnight vs intraday: overnight and intraday returns are **negatively related**. Individuals trade *against* overnight returns, while domestic and foreign institutions are positive-feedback traders (Finance Research Letters 2023). **[moderate]** — [IDEAS FRL v54 2023](https://ideas.repec.org/a/eee/finlet/v54y2023ics1544612323001526.html)
- Korea: foreigners react more to overnight returns and individuals more to intraday returns (고광수·김광호 2010). **[moderate]** — [koreascience JAKO201033359740350](https://koreascience.kr/article/JAKO201033359740350.pdf)
- Korea: Cheon (2020), 1998–2018 — the highest overnight-return decile has **significantly negative** risk-adjusted subsequent returns. Seok, Cho & Park (2019) — high-overnight-return firms outperform short-term but underperform long-term. Cheon (2023) — stocks with both high overnight returns and high IVOL show **strongly negative** future returns. **[moderate]** — [koreascience JAKO202013150643330](https://koreascience.kr/article/JAKO202013150643330.pdf); [MDPI Sustainability 2019](https://www.mdpi.com/2071-1050/11/13/3718); [koreascience JAKO202332543309190](https://koreascience.kr/article/JAKO202332543309190.pdf)
- Korea: individual net buying negatively Granger-causes future KOSPI returns (1999–2023). **[moderate]** — [Kyobo scholar](https://scholar.kyobobook.co.kr/article/detail/4010070044002)
- Blog claim that KOSPI intraday returns were −36% over 12 years while overnight carried the gains. **[weak: blog backtest, unverified]** — [algolab blog](https://algolab.co.kr/blog/kospi-overnight-vs-intraday-return-backtest-2026)
- KRX extended trading to **16:00–20:00** after the regular session (reported Sept 2026). This changes what "close-to-next-open" means and how much news is priced before the next open. **[moderate: news]** — [ETNews 2026-09-11](https://www.etnews.com/20260911000272)
- Leveraged ETFs: an LETF position that is suboptimal at the close is made worse by overnight jumps, which force larger rebalancing the next day. **[weak–moderate]** — [NSF PAR paper](https://par.nsf.gov/servlets/purl/10519312)
- US: the overnight-vs-intraday split is driven by clienteles (Lou–Polk–Skouras), and overnight carries much of the US equity premium. **[strong]** — [LSE PDF](https://personal.lse.ac.uk/loud/LouPolkSkouras.pdf); clientele update [LSE 2026-06](https://personal.lse.ac.uk/POLK/research/LPS_ClientelePerspectiveOnEquityPremium_20260603.pdf)

### Inferences
- Approximate worst-overnight multipliers for sizing: index ETF (QQQ, KODEX 200) about 1×. Large single stocks about 2–4× index on ordinary nights and much more on earnings or news. 2x LETF (KODEX 레버리지) about 2×. 3x (TQQQ) about 3× the index gap (exact for the underlying's overnight move, ignoring tracking). A 10% index gap therefore implies about −20% (2x) or −30% (3x) on one night.
- **Korean "surge stocks"** (상한가 근접, high-IVOL momentum names) bought at the close are exactly the high-overnight/high-IVOL profile that Korean studies find mean-reverts. The intraday-reversal-after-open pattern is a reason to exit *at* the open rather than hold into the session, and also a reason to be skeptical of the overnight edge for these names.
- Korean overnight risk is concentrated in the US session. A crude pre-trade filter: avoid adding KOSPI exposure at the close when US index futures or VIX are already stressed.

### Gaps
- No retrieved source gives full empirical overnight-return distributions (kurtosis, 0.1% quantiles) for QQQ, TQQQ, KODEX 200 or KODEX 레버리지. Compute them from historical data before deployment.
- The opening gaps (vs intraday lows) for 2024-08-05 and 2026-07-28 were not reported in the retrieved articles.

---

## Q6. Risk management evidence: sizing, diversification, drawdown stops, Kelly, skill vs luck

### Takeaway
Use small fixed-fractional risk per pick, scaled down when volatility is high. Volatility targeting reliably reduces tail risk, but its claimed *alpha* is disputed out-of-sample. Use at most half Kelly, and in practice much less, because the edge estimates are noisy. A short paper-trading sample almost never proves skill: with a per-trade Sharpe typical of overnight strategies, hundreds to thousands of trades are needed, and multiple-testing corrections (Harvey–Liu haircut, Deflated Sharpe) raise the bar further.

### Cited Findings
- Volatility-managed portfolios: Moreira & Muir (JF 2017) report alphas from scaling exposure by inverse realized variance. **[strong in-sample]** Cederburg, O'Doherty, Wang & Yan (JFE 2020, 103 strategies) find volatility-managed portfolios **do not systematically outperform** in direct comparisons. The spanning-regression alphas are not implementable in real time because the parameters are unstable. **[strong]** — [EconPapers JFE 138(1)](https://econpapers.repec.org/RePEc:eee:jfinec:v:138:y:2020:i:1:p:95-117); [Lehigh WP](https://www.lehigh.edu/~xuy219/research/COWY.pdf); [Alpha Architect summary](https://alphaarchitect.com/does-portfolio-timing-based-on-volatility-signals-outperform-buy-and-hold/)
- DeMiguel, Martín-Utrera & Uppal (JF 2024): a conditional *multifactor* volatility-managed portfolio beats its unconditional counterpart out-of-sample and net of costs, with Sharpe about 13% higher. **[strong]** — [LBS JF 2024](https://lbsresearch.london.edu/id/eprint/3716)
- Kelly: under GBM, **full Kelly has a 50% probability of a 50% drawdown. Half Kelly cuts that to 12.5% while cutting the long-run growth rate by only 25%.** **[moderate: model-dependent]** — [PMC 9955835](https://pmc.ncbi.nlm.nih.gov/articles/PMC9955835). Estimation error leads to over-betting and ruin, and fractional Kelly moderates this (MacLean–Thorp–Ziemba). **[strong]** — [Berkeley "Good and Bad Kelly"](https://www.stat.berkeley.edu/~aldous/157/Papers/Good_Bad_Kelly.pdf); [arXiv 2503.17927](https://arxiv.org/html/2503.17927v1). Drawdown-constrained Kelly (Busseti, Ryu & Boyd) beats ad hoc fractional Kelly at the same drawdown risk. **[moderate]** — [Stanford PDF](https://web.stanford.edu/~boyd/papers/pdf/kelly.pdf)
- Deflated Sharpe Ratio (Bailey & López de Prado, 2014) corrects for **selection bias under multiple testing and non-normal returns**. The related Probabilistic Sharpe Ratio / Minimum Track Record Length gives the sample length needed to reject "true SR ≤ threshold" at a chosen confidence. The required length rises with fatter tails, negative skew, a threshold closer to the observed SR, and higher confidence. **[strong]** — [SSRN 2460551](https://papers.ssrn.com/abstract=2460551); [Journal of Risk (Sharpe ratio efficient frontier)](https://www.risk.net/journal-risk/2223785/sharpe-ratio-efficient-frontier)
- Minimum Backtest Length (Bailey, Borwein, López de Prado & Zhu): the more configurations tried, the more history is needed before a backtest Sharpe means anything. **[strong]** — [eScholarship](https://escholarship.org/content/qt2329p290/qt2329p290.pdf)
- Harvey & Liu (2015, "Backtesting"): **t = 3.0** is highly significant for a single test but may not be after multiple testing. In one example, t = 3.0 is adjusted to about 2.0. The haircut is **nonlinear**: the top Sharpes are lightly penalized and marginal ones heavily penalized, and the common flat "50% haircut" rule is a mistake. **[strong]** — [Duke PDF](https://people.duke.edu/~charvey/Research/Published_Papers/P120_Backtesting.PDF); [CFA digest](https://rpc.cfainstitute.org/research/cfa-digest/2016/03/backtesting-digest-summary); [Man/Oxford-Man](https://www.man.com/insights/backtesting)
- Autonomous FX strategy case study applying these tests to show how easily good-looking backtests fail. **[weak–moderate]** — [arXiv 2101.07217](https://arxiv.org/pdf/2101.07217)

### Inferences (math and judgment, not directly sourced)
- **Trades needed (iid approximation):** t ≈ SR_per_trade × √N. A plausible overnight edge is mean +0.10% per trade with a standard deviation of 1.5% (SR_trade ≈ 0.067). Then t = 2 needs N ≈ (2/0.067)² ≈ **900 trades**, and t = 3 (the Harvey–Liu-style bar for a strategy chosen among many) needs about **2,000 trades**. For an index-ETF overnight strategy (mean about 0.04%, sd about 1%, SR_trade ≈ 0.04), t = 2 needs about 2,500 trades, roughly 10 years of daily single-ETF trades. Picks made on the same night are correlated (market factor), so 5 picks/night ≠ 5 independent trades. Count *nights* (or use the daily portfolio return series) as the unit of N.
- **Fat tails make it worse.** The PSR denominator √(1 − γ₃·SR + (γ₄−1)/4·SR²) grows with negative skew and kurtosis, both typical of overnight returns, which lengthens the required track record.
- **Diversification across picks** reduces idiosyncratic gap risk (earnings or news gaps on single names) but not the market overnight gap. 5–10 uncorrelated picks cut idiosyncratic variance about 5–10×. Correlated surge stocks in the same theme (e.g., Korean chip or defense names) behave like 1–2 bets.
- **Drawdown-based de-risking:** volatility targeting has strong evidence for *risk* control (the dispute is over alpha). Drawdown pauses are an operational safeguard against a broken model, not an alpha source. Evidence that stop-trading rules improve returns is **[weak]**.

### Gaps
- No academic study found that directly evaluates "max picks per day" or losing-streak pause rules for overnight strategies. The rules below are engineering judgment.
- The exact DSR formula and MinTRL tables were not extracted from the paper in this session.

---

## Q7. Concrete rules for the paper-trading agent

### Takeaway
Default to diversified, index-heavy, small-size overnight exposure. Skip or shrink on known high-variance event nights. Credit dividends correctly. Treat close-auction distortions as signals. Pause on drawdowns. Distrust any result under several hundred independent nights.

### Cited Findings (basis for the rules; see Q1–Q6 for sources)
- Earnings-night variance dwarfs the earnings premium (Q1). Pre-FOMC drift has weakened (Q2, [Kurov et al.](https://www.skidmore.edu/economics/documents/KurovWolfeGilbert-TheDisappearingPre-FOMC-Announce-Drift-200914.pdf)). Closing pressure reverses overnight ([Baltussen–Da–Soebhag](https://www3.nd.edu/~zda/EOD.pdf); [NY Fed SR917](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr917.pdf)). Korean high-overnight/high-IVOL names mean-revert ([Cheon 2023](https://koreascience.kr/article/JAKO202332543309190.pdf)). Half Kelly cuts the risk of a 50% drawdown from 50% to 12.5% ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9955835)). Harvey–Liu use a t ≈ 3 bar ([Duke](https://people.duke.edu/~charvey/Research/Published_Papers/P120_Backtesting.PDF)).

### Inferences — rule set (judgment built on the evidence above; tune with data)

**A. Event calendar filters (check every day before the close)**
1. **Single-stock earnings:** do NOT buy a stock at the close if it reports after that close or before the next open (US: AMC today / BMO tomorrow; Korea: 잠정실적 expected or filed after 15:30). Optional exception: a separate "earnings bucket" ≤ 0.25% of equity per name.
2. **Mega-cap earnings that move the index:** on NVDA/AAPL/MSFT/AMZN/GOOGL/META/TSLA/AVGO earnings nights, cap QQQ/TQQQ exposure at 50% of normal. Korean equivalent: Samsung Electronics/SK hynix 잠정실적 days for KODEX 200/레버리지.
3. **US CPI / NFP (8:30 ET next morning):** allow unlevered index ETFs at normal size. Leveraged ETFs and high-beta single names get 0–50% size. For Korean positions, treat the US CPI/NFP/FOMC night (KST overnight) the same way.
4. **FOMC:** the close before FOMC day is neutral-to-mild positive (weakened drift; no extra size). The close *on* FOMC day is reduced size for leveraged ETFs.
5. **Expiry and rebalance days** (US quad witching / S&P rebalance 3rd Friday of Mar/Jun/Sep/Dec, Nasdaq-100 December reconstitution, Russell June; Korea 동시만기 2nd Thursday of Mar/Jun/Sep/Dec, KOSPI200 정기변경 in Jun/Dec): do not buy names whose last-30-minute return is abnormally positive (likely flow pressure that will revert). Flow-driven closing selloffs in quality index names are allowed.
6. **Weekends and holidays:** Friday and pre-holiday closes get 50% size. Before long Korean holidays (설/추석) when US trades several sessions, hold no leveraged ETFs.
7. **Ex-dividend:** always score on total return (credit dividends). Do not treat the ex-date open drop as a loss signal. Avoid high-yield Korean names across 배당락 unless the dividend is credited, and look up each firm's actual record date on DART.
8. **Korean surge stocks** (high overnight-return / high-IVOL / near 상한가): exit strictly at the open (no holding into the session), cap at 1% equity per name, and require positive out-of-sample evidence before scaling.
9. **Market-stress filter:** if VIX or VKOSPI is in its top decile, or index futures are already down >1.5% at decision time, halve all overnight exposure and hold zero leveraged ETFs.

**B. Sizing**
10. **Per-pick risk budget:** risk ≤ 0.5% of equity per pick to a "stress gap" (single stock: 3× its 60-day overnight-return SD, or 10%, whichever is larger; earnings nights excluded by rule 1). Position = 0.5% equity ÷ stress gap.
11. **Volatility scaling:** scale total overnight exposure by target vol ÷ realized 20-day overnight vol (cap at 1.0× and floor at 0.25×). Use it for risk control, not as an alpha claim (Cederburg et al.).
12. **Kelly:** never above 0.25–0.5 of estimated Kelly. Until there are 500+ live nights, use fixed-fractional sizing only.
13. **Leveraged ETFs:** count notional × leverage toward exposure. A 3x ETF at 10% weight = 30% index exposure.

**C. Daily exposure limits**
14. Maximum **5–8 picks per night**, at most 2 from the same sector or theme (Korean themes such as chips, defense or batteries count as one bet).
15. Gross overnight exposure ≤ 100% of equity unlevered, of which **single stocks ≤ 50%** and **leveraged-ETF effective exposure ≤ 30%**.
16. Worst-case check: a −10% index gap (Korea 2026-07-28 style) applied to the book must lose ≤ 8% of equity.

**D. Drawdown and losing-streak pause rules**
17. Rolling peak-to-trough drawdown of **−5% → halve size. −10% → stop new entries** and review for 10 trading days. Resume at half size only if out-of-sample per-trade statistics are still positive.
18. **Losing streak:** 6 consecutive losing nights → halve size for 5 nights. Separately, flag the model for review if the realized loss rate over the last 40 nights is more than 2 SD above its backtest loss rate.
19. **Single-night loss** > 3% of equity → zero exposure the next night, and run a post-mortem (which rule failed: event filter, sizing, or correlation).

**E. Minimum sample before trusting the strategy**
20. The unit is **nights** (daily portfolio returns), not picks.
21. Under 100 nights: results are noise. Do not increase size and do not report "edge". 100–250 nights: only rule out disasters (e.g., p < 0.05 that true mean < 0).
22. To claim edge: **≥ 500 nights AND t-stat ≥ 3.0** on daily net-of-cost returns (Harvey–Liu bar for strategies chosen among variants). For low per-night Sharpe, expect 1,000–2,500 nights. Also report the **Deflated Sharpe Ratio** with the number of variants tried, and the PSR against SR* = 0.
23. Keep a log of every variant or prompt tested. The DSR/MinBTL penalty depends on the number of trials, and an LLM agent that tweaks rules daily is running hundreds of trials.
24. Always compare against a naive benchmark (buy QQQ / KODEX 200 every close, sell next open) over the same nights. The agent's value is the *difference*, which needs even more nights to be significant.

### Gaps
- All thresholds above (0.5% risk, −5%/−10% DD, 5–8 picks, 500 nights) are reasoned defaults, not empirically optimized values from the literature. Tune them via walk-forward tests on historical overnight data for the specific universe.
- The 2026 KRX extended session (16:00–20:00) changes the overnight window. Rules should be re-validated on post-change data.
