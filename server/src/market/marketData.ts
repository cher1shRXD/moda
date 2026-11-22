// 네이버 증권 비공식 API에서 시세를 가져온다. 형식이 바뀌면 이 파일만 고치면 된다.

export type Market = "KR" | "US" | "CRYPTO";

export type Quote = {
  market: Market;
  code: string;
  name: string;
  price: number;
  open: number | null;
  high: number | null;
  low: number | null;
  changeRate: number;
  volume: number | null;
  tradingValue: number | null;
  marketStatus: string;
  tradedAt: string | null;
};

export type DailyBar = {
  market: Market;
  code: string;
  date: string; // 거래소 현지 날짜 YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type UniverseItem = {
  market: Market;
  code: string;
  name: string;
  group: "kospi200" | "etf" | "surge" | "ndx100" | "crypto";
  isLeveraged?: boolean;
  isInverse?: boolean;
};

const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`GET ${url} failed: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const text = decodeText(buffer, response.headers.get("content-type"));
  return JSON.parse(text) as T;
}

async function getText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`GET ${url} failed: HTTP ${response.status}`);
  }
  return decodeText(Buffer.from(await response.arrayBuffer()), response.headers.get("content-type"));
}

function decodeText(buffer: Buffer, contentType: string | null): string {
  const charset = /charset=([^;]+)/i.exec(contentType ?? "")?.[1]?.toLowerCase();
  if (charset && charset !== "utf-8" && charset !== "utf8") {
    return new TextDecoder(charset).decode(buffer);
  }
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  return utf8.includes("�") ? new TextDecoder("euc-kr").decode(buffer) : utf8;
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "" || value === "N/A") return null;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function chunks<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

// ---- 구성 종목 ----

export async function kospi200Members(): Promise<UniverseItem[]> {
  const items: UniverseItem[] = [];
  for (let page = 1; page <= 6; page += 1) {
    const rows = await getJson<Array<Record<string, unknown>>>(
      `https://m.stock.naver.com/api/index/KPI200/enrollStocks?page=${page}&pageSize=50`
    );
    for (const row of rows) {
      items.push({ market: "KR", code: String(row.itemCode), name: String(row.stockName), group: "kospi200" });
    }
    if (rows.length < 50) break;
  }
  return items;
}

