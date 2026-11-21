import type { ApnsClient } from "./apns.js";
import type { ModaDatabase } from "./database.js";
import type { HoldingRecord, PortfolioSnapshot, PortfolioHoldingSnapshot } from "./types.js";

// 보유 종목 브리핑. 하루 예산 계산과는 완전히 분리되어 있다.
// 시세는 네이버 증권 실시간 API(비공식)에서 가져온다.

const QUOTE_URL = "https://polling.finance.naver.com/api/realtime/domestic/stock/";
const QUOTE_CACHE_MS = 60_000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const BRIEFING_SENT_DATE_KEY = "portfolio:briefing_sent_date";

type Quote = {
  price: number;
  change: number;
  changeRate: number;
  marketStatus: string;
  tradedAt: string | null;
};

export class PortfolioService {
  private cache: { at: number; quotes: Map<string, Quote> } | undefined;

  constructor(
    private readonly database: ModaDatabase,
    private readonly apnsClient: ApnsClient
  ) {}

  async getPortfolio(): Promise<PortfolioSnapshot> {
    const holdings = this.database.listHoldings();
    const quotes = await this.quotes(holdings.map((holding) => holding.code));
    const items = holdings.map((holding) => holdingSnapshot(holding, quotes.get(holding.code)));

    const costAmount = sumBy(items, (item) => item.costAmount);
    const valueAmount = sumBy(items, (item) => item.valueAmount);
    const dayChangeAmount = sumBy(items, (item) => item.dayChangeAmount);
    const previousValue = valueAmount - dayChangeAmount;
    const tradedAt = items.map((item) => item.tradedAt).filter((value): value is string => value !== null).sort().at(-1) ?? null;

    return {
      holdings: items,
      costAmount,
      valueAmount,
      profitAmount: valueAmount - costAmount,
      profitRate: costAmount > 0 ? round2(((valueAmount - costAmount) / costAmount) * 100) : 0,
      dayChangeAmount,
      dayChangeRate: previousValue > 0 ? round2((dayChangeAmount / previousValue) * 100) : 0,
      tradedAt,
      isMarketOpen: items.some((item) => item.marketStatus === "OPEN"),
      quoteError: items.some((item) => item.price === null)
    };
  }

  // 장 마감 후 하루 한 번. 오늘 거래가 없었던 날(주말·휴장일)은 보내지 않는다.
  async sendDailyBriefing(options: { force?: boolean } = {}) {
    const today = kstDateKey(new Date());
    if (!options.force && this.database.getNotificationState(BRIEFING_SENT_DATE_KEY) === today) {
      return { sent: 0, skipped: "already sent" };
    }

    this.cache = undefined;
    const portfolio = await this.getPortfolio();
    if (portfolio.holdings.length === 0) {
      return { sent: 0, skipped: "no holdings" };
    }
    if (!options.force && (!portfolio.tradedAt || kstDateKey(new Date(portfolio.tradedAt)) !== today)) {
      return { sent: 0, skipped: "market closed today" };
    }

    const payload = {
      title: `오늘 주식 ${signedWon(portfolio.dayChangeAmount)} (${signedRate(portfolio.dayChangeRate)})`,
      body: briefingBody(portfolio),
      data: {
        kind: "portfolio_briefing",
        date: today,
        valueAmount: portfolio.valueAmount,
        dayChangeAmount: portfolio.dayChangeAmount,
        profitAmount: portfolio.profitAmount
      }
    };

    const results = await Promise.all(
      this.database.listDeviceTokens().map((token) => this.apnsClient.send(token, payload))
    );
    this.database.setNotificationState(BRIEFING_SENT_DATE_KEY, today);

    return { sent: results.filter((result) => result.sent).length, payload };
  }

