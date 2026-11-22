import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCodexOutput, runCodex } from "../codexCategorization.js";
import type { Market } from "./marketData.js";
import type { Candidate } from "./strategies.js";
import type { MarketStore, SimTrade } from "./simulation.js";

// AI가 직접 종목을 고르고(15:15), 다음날 시가에 판 결과를 보고 스스로 교훈 메모를 고쳐 쓴다.
// 모델 가중치가 바뀌는 게 아니라 "교훈 메모 + 매매일지"가 다음 판단에 들어가는 방식이다.

export const AI_STRATEGY_IDS: Record<Market, string> = { KR: "ai_kr", US: "ai_us", CRYPTO: "ai_crypto" };
const PICK_RANGE: Record<Market, [number, number]> = { KR: [2, 5], US: [2, 5], CRYPTO: [1, 3] };
const MEMORY_MAX_CHARS = 2500;
const KNOWLEDGE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "knowledge");
const KNOWLEDGE_FILE: Record<Market, string> = { KR: "overnight.md", US: "overnight.md", CRYPTO: "crypto.md" };

export type AiPick = { code: string; confidence: number; reason: string };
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

  async decide(market: Market, date: string, candidates: Candidate[], context: string[]): Promise<{ decision: AiDecision; picked: Candidate[] }> {
    const memory = this.memory(market);
    const prompt = [
      header(market),
      section("공개 연구에서 정리한 지식", await knowledge(market)),
      section("내가 직접 겪으며 정리한 교훈 메모", memory?.content ?? "(아직 없음. 첫 매매다.)"),
      section("최근 내 매매일지 (사서 다음날 시가에 판 결과, 비용 차감 후)", journal(this.store, market)),
      section("오늘 시장 맥락", context.join("\n")),
      section(`${market === "CRYPTO" ? `이번 칸(${date})` : `오늘(${date})`} 후보 ${shortlist(candidates).length}개 (전체 ${candidates.length}개 중 신호가 있거나 거래대금이 큰 종목)`, candidateTable(shortlist(candidates), market)),
      [
        "## 할 일",
        `- ${market === "CRYPTO" ? "지금 사서 4시간 뒤 다음 칸 시작에 팔" : "오늘 종가에 사서 다음 거래일 시가에 팔"} 종목을 ${PICK_RANGE[market][0]}~${PICK_RANGE[market][1]}개 고른다. 가상 매매라서 돈을 잃는 것보다 결과를 못 받아 배우지 못하는 게 더 큰 손해다. 확신이 없으면 confidence를 낮게 매기고 그래도 고른다.`,
        market === "CRYPTO"
          ? "- 비용은 왕복 약 0.2%(수수료 0.1% + 슬리피지). 직전 칸에 고른 코인을 다시 고르면 팔지 않고 들고 가는 것이라 비용이 들지 않는다. 지식의 '기본값은 현금'은 실전 기준이다. 지금은 배우기 위한 가상 매매라서, 조건이 나쁘면 가장 덜 나쁜 1개를 낮은 확신으로 고르고 그 이유를 적어라."
          : "- 비용(국내 주식 왕복 약 0.33%, ETF 약 0.13%, 미국 약 0.3%)을 넘을 가능성이 가장 높은 쪽을 고른다. 서로 다른 가설을 시험할 수 있게 고르면 더 좋다.",
        "- 같은 방향 레버리지와 일반 ETF를 동시에 사서 위험을 겹치지 마라.",
        "- 지식에 나오지만 위 데이터에 없는 정보(실적 일정, 투자경고 지정, 나스닥 선물, 수급 등)는 모른다고 가정하고 지어내지 마라.",
        "- 각 종목마다 confidence(0~1)와 고른 근거를 한두 문장으로 남긴다. 근거는 위 지식·교훈·데이터 중 무엇을 썼는지 구체적으로.",
        "- marketView에는 오늘 시장을 어떻게 봤는지 한두 문장. skipReason은 서킷브레이커 같은 비정상 상황에서만 쓰고 평소엔 null."
      ].join("\n")
    ].join("\n\n");

    const raw = await this.runJson(prompt, decisionSchema, 240_000);
    const decision = parseDecision(raw);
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
      `너는 ${market === "KR" ? "한국" : "미국"} 주식을 종가에 사서 다음 거래일 시가에 파는 단타 트레이더다. 어제 판단의 결과를 보고 교훈 메모를 고쳐 쓴다.`,
      section("지금까지의 교훈 메모", memory?.content ?? "(없음)"),
      section(`${decision.signal_date} 내 판단`, [
        `시장 판단: ${decision.market_view ?? "-"}`,
        decision.skip_reason ? `안 산 이유: ${decision.skip_reason}` : "",
        `고른 종목: ${decision.picks_json}`
      ].filter(Boolean).join("\n")),
      section("결과 (비용 차감 후)", settled.length > 0
        ? settled.map((trade) => `- ${trade.name}: 매수 ${trade.entryPrice} → 시가 ${trade.exitPrice}, ${pct(trade.netReturn)} · 근거였던 데이터 ${featureText(trade)}`).join("\n")
        : "산 종목 없음"),
      section("같은 날 비교 기준", baseline),
      section("최근 매매일지", journal(this.store, market)),
      [
        "## 할 일",
        `- 교훈 메모 전체를 다시 써라. ${MEMORY_MAX_CHARS}자 이내, 짧은 항목 목록.`,
        "- 한 번의 결과로 규칙을 크게 바꾸지 마라. 하루 결과는 대부분 운이다. 여러 번 반복된 패턴만 교훈으로 굳히고, 근거가 된 횟수를 괄호로 적어라. 예: (5번 중 4번)",
        "- 기준선(후보 전체를 산 경우)보다 나았는지 못했는지를 기준으로 판단하라.",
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
      "너는 업비트 코인을 4시간마다 사고파는 단타 트레이더다. 지난 24시간 결과를 보고 교훈 메모를 고쳐 쓴다.",
      section("지금까지의 교훈 메모", memory?.content ?? "(없음)"),
      section("지난 24시간 내 매매 (비용 차감 후)", mine.map((trade) => `- ${trade.signalDate} ${trade.name}: ${pct(trade.netReturn)} · ${featureText(trade)} · 근거: ${trade.features.reason ?? "-"}`).join("\n")),
      section("같은 기간 기준선 평균", `상위 30개 전체 ${pct(average(closed("crypto_all")))} · 비트코인만 ${pct(average(closed("crypto_btc")))} · 내 평균 ${pct(average(mine))}`),
      [
        "## 할 일",
        `- 교훈 메모 전체를 다시 써라. ${MEMORY_MAX_CHARS}자 이내, 짧은 항목 목록.`,
        "- 하루 결과는 대부분 운이다. 여러 날 반복된 패턴만 교훈으로 굳히고 근거 횟수를 괄호로 적어라. 확신 없는 건 '가설'로.",
        "- 기준선보다 나았는지 기준으로 판단하라. 틀린 교훈은 지워라."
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

  private async runJson(prompt: string, schema: object, timeout: number): Promise<string> {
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
        const { stdout, stderr } = await runCodex(this.config.codexCommand, [...args.slice(0, -1), ...modelArgs, ...effortArgs, "-"], prompt, {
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
    return "너는 업비트 원화마켓 코인을 4시간 캔들이 시작할 때(01·05·09·13·17·21시 KST) 사서 다음 캔들 시작에 파는 단타 트레이더다. 실제 돈이 아니라 가상 매매지만, 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 뒤 '상위 30개 전체'와 '비트코인만 보유' 기준선을 꾸준히 이기는 것이다. 파생·뉴스·김치 프리미엄 데이터는 받지 못한다.";
  }
  return market === "KR"
    ? "너는 한국 주식·ETF를 15:15에 판단해서 15:30 종가에 사고, 다음 거래일 09:00 시가에 파는 단타 트레이더다. 실제 돈이 아니라 가상 매매지만, 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 뒤 '후보 전체를 산 기준선'을 꾸준히 이기는 것이다."
    : "너는 나스닥100 종목을 미국 마감 15분 전에 판단해서 종가에 사고, 다음 거래일 시가에 파는 단타 트레이더다. 실제 돈이 아니라 가상 매매지만, 실전처럼 판단하고 근거를 남겨야 한다. 목표는 비용을 뺀 뒤 '후보 전체를 산 기준선'을 꾸준히 이기는 것이다.";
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
    features.tradingValue === null ? "-" : formatValue(item.market, features.tradingValue)
  ].join("|"));
  return [
    market === "CRYPTO"
      ? "열: 코드|이름|구분|직전4시간%|24시간고저위치(0=저가,1=고가)|직전4시간거래량÷30칸평균|24시간수익률%|24시간거래대금"
      : "열: 코드|이름|구분|오늘등락%|고저위치(0=저가,1=고가)|거래량비율(20일평균 대비, 지금까지)|5일수익률%|거래대금",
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
    .map((trade) => `- ${trade.signalDate} ${trade.name}: ${pct(trade.netReturn)} · ${featureText(trade)} · 근거: ${trade.features.reason ?? "-"}`)
    .join("\n");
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

function parseDecision(raw: string): AiDecision {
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
        reason: typeof pick.reason === "string" ? pick.reason.slice(0, 400) : ""
      }];
    })
  };
}

const decisionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["marketView", "picks", "skipReason"],
  properties: {
    marketView: { type: "string" },
    skipReason: { type: ["string", "null"] },
    picks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["code", "confidence", "reason"],
        properties: {
          code: { type: "string" },
          confidence: { type: "number" },
          reason: { type: "string" }
        }
      }
    }
  }
};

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
