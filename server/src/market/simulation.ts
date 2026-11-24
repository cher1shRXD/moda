import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  dailyBars,
  kospi200Members,
  mapLimited,
  nasdaq100Members,
  realtimeQuotes,
  surgeCandidates,
  topEtfs,
  type DailyBar,
  type Market,
  type Quote,
  type UniverseItem
} from "./marketData.js";
import { costModel, strategies, type Candidate, type Features, type Strategy } from "./strategies.js";
import { AI_STRATEGY_IDS, type AiTrader } from "./aiTrader.js";

// 종가 매수 → 다음 거래일 시가 매도 가상 매매.
// 생활비 DB와 섞이지 않게 별도 sqlite 파일에 저장한다. 나중에 봇이 이 DB를 그대로 읽으면 된다.

type TradeStatus = "pending" | "open" | "closed" | "void";

export type SimTrade = {
  id: string;
  strategy: string;
  strategyVersion: number;
  market: Market;
  code: string;
  name: string;
  group: string;
  isLeveraged: boolean;
  isInverse: boolean;
  signalDate: string;
  signalPrice: number;
  entryDate: string | null;
  entryPrice: number | null;
  exitDate: string | null;
  exitPrice: number | null;
  notional: number;
  grossReturn: number | null;
  netReturn: number | null;
  netProfit: number | null;
  status: TradeStatus;
  features: Features;
};

const ETF_UNIVERSE_SIZE = 30;
const JOB_WINDOW_MINUTES = 180;

type JobDefinition = {
  id: string;
  market: Market;
  timeZone: string;
  hour: number;
  minute: number;
  run: (localDate: string) => Promise<string>;
};

export class MarketStore {
  readonly db: DatabaseSync;

  constructor(databasePath: string) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    this.db = new DatabaseSync(databasePath);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daily_bars (
        market TEXT NOT NULL, code TEXT NOT NULL, date TEXT NOT NULL,
        open REAL NOT NULL, high REAL NOT NULL, low REAL NOT NULL, close REAL NOT NULL, volume REAL NOT NULL,
        PRIMARY KEY (market, code, date)
      );

      -- 15:15(미국은 마감 15분 전)에 본 종목별 상태. 나중에 어떤 규칙이든 다시 돌려볼 수 있게 후보 전체를 남긴다.
      CREATE TABLE IF NOT EXISTS snapshots (
        market TEXT NOT NULL, trade_date TEXT NOT NULL, phase TEXT NOT NULL, code TEXT NOT NULL,
        name TEXT NOT NULL, grp TEXT NOT NULL, is_leveraged INTEGER NOT NULL DEFAULT 0, is_inverse INTEGER NOT NULL DEFAULT 0,
        price REAL NOT NULL, open REAL, high REAL, low REAL, change_rate REAL, volume REAL, trading_value REAL,
        range_position REAL, volume_ratio REAL, return_5d REAL,
        market_status TEXT, traded_at TEXT, captured_at TEXT NOT NULL,
        PRIMARY KEY (market, trade_date, phase, code)
      );

