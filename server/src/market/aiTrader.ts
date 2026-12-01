import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCodexOutput, runCodex } from "../codexCategorization.js";
import type { Market } from "./marketData.js";
import type { Candidate } from "./strategies.js";
import type { MarketStore, SimTrade } from "./simulation.js";
import type { DailyBar } from "./marketData.js";

// AI가 직접 종목과 익절·손절가, 매도 방식을 정하고(15:15), 판 결과를 보고 스스로 교훈 메모를 고쳐 쓴다.
// 모델 가중치가 바뀌는 게 아니라 "교훈 메모 + 매매일지"가 다음 판단에 들어가는 방식이다.

export const AI_STRATEGY_IDS: Record<Market, string> = { KR: "ai_kr", US: "ai_us", CRYPTO: "ai_crypto" };
const PICK_RANGE: Record<Market, [number, number]> = { KR: [2, 5], US: [2, 5], CRYPTO: [1, 3] };
const MEMORY_MAX_CHARS = 2500;
const KNOWLEDGE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "knowledge");
const KNOWLEDGE_FILE: Record<Market, string> = { KR: "overnight.md", US: "overnight.md", CRYPTO: "crypto.md" };

export type AiPick = { code: string; confidence: number; reason: string; takeProfit: number; stopLoss: number; exitPlan?: "open" | "close" };

// 익절·손절 폭의 허용 범위(%). AI가 너무 좁게 잡아 비용만 내거나, 너무 넓게 잡아 손절이 의미 없어지는 걸 막는다.
const TARGET_RANGE: Record<Market, { takeProfit: [number, number]; stopLoss: [number, number] }> = {
  KR: { takeProfit: [0.5, 30], stopLoss: [0.5, 15] },
  US: { takeProfit: [0.5, 20], stopLoss: [0.5, 10] },
  CRYPTO: { takeProfit: [0.4, 20], stopLoss: [0.4, 10] }
};
export type AiDecision = { marketView: string; picks: AiPick[]; skipReason: string | null };

export type AiTraderConfig = {
  enabled: boolean;
  codexCommand: string;
  // 같은 프롬프트로 비교해 보니 가장 싼 모델(luna, low)도 판단이 충분했다. 토큰은 대부분 입력이라 후보를 줄이는 게 더 크다.
  codexModel?: string;
  reasoningEffort?: string;
};

// 판단 대상이 될 수 없는 종목은 빼서 입력 토큰을 줄인다.
const SHORTLIST_SIZE = 70;

export class AiTrader {
  constructor(
    private readonly store: MarketStore,
    private readonly config: AiTraderConfig
  ) {
    this.store.db.exec(`
      CREATE TABLE IF NOT EXISTS ai_decisions (
        market TEXT NOT NULL, signal_date TEXT NOT NULL,
        market_view TEXT, skip_reason TEXT, picks_json TEXT NOT NULL, candidate_count INTEGER NOT NULL,
        memory_version INTEGER, created_at TEXT NOT NULL,
        PRIMARY KEY (market, signal_date)
      );
      -- 매수 전 웹 리서치 결과. 판단 프롬프트에 들어가고, 고른 종목의 뉴스는 매매 기록에도 남는다.
      CREATE TABLE IF NOT EXISTS ai_research (
        market TEXT NOT NULL, signal_date TEXT NOT NULL,
        market_notes TEXT, items_json TEXT NOT NULL, created_at TEXT NOT NULL,
        PRIMARY KEY (market, signal_date)
      );
      CREATE TABLE IF NOT EXISTS ai_memory (
        market TEXT NOT NULL, version INTEGER NOT NULL, content TEXT NOT NULL, source_date TEXT, created_at TEXT NOT NULL,
        PRIMARY KEY (market, version)
      );
    `);
  }

  get enabled(): boolean {
    return this.config.enabled;
  }

  memory(market: Market): { version: number; content: string } | undefined {
    return this.store.db
      .prepare("SELECT version, content FROM ai_memory WHERE market = ? ORDER BY version DESC LIMIT 1")
      .get(market) as { version: number; content: string } | undefined;
  }

  latestDecision(market: Market) {
    return this.store.db
      .prepare("SELECT signal_date, market_view, skip_reason, picks_json FROM ai_decisions WHERE market = ? ORDER BY signal_date DESC LIMIT 1")
      .get(market) as { signal_date: string; market_view: string | null; skip_reason: string | null; picks_json: string } | undefined;
  }

