import type { Quote, UniverseItem } from "./marketData.js";
import { costModel, strategies, type Candidate } from "./strategies.js";
import type { AiTrader } from "./aiTrader.js";
import { AI_STRATEGY_IDS } from "./aiTrader.js";
import { exitLevels, exitTargets, type MarketStore } from "./simulation.js";

// 업비트 원화마켓 4시간 가상 매매.
// 4시간 캔들이 시작할 때(01·05·09·13·17·21시 KST) 직전 포지션을 그 캔들 시가로 팔고, 새로 골라 같은 시가에 산다.
// AI가 고른 코인은 칸 중간에도 1분마다 가격을 보고 AI가 정한 익절·손절가에 닿으면 바로 판다.

const UPBIT = "https://api.upbit.com/v1";
const UNIVERSE_SIZE = 30;
const MIN_CLOSED_CANDLES = 31; // 상장 직후 코인 제외 (리서치: 신규 상장은 4시간 경계 진입엔 이미 늦고 평균 손실)
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const SLOT_HOURS = [1, 5, 9, 13, 17, 21];
// 달러에 묶인 코인은 거의 움직이지 않아서 매매 후보에서 뺀다 (시장 현황에는 보여준다)
const STABLECOINS = new Set(["KRW-USDT", "KRW-USDC", "KRW-USDS", "KRW-USDE", "KRW-USD1", "KRW-FDUSD"]);

type UpbitMarket = {
  market: string;
  korean_name: string;
  market_event?: { warning?: boolean; caution?: Record<string, boolean> };
};

type UpbitTicker = {
  market: string;
  trade_price: number;
  signed_change_rate: number;
  acc_trade_price_24h: number;
  high_price: number;
  low_price: number;
};

type UpbitCandle = {
  candle_date_time_kst: string;
  opening_price: number;
  high_price: number;
  low_price: number;
  trade_price: number;
  candle_acc_trade_volume: number;
};

export type CryptoOverview = {
  updatedAt: string;
  coins: Array<{ market: string; name: string; price: number; changeRate24h: number; tradingValue24h: number; flagged: boolean }>;
};