// 거래대금 상위 ETF. 레버리지·인버스도 자연스럽게 포함된다.
export async function topEtfs(limit: number): Promise<UniverseItem[]> {
  const payload = await getJson<{ result: { etfItemList: Array<Record<string, unknown>> } }>(
    "https://finance.naver.com/api/sise/etfItemList.nhn?etfType=0&targetColumn=market_sum&sortOrder=desc"
  );
  return payload.result.etfItemList
    .map((row) => ({ code: String(row.itemcode), name: String(row.itemname), amount: num(row.amonut) ?? 0 }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit)
    .map((row) => ({
      market: "KR" as const,
      code: row.code,
      name: row.name,
      group: "etf" as const,
      isLeveraged: /레버리지|2X/i.test(row.name),
      isInverse: /인버스/.test(row.name)
    }));
}

// 코스피·코스닥 상승률 상위. 급등주 실험용.
export async function surgeCandidates(): Promise<Array<UniverseItem & { quote: Quote }>> {
  const result: Array<UniverseItem & { quote: Quote }> = [];
  for (const category of ["KOSPI", "KOSDAQ"]) {
    const payload = await getJson<{ stocks: Array<Record<string, unknown>> }>(
      `https://m.stock.naver.com/api/stocks/up/${category}?page=1&pageSize=50`
    );
    for (const row of payload.stocks ?? []) {
      const price = num(row.closePriceRaw ?? row.closePrice);
      if (price === null || row.stockEndType !== "stock") continue;
      const code = String(row.itemCode);
      result.push({
        market: "KR",
        code,
        name: String(row.stockName),
        group: "surge",
        quote: {
          market: "KR",
          code,
          name: String(row.stockName),
          price,
          open: null,
          high: null,
          low: null,
          changeRate: num(row.fluctuationsRatio) ?? 0,
          volume: num(row.accumulatedTradingVolumeRaw ?? row.accumulatedTradingVolume),
          tradingValue: num(row.accumulatedTradingValueRaw),
          marketStatus: String(row.marketStatus ?? "UNKNOWN"),
          tradedAt: typeof row.localTradedAt === "string" ? new Date(row.localTradedAt).toISOString() : null
        }
      });
    }
  }
  return result;
}

export async function nasdaq100Members(): Promise<UniverseItem[]> {
  const items: UniverseItem[] = [];
  for (let page = 1; page <= 4; page += 1) {
    const payload = await getJson<{ stocks?: Array<Record<string, unknown>> }>(
      `https://api.stock.naver.com/index/.NDX/enrollStocks?page=${page}&pageSize=50`
    );
    const rows = payload.stocks ?? [];
    for (const row of rows) {
      items.push({ market: "US", code: String(row.reutersCode), name: String(row.stockName), group: "ndx100" });
    }
    if (rows.length < 50) break;
  }
  return items;
}

// ---- 실시간 시세 (여러 종목 한 번에) ----

export async function realtimeQuotes(market: Market, codes: string[]): Promise<Map<string, Quote>> {
  const quotes = new Map<string, Quote>();
  const path = market === "KR" ? "domestic/stock" : "worldstock/stock";
  for (const group of chunks(codes, 40)) {
    const payload = await getJson<{ datas?: Array<Record<string, unknown>> }>(
      `https://polling.finance.naver.com/api/realtime/${path}/${group.map(encodeURIComponent).join(",")}`
    );
    for (const row of payload.datas ?? []) {
      const code = String(market === "KR" ? row.itemCode : row.reutersCode);
      const price = num(row.closePriceRaw);
      if (price === null) continue;
      quotes.set(code, {
        market,
        code,
        name: String(row.stockName ?? code),
        price,
        open: num(row.openPriceRaw),
        high: num(row.highPriceRaw),
        low: num(row.lowPriceRaw),
        changeRate: num(row.fluctuationsRatioRaw) ?? 0,
        volume: num(row.accumulatedTradingVolumeRaw),
        tradingValue: num(row.accumulatedTradingValueRaw),
        marketStatus: String(row.marketStatus ?? "UNKNOWN"),
        tradedAt: typeof row.localTradedAt === "string" ? new Date(row.localTradedAt).toISOString() : null
      });
    }
  }
  return quotes;
}

// ---- 일봉 (거래소 공식 시가·종가) ----

export async function dailyBars(market: Market, code: string, count: number): Promise<DailyBar[]> {
  if (market === "KR") {
    const xml = await getText(
      `https://fchart.stock.naver.com/sise.nhn?symbol=${encodeURIComponent(code)}&timeframe=day&count=${count}&requestType=0`
    );
    return Array.from(xml.matchAll(/<item data="([^"]+)"/g)).flatMap((match) => {
      const [date, open, high, low, close, volume] = match[1].split("|");
      const values = [open, high, low, close, volume].map(Number);
      if (!/^\d{8}$/.test(date) || values.some((value) => !Number.isFinite(value)) || values[3] <= 0) return [];
      return [{
        market,
        code,
        date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
        open: values[0],
        high: values[1],
        low: values[2],
        close: values[3],
        volume: values[4]
      }];
    });
  }

  const end = new Date();
  const start = new Date(end.getTime() - Math.ceil(count * 1.5) * 24 * 60 * 60 * 1000);
  const format = (date: Date) => `${date.toISOString().slice(0, 10).replace(/-/g, "")}0000`;
  const rows = await getJson<Array<Record<string, unknown>>>(
    `https://api.stock.naver.com/chart/foreign/item/${encodeURIComponent(code)}/day?startDateTime=${format(start)}&endDateTime=${format(end).slice(0, 8)}2359`
  );
  return rows.flatMap((row) => {
    const date = String(row.localDate ?? "");
    const open = num(row.openPrice);
    const high = num(row.highPrice);
    const low = num(row.lowPrice);
    const close = num(row.closePrice);
    const volume = num(row.accumulatedTradingVolume) ?? 0;
    if (!/^\d{8}$/.test(date) || open === null || high === null || low === null || close === null) return [];
    return [{ market, code, date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`, open, high, low, close, volume }];
  }).slice(-count);
}

// 동시에 너무 많이 부르지 않도록 몇 개씩만 돌린다.
export async function mapLimited<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<Array<R | undefined>> {
  const results: Array<R | undefined> = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index;
      index += 1;
      try {
        results[current] = await task(items[current]);
      } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        results[current] = undefined;
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  });
  await Promise.all(workers);
  return results;
}
