# Korea-specific crypto market factors for 4h trading on Upbit KRW markets

Research date: 2026-11-22. Evidence labels: **strong** = peer-reviewed or official primary source, or a large systematic dataset. **moderate** = systematic practitioner research (Four Pillars, Kaiko, CryptoQuant-based analyses) or consistent multi-outlet reporting. **weak** = single news anecdote, blog, or unverified. **[folklore]** = trader or community belief with no measured evidence found.

Overall caveat: I found no peer-reviewed study of 4-hour return predictability on Upbit. Most of the Korea-specific evidence below is daily-horizon, event-anecdotal, or practitioner research. Treat every rule at the end as a hypothesis to paper-test, not a proven edge.

## 1. Kimchi premium: size, drivers, predictive value, 2024–2026 behavior

### Takeaway
The kimchi premium comes from capital controls and arbitrage frictions (strong, but measured on 2016–2018 data). Its level does not predict forward BTC returns (correlation about −0.06 in 2025, moderate/weak). In 2026 it has mostly been a discount: negative on 123 of 221 days by 2026-08-09. It is also not among the allowed rule inputs, so for this agent it is background context only.

### Cited Findings
- (2016-01 to 2018-02; strong, academic working paper) In Choi, Lehar & Stauffer, "Bitcoin Microstructure and the Kimchi Premium", BTC averaged 4.73% more expensive in Korea than in the US. The premium rises with transaction costs, blockchain confirmation time and BTC volatility, and falls as trading volume rises. The effect is about 10x the US–Europe gap, which the authors attribute to capital controls. Premia on LTC, ETH and XRP were of similar size and highly correlated with BTC's premium — [SNB seminar PDF](https://snb.ch/dam/jcr:474400ba-255b-49a4-b2b8-5e3626719730/sem_2019_05_31_lehar.n.pdf); [IAES abstract](https://iaes.confex.com/iaes/88am/webprogram/Paper15226.html). I could not confirm the paper's journal publication status.
- (Jan 2018; moderate) The premium peaked at 54.48% in January 2018 — [Niu 2024, arXiv "Bitcoin and Shadow Exchange Rates"](https://arxiv.org/html/2410.22443v2).
- (2024; strong, peer-reviewed) Seo, Koo & Yang (Economic Modelling 2024) find the premium is nonlinear and mean-reverts only when it is large (threshold model). They estimate a long-run steady-state BTC premium of about 1.24%, and find trading fees correlate with the threshold — [IDEAS/RePEc](https://ideas.repec.org/a/eee/ecmode/v135y2024ics0264999324000828.html).
- (2023; strong, peer-reviewed) Ok, Kim & Kim (Finance Research Letters 2023) find no robust evidence that the kimchi premium is a speculative bubble — [IDEAS/RePEc](https://ideas.repec.org:443/a/eee/finlet/v57y2023ics1544612323005792.html). Related: economic policy uncertainty has been studied as a driver — [SKKU listing](https://pure.skku.edu/en/publications/economic-policy-uncertainty-and-the-kimchi-premium-in-the-cryptoc/).
- (2025 data; weak/moderate, practitioner analysis of the CryptoQuant index, no significance tests) The correlation between premium level and forward BTC returns was about −0.06. After 2025 zero-crossings (negative to positive), BTC averaged +1.7% over 7 days (67% win rate) and +6.2% over 30 days (70%). The author says direction of change matters more than level. — [CryptoSlate, 2025-10-14](https://cryptoslate.com/does-thes-kimchi-premium-still-front-run-btc/?rand=6792)
- (Peaks; news) The premium peaked at 10.88% on 2024-03-16 and 7.92% on 2025-02-04. Some outlets reported >11.9% on 2025-02-03, a different measurement than the 7.92% figure. The 2026 high was 4.05 on 2026-01-30. — [Asiae, 2026-08-11](https://view.asiae.co.kr/en/article/2026081108355576502); [Forklog](https://forklog.com/en/bitcoins-kimchi-premium-hits-three-year-high/amp); [The Block](https://theblock.co/post/338432/south-koreas-bitcoin-kimchi-premium-soars-to-10-month-high-amid-trump-led-tariff-war-concerns)
- (2026; moderate, news citing CryptoQuant) 2026 is the first year since 2020 with more reverse-premium days than premium days: 123 of 221 days negative as of 2026-08-09. The August 2026 average was −0.48%. The low was −3.70 on 2026-06-08. The longest streak was 35 consecutive negative days (2026-06-20 to 07-24). Drivers cited:
  - the delayed Digital Asset Basic Act and expected crypto taxation
  - rotation into a KOSPI that rose 96.4% YoY
  - Q2 2026 trading value on the five major exchanges at $146.43B, −49.5% YoY
  - migration to overseas exchanges for perps and tokenized stocks

  — [Asiae, 2026-08-11](https://view.asiae.co.kr/en/article/2026081108355576502)
- (Late 2025; moderate) The premium averaged 2–3% historically and turned negative by late 2025, while the "listing premium" effect was weakening — [Four Pillars, "The Tale of the Tail", 2026-07-20](https://research.4pillars.io/en/research/the-tale-of-the-tail-in-the-korea-cex).
- (Mechanics; moderate) Upbit's own "global price difference" caution uses CoinMarketCap prices as the reference. Gaps of ±3% to <±10% are shown on the coin detail screen but do not trigger a designation. Implied: ≥10% triggers 주의. — [blockmedia (Upbit notice coverage)](https://www.blockmedia.co.kr/archives/840678); [market-warning explainer (blog, weak)](https://www.xn--vj4b13a.com/crypto/market-warning/)

### Inferences
- For a 4h horizon, the useful Korea-specific piece is the altcoin-level premium. Upbit exposes it only indirectly, through the GLOBAL_PRICE_DIFFERENCES caution flag (≥~10% gap to CMC). A coin with that flag is trading far above global prices, and the Seo et al. threshold result implies large premia mean-revert. That argues for avoiding longs on flagged coins.
- With a mostly negative BTC premium in 2026, domestic demand is weak. Korean flows "follow rallies rather than start them" (see §4), so lean on BTC direction as the regime filter.

### Gaps
- No peer-reviewed intraday (≤4h) test of premium change → Korean exchange returns was found.
- No systematic altcoin-specific premium series for 2025–2026 was found.

## 2. Upbit market rules: 유의종목 (investment warning), 투자주의 (caution), API flags, delisting

### Takeaway
There are two separate mechanisms:
- **유의종목 (investment warning).** A delisting-review status, shown as `market_warning = CAUTION` in the API. Review typically lasts about a week (extendable). It ends in un-designation or 거래지원 종료 (delisting).
- **주의 (caution).** Automatic abnormal-trading alerts: price swings, volume surge, deposit surge, global price gap, small-account concentration. They auto-clear when resolved. Since January 2026 they come in three tiers (주의/경고/위험).

Price behavior around 유의 designation is bimodal. A delisting notice typically crashes the price (40%+ drops reported). Flagged coins also often see speculative pumps. Both are dangerous for a mechanical 4h strategy.

### Cited Findings
- (API; strong, official docs) In the `/v1/market/all` endpoint, `market_warning` is documented with values `NONE` and `CAUTION`. The `is_details=true` parameter "includes detail fields such as caution or warning designation." — [Upbit global API docs](https://global-docs.upbit.com/reference/listing-market-list)
- (API detail; weak, not verified this session) The `market_event` object is from my prior knowledge of the Upbit KR docs and is not re-confirmed: `market_event.warning` (bool, 유의종목) and `market_event.caution` with boolean keys `PRICE_FLUCTUATIONS`, `TRADING_VOLUME_SOARING`, `DEPOSIT_AMOUNT_SOARING`, `GLOBAL_PRICE_DIFFERENCES`, `CONCENTRATION_OF_SMALL_ACCOUNTS`. In that schema, the legacy `market_warning = CAUTION` means 유의종목, despite the name. Verify against https://docs.upbit.com/kr before coding. (The KR URL I tried returned 404.)
- (Caution categories; moderate, news citing Upbit notices) The categories are sharp price swings vs. previous close, global price gap vs. CoinMarketCap, volume surge, deposit surge, and trading concentrated in a few accounts. Caution auto-clears when the cause resolves. Coins listed <96h ago are excluded from volume and deposit surge alerts, because no baseline exists. — [blockmedia](https://www.blockmedia.co.kr/archives/840678); [explainer blog (weak)](https://www.xn--vj4b13a.com/crypto/market-warning/)
- (2026-01; moderate, news) Upbit, Bithumb, Korbit and GOPAX split the single caution alert into 주의/경고/위험, following a DAXA abnormal-trading monitoring standard set with regulators. Example for price drops vs. previous close: 50–75% = 주의, 75–90% = 경고, ≥90% = 위험. Previously any ≥50% drop was just 주의. Other thresholds were not disclosed. — [Business Watch, 2026-01-30](https://news.bizwatch.co.kr/article/mobile/2026/01/30/0033); [AiCoin flash](https://www.aicoin.com/en/news-flash/2724649)
- (유의 review period; moderate, news) After 유의 designation Upbit reviews the coin for about one week. If the issue is explained, the designation is lifted; otherwise the coin is delisted. Bithumb uses about one month. — [dealsite](https://dealsite.co.kr/articles/78907)
- (Delisting crash; weak/moderate, news) When Upbit designated 25 coins 유의 in June 2021, some pumped first. Once delisting notices posted, the targeted coins all fell 40%+. — [디지털데일리, 2021-06-14](https://www.ddaily.co.kr/page/view/2021061415193457988)
- (유의 pump; weak, news anecdote) Steem Dollars (SBD) went from ₩2,800 at 유의 designation (2024-12-30) to ₩17,400 by 2025-01-09. The article attributes this to speculative buying amid possible delisting. — [Newsis, 2025-01-10](https://www.newsis.com/view/NISX20250110_0003028508)
- (2025 delistings; weak, news) Storj, Jasmy and ThunderCore were designated 유의 and then delisted in 2025. All fell sharply after the delisting notice, with ThunderCore falling most. — [BeInCrypto KR](https://kr.beincrypto.com/upbit-delisting-3-altcoins-august/)
- (2026-08; weak, news headline) Upbit and Coinone delisted a coin that Bithumb instead removed from 유의. Exchange decisions can diverge. — [Daum/news, 2026-08-12](https://v.daum.net/v/20260812074107519)
- (Governance; moderate) DAXA listing and delisting guidelines are criticized as vague, non-binding self-regulation — [blockmedia](https://www.blockmedia.co.kr/archives/181464)
- (Scale; moderate, lawmaker analysis via news) The five KRW exchanges had 1,236 listings and 430 delistings over 4 years — [Herald, 2026](https://mbiz.heraldcorp.com/article/10857631)

### Inferences
- A 4h buy-and-hold agent should hard-exclude any coin with 유의 (`market_event.warning == true`, or the legacy `market_warning == CAUTION`). A delisting announcement can land inside the holding window and produce −30% to −50% gaps, so the left tail outweighs the pump upside.
- 주의 flags are mechanically set after an abnormal move. TRADING_VOLUME_SOARING and PRICE_FLUCTUATIONS usually coincide with exactly the momentum the other features detect, so they mark crowded, late-stage moves. CONCENTRATION_OF_SMALL_ACCOUNTS and DEPOSIT_AMOUNT_SOARING suggest manipulation or incoming sell supply: deposits are often coins sent in to dump. GLOBAL_PRICE_DIFFERENCES suggests the premium will compress. Avoiding all caution flags is the conservative default.

### Gaps
- No academic event study of Upbit 유의 or 주의 designations (abnormal returns by hour or day) was found on KCI, DBpia or SSRN within this search budget.
- Exact numeric thresholds for the volume surge, deposit surge and small-account caution flags are not public in the sources found.

## 3. New listings ("상장 펌프") and KRW market additions

### Takeaway
Listing-announcement pumps of +20% to +100% within hours are well documented anecdotally. Systematically, buying at the listing-day close lost about 70% on average for 2025 Upbit KRW listings by March 2026 (median −81%; 2 of 59 profitable). The edge, if any, is only in the first minutes, and those are not tradable at 4h boundaries. Fresh listings are a fade-or-avoid category for this agent. They are also usually outside the top-30 by 24h value unless they are hot.

### Cited Findings
- (2025 cohort; moderate, systematic practitioner study) Four Pillars studied all 59 Upbit KRW listings in 2025. Entering at the day-1 close and holding to 2026-03-11 gave a portfolio return of about −69.5% and a median of −80.9%. 46% of tokens fell 75–90% and 15% fell more than 90%. Only KITE (+232.8%) and BARD (+9.3%) were profitable. Bithumb (−69.1%, 144 tokens) and Binance (−71.7%) were similar. The authors note day-1 opening prices are inflated by extreme volatility, and the result is confounded by the broad market downtrend. — [Four Pillars, 2025 Korean CEX listings post-mortem](https://research.4pillars.io/en/research/2025-korean-cex-listings-post-mortem)
- (Panel since 2021-06; moderate) Across 605 listings, the median Upbit listing loses most of its debut liquidity within 10–15 weeks before settling at a floor. At week 51, 42.7% of Upbit listings were still trading above 10% of debut liquidity. Debut examples: PRL volume +5,500%, HYPER >+100%, AZTEC +82%, SKR +62% on a +700% volume spike. Upbit listed 7 tokens in 10 days after Bithumb's share hit 46% in 2025-09, a competitive listing burst. ZKsync spiked ~970% around a 2026-02 maintenance window. Daily "9 a.m. KST" spikes are described as clock-driven, not news-driven [partly folklore]. — [Four Pillars, 2026-07-20](https://research.4pillars.io/en/research/the-tale-of-the-tail-in-the-korea-cex)
- (Anecdotes; weak, news) PYTH rose >40% on the announcement day and ALT +25% on listing day — [CryptoRank](https://cryptorank.io/news/feed/9b523-upbits-listing-of-altlayer-alt-and-pyth-network-pyth-sparks-double-digit-surges-in-prices.htm). In a nine-token batch, PEAQ was the best at +21.9% and not all rose — [BeInCrypto](https://beincrypto.com/upbit-listing-altcoins-june-19/). BIRB rose >46% shortly after its announcement — [KuCoin news](https://www.kucoin.com/news/articles/upbit-announces-listing-of-birb-liquidity-influx-from-korean-market-triggers-asset-volatility). XAN fell 38.5% around its listing — [Bitcoinist](https://bitcoinist.com/upbit-nine-token-rollout-shows-why-korean-listings-still-move-altcoins/).
- (Mechanics; moderate, news) Upbit uses staged trading at listing: buy orders are initially restricted, and deposit or trading start times are staggered — [KuCoin flash](https://www.kucoin.com/news/flash/upbit-lists-nine-tokens-with-staged-trading-to-manage-liquidity)
- (2021; weak) Listing pumps persisted after the 특금법 reporting regime — [Asiae, 2021-10-28](https://www.asiae.co.kr/en/article/2021102810085962838)

### Inferences
- With the allowed inputs, a fresh listing appears as a coin with a short candle history (<30 4h candles, about 5 days), extreme 4h and 24h returns, and enormous volume ratios. The 96h exclusion from volume and deposit surge cautions means fresh listings will not carry those flags even when abnormal. Require ≥30 completed 4h candles before a coin is eligible.

### Gaps
- No study measures 4h-by-4h returns in the first days after listing. Four Pillars measured only day-1 close to March 2026.
- No peer-reviewed event study of Upbit listing announcements was found.

## 4. Retail herding / attention in Korea

### Takeaway
The Korean market is nearly 100% retail and altcoin-heavy: altcoins are 85% of domestic volume and BTC only 9%. It is concentrated on Upbit (~72% of Korean volume) and return-chasing. Korean flows tend to follow global (BTC) rallies and amplify them rather than lead them. Attention spikes (volume surges) cluster in tail assets, where reversals are common. I found no direct peer-reviewed study of Naver/Google trends predicting Upbit returns.

### Cited Findings
- (2026-07; moderate) Assets outside the top 30 carry 58% of Upbit volume, versus 23% on Binance and 19% on Coinbase. Altcoins are 85% of Korean volume, BTC 9%, ETH 6%. Upbit has ~72% of Korean volume, and Upbit plus Bithumb ~96%. KRW pairs are ~30% of global spot volume in 2026 (~$26B weekly). Users: 16.2M registered (early 2025), 9.7M verified traders (end-2024), and 66% hold under ₩500k. The structural causes cited are a near-100% retail base, no legal domestic derivatives, and few foreign market makers. — [Four Pillars, 2026-07-20](https://research.4pillars.io/en/research/the-tale-of-the-tail-in-the-korea-cex)
- (2026-08-21; news + analyst opinion) Upbit's 24h volume jumped 273% to ~$1.84B, the largest since mid-March, with XRP the top asset ($418.9M). BTC was +8.28% that day. A Presto Research analyst described Korean retail as "return-chasing rather than asset-loyal". Korean capital "tends to follow rallies rather than start them" and amplifies moves beyond its global share. — [The Block, 2026-08-21](https://theblock.co/news/markets/2026-08-21-upbit-trading-volume-spikes-412435)
- (2026-06; news) Koreans are losing interest in crypto trading amid an equity boom — [Korea Times, 2026-06-17](https://www.koreatimes.co.kr/economy/cryptocurrency/20260617/koreans-lose-interest-in-crypto-trading). H1 2026 operating revenue at Upbit and Bithumb fell ~50%, and Upbit's net profit fell 74% — [The Block](https://theblock.co/news/markets/2026-08-21-upbit-trading-volume-spikes-412435).
- (Equities analogue; moderate, arXiv) Korean retail stock trading earns near-zero returns regardless of conviction — [arXiv 2512.14134](https://www.arxiv.org/pdf/2512.14134). This is not crypto-specific.
- (Non-Korea crypto; moderate) In crypto broadly, higher Google search attention is associated with less daily herding, and the effect weakens in fear periods. This was cited in search results; I did not read the primary article.
- (Fee-driven volume; moderate) Korbit's zero-fee promotion (2023-10 to 2024-02) lifted daily volume +1,520.8%, which collapsed when it ended. Volume spikes can be promotion-driven, not information-driven. — [Herald](https://mbiz.heraldcorp.com/article/10857631)
- [folklore] The "9 a.m. KST pump" (Upbit's daily candle reset is 09:00 KST, so 24h-change rankings reset) and "Upbit volume top-10 chasing" are widely cited community patterns with no measured evidence found.

### Inferences
- Regime matters. When BTC 4h/24h is positive and Upbit-wide activity is rising, momentum in liquid alts is more likely to continue for one more 4h bar, because Korean flows follow. When BTC is weak, alt pumps driven by isolated volume spikes are more likely to be manipulation or attention spikes that revert.
- Extreme volume ratios (e.g., >5–10x the 30-candle average) in non-top-10 coins resemble attention-driven tail pumps. Fade or avoid them rather than chase.

### Gaps
- No peer-reviewed study on Naver or Google trends vs. Upbit coin returns was found.
- No measured 4h autocorrelation statistics for Upbit KRW alts were found.

## 5. Fees, tick sizes, depth/slippage, and regulation 2024–2026

### Takeaway
Upbit's KRW market fee is 0.05% per side for standard orders, so a round trip costs ~0.10% plus spread and slippage. Tick sizes are price-banded and coarse, which matters for coins priced below ₩100–₩1,000. Altcoin depth is thin outside the leaders. On regulation, the 가상자산이용자보호법 (2024-07-19) created mandatory abnormal-trading surveillance, and the three-tier caution system followed in January 2026. Corporate-account access remained not fully implemented as of 2026-10. Fee wars broke out in August 2026 (Coinone and Korbit at zero fees; Upbit cut selectively).

### Cited Findings
- (Fees; moderate, aggregators, official schedule not retrieved) The KRW market fee is 0.05% maker/taker for limit and market orders, and 0.139% for stop-limit orders. BTC and USDT markets are 0.25%. — [CoinGecko](https://coingecko.com/en/exchanges/upbit); [CoinMarketCap](https://www.coinmarketcap.com/exchanges/upbit). Upbit's API docs say the applied fee is the rate at request time, so rates can change. — [Upbit API docs](https://docs.upbit.com/kr/docs/available-order-information)
- (Fee war, 2026-08; news) Coinone (backed by Korea Investment) went to unlimited zero fees on all coins and Korbit to one year free. Upbit and Bithumb (~97% share) responded with selective cuts rather than going fully free. — [더팩트](https://news.tf.co.kr/read/economy/2359074.htm); [블록미디어](https://www.blockmedia.co.kr/archives/1132357). Bithumb's KRW base fee is 0.25%, discountable via coupons — [bullstory (weak)](https://bullstory.io/blog/빗썸-수수료-완전정리-원화마켓-025004-쿠폰과-출금-1-정률제-함정)
- (Ticks; moderate) Upbit KRW markets use price-band tick sizes, which Kaiko calls historically large — [Kaiko](https://www.kaiko.com/resources/the-state-of-liquidity-on-korean-crypto-markets-2); [Kaiko PDF](https://resources.kaiko.com/hubfs/Research/The%20State%20of%20Liquidity%20on%20Korean%20Crypto%20Markets.pdf). USDT/KRW and USDC/KRW ticks were refined from ₩1 to ₩0.5 in the ₩1,000–10,000 band; the date is unconfirmed — [Bloomingbit](https://en.bloomingbit.io/feed/news/84079); [Upbit changelog](https://docs.upbit.com/kr/changelog/usdt_tick_unit_change). Upbit expanded its order-book display to 30 levels (2025-05) and left matching and tick rules unchanged — [Asiae](https://www.asiae.co.kr/en/article/2025050908263603406).
- (Depth; moderate) Liquidity is concentrated on Upbit, and Upbit had the lowest ask-side slippage among Korean exchanges for a ₩10M BTC order in late 2025. 2025 BTC all-time highs tightened spreads on the most liquid pairs. Kaiko's text gave no altcoin 1%-depth numbers. — [Kaiko](https://www.kaiko.com/resources/the-state-of-liquidity-on-korean-crypto-markets-2). Korean liquidity slumped in 2025–26 — [Cryptopolitan](https://www.cryptopolitan.com/south-koreas-crypto-liquidity-slumps/)
- (Law; strong, official + news) The Virtual Asset User Protection Act took effect 2024-07-19. It obliges exchanges to surveil abnormal trading continuously and report suspected unfair trading to regulators. Upbit runs its own surveillance system (UMO) and opened a reporting center in 2024-08. By the law's second anniversary, the FSC had investigated about 40 cases and referred about 30 to prosecutors. — [FSC press release](https://fsc.go.kr/po010102/87357); [Business Watch, 2024-07-10](https://news.bizwatch.co.kr/article/mobile/2024/07/10/0009); [blockmedia](https://www.blockmedia.co.kr/archives/643245)
- (Corporate accounts; news, mixed status) The 2025-02 FSC roadmap had non-profits and exchanges selling in H1 2025, and listed companies and professional investors trading in H2 2025 — [이코노미스트](https://economist.co.kr/article/view/ecn202502130074). In 2026-07, authorities said they were positive on pilot participation within the year, tied to the Digital Asset Basic Act, possibly through OTC brokers — [Daum, 2026-07-23](https://v.daum.net/v/20260723163927111); [Daum, 2026-07-24](https://v.daum.net/v/20260724165400229). In 2026-10 it was still described as drifting, and was raised at the 2026-10-08 national audit — [파이낸셜뉴스](https://www.fnnews.com/news/202610140620473261). No final FSC implementation notice was found.

### Inferences
- The cost hurdle is about 0.10% round trip in fees plus spread. On a ₩100-priced coin with a ₩0.1 tick, one tick is 0.1%. On coins priced near tick-band edges the effective spread can be 0.1–1%. Prefer coins with high 24h KRW value, and avoid very low-priced coins where a tick is ≥0.2% of price.
- Institutional or corporate flows have not yet materially arrived (as of 2026-10), so the market remains retail-driven and the herding dynamics in §4 still apply.

### Gaps
- Upbit's official fee page and current KRW tick table were not retrieved this session. Verify via the Upbit support center or the `/v1/orders/chance` endpoint.
- No altcoin-specific depth or slippage numbers for Upbit's top 30 were found in text form.

---

## Candidate rules (allowed inputs only; entry at a 4h boundary, exit at the next 4h boundary)

These are hypotheses grounded in the evidence above and should be paper-tested. Evidence strength for the 4h horizon itself is **weak** throughout. Notation:

| Input | Meaning |
|---|---|
| r4 | last 4h return |
| r24 | 24h return |
| pos24 | (close − 24h low) / (24h high − 24h low), from 0 to 1 |
| vr | last 4h volume ÷ average of the last 30 4h candles |
| tv24 | 24h KRW trading value |
| b4, b24 | BTC 4h and 24h returns |
| W | 유의종목 flag |
| C* | 주의 flags |

**Hard exclusions (always apply):**
1. Exclude if W is set (`market_event.warning` or `market_warning == CAUTION`). A delisting notice inside the window means a −30% to −50% tail (§2).
2. Exclude if any C flag is set: PRICE_FLUCTUATIONS, TRADING_VOLUME_SOARING, DEPOSIT_AMOUNT_SOARING, GLOBAL_PRICE_DIFFERENCES or CONCENTRATION_OF_SMALL_ACCOUNTS. The global-gap flag means a ≥~10% premium likely to compress. The deposit flag means incoming sell supply. The small-account flag points to manipulation. The other two mark crowded late moves (§2, §1).
3. Exclude coins with fewer than 30 completed 4h candles, so vr is undefined. This is a proxy for fresh listings, which lost ~70% on average after day 1 and are exempt from surge cautions for 96h (§3).
4. Exclude if tv24 ranks outside the top ~30 or is below a floor (e.g., ₩10B), to limit slippage and tick cost (§5).
5. Expected edge must clear ~0.15–0.2% (fees ~0.10% plus spread). If no candidate qualifies, hold cash.

**Regime filter (BTC leads; Korean flows follow, §4):**
6. Risk-on: b4 > 0 and b24 > 0. Allow momentum entries.
7. Neutral: b24 > 0 but b4 ≤ 0, or the reverse. Allow at most 1–2 positions with stricter thresholds.
8. Risk-off: b4 < −1% or b24 < −3%. No new alt longs. Alt pumps during BTC weakness are more likely isolated attention pumps that revert.

**Entry scoring (risk-on or neutral only):**
9. Moderate-momentum continuation: 0.5% ≤ r4 ≤ 4%, 2% ≤ r24 ≤ 15%, pos24 ≥ 0.7, 1.5 ≤ vr ≤ 4, and the coin outperforms BTC (r4 > b4).
10. Avoid blow-off moves: skip if r4 > 8%, r24 > 25%, or vr > 6. These look like attention or tail pumps that tend to reverse (§3, §4), and they are often about to receive a caution flag.
11. Avoid knife-catching: skip if r24 < −10% with pos24 < 0.2 and vr > 3. This looks like panic or delisting-type selling.
12. Mild pullback in an uptrend (optional, risk-on only): r24 ≥ 3%, −2% ≤ r4 ≤ 0%, pos24 between 0.5 and 0.8, vr ≤ 1.5 (quiet pullback), and b4 ≥ 0.
13. Ranking: among qualifiers, rank by (r4 − b4) × min(vr, 4), with a tiebreak on higher tv24. Take the top 1–3. Use fewer in a neutral regime.
14. Exit at the next 4h boundary unconditionally. Log each trade's r4, r24, pos24, vr, tv24, b4, b24 and flags so the agent can measure hit rates by rule bucket. Note that W or C flags can appear mid-hold; log flag state at both entry and exit.

**Notes for the agent prompt:**
- The kimchi premium is not a direct input. Treat the GLOBAL_PRICE_DIFFERENCES flag as its only proxy, and as a negative signal.
- In 2026, domestic participation is weak (premium mostly negative, volumes down ~50% YoY), so expect fewer clean momentum continuations. Holding cash is a valid outcome.
- Upbit's daily candle resets at 09:00 KST. The "9 a.m. pump" is [folklore]; do not hard-code it without the agent's own logged evidence.