// 업비트 시세 API는 초당 요청 수 제한이 있어서, 429가 오면 잠깐 쉬었다가 다시 시도한다.
async function upbit<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(`${UPBIT}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
    if (response.status === 429) {
      await sleep(600 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`Upbit ${path} failed: HTTP ${response.status}`);
    return await response.json() as T;
  }
  throw new Error(`Upbit ${path} failed: rate limited`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 지금 시각이 속한 4시간 칸의 시작 (예: "2026-11-22 09:00")
export function currentSlot(now: Date = new Date()): { key: string; hour: number; minutesIn: number; weekday: number } {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const hour = kst.getUTCHours();
  const slotHour = [...SLOT_HOURS].reverse().find((h) => h <= hour) ?? 21;
  const slotDate = new Date(kst);
  if (hour < 1) slotDate.setUTCDate(slotDate.getUTCDate() - 1);
  const key = `${slotDate.toISOString().slice(0, 10)} ${String(slotHour).padStart(2, "0")}:00`;
  const minutesIn = ((hour - slotHour + 24) % 24) * 60 + kst.getUTCMinutes();
  return { key, hour: slotHour, minutesIn, weekday: slotDate.getUTCDay() };
}

export class CryptoSimulation {
  private running = false;

  constructor(
    private readonly store: MarketStore,
    private aiTrader?: AiTrader
  ) {}

  attachAi(aiTrader: AiTrader): void {
    this.aiTrader = aiTrader;
  }

  // 1분마다 불린다. 칸이 바뀐 뒤 30분 안에 아직 안 돌았으면 한 번 돈다. 그 밖에는 AI 보유 코인의 익절·손절을 본다.
  async tick(now: Date = new Date()): Promise<void> {
    if (this.running) return;
    const slot = currentSlot(now);
    if (slot.minutesIn >= 1 && slot.minutesIn <= 30 && !this.store.jobRun("crypto_cycle", slot.key)) {
      await this.runCycle(slot.key);
      return;
    }
    this.running = true;
    try {
      await this.monitor(now);
    } catch (error) {
      console.error("[crypto] monitor failed", error instanceof Error ? error.message : error);
    } finally {
      this.running = false;
    }
  }

  // 현재가가 익절가 이상이거나 손절가 이하이면 그 가격에 판다. 매도 시각은 분 단위 키로 남긴다.
  private async monitor(now: Date): Promise<void> {
    const holding = this.store.trades({ market: "CRYPTO", strategy: AI_STRATEGY_IDS.CRYPTO, status: "open" }).filter((trade) => exitTargets(trade));
    if (holding.length === 0) return;
    const codes = Array.from(new Set(holding.map((trade) => trade.code)));
    const tickers = new Map((await upbit<UpbitTicker[]>(`/ticker?markets=${codes.join(",")}`)).map((ticker) => [ticker.market, ticker]));
    const kst = new Date(now.getTime() + KST_OFFSET_MS).toISOString();
    const minuteKey = `${kst.slice(0, 10)} ${kst.slice(11, 16)}`;
    for (const trade of holding) {
      const price = tickers.get(trade.code)?.trade_price;
      if (!price) continue;
      const { takeProfitPrice, stopLossPrice } = exitLevels(trade, exitTargets(trade)!);
      const reason = price <= stopLossPrice ? "stop_loss" : price >= takeProfitPrice ? "take_profit" : null;
      if (!reason) continue;
      const costs = costModel({ market: "CRYPTO", code: trade.code, name: trade.name, group: "crypto" });
      this.store.closeTrade(trade, price, minuteKey, reason, { buy: trade.features.carriedIn ? 0 : costs.buy, sell: costs.sell });
      console.log(`[crypto] ${trade.name} ${reason} @ ${price}`);
    }
  }

  async runCycle(slotKey: string = currentSlot().key): Promise<{ status: string; detail: string }> {
    if (this.running) return { status: "busy", detail: "another crypto job is running" };
    this.running = true;
    try {
      const detail = await this.cycle(slotKey);
      this.store.recordJob("crypto_cycle", slotKey, "ok", detail);
      return { status: "ok", detail };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error("[crypto] cycle failed", error);
      this.store.recordJob("crypto_cycle", slotKey, "error", detail);
      return { status: "error", detail };
    } finally {
      this.running = false;
    }
  }

  async overview(): Promise<CryptoOverview> {
    const { tickers, markets } = await this.marketData();
    const flagged = new Set(markets.filter(isFlagged).map((market) => market.market));
    const names = new Map(markets.map((market) => [market.market, market.korean_name]));
    return {
      updatedAt: new Date().toISOString(),
      coins: tickers
        .sort((a, b) => b.acc_trade_price_24h - a.acc_trade_price_24h)
        .slice(0, UNIVERSE_SIZE)
        .map((ticker) => ({
          market: ticker.market,
          name: names.get(ticker.market) ?? ticker.market,
          price: ticker.trade_price,
          changeRate24h: ticker.signed_change_rate * 100,
          tradingValue24h: ticker.acc_trade_price_24h,
          flagged: flagged.has(ticker.market)
        }))
    };
  }

  private async marketData(): Promise<{ markets: UpbitMarket[]; tickers: UpbitTicker[] }> {
    const markets = (await upbit<UpbitMarket[]>("/market/all?isDetails=true")).filter((market) => market.market.startsWith("KRW-"));
    const tickers: UpbitTicker[] = [];
    for (let i = 0; i < markets.length; i += 100) {
      const group = markets.slice(i, i + 100).map((market) => market.market).join(",");
      tickers.push(...await upbit<UpbitTicker[]>(`/ticker?markets=${group}`));
    }
    return { markets, tickers };
  }

  private async cycle(slotKey: string): Promise<string> {
    const { markets, tickers } = await this.marketData();
    const names = new Map(markets.map((market) => [market.market, market.korean_name]));
    const flagged = new Set(markets.filter(isFlagged).map((market) => market.market));
    const top = tickers
      .filter((ticker) => !STABLECOINS.has(ticker.market))
      .filter((ticker) => !flagged.has(ticker.market) || ticker.market === "KRW-BTC")
      .sort((a, b) => b.acc_trade_price_24h - a.acc_trade_price_24h)
      .slice(0, UNIVERSE_SIZE);
    if (!top.some((ticker) => ticker.market === "KRW-BTC")) {
      const btc = tickers.find((ticker) => ticker.market === "KRW-BTC");
      if (btc) top.push(btc);
    }

    // 지금 보유 중인 코인도 팔아야 하니 함께 받는다.
    const open = this.store.trades({ market: "CRYPTO", status: "open" });
    const codes = Array.from(new Set([...top.map((ticker) => ticker.market), ...open.map((trade) => trade.code)]));
    const candles = new Map<string, UpbitCandle[]>();
    for (const code of codes) {
      try {
        const rows = await upbit<UpbitCandle[]>(`/candles/minutes/240?market=${code}&count=40`);
        candles.set(code, rows.reverse()); // 오래된 것부터
      } catch (error) {
        console.error(`[crypto] candles ${code} failed`, error instanceof Error ? error.message : error);
      }
      await sleep(150);
    }

    const slotStart = slotKey.replace(" ", "T") + ":00";
    const openPrice = (code: string) => candles.get(code)?.find((candle) => candle.candle_date_time_kst === slotStart)?.opening_price;

    // 2) 후보 특징 계산 (직전에 끝난 캔들까지만 사용)
    const candidates: Candidate[] = [];
    for (const ticker of top) {
      const rows = (candles.get(ticker.market) ?? []).filter((candle) => candle.candle_date_time_kst < slotStart);
      const entry = openPrice(ticker.market);
      if (rows.length < MIN_CLOSED_CANDLES || !entry) continue;
      const last = rows[rows.length - 1];
      const prev = rows[rows.length - 2];
      const day = rows.slice(-6);
      const dayAgo = rows[rows.length - 7];
      const high = Math.max(...day.map((candle) => candle.high_price));
      const low = Math.min(...day.map((candle) => candle.low_price));
      const averageVolume = rows.slice(-31, -1).reduce((total, candle) => total + candle.candle_acc_trade_volume, 0) / 30;
      const item: UniverseItem = { market: "CRYPTO", code: ticker.market, name: names.get(ticker.market) ?? ticker.market, group: "crypto" };
      const quote: Quote = {
        market: "CRYPTO",
        code: ticker.market,
        name: item.name,
        price: entry,
        open: last.opening_price,
        high,
        low,
        changeRate: (last.trade_price / prev.trade_price - 1) * 100,
        volume: last.candle_acc_trade_volume,
        tradingValue: ticker.acc_trade_price_24h,
        marketStatus: "OPEN",
        tradedAt: new Date().toISOString()
      };
      candidates.push({
        item,
        quote,
        features: {
          price: entry,
          changeRate: quote.changeRate,
          rangePosition: high > low ? (last.trade_price - low) / (high - low) : null,
          volumeRatio: averageVolume > 0 ? last.candle_acc_trade_volume / averageVolume : null,
          // 코인에서는 return5d 칸에 24시간 수익률을 넣는다
          return5d: dayAgo ? (last.trade_price / dayAgo.trade_price - 1) * 100 : null,
          tradingValue: ticker.acc_trade_price_24h,
          volatility: rows.slice(-30).reduce((total, candle) => total + (candle.opening_price > 0 ? (candle.high_price - candle.low_price) / candle.opening_price : 0), 0) / 30 * 100
        }
      });
    }

    this.store.saveSnapshot(slotKey, "slot", candidates);

    // 3) 규칙과 AI가 이번 칸에 살 코인을 고른다.
    const picksByStrategy = new Map<string, Array<{ candidate: Candidate; extra: Partial<Candidate["features"]> }>>();
    const picked: string[] = [];
    for (const strategy of strategies.filter((item) => item.market === "CRYPTO" && !item.isAi)) {
      const picks = strategy.pick(candidates);
      picksByStrategy.set(strategy.id, picks.map((candidate) => ({ candidate, extra: {} })));
      picked.push(`${strategy.id}:${picks.length}`);
    }
    if (this.aiTrader?.enabled) {
      // 하루 한 번(09시 칸) 지난 24시간 결과로 교훈을 고쳐 쓴다.
      if (slotKey.endsWith("09:00")) {
        try {
          picked.push(`reflect:${await this.aiTrader.reflectDaily("CRYPTO", slotKey)}`);
        } catch (error) {
          picked.push("reflect:error");
          console.error("[crypto] reflect failed", error);
        }
      }
      // 사기 전에 웹에서 코인별 호재·악재(상장·상폐·해킹·언락·규제)와 이번 4시간의 거시 일정을 찾는다. 실패해도 판단은 한다.
      try {
        picked.push(`research:${await this.aiTrader.research("CRYPTO", slotKey, candidates, this.context(candidates, slotKey))}`);
      } catch (error) {
        picked.push("research:error");
        console.error("[crypto] research failed", error instanceof Error ? error.message.slice(0, 300) : error);
      }
      try {
        const { decision, picked: aiPicks } = await this.aiTrader.decide("CRYPTO", slotKey, candidates, this.context(candidates, slotKey));
        picksByStrategy.set("ai_crypto", aiPicks.map((candidate) => {
          const pick = decision.picks.find((item) => item.code === candidate.item.code);
          return {
            candidate,
            extra: {
              reason: pick?.reason,
              confidence: pick?.confidence,
              takeProfit: pick?.takeProfit,
              stopLoss: pick?.stopLoss,
              news: this.aiTrader!.newsFor("CRYPTO", slotKey, candidate.item.code)
            }
          };
        }));
        picked.push(`ai:${aiPicks.length}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        picked.push(`ai:error(${(message.match(/ERROR:[^\n]*/)?.[0] ?? message.split("\n")[0]).slice(0, 160)})`);
      }
    }
    const isPickedAgain = (strategyId: string, code: string) =>
      (picksByStrategy.get(strategyId) ?? []).some((pick) => pick.candidate.item.code === code);

    // 4) 지난 칸에 산 것을 이번 칸 시가로 정산한다.
    //    다음 칸에도 같은 코인을 고르면 실제로는 팔지 않고 들고 가므로 매도·재매수 비용을 물리지 않는다.
    let closed = 0;
    const carried = new Set<string>();
    for (const trade of open) {
      if (trade.entryDate === slotKey) continue;
      const exit = openPrice(trade.code);
      if (!exit || trade.entryPrice === null) continue;
      const keep = isPickedAgain(trade.strategy, trade.code);
      if (keep) carried.add(`${trade.strategy}:${trade.code}`);
      const costs = costModel({ market: "CRYPTO", code: trade.code, name: trade.name, group: "crypto" });
      const buyCost = trade.features.carriedIn ? 0 : costs.buy;
      const sellCost = keep ? 0 : costs.sell;
      if (this.store.closeTrade(trade, exit, slotKey, "slot", { buy: buyCost, sell: sellCost })) closed += 1;
    }

    // 5) 새로 고른 것을 이번 칸 시가에 산다.
    for (const strategy of strategies.filter((item) => item.market === "CRYPTO")) {
      for (const { candidate, extra } of picksByStrategy.get(strategy.id) ?? []) {
        this.store.insertTrade(strategy, candidate, slotKey, { ...extra, carriedIn: carried.has(`${strategy.id}:${candidate.item.code}`) });
      }
    }
    for (const trade of this.store.trades({ market: "CRYPTO", status: "pending", signalDate: slotKey })) {
      this.store.updateTrade(trade.id, { entry_date: slotKey, entry_price: trade.signalPrice, status: "open" });
    }

    return `closed ${closed} (carried ${carried.size}), candidates ${candidates.length}, ${picked.join(" ")}`;
  }

  private context(candidates: Candidate[], slotKey: string): string[] {
    const btc = candidates.find((candidate) => candidate.item.code === "KRW-BTC");
    const up = candidates.filter((candidate) => candidate.features.changeRate > 0).length;
    const lines = [
      `상위 ${candidates.length}개 코인 중 직전 4시간 상승 ${up}개`,
      btc ? `BTC 직전 4시간 ${btc.features.changeRate.toFixed(2)}%, 24시간 ${btc.features.return5d?.toFixed(2) ?? "-"}%` : "BTC 데이터 없음"
    ];
    const hour = Number(slotKey.slice(11, 13));
    if (hour === 21) lines.push("이번 칸(21~01시)은 미국 정규장 개장과 미국 지표 발표 시간이 겹친다.");
    if (hour === 1) lines.push("이번 칸(01~05시)은 FOMC 발표 시간대와 겹칠 수 있다.");
    const weekday = new Date(`${slotKey.slice(0, 10)}T12:00:00Z`).getUTCDay();
    if (weekday === 0 || weekday === 6) lines.push("주말이라 거래량이 평일의 절반 수준이다.");
    return lines;
  }
}

function isFlagged(market: UpbitMarket): boolean {
  const event = market.market_event;
  return Boolean(event?.warning) || Object.values(event?.caution ?? {}).some(Boolean);
}