  private async quotes(codes: string[]): Promise<Map<string, Quote>> {
    if (this.cache && Date.now() - this.cache.at < QUOTE_CACHE_MS && codes.every((code) => this.cache!.quotes.has(code))) {
      return this.cache.quotes;
    }

    const entries = await Promise.all(codes.map(async (code) => [code, await fetchQuote(code)] as const));
    const quotes = new Map<string, Quote>();
    for (const [code, quote] of entries) {
      if (quote) quotes.set(code, quote);
    }
    if (quotes.size === codes.length) {
      this.cache = { at: Date.now(), quotes };
    }
    return quotes;
  }
}

export class PortfolioBriefingScheduler {
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly portfolio: PortfolioService,
    private readonly hour = 15,
    private readonly minute = 40
  ) {}

  start(): void {
    this.scheduleNext();
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
  }

  private scheduleNext(): void {
    const now = new Date();
    const kst = new Date(now.getTime() + KST_OFFSET_MS);
    let next = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), this.hour, this.minute) - KST_OFFSET_MS;
    if (next <= now.getTime()) next += 24 * 60 * 60 * 1000;

    this.timer = setTimeout(() => {
      void this.portfolio
        .sendDailyBriefing()
        .catch((error: unknown) => console.error(error))
        .finally(() => this.scheduleNext());
    }, Math.max(next - now.getTime(), 1_000));
  }
}

async function fetchQuote(code: string): Promise<Quote | undefined> {
  try {
    const response = await fetch(`${QUOTE_URL}${encodeURIComponent(code)}`, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return undefined;
    const payload = await response.json() as { datas?: Array<Record<string, unknown>> };
    const data = payload.datas?.[0];
    const price = Number(data?.closePriceRaw);
    if (!data || !Number.isFinite(price)) return undefined;

    return {
      price,
      change: Number(data.compareToPreviousClosePriceRaw) || 0,
      changeRate: Number(data.fluctuationsRatioRaw) || 0,
      marketStatus: typeof data.marketStatus === "string" ? data.marketStatus : "UNKNOWN",
      tradedAt: typeof data.localTradedAt === "string" ? new Date(data.localTradedAt).toISOString() : null
    };
  } catch (error) {
    console.error(`quote fetch failed for ${code}`, error);
    return undefined;
  }
}

function holdingSnapshot(holding: HoldingRecord, quote: Quote | undefined): PortfolioHoldingSnapshot {
  const costAmount = holding.averagePrice * holding.quantity;
  const price = quote?.price ?? null;
  const valueAmount = price === null ? costAmount : price * holding.quantity;

  return {
    ...holding,
    price,
    dayChange: quote?.change ?? 0,
    dayChangeRate: quote?.changeRate ?? 0,
    dayChangeAmount: (quote?.change ?? 0) * holding.quantity,
    costAmount,
    valueAmount,
    profitAmount: valueAmount - costAmount,
    profitRate: costAmount > 0 ? round2(((valueAmount - costAmount) / costAmount) * 100) : 0,
    marketStatus: quote?.marketStatus ?? "UNKNOWN",
    tradedAt: quote?.tradedAt ?? null
  };
}

function briefingBody(portfolio: PortfolioSnapshot): string {
  const lines = portfolio.holdings.map((item) => `${shortName(item.name)} ${signedRate(item.dayChangeRate)}`);
  return `${lines.join(" · ")}\n평가 ${won(portfolio.valueAmount)} · 수익 ${signedWon(portfolio.profitAmount)} (${signedRate(portfolio.profitRate)})`;
}

function shortName(name: string): string {
  return name.replace(/^(KODEX|TIGER|ACE|RISE|SOL|PLUS)\s*/, "");
}

function sumBy<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((total, item) => total + pick(item), 0);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function won(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

function signedWon(amount: number): string {
  return `${amount > 0 ? "+" : amount < 0 ? "-" : ""}${Math.abs(Math.round(amount)).toLocaleString("ko-KR")}원`;
}

function signedRate(rate: number): string {
  return `${rate > 0 ? "+" : ""}${rate.toFixed(2)}%`;
}

function kstDateKey(date: Date): string {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}
