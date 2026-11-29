import type { ApnsClient } from "../apns.js";
import type { ModaDatabase } from "../database.js";
import { AI_STRATEGY_IDS } from "./aiTrader.js";
import type { Market } from "./marketData.js";
import type { MarketStore } from "./simulation.js";

// AI 트레이더의 하루하루 손익. 판 날(현지 날짜) 기준으로 묶는다. 예전 버전 매매도 실제로 있었던 기록이라 모두 넣는다.

export type AiDay = {
  date: string;
  netProfit: number;
  netReturn: number;
  tradeCount: number;
  winCount: number;
  trades: Array<{
    code: string;
    name: string;
    entryPrice: number | null;
    exitPrice: number | null;
    netReturn: number | null;
    netProfit: number | null;
    exitReason: string | null;
  }>;
};

const MAX_DAYS = 400;

export function aiDailyResults(store: MarketStore, market: Market): AiDay[] {
  const days = new Map<string, AiDay>();
  const invested = new Map<string, number>();
  for (const trade of store.trades({ market, strategy: AI_STRATEGY_IDS[market], status: "closed" })) {
    if (!trade.exitDate) continue;
    const date = trade.exitDate.slice(0, 10);
    const day = days.get(date) ?? { date, netProfit: 0, netReturn: 0, tradeCount: 0, winCount: 0, trades: [] };
    day.netProfit += trade.netProfit ?? 0;
    day.tradeCount += 1;
    if ((trade.netReturn ?? 0) > 0) day.winCount += 1;
    // 하루 수익률 = 그날 손익 ÷ 그날 판 종목들에 넣은 돈
    invested.set(date, (invested.get(date) ?? 0) + trade.notional);
    day.trades.push({
      code: trade.code,
      name: trade.name,
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      netReturn: trade.netReturn,
      netProfit: trade.netProfit,
      exitReason: trade.exitReason ?? (market === "CRYPTO" ? "slot" : "open")
    });
    days.set(date, day);
  }
  return Array.from(days.values())
    .map((day) => ({ ...day, netReturn: day.netProfit / (invested.get(day.date) || 1) }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_DAYS);
}

const REASON_LABEL: Record<string, string> = {
  take_profit: "익절",
  stop_loss: "손절",
  open: "시가 매도",
  close: "종가 매도",
  slot: "다음 칸 매도"
};

// 국내 장이 끝나고 정산이 끝나면 오늘 AI 손익을 푸시로 보낸다. 내 보유 종목 브리핑과는 따로다.
export class AiDailyReporter {
  constructor(
    private readonly store: MarketStore,
    private readonly database: ModaDatabase,
    private readonly apnsClient: ApnsClient
  ) {}

  async send(market: Market, date: string, options: { force?: boolean } = {}): Promise<string> {
    if (market !== "KR") return "skip";
    const stateKey = `ai_report:${market}:sent_date`;
    if (!options.force && this.database.getNotificationState(stateKey) === date) return "already sent";

    const day = aiDailyResults(this.store, market).find((item) => item.date === date);
    const bought = this.store.trades({ market, strategy: AI_STRATEGY_IDS[market], signalDate: date })
      .filter((trade) => trade.status === "open").length;
    if (!day && bought === 0) return "nothing to report";

    const payload = {
      title: day
        ? `AI 트레이더 오늘 ${signedWon(day.netProfit)} (${signedPercent(day.netReturn)})`
        : "AI 트레이더 오늘은 정리한 종목이 없어요",
      body: [
        day ? `${day.tradeCount}종목 정리 · ${reasonSummary(day)}` : "",
        bought > 0 ? `종가에 ${bought}종목 새로 샀어요.` : "오늘은 새로 사지 않았어요."
      ].filter(Boolean).join(" "),
      data: {
        kind: "ai_daily_report",
        market,
        date,
        netProfit: day?.netProfit ?? 0,
        netReturn: day?.netReturn ?? 0,
        tradeCount: day?.tradeCount ?? 0,
        bought
      }
    };
    const results = await Promise.all(this.database.listDeviceTokens().map((token) => this.apnsClient.send(token, payload)));
    this.database.setNotificationState(stateKey, date);
    return `sent ${results.filter((result) => result.sent).length}/${results.length}`;
  }
}

function reasonSummary(day: AiDay): string {
  const counts = new Map<string, number>();
  for (const trade of day.trades) {
    const label = REASON_LABEL[trade.exitReason ?? ""] ?? "매도";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([label, count]) => `${label} ${count}`).join(" · ");
}

function signedWon(amount: number): string {
  const value = Math.round(amount);
  return `${value > 0 ? "+" : value < 0 ? "-" : ""}${Math.abs(value).toLocaleString("ko-KR")}원`;
}

function signedPercent(rate: number): string {
  return `${rate > 0 ? "+" : ""}${(rate * 100).toFixed(2)}%`;
}