  // 매수 전 확인: 웹을 여러 번 검색해서 후보별 호재·악재와 시장 전체 일정을 찾는다.
  async research(market: Market, date: string, candidates: Candidate[], context: string[]): Promise<string> {
    const targets = researchTargets(candidates);
    const prompt = [
      researchHeader(market, date),
      section("지금 시장 맥락 (내가 가진 데이터)", context.join("\n")),
      section(`조사할 후보 ${targets.length}개`, targets.map(({ item, features }) =>
        `${item.code} ${item.name} (${item.group}${item.isLeveraged ? ",레버리지" : ""}${item.isInverse ? ",인버스" : ""}) ${market === "CRYPTO" ? "직전4시간" : "오늘"} ${features.changeRate.toFixed(2)}%`
      ).join("\n")),
      [
        "## 할 일",
        ...researchChecklist(market),
        "- 검색은 여러 번 하라. 시장 전체 1~3번, 후보는 거래대금 크고 오늘 많이 움직인 것부터 가능한 한 많이. 한 출처만 보고 판단하지 말고 제목만 보고 넘겨짚지 마라.",
        "- 최근 48시간 이내 정보만 쓴다. 날짜가 확인 안 되면 쓰지 마라. 찾지 못했으면 그 후보는 빼라(지어내지 마라).",
        "- items: 실제로 찾은 것만. tone은 호재/악재/중립, impact는 다음 매매에 줄 영향 1(작음)~3(큼). summary는 무슨 일인지와 날짜를 한 문장으로. 이미 오늘 가격에 반영됐는지 보이면 같이 적어라. source는 대표 URL 하나.",
        "- marketNotes: 시장 전체 분위기와 다음 매도 시점까지 있을 일정(지표 발표, 실적, 만기, 정책)을 짧은 항목으로."
      ].join("\n")
    ].join("\n\n");

    const raw = await this.runJson(prompt, researchSchema, market === "CRYPTO" ? 300_000 : 900_000, { webSearch: true });
    const parsed = JSON.parse(raw) as { marketNotes?: unknown; items?: unknown };
    const known = new Set(candidates.map((candidate) => candidate.item.code));
    const items = (Array.isArray(parsed.items) ? parsed.items : []).flatMap((value) => {
      const item = value as Record<string, unknown>;
      const code = typeof item.code === "string" ? item.code.trim() : "";
      if (!known.has(code) || typeof item.summary !== "string") return [];
      const tone = item.tone === "호재" || item.tone === "악재" ? item.tone : "중립";
      const impact = Math.min(Math.max(Math.round(Number(item.impact) || 1), 1), 3);
      return [{ code, tone, impact, summary: item.summary.slice(0, 300), source: typeof item.source === "string" ? item.source.slice(0, 300) : "" }];
    });
    const notes = typeof parsed.marketNotes === "string" ? parsed.marketNotes.slice(0, 1500) : "";
    this.store.db
      .prepare("INSERT OR REPLACE INTO ai_research (market, signal_date, market_notes, items_json, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(market, date, notes, JSON.stringify(items), new Date().toISOString());
    return `${items.length} items (${items.filter((item) => item.tone === "호재").length}+ ${items.filter((item) => item.tone === "악재").length}-)`;
  }

  private researchFor(market: Market, date: string): { notes: string; items: ResearchItem[] } | undefined {
    const row = this.store.db
      .prepare("SELECT market_notes, items_json FROM ai_research WHERE market = ? AND signal_date = ?")
      .get(market, date) as { market_notes: string | null; items_json: string } | undefined;
    return row ? { notes: row.market_notes ?? "", items: JSON.parse(row.items_json) as ResearchItem[] } : undefined;
  }

  // 고른 종목에 리서치 결과가 있었으면 매매 기록에 한 줄로 남긴다. 나중에 뉴스가 맞았는지 돌아볼 수 있게.
  newsFor(market: Market, date: string, code: string): string | undefined {
    const items = this.researchFor(market, date)?.items.filter((item) => item.code === code) ?? [];
    return items.length > 0 ? items.map((item) => `[${item.tone} ${item.impact}] ${item.summary}`).join(" / ").slice(0, 400) : undefined;
  }

  async decide(market: Market, date: string, candidates: Candidate[], context: string[]): Promise<{ decision: AiDecision; picked: Candidate[] }> {
    const memory = this.memory(market);
    const research = this.researchFor(market, date);
    const names = new Map(candidates.map((candidate) => [candidate.item.code, candidate.item.name]));
    const prompt = [
      header(market),
      section("공개 연구에서 정리한 지식", await knowledge(market)),
      section("내가 직접 겪으며 정리한 교훈 메모", memory?.content ?? "(아직 없음. 첫 매매다.)"),
      section("최근 내 매매일지 (비용 차감 후, 정해 둔 익절·손절과 실제로 어떻게 팔렸는지)", journal(this.store, market)),
      section("오늘 시장 맥락", context.join("\n")),
      section("매수 전 웹 리서치 (방금 인터넷에서 찾은 호재·악재)", research
        ? [
            research.notes ? `시장: ${research.notes}` : "시장: 특별한 내용 없음",
            ...research.items.map((item) => `- ${item.code} ${names.get(item.code) ?? ""} [${item.tone} ${item.impact}] ${item.summary}${item.source ? ` (${item.source})` : ""}`),
            research.items.length === 0 ? "후보 종목별로 찾은 뉴스 없음" : ""
          ].filter(Boolean).join("\n")
        : "(이번엔 리서치를 못 했다. 뉴스는 모른다고 가정한다.)"),
      section(`${market === "CRYPTO" ? `이번 칸(${date})` : `오늘(${date})`} 후보 ${shortlist(candidates).length}개 (전체 ${candidates.length}개 중 신호가 있거나 거래대금이 큰 종목)`, candidateTable(shortlist(candidates), market)),
      [
        "## 할 일",
        `- ${market === "CRYPTO" ? "지금 살" : "오늘 종가에 살"} 종목을 ${PICK_RANGE[market][0]}~${PICK_RANGE[market][1]}개 고른다. 가상 매매라서 돈을 잃는 것보다 결과를 못 받아 배우지 못하는 게 더 큰 손해다. 확신이 없으면 confidence를 낮게 매기고 그래도 고른다.`,
        ...exitRules(market),
        market === "CRYPTO"
          ? "- 비용은 왕복 약 0.2%(수수료 0.1% + 슬리피지). 직전 칸에 고른 코인을 다시 고르면 팔지 않고 들고 가는 것이라 비용이 들지 않는다. 지식의 '기본값은 현금'은 실전 기준이다. 지금은 배우기 위한 가상 매매라서, 조건이 나쁘면 가장 덜 나쁜 1개를 낮은 확신으로 고르고 그 이유를 적어라."
          : "- 비용(국내 주식 왕복 약 0.33%, ETF 약 0.13%, 미국 약 0.3%)을 넘을 가능성이 가장 높은 쪽을 고른다. 서로 다른 가설을 시험할 수 있게 고르면 더 좋다.",
        "- 같은 방향 레버리지와 일반 ETF를 동시에 사서 위험을 겹치지 마라.",
        "- 웹 리서치의 호재·악재는 근거로 써라. 큰 악재(유상증자·전환사채, 투자경고·거래정지, 실적 쇼크, 오늘 밤 실적 발표, 상장폐지·유의종목, 해킹)가 있는 종목은 피하고, 피했다면 marketView에 적어라. 호재는 이미 오늘 가격과 거래량에 반영됐는지 같이 봐라.",
        "- 리서치에도 위 데이터에도 없는 정보는 모른다고 가정하고 지어내지 마라.",
        "- 각 종목마다 confidence(0~1)와 고른 근거를 한두 문장으로 남긴다. 근거는 위 지식·교훈·데이터 중 무엇을 썼는지, 익절·손절 폭을 왜 그렇게 잡았는지 구체적으로.",
        "- marketView에는 오늘 시장을 어떻게 봤는지 한두 문장. skipReason은 서킷브레이커 같은 비정상 상황에서만 쓰고 평소엔 null."
      ].join("\n")
    ].join("\n\n");

    const raw = await this.runJson(prompt, decisionSchema(market), 240_000);
    const decision = parseDecision(raw, market);
    const byCode = new Map(candidates.map((candidate) => [candidate.item.code, candidate]));
    const valid = decision.picks.filter((pick) => byCode.has(pick.code)).slice(0, PICK_RANGE[market][1]);

    this.store.db
      .prepare(
        `INSERT OR REPLACE INTO ai_decisions (market, signal_date, market_view, skip_reason, picks_json, candidate_count, memory_version, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(market, date, decision.marketView, decision.skipReason, JSON.stringify(valid), candidates.length, memory?.version ?? null, new Date().toISOString());

    return { decision: { ...decision, picks: valid }, picked: valid.map((pick) => byCode.get(pick.code)!) };
  }

  // 매도가 끝난 뒤 결과를 보고 교훈 메모를 다시 쓴다.
  async reflect(market: Market, exitDate: string): Promise<string> {
    const strategy = AI_STRATEGY_IDS[market];
    const settled = this.store.trades({ market, strategy, status: "closed" }).filter((trade) => trade.exitDate === exitDate);
    const decision = this.store.db
      .prepare("SELECT * FROM ai_decisions WHERE market = ? AND signal_date < ? ORDER BY signal_date DESC LIMIT 1")
      .get(market, exitDate) as { signal_date: string; market_view: string | null; skip_reason: string | null; picks_json: string } | undefined;
    if (!decision) return "no decision to reflect on";

    const baseline = baselineReturn(this.store, market, decision.signal_date);
    const memory = this.memory(market);
    const prompt = [
      `너는 ${market === "KR" ? "한국" : "미국"} 주식을 종가에 사서 다음 거래일 시가 또는 장중에 익절·손절로 파는 단타 트레이더다. 목표는 비용을 뺀 수익을 최대로 만드는 것이다. 어제 판단의 결과를 보고 교훈 메모를 고쳐 쓴다.`,
      section("지금까지의 교훈 메모", memory?.content ?? "(없음)"),
      section(`${decision.signal_date} 내 판단`, [
        `시장 판단: ${decision.market_view ?? "-"}`,
        decision.skip_reason ? `안 산 이유: ${decision.skip_reason}` : "",
        `고른 종목: ${decision.picks_json}`
      ].filter(Boolean).join("\n")),
      section("결과 (비용 차감 후)", settled.length > 0
        ? settled.map((trade) => `- ${trade.name}: 매수 ${trade.entryPrice} → ${exitText(trade)} ${trade.exitPrice}, ${pct(trade.netReturn)} · ${planText(trade)} · ${dayRangeText(this.store, trade)} · 근거였던 데이터 ${featureText(trade)}${trade.features.news ? ` · 매수 전 뉴스 ${trade.features.news}` : ""}`).join("\n")
        : "산 종목 없음"),
      section("같은 날 비교 기준", baseline),
      section("최근 매매일지", journal(this.store, market)),
      [
        "## 할 일",
        `- 교훈 메모 전체를 다시 써라. ${MEMORY_MAX_CHARS}자 이내, 짧은 항목 목록.`,
        "- 한 번의 결과로 규칙을 크게 바꾸지 마라. 하루 결과는 대부분 운이다. 여러 번 반복된 패턴만 교훈으로 굳히고, 근거가 된 횟수를 괄호로 적어라. 예: (5번 중 4번)",
        "- 기준선(후보 전체를 산 경우)보다 나았는지 못했는지를 기준으로 판단하라.",
        "- 매수 전 리서치의 뉴스(호재·악재)가 결과와 맞았는지도 평가하라. 어떤 종류의 뉴스가 다음날 실제로 통했는지가 교훈이다.",
        "- 익절·손절 폭과 매도 방식도 따로 평가하라. 장중 고가·저가를 보면 익절을 너무 일찍/늦게 잡았는지, 손절이 너무 좁아 털렸는지 알 수 있다. 시가에 팔았으면 더 벌 수 있었는지(또는 덜 잃었는지)도 본다. 평소 변동폭 대비 몇 배가 맞았는지를 교훈으로 남겨라.",
        "- 틀린 교훈은 지워라. 아직 확신이 없는 건 '가설'로 따로 적어라."
      ].join("\n")
    ].join("\n\n");

    const raw = await this.runJson(prompt, reflectionSchema, 180_000);
    const parsed = JSON.parse(raw) as { lessons?: unknown };
    const lessons = typeof parsed.lessons === "string" ? parsed.lessons.trim().slice(0, MEMORY_MAX_CHARS) : "";
    if (!lessons) return "empty reflection";

    this.store.db
      .prepare("INSERT INTO ai_memory (market, version, content, source_date, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(market, (memory?.version ?? 0) + 1, lessons, exitDate, new Date().toISOString());
    return `memory v${(memory?.version ?? 0) + 1} (${lessons.length} chars)`;
  }

  // 코인용: 하루 한 번, 지난 24시간(6칸) 결과를 모아서 교훈을 고쳐 쓴다. 칸마다 하면 잡음에 휘둘리고 토큰도 6배 든다.
  async reflectDaily(market: Market, slotKey: string): Promise<string> {
    const since = shiftSlot(slotKey, -24);
    const closed = (strategyId: string) => this.store.trades({ market, strategy: strategyId, status: "closed", limit: 500 })
      .filter((trade) => trade.exitDate !== null && trade.exitDate > since && trade.exitDate <= slotKey);
    const mine = closed(AI_STRATEGY_IDS[market]);
    if (mine.length === 0) return "no trades";
    const average = (trades: SimTrade[]) => trades.length ? trades.reduce((t, x) => t + (x.netReturn ?? 0), 0) / trades.length : null;
    const memory = this.memory(market);
    const prompt = [
      "너는 업비트 코인을 4시간마다 사고, 정해 둔 익절·손절가에 닿으면 바로 팔고 아니면 다음 칸 시작에 파는 단타 트레이더다. 목표는 비용을 뺀 수익을 최대로 만드는 것이다. 지난 24시간 결과를 보고 교훈 메모를 고쳐 쓴다.",
      section("지금까지의 교훈 메모", memory?.content ?? "(없음)"),
      section("지난 24시간 내 매매 (비용 차감 후)", mine.map((trade) => `- ${trade.signalDate} ${trade.name}: ${pct(trade.netReturn)} · ${exitText(trade)} ${trade.exitDate} · ${planText(trade)} · ${featureText(trade)} · 근거: ${trade.features.reason ?? "-"}`).join("\n")),
      section("같은 기간 기준선 평균", `상위 30개 전체 ${pct(average(closed("crypto_all")))} · 비트코인만 ${pct(average(closed("crypto_btc")))} · 내 평균 ${pct(average(mine))}`),
      [
        "## 할 일",
        `- 교훈 메모 전체를 다시 써라. ${MEMORY_MAX_CHARS}자 이내, 짧은 항목 목록.`,
        "- 하루 결과는 대부분 운이다. 여러 날 반복된 패턴만 교훈으로 굳히고 근거 횟수를 괄호로 적어라. 확신 없는 건 '가설'로.",
        "- 기준선보다 나았는지 기준으로 판단하라. 틀린 교훈은 지워라.",
        "- 익절·손절 폭도 평가하라. 손절에 자주 털렸다면 폭이 변동폭에 비해 좁았는지, 익절 뒤에 더 올랐는지, 다음 칸까지 들고 간 게 나았는지 본다."
      ].join("\n")
    ].join("\n\n");
    const raw = await this.runJson(prompt, reflectionSchema, 180_000);
    const lessons = String((JSON.parse(raw) as { lessons?: unknown }).lessons ?? "").trim().slice(0, MEMORY_MAX_CHARS);
    if (!lessons) return "empty";
    this.store.db
      .prepare("INSERT INTO ai_memory (market, version, content, source_date, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(market, (memory?.version ?? 0) + 1, lessons, slotKey, new Date().toISOString());
    return `memory v${(memory?.version ?? 0) + 1}`;
  }

  private async runJson(prompt: string, schema: object, timeout: number, options: { webSearch?: boolean } = {}): Promise<string> {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "moda-ai-trader-"));
    const schemaPath = path.join(tempDir, "schema.json");
    const outputPath = path.join(tempDir, "result.json");
    try {
      await fs.writeFile(schemaPath, JSON.stringify(schema));
      const args = [
        "exec", "--ephemeral", "--skip-git-repo-check", "--ignore-rules",
        "--sandbox", "read-only",
        "--output-schema", schemaPath,
        "--output-last-message", outputPath,
        "-"
      ];
      const run = async (model: string | undefined) => {
        const modelArgs = model ? ["--model", model] : [];
        const effortArgs = this.config.reasoningEffort ? ["-c", `model_reasoning_effort=${this.config.reasoningEffort}`] : [];
        const searchArgs = options.webSearch ? ["-c", 'web_search="live"'] : [];
        const { stdout, stderr } = await runCodex(this.config.codexCommand, [...args.slice(0, -1), ...modelArgs, ...effortArgs, ...searchArgs, "-"], prompt, {
          cwd: tempDir,
          env: { ...process.env, NO_COLOR: "1" },
          timeout,
          maxBuffer: 4 * 1024 * 1024
        });
        return await readCodexOutput(outputPath, stdout, stderr);
      };
      try {
        return await run(this.config.codexModel);
      } catch (error) {
        // 지정한 모델이 계정에서 사라졌으면 기본 모델로 한 번 더 시도한다.
        if (this.config.codexModel && /model_not_found|not supported/i.test(error instanceof Error ? error.message : "")) {
          console.warn(`[market] ai model ${this.config.codexModel} unavailable, falling back to default`);
          return await run(undefined);
        }
        throw error;
      }
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  }
}

function header(market: Market): string {
  if (market === "CRYPTO") {
    return "너는 업비트 원화마켓 코인을 4시간 캔들이 시작할 때(01·05·09·13·17·21시 KST) 사는 단타 데이트레이더다. 코인마다 익절·손절가를 직접 정하고, 가격이 닿으면 그 즉시 팔고, 끝까지 안 닿으면 다음 캔들 시작에 판다. 실제 돈이 아니라 가상 매매지만 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 수익을 최대로 만드는 것이고, '상위 30개 전체'와 '비트코인만 보유' 기준선은 잘하고 있는지 보는 잣대다. 뉴스는 매수 직전 웹 리서치로 받는다. 파생·김치 프리미엄 데이터는 받지 못한다.";
  }
  return market === "KR"
    ? "너는 한국 주식·ETF를 15:15에 판단해서 15:30 종가에 사고, 다음 거래일에 파는 단타 데이트레이더다. 종목마다 익절·손절가와 매도 방식(다음날 시가에 바로 팔지, 장중에 익절·손절로 대응하다 종가에 팔지)을 직접 정한다. 실제 돈이 아니라 가상 매매지만 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 수익을 최대로 만드는 것이고, '후보 전체를 산 기준선'은 잘하고 있는지 보는 잣대다."
    : "너는 나스닥100 종목을 미국 마감 15분 전에 판단해서 종가에 사고, 다음 거래일에 파는 단타 데이트레이더다. 종목마다 익절·손절가와 매도 방식(다음날 시가에 바로 팔지, 장중에 익절·손절로 대응하다 종가에 팔지)을 직접 정한다. 실제 돈이 아니라 가상 매매지만 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 수익을 최대로 만드는 것이고, '후보 전체를 산 기준선'은 잘하고 있는지 보는 잣대다.";
}

function section(title: string, body: string): string {
  return `## ${title}\n${body}`;
}

async function knowledge(market: Market): Promise<string> {
  try {
    const text = await fs.readFile(path.join(KNOWLEDGE_DIR, KNOWLEDGE_FILE[market]), "utf8");
    return text.trim() || "(아직 정리 전)";
  } catch {
    return "(아직 정리 전)";
  }
}

function shortlist(candidates: Candidate[]): Candidate[] {
  if (candidates.length <= SHORTLIST_SIZE) return candidates;
  const score = ({ features }: Candidate) =>
    Math.abs(features.changeRate) + Math.max((features.volumeRatio ?? 1) - 1, 0) * 3;
  const byValue = [...candidates].sort((a, b) => (b.features.tradingValue ?? 0) - (a.features.tradingValue ?? 0));
  const picked = new Set<Candidate>(byValue.slice(0, 20));
  for (const candidate of [...candidates].sort((a, b) => score(b) - score(a))) {
    if (picked.size >= SHORTLIST_SIZE) break;
    picked.add(candidate);
  }
  return candidates.filter((candidate) => picked.has(candidate));
}

function candidateTable(candidates: Candidate[], market: Market): string {
  const rows = candidates.map(({ item, features }) => [
    item.code,
    item.name.replace(/\|/g, "/"),
    item.group + (item.isLeveraged ? ",레버리지" : "") + (item.isInverse ? ",인버스" : ""),
    features.changeRate.toFixed(2),
    features.rangePosition === null ? "-" : features.rangePosition.toFixed(2),
    features.volumeRatio === null ? "-" : features.volumeRatio.toFixed(2),
    features.return5d === null ? "-" : features.return5d.toFixed(1),
    features.tradingValue === null ? "-" : formatValue(item.market, features.tradingValue),
    features.volatility === null || features.volatility === undefined ? "-" : features.volatility.toFixed(1)
  ].join("|"));
  return [
    market === "CRYPTO"
      ? "열: 코드|이름|구분|직전4시간%|24시간고저위치(0=저가,1=고가)|직전4시간거래량÷30칸평균|24시간수익률%|24시간거래대금|평소4시간변동폭%(30칸 고가-저가 평균)"
      : "열: 코드|이름|구분|오늘등락%|고저위치(0=저가,1=고가)|거래량비율(20일평균 대비, 지금까지)|5일수익률%|거래대금|평소하루변동폭%(20일 고가-저가 평균)",
    ...rows
  ].join("\n");
}

function formatValue(market: Market, value: number): string {
  return market === "US" ? `$${Math.round(value / 1_000_000)}M` : `${Math.round(value / 100_000_000)}억`;
}

function journal(store: MarketStore, market: Market): string {
  const trades = store.trades({ market, strategy: AI_STRATEGY_IDS[market], status: "closed", limit: 20 });
  if (trades.length === 0) return "(아직 없음)";
  return trades
    .map((trade) => `- ${trade.signalDate} ${trade.name}: ${pct(trade.netReturn)} · ${exitText(trade)} · ${planText(trade)} · ${featureText(trade)}${trade.features.news ? ` · 뉴스: ${trade.features.news}` : ""} · 근거: ${trade.features.reason ?? "-"}`)
    .join("\n");
}

const EXIT_TEXT: Record<string, string> = {
  take_profit: "익절가 도달",
  stop_loss: "손절가 도달",
  open: "시가 매도",
  close: "종가 매도",
  slot: "다음 칸 시작 매도"
};

function exitText(trade: SimTrade): string {
  return EXIT_TEXT[trade.exitReason ?? (trade.market === "CRYPTO" ? "slot" : "open")] ?? "매도";
}

function planText(trade: SimTrade): string {
  const { takeProfit, stopLoss, exitPlan, volatility } = trade.features;
  const vol = typeof volatility === "number" ? `, 평소 변동폭 ${volatility.toFixed(1)}%` : "";
  if (typeof takeProfit !== "number" || typeof stopLoss !== "number") return `계획: 익절·손절 없음${vol}`;
  const plan = trade.market === "CRYPTO" ? "" : exitPlan === "open" ? ", 시가 매도" : ", 장중 대응";
  return `계획: 익절 +${takeProfit}% / 손절 -${stopLoss}%${plan}${vol}`;
}

// 판 날의 시가·고가·저가·종가를 매수가 대비로 보여준다. 익절·손절 폭이 맞았는지 보는 재료.
function dayRangeText(store: MarketStore, trade: SimTrade): string {
  if (!trade.exitDate || !trade.entryPrice) return "판 날 일봉 없음";
  const bar = store.db
    .prepare("SELECT * FROM daily_bars WHERE market = ? AND code = ? AND date = ?")
    .get(trade.market, trade.code, trade.exitDate) as DailyBar | undefined;
  if (!bar) return "판 날 일봉 없음";
  const rel = (price: number) => pct(price / trade.entryPrice! - 1);
  return `판 날 매수가 대비 시가 ${rel(bar.open)}, 고가 ${rel(bar.high)}, 저가 ${rel(bar.low)}, 종가 ${rel(bar.close)}`;
}

function exitRules(market: Market): string[] {
  const range = TARGET_RANGE[market];
  const bounds = `익절 ${range.takeProfit[0]}~${range.takeProfit[1]}%, 손절 ${range.stopLoss[0]}~${range.stopLoss[1]}%`;
  if (market === "CRYPTO") {
    return [
      `- 코인마다 takeProfit(매수가 대비 +%)과 stopLoss(매수가 대비 -%)를 정한다 (${bounds}). 1분마다 가격을 보고 닿으면 바로 팔고, 끝까지 안 닿으면 다음 칸 시작에 판다.`,
      "- 폭은 정해진 값이 아니다. 표의 평소 4시간 변동폭, 지금 추세, 확신도, 교훈 메모의 지난 익절·손절 결과를 보고 수익을 가장 크게 만들 값을 찾아라. 변동폭보다 훨씬 좁은 손절은 잡음에 털리고, 너무 먼 익절은 거의 닿지 않는다.",
      "- 손절에 걸려 팔면 왕복 비용을 낸다. 비용보다 작은 익절은 의미가 없다."
    ];
  }
  return [
    `- 종목마다 takeProfit(매수가 대비 +%), stopLoss(매수가 대비 -%), exitPlan을 정한다 (${bounds}).`,
    "  - exitPlan \"open\": 다음 거래일 시가에 무조건 판다. 밤사이 수익만 노릴 때.",
    "  - exitPlan \"close\": 시가에 바로 팔지 않고 장중 1분마다 가격을 보며 익절·손절가에 닿으면 판다. 끝까지 안 닿으면 그날 종가에 판다. 장중 추세가 이어질 거라 볼 때.",
    "  - 어느 쪽이든 시가가 이미 익절가 위나 손절가 아래로 열리면 시가에 판다.",
    "- 폭은 정해진 값이 아니다. 표의 평소 하루 변동폭, 오늘 흐름, 확신도, 교훈 메모의 지난 익절·손절 결과를 보고 수익을 가장 크게 만들 값을 찾아라. 변동폭보다 훨씬 좁은 손절은 잡음에 털리고, 너무 먼 익절은 거의 닿지 않는다. 지식에서 장중 수익이 평균적으로 약하다고 했다면 그것도 반영하라."
  ];
}

function baselineReturn(store: MarketStore, market: Market, signalDate: string): string {
  const ids = market === "KR" ? ["kr_k200_all", "kr_etf_all"] : ["us_ndx_all"];
  return ids.map((id) => {
    const trades = store.trades({ strategy: id, signalDate, status: "closed" });
    if (trades.length === 0) return `${id}: 결과 없음`;
    const average = trades.reduce((total, trade) => total + (trade.netReturn ?? 0), 0) / trades.length;
    const wins = trades.filter((trade) => (trade.netReturn ?? 0) > 0).length;
    return `${id}: 평균 ${pct(average)}, ${trades.length}개 중 ${wins}개 수익`;
  }).join("\n");
}

function featureText(trade: SimTrade): string {
  const f = trade.features;
  return `등락 ${f.changeRate.toFixed(1)}%, 고저위치 ${f.rangePosition?.toFixed(2) ?? "-"}, 거래량비율 ${f.volumeRatio?.toFixed(1) ?? "-"}, 5일 ${f.return5d?.toFixed(1) ?? "-"}%`;
}

function pct(value: number | null): string {
  if (value === null) return "-";
  return `${value > 0 ? "+" : ""}${(value * 100).toFixed(2)}%`;
}

function parseDecision(raw: string, market: Market): AiDecision {
  const range = TARGET_RANGE[market];
  const clamp = (value: unknown, [low, high]: [number, number], fallback: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.round(Math.min(Math.max(parsed, low), high) * 100) / 100 : fallback;
  };
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const picks = Array.isArray(parsed.picks) ? parsed.picks : [];
  return {
    marketView: typeof parsed.marketView === "string" ? parsed.marketView.slice(0, 500) : "",
    skipReason: typeof parsed.skipReason === "string" && parsed.skipReason.trim() ? parsed.skipReason.slice(0, 500) : null,
    picks: picks.flatMap((value) => {
      const pick = value as Record<string, unknown>;
      if (typeof pick.code !== "string") return [];
      const confidence = Number(pick.confidence);
      return [{
        code: pick.code.trim(),
        confidence: Number.isFinite(confidence) ? Math.min(Math.max(confidence, 0), 1) : 0.5,
        reason: typeof pick.reason === "string" ? pick.reason.slice(0, 400) : "",
        takeProfit: clamp(pick.takeProfit, range.takeProfit, 3),
        stopLoss: clamp(pick.stopLoss, range.stopLoss, 2),
        exitPlan: market === "CRYPTO" ? undefined : pick.exitPlan === "open" ? "open" : "close"
      }];
    })
  };
}

function decisionSchema(market: Market) {
  const pick: Record<string, object> = {
    code: { type: "string" },
    confidence: { type: "number" },
    reason: { type: "string" },
    takeProfit: { type: "number" },
    stopLoss: { type: "number" }
  };
  if (market !== "CRYPTO") pick.exitPlan = { type: "string", enum: ["open", "close"] };
  return {
    type: "object",
    additionalProperties: false,
    required: ["marketView", "picks", "skipReason"],
    properties: {
      marketView: { type: "string" },
      skipReason: { type: ["string", "null"] },
      picks: {
        type: "array",
        items: { type: "object", additionalProperties: false, required: Object.keys(pick), properties: pick }
      }
    }
  };
}

const reflectionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["lessons"],
  properties: { lessons: { type: "string" } }
};

// "2026-11-22 09:00" 형식의 칸 키를 시간 단위로 옮긴다.
function shiftSlot(slotKey: string, hours: number): string {
  const date = new Date(`${slotKey.replace(" ", "T")}:00Z`);
  date.setUTCHours(date.getUTCHours() + hours);
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 16)}`;
}

type ResearchItem = { code: string; tone: "호재" | "악재" | "중립"; impact: number; summary: string; source: string };

const RESEARCH_TARGETS = 25;

// 거래대금 상위 10개 + 오늘 많이 움직였거나 거래량이 터진 종목으로 채운다. 판단 후보와 거의 겹친다.
function researchTargets(candidates: Candidate[]): Candidate[] {
  const byValue = [...candidates].sort((a, b) => (b.features.tradingValue ?? 0) - (a.features.tradingValue ?? 0));
  const picked = new Set<Candidate>(byValue.slice(0, 10));
  const score = ({ features }: Candidate) => Math.abs(features.changeRate) + Math.max((features.volumeRatio ?? 1) - 1, 0) * 3;
  for (const candidate of [...candidates].sort((a, b) => score(b) - score(a))) {
    if (picked.size >= RESEARCH_TARGETS) break;
    picked.add(candidate);
  }
  return Array.from(picked);
}

function researchHeader(market: Market, date: string): string {
  if (market === "CRYPTO") {
    return `너는 코인 단타 트레이더의 리서처다. 지금(${date} KST) 이 코인들을 사기 직전이다. 인터넷 검색으로 각 코인의 호재·악재와 앞으로 4시간 안에 시장을 흔들 일정을 찾아라. 사실만, 출처와 함께.`;
  }
  return market === "KR"
    ? `너는 한국 주식 단타 트레이더의 리서처다. 오늘(${date}) 15:30 종가에 사서 다음 거래일에 팔 종목을 곧 고른다. 인터넷 검색으로 후보들의 호재·악재와 내일 장까지의 시장 일정을 찾아라. 사실만, 출처와 함께.`
    : `너는 미국 주식 단타 트레이더의 리서처다. 오늘(${date}, 뉴욕) 종가에 사서 다음 거래일에 팔 나스닥100 종목을 곧 고른다. 인터넷 검색으로 후보들의 호재·악재와 내일 장까지의 시장 일정을 찾아라. 사실만, 출처와 함께.`;
}

function researchChecklist(market: Market): string[] {
  if (market === "CRYPTO") {
    return [
      "- 코인별: 업비트·바이낸스 상장/상장폐지/유의종목 지정, 해킹·출금 중단, 대규모 토큰 언락, 파트너십·업그레이드, 소송·규제 뉴스.",
      "- 시장 전체: 비트코인 현물 ETF 자금 흐름, 미국 지표·FOMC 등 앞으로 4시간 안의 거시 일정, 큰 청산, 국내 규제 뉴스."
    ];
  }
  return market === "KR"
    ? [
        "- 종목별: DART 공시(유상증자·전환사채·자사주·수주·실적·소송·최대주주 변경), 투자경고·투자위험·거래정지 지정, 증권사 리포트 목표가 변경, 오늘 급등·급락 이유.",
        "- 시장 전체: 오늘 코스피·코스닥 움직임의 이유, 외국인·기관 수급 기사, 오늘 밤 미국 일정(지표·연준 발언·빅테크 실적), 원·달러 환율, 내일 장 전 이벤트(옵션 만기, 금통위, 국내 지표)."
      ]
    : [
        "- 종목별: 오늘 장 마감 후 또는 내일 장 전 실적 발표 여부(가장 중요), 가이던스·인수합병·소송·규제, 애널리스트 등급·목표가 변경, 오늘 급등·급락 이유.",
        "- 시장 전체: 오늘 지수 움직임의 이유, 내일 아침 지표(고용·CPI 등)·연준 일정, 선물·국채금리 흐름."
      ];
}

const researchSchema = {
  type: "object",
  additionalProperties: false,
  required: ["marketNotes", "items"],
  properties: {
    marketNotes: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["code", "tone", "impact", "summary", "source"],
        properties: {
          code: { type: "string" },
          tone: { type: "string", enum: ["호재", "악재", "중립"] },
          impact: { type: "integer" },
          summary: { type: "string" },
          source: { type: "string" }
        }
      }
    }
  }
};