      CREATE TABLE IF NOT EXISTS sim_trades (
        id TEXT PRIMARY KEY,
        strategy TEXT NOT NULL, strategy_version INTEGER NOT NULL,
        market TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, grp TEXT NOT NULL,
        is_leveraged INTEGER NOT NULL DEFAULT 0, is_inverse INTEGER NOT NULL DEFAULT 0,
        signal_date TEXT NOT NULL, signal_price REAL NOT NULL,
        entry_date TEXT, entry_price REAL, exit_date TEXT, exit_price REAL,
        notional REAL NOT NULL, gross_return REAL, net_return REAL, net_profit REAL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'open', 'closed', 'void')),
        features_json TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE (strategy, strategy_version, market, code, signal_date)
      );
      CREATE INDEX IF NOT EXISTS idx_sim_trades_status ON sim_trades(market, status);

      CREATE TABLE IF NOT EXISTS job_runs (
        job TEXT NOT NULL, run_date TEXT NOT NULL, status TEXT NOT NULL, detail TEXT, ran_at TEXT NOT NULL,
        PRIMARY KEY (job, run_date)
      );
    `);
  }

  close(): void {
    this.db.close();
  }

  upsertBars(bars: DailyBar[]): void {
    const statement = this.db.prepare(
      `INSERT INTO daily_bars (market, code, date, open, high, low, close, volume) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(market, code, date) DO UPDATE SET open = excluded.open, high = excluded.high, low = excluded.low,
         close = excluded.close, volume = excluded.volume`
    );
    this.db.exec("BEGIN");
    try {
      for (const bar of bars) {
        statement.run(bar.market, bar.code, bar.date, bar.open, bar.high, bar.low, bar.close, bar.volume);
      }
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  barsBefore(market: Market, code: string, date: string, limit: number): DailyBar[] {
    return (this.db
      .prepare("SELECT * FROM daily_bars WHERE market = ? AND code = ? AND date < ? ORDER BY date DESC LIMIT ?")
      .all(market, code, date, limit) as DailyBar[]).reverse();
  }

  barCount(market: Market, code: string): number {
    return (this.db.prepare("SELECT COUNT(*) AS n FROM daily_bars WHERE market = ? AND code = ?").get(market, code) as { n: number }).n;
  }

  saveSnapshot(tradeDate: string, phase: string, candidates: Candidate[]): void {
    const statement = this.db.prepare(
      `INSERT OR REPLACE INTO snapshots
        (market, trade_date, phase, code, name, grp, is_leveraged, is_inverse, price, open, high, low, change_rate, volume, trading_value,
         range_position, volume_ratio, return_5d, market_status, traded_at, captured_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = new Date().toISOString();
    this.db.exec("BEGIN");
    try {
      for (const { item, quote, features } of candidates) {
        statement.run(
          item.market, tradeDate, phase, item.code, item.name, item.group, item.isLeveraged ? 1 : 0, item.isInverse ? 1 : 0,
          quote.price, quote.open, quote.high, quote.low, quote.changeRate, quote.volume, quote.tradingValue,
          features.rangePosition, features.volumeRatio, features.return5d, quote.marketStatus, quote.tradedAt, now
        );
      }
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  insertTrade(strategy: Strategy, candidate: Candidate, signalDate: string, extra: Partial<Features> = {}): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO sim_trades
          (id, strategy, strategy_version, market, code, name, grp, is_leveraged, is_inverse, signal_date, signal_price,
           notional, status, features_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
      )
      .run(
        randomUUID(), strategy.id, strategy.version, strategy.market, candidate.item.code, candidate.item.name, candidate.item.group,
        candidate.item.isLeveraged ? 1 : 0, candidate.item.isInverse ? 1 : 0, signalDate, candidate.quote.price,
        strategy.notional, JSON.stringify({ ...candidate.features, ...extra }), now, now
      );
  }

  trades(filter: { market?: Market; status?: TradeStatus; strategy?: string; signalDate?: string; limit?: number }): SimTrade[] {
    const conditions: string[] = [];
    const values: Array<string | number> = [];
    for (const [column, value] of [["market", filter.market], ["status", filter.status], ["strategy", filter.strategy], ["signal_date", filter.signalDate]] as const) {
      if (value !== undefined) {
        conditions.push(`${column} = ?`);
        values.push(value);
      }
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT * FROM sim_trades ${where} ORDER BY signal_date DESC, strategy ASC, code ASC LIMIT ?`)
      .all(...values, filter.limit ?? 5000) as Array<Record<string, unknown>>;
    return rows.map(mapTrade);
  }

  updateTrade(id: string, fields: Partial<Record<"entry_date" | "entry_price" | "exit_date" | "exit_price" | "gross_return" | "net_return" | "net_profit" | "status", string | number | null>>): void {
    const entries = Object.entries(fields);
    this.db
      .prepare(`UPDATE sim_trades SET ${entries.map(([key]) => `${key} = ?`).join(", ")}, updated_at = ? WHERE id = ?`)
      .run(...entries.map(([, value]) => value as string | number | null), new Date().toISOString(), id);
  }

  jobRun(job: string, runDate: string): { status: string } | undefined {
    return this.db.prepare("SELECT status FROM job_runs WHERE job = ? AND run_date = ?").get(job, runDate) as { status: string } | undefined;
  }

  recordJob(job: string, runDate: string, status: string, detail: string): void {
    this.db
      .prepare("INSERT OR REPLACE INTO job_runs (job, run_date, status, detail, ran_at) VALUES (?, ?, ?, ?, ?)")
      .run(job, runDate, status, detail.slice(0, 2000), new Date().toISOString());
  }

  recentJobs(limit: number) {
    return this.db.prepare("SELECT * FROM job_runs ORDER BY ran_at DESC LIMIT ?").all(limit);
  }
}

export class SimulationService {
  private running = new Set<string>();
  readonly jobs: JobDefinition[];

  private aiTrader: AiTrader | undefined;

  attachAi(aiTrader: AiTrader): void {
    this.aiTrader = aiTrader;
  }

  constructor(private readonly store: MarketStore) {
    this.jobs = [
      { id: "kr_open", market: "KR", timeZone: "Asia/Seoul", hour: 9, minute: 10, run: (date) => this.settleOpen("KR", date) },
      { id: "kr_pre_close", market: "KR", timeZone: "Asia/Seoul", hour: 15, minute: 15, run: (date) => this.preClose("KR", date) },
      { id: "kr_close", market: "KR", timeZone: "Asia/Seoul", hour: 15, minute: 45, run: (date) => this.fillClose("KR", date) },
      { id: "us_open", market: "US", timeZone: "America/New_York", hour: 9, minute: 45, run: (date) => this.settleOpen("US", date) },
      { id: "us_pre_close", market: "US", timeZone: "America/New_York", hour: 15, minute: 45, run: (date) => this.preClose("US", date) },
      { id: "us_close", market: "US", timeZone: "America/New_York", hour: 16, minute: 20, run: (date) => this.fillClose("US", date) }
    ];
  }

  // 1분마다 불린다. 정해진 시각부터 3시간 안에, 그날 아직 안 돌았으면 한 번 돈다. 서버가 재시작돼도 놓치지 않는다.
  async tick(now: Date = new Date()): Promise<void> {
    for (const job of this.jobs) {
      const local = localParts(now, job.timeZone);
      if (local.weekday === 0 || local.weekday === 6) continue;
      const minutes = local.hour * 60 + local.minute - (job.hour * 60 + job.minute);
      if (minutes < 0 || minutes > JOB_WINDOW_MINUTES) continue;
      if (this.store.jobRun(job.id, local.date) || this.running.has(job.id)) continue;
      void this.runJob(job.id, local.date);
    }
  }

  async runJob(jobId: string, localDate?: string): Promise<{ status: string; detail: string }> {
    const job = this.jobs.find((item) => item.id === jobId);
    if (!job) throw new Error(`unknown job ${jobId}`);
    const date = localDate ?? localParts(new Date(), job.timeZone).date;
    this.running.add(job.id);
    try {
      const detail = await job.run(date);
      this.store.recordJob(job.id, date, "ok", detail);
      return { status: "ok", detail };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error(`market job ${job.id} failed`, error);
      this.store.recordJob(job.id, date, "error", detail);
      return { status: "error", detail };
    } finally {
      this.running.delete(job.id);
    }
  }

  // 백테스트와 거래량 평균에 쓸 과거 일봉을 채운다. 이미 있는 종목은 건너뛴다.
  async backfill(market: Market): Promise<string> {
    const universe = market === "KR"
      ? [...await kospi200Members(), ...await topEtfs(ETF_UNIVERSE_SIZE)]
      : await nasdaq100Members();
    const missing = universe.filter((item) => this.store.barCount(item.market, item.code) < 60);
    let saved = 0;
    await mapLimited(missing, 3, async (item) => {
      const bars = await dailyBars(item.market, item.code, 500);
      this.store.upsertBars(bars);
      saved += bars.length;
    });
    return `backfilled ${missing.length} codes, ${saved} bars`;
  }

  private async universe(market: Market): Promise<{ items: UniverseItem[]; surge: Array<UniverseItem & { quote: Quote }> }> {
    if (market === "US") {
      return { items: await nasdaq100Members(), surge: [] };
    }
    const [k200, etfs, surge] = await Promise.all([kospi200Members(), topEtfs(ETF_UNIVERSE_SIZE), surgeCandidates()]);
    return { items: [...k200, ...etfs], surge };
  }

  private async preClose(market: Market, date: string): Promise<string> {
    const { items, surge } = await this.universe(market);
    const quotes = await realtimeQuotes(market, items.map((item) => item.code));
    // 급등주는 순위 목록에 고가·저가가 없어서 실시간 시세로 다시 받는다.
    const surgeQuotes = surge.length > 0 ? await realtimeQuotes("KR", surge.map((item) => item.code)) : new Map<string, Quote>();

    const candidates: Candidate[] = [];
    for (const item of items) {
      const quote = quotes.get(item.code);
      if (quote) candidates.push({ item, quote, features: this.features(item, quote, date) });
    }
    for (const { quote: rankQuote, ...item } of surge) {
      const quote = surgeQuotes.get(item.code) ?? rankQuote;
      candidates.push({ item, quote, features: this.features(item, quote, date) });
    }

    // 휴장일이면 시세 시각이 오늘이 아니다.
    const tradedToday = candidates.filter((candidate) => candidate.quote.tradedAt && localDateOf(candidate.quote.tradedAt, market) === date);
    if (tradedToday.length < candidates.length / 2) {
      return `market closed (${tradedToday.length}/${candidates.length} traded today)`;
    }

    this.store.saveSnapshot(date, "pre_close", tradedToday);
    const picked: string[] = [];
    for (const strategy of strategies.filter((item) => item.market === market && !item.isAi)) {
      const pool = tradedToday.filter((candidate) => strategy.groups.includes(candidate.item.group));
      const picks = strategy.pick(pool);
      for (const candidate of picks) this.store.insertTrade(strategy, candidate, date);
      picked.push(`${strategy.id}:${picks.length}`);
    }
    picked.push(await this.aiPicks(market, date, tradedToday));
    return `snapshot ${tradedToday.length}, picks ${picked.join(" ")}`;
  }

  private async aiPicks(market: Market, date: string, candidates: Candidate[]): Promise<string> {
    const strategy = strategies.find((item) => item.id === AI_STRATEGY_IDS[market]);
    if (!this.aiTrader?.enabled || !strategy) return "ai:off";
    try {
      const pool = candidates.filter((candidate) => strategy.groups.includes(candidate.item.group));
      const { decision, picked } = await this.aiTrader.decide(market, date, pool, this.marketContext(market, date, pool));
      for (const candidate of picked) {
        const pick = decision.picks.find((item) => item.code === candidate.item.code);
        this.store.insertTrade(strategy, candidate, date, { reason: pick?.reason, confidence: pick?.confidence });
      }
      return `ai:${picked.length}`;
    } catch (error) {
      console.error(`[market] ai decide ${market} failed`, error instanceof Error ? (error.message.match(/ERROR:[^\n]*/)?.[0] ?? error.message.slice(0, 300)) : error);
      const message = error instanceof Error ? error.message : String(error);
      // Codex 오류 메시지에는 프롬프트 전체가 섞여 나오므로 ERROR 줄만 남긴다.
      const reason = message.match(/ERROR:[^\n]*/)?.[0] ?? message.split("\n")[0];
      return `ai:error(${reason.slice(0, 200)})`;
    }
  }

  // AI에게 줄 오늘 시장 분위기. 지금 가진 데이터에서만 만든다.
  private marketContext(market: Market, date: string, candidates: Candidate[]): string[] {
    const lines: string[] = [];
    const main = candidates.filter((candidate) => candidate.item.group === (market === "KR" ? "kospi200" : "ndx100"));
    if (main.length > 0) {
      const up = main.filter((candidate) => candidate.features.changeRate > 0).length;
      const average = main.reduce((total, candidate) => total + candidate.features.changeRate, 0) / main.length;
      lines.push(`${market === "KR" ? "코스피200" : "나스닥100"} 종목 ${main.length}개 중 ${up}개 상승, 평균 등락 ${average.toFixed(2)}%`);
    }
    if (market === "KR") {
      const index = candidates.find((candidate) => candidate.item.code === "069500");
      if (index) lines.push(`KODEX 200 ${index.features.changeRate.toFixed(2)}%, 고저위치 ${index.features.rangePosition?.toFixed(2) ?? "-"}`);
      const us = this.store.db
        .prepare(
          `SELECT date, AVG(close / prev_close - 1) AS r, COUNT(*) AS n FROM (
             SELECT b.date, b.close, (SELECT p.close FROM daily_bars p WHERE p.market = 'US' AND p.code = b.code AND p.date < b.date ORDER BY p.date DESC LIMIT 1) AS prev_close
             FROM daily_bars b WHERE b.market = 'US' AND b.date = (SELECT MAX(date) FROM daily_bars WHERE market = 'US' AND date < ?)
           ) WHERE prev_close > 0 GROUP BY date`
        )
        .get(date) as { date: string; r: number; n: number } | undefined;
      if (us) lines.push(`직전 미국장(${us.date}) 나스닥100 종목 평균 ${(us.r * 100).toFixed(2)}% (${us.n}종목). 오늘 밤 미국장이 내일 한국 시가에 영향을 준다.`);
    }
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (weekday === 5) lines.push("오늘은 금요일이라 주말을 넘겨 보유한다.");
    return lines;
  }

  // 공식 종가로 매수가를 정한다. 후보 전체의 오늘 일봉도 저장한다.
  private async fillClose(market: Market, date: string): Promise<string> {
    const pending = this.store.trades({ market, status: "pending" });
    const universe = market === "KR"
      ? [...await kospi200Members(), ...await topEtfs(ETF_UNIVERSE_SIZE)]
      : await nasdaq100Members();
    const codes = Array.from(new Set([...universe.map((item) => item.code), ...pending.map((trade) => trade.code)]));

    const todayBars = new Map<string, DailyBar>();
    await mapLimited(codes, 4, async (code) => {
      const bars = await dailyBars(market, code, 5);
      this.store.upsertBars(bars);
      const today = bars.find((bar) => bar.date === date);
      if (today) todayBars.set(code, today);
    });

    let filled = 0;
    let voided = 0;
    for (const trade of pending) {
      const bar = todayBars.get(trade.code);
      if (trade.signalDate !== date) {
        // 그날 종가를 못 받은 지난 신호는 체결 안 된 걸로 처리한다.
        this.store.updateTrade(trade.id, { status: "void" });
        voided += 1;
      } else if (bar) {
        this.store.updateTrade(trade.id, { entry_date: date, entry_price: bar.close, status: "open" });
        filled += 1;
      }
    }
    return `bars ${todayBars.size}/${codes.length}, filled ${filled}, voided ${voided}`;
  }

  // 매수 다음 거래일 공식 시가로 판다. 서버가 꺼져 있었거나 일봉이 늦게 올라와 그날을 놓쳤어도
  // 오늘 시가가 아니라 매수 바로 다음 거래일 일봉의 시가로 정산해서 보유 기간이 항상 하룻밤이 되게 한다.
  private async settleOpen(market: Market, date: string): Promise<string> {
    const open = this.store.trades({ market, status: "open" }).filter((trade) => trade.entryDate !== null && trade.entryDate < date);
    const codes = Array.from(new Set(open.map((trade) => trade.code)));
    const recentBars = new Map<string, DailyBar[]>();
    await mapLimited(codes, 4, async (code) => {
      const bars = (await dailyBars(market, code, 10)).filter((bar) => bar.date <= date);
      recentBars.set(code, bars.sort((a, b) => a.date.localeCompare(b.date)));
    });

    let closed = 0;
    let late = 0;
    let aiClosed = false;
    for (const trade of open) {
      const bar = recentBars.get(trade.code)?.find((item) => item.date > trade.entryDate!);
      if (!bar || trade.entryPrice === null || bar.open <= 0) continue;
      if (bar.date !== date) late += 1;
      if (trade.strategy === AI_STRATEGY_IDS[market]) aiClosed = true;
      const costs = costModel({ market: trade.market, code: trade.code, name: trade.name, group: trade.group as UniverseItem["group"] });
      const grossReturn = bar.open / trade.entryPrice - 1;
      const netReturn = (bar.open * (1 - costs.sell)) / (trade.entryPrice * (1 + costs.buy)) - 1;
      this.store.updateTrade(trade.id, {
        exit_date: bar.date,
        exit_price: bar.open,
        gross_return: grossReturn,
        net_return: netReturn,
        net_profit: trade.notional * netReturn,
        status: "closed"
      });
      closed += 1;
    }
    let reflection = "";
    if (this.aiTrader?.enabled && aiClosed) {
      try {
        reflection = `, reflect ${await this.aiTrader.reflect(market, date)}`;
      } catch (error) {
        console.error(`[market] ai reflect ${market} failed`, error);
        reflection = `, reflect error`;
      }
    }
    return `closed ${closed}/${open.length}${late > 0 ? ` (late ${late})` : ""}${reflection}`;
  }

  private features(item: UniverseItem, quote: Quote, date: string): Features {
    const history = this.store.barsBefore(item.market, item.code, date, 20);
    const averageVolume = history.length >= 10 ? history.reduce((total, bar) => total + bar.volume, 0) / history.length : null;
    const fiveAgo = history.length >= 6 ? history[history.length - 6].close : null;
    const lastClose = history.at(-1)?.close ?? null;
    const range = quote.high !== null && quote.low !== null ? quote.high - quote.low : null;

    return {
      price: quote.price,
      changeRate: quote.changeRate,
      rangePosition: range !== null && range > 0 && quote.low !== null ? (quote.price - quote.low) / range : null,
      volumeRatio: averageVolume && quote.volume !== null ? quote.volume / averageVolume : null,
      return5d: fiveAgo && lastClose ? (lastClose / fiveAgo - 1) * 100 : null,
      tradingValue: quote.tradingValue
    };
  }

  // 앱에 보여줄 요약
  summary() {
    const closed = this.store.trades({ status: "closed" });
    const latestByMarket = new Map<Market, string>();
    for (const trade of this.store.trades({ limit: 2000 })) {
      if (!latestByMarket.has(trade.market)) latestByMarket.set(trade.market, trade.signalDate);
    }

    return {
      strategies: strategies.map((strategy) => {
        const trades = closed.filter((trade) => trade.strategy === strategy.id && trade.strategyVersion === strategy.version);
        const byDay = new Map<string, number[]>();
        for (const trade of trades) {
          byDay.set(trade.signalDate, [...(byDay.get(trade.signalDate) ?? []), trade.netReturn ?? 0]);
        }
        // 하루에 여러 종목을 사면 그날 평균 수익률로 본다.
        const dailyReturns = Array.from(byDay.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, returns]) => ({ date, netReturn: returns.reduce((a, b) => a + b, 0) / returns.length }));
        const cumulative = dailyReturns.reduce((total, day) => total * (1 + day.netReturn), 1) - 1;
        let running = 1;
        const curve = dailyReturns.map((day) => {
          running *= 1 + day.netReturn;
          return { date: day.date, cumulative: running - 1 };
        }).slice(-180);
        const latestDate = latestByMarket.get(strategy.market);
        const latestPicks = latestDate
          ? this.store.trades({ strategy: strategy.id, signalDate: latestDate }).filter((trade) => trade.strategyVersion === strategy.version)
          : [];

        return {
          id: strategy.id,
          label: strategy.label,
          description: strategy.description,
          market: strategy.market,
          tradeCount: trades.length,
          dayCount: dailyReturns.length,
          winRate: trades.length > 0 ? trades.filter((trade) => (trade.netReturn ?? 0) > 0).length / trades.length : null,
          averageNetReturn: trades.length > 0 ? trades.reduce((total, trade) => total + (trade.netReturn ?? 0), 0) / trades.length : null,
          cumulativeNetReturn: dailyReturns.length > 0 ? cumulative : null,
          worstDay: dailyReturns.length > 0 ? Math.min(...dailyReturns.map((day) => day.netReturn)) : null,
          bestDay: dailyReturns.length > 0 ? Math.max(...dailyReturns.map((day) => day.netReturn)) : null,
          latestSignalDate: latestPicks.length > 0 ? latestDate : null,
          // 기준선은 종목이 너무 많아서 앱에는 개수만 보여준다.
          latestPicks: latestPicks.length > 10
            ? []
            : latestPicks.map((trade) => ({
                code: trade.code,
                name: trade.name,
                status: trade.status,
                signalPrice: trade.signalPrice,
                entryPrice: trade.entryPrice,
                exitPrice: trade.exitPrice,
                netReturn: trade.netReturn,
                isLeveraged: trade.isLeveraged,
                isInverse: trade.isInverse,
                changeRate: trade.features.changeRate,
                reason: trade.features.reason ?? null,
                confidence: trade.features.confidence ?? null
              })),
          latestPickCount: latestPicks.length,
          isAi: strategy.isAi === true,
          curve
        };
      }),
      ai: (["KR", "US", "CRYPTO"] as const).map((market) => {
        const decision = this.aiTrader?.latestDecision(market);
        const memory = this.aiTrader?.memory(market);
        return {
          market,
          enabled: this.aiTrader?.enabled === true,
          latestDate: decision?.signal_date ?? null,
          marketView: decision?.market_view ?? null,
          skipReason: decision?.skip_reason ?? null,
          memoryVersion: memory?.version ?? 0,
          memory: memory?.content ?? null
        };
      }),
      recentJobs: this.store.recentJobs(12)
    };
  }
}

export class MarketScheduler {
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly simulation: SimulationService) {}

  start(): void {
    this.timer = setInterval(() => {
      void this.simulation.tick().catch((error: unknown) => console.error(error));
    }, 60_000);
    void this.simulation.tick();
    // 처음 한 번 과거 일봉을 채운다. 이미 있으면 금방 끝난다.
    void (async () => {
      for (const market of ["KR", "US"] as const) {
        try {
          console.log(`[market] ${await this.simulation.backfill(market)} (${market})`);
        } catch (error) {
          console.error(`[market] backfill ${market} failed`, error);
        }
      }
    })();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }
}

function mapTrade(row: Record<string, unknown>): SimTrade {
  return {
    id: String(row.id),
    strategy: String(row.strategy),
    strategyVersion: Number(row.strategy_version),
    market: row.market as Market,
    code: String(row.code),
    name: String(row.name),
    group: String(row.grp),
    isLeveraged: row.is_leveraged === 1,
    isInverse: row.is_inverse === 1,
    signalDate: String(row.signal_date),
    signalPrice: Number(row.signal_price),
    entryDate: (row.entry_date as string | null) ?? null,
    entryPrice: (row.entry_price as number | null) ?? null,
    exitDate: (row.exit_date as string | null) ?? null,
    exitPrice: (row.exit_price as number | null) ?? null,
    notional: Number(row.notional),
    grossReturn: (row.gross_return as number | null) ?? null,
    netReturn: (row.net_return as number | null) ?? null,
    netProfit: (row.net_profit as number | null) ?? null,
    status: row.status as TradeStatus,
    features: JSON.parse(String(row.features_json)) as Features
  };
}

function localParts(date: Date, timeZone: string): { date: string; hour: number; minute: number; weekday: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hour12: false
    }).formatToParts(date).map((part) => [part.type, part.value])
  );
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    weekday: weekdays.indexOf(parts.weekday)
  };
}

function localDateOf(iso: string, market: Market): string {
  return localParts(new Date(iso), market === "KR" ? "Asia/Seoul" : "America/New_York").date;
}
