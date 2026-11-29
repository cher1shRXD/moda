import { loadConfig } from "./config.js";
import { ModaDatabase } from "./database.js";
import { buildApp } from "./app.js";
import { BankApiSyncService } from "./bankApiSync.js";
import { ApnsClient } from "./apns.js";
import { BudgetNotificationService, kstDateKey, type TestBudgetChangedScenario } from "./budgetNotification.js";
import { DailyBudgetScheduler } from "./dailyBudgetScheduler.js";
import { CodexCategorizationService } from "./codexCategorization.js";
import { CodexCategorizationScheduler } from "./codexCategorizationScheduler.js";
import { PortfolioBriefingScheduler, PortfolioService } from "./portfolio.js";
import { MarketScheduler, MarketStore, SimulationService } from "./market/simulation.js";
import { AiTrader } from "./market/aiTrader.js";
import { CryptoSimulation } from "./market/crypto.js";
import { AiDailyReporter } from "./market/aiReport.js";

const config = loadConfig();
const database = new ModaDatabase(config.databasePath, { ownerName: config.ownerName, depositKeyword: config.budgetDepositKeyword });
const apnsClient = new ApnsClient(config.apns);
const spendingNotification = new BudgetNotificationService(database, apnsClient);
const dailySpendingScheduler = new DailyBudgetScheduler(spendingNotification);
const categorization = new CodexCategorizationService(config.categorization, database);
const categorizationScheduler = new CodexCategorizationScheduler(
  categorization,
  config.categorization.dailyHour,
  config.categorization.dailyMinute
);
const bankApiSync = new BankApiSyncService(config.bankApi, database, async () => {
  await spendingNotification.checkAndNotify();
});
const portfolio = new PortfolioService(database, apnsClient);
const portfolioScheduler = new PortfolioBriefingScheduler(portfolio);
const marketStore = new MarketStore(config.marketDatabasePath);
const simulation = new SimulationService(marketStore);
const aiTrader = new AiTrader(marketStore, {
  enabled: config.aiTraderEnabled,
  codexCommand: config.categorization.codexCommand,
  codexModel: config.aiModel,
  reasoningEffort: config.aiReasoningEffort
});
simulation.attachAi(aiTrader);
const aiReporter = new AiDailyReporter(marketStore, database, apnsClient);
simulation.attachReporter((market, date) => aiReporter.send(market, date));
const crypto = new CryptoSimulation(marketStore, aiTrader);
let cryptoTimer: NodeJS.Timeout | undefined;
const marketScheduler = new MarketScheduler(simulation);
const app = buildApp({ config, database, categorization, portfolio });

// 종가 매수 → 다음 거래일 시가 매도 가상 매매 (봇용 데이터 수집)
app.get("/market/summary", async () => simulation.summary());
app.get("/market/trades", async (request) => {
  const query = request.query as { strategy?: string; status?: string; limit?: string };
  return marketStore.trades({
    strategy: query.strategy,
    status: query.status as "pending" | "open" | "closed" | "void" | undefined,
    limit: query.limit ? Number(query.limit) : 500
  });
});
// 업비트 4시간 가상 매매
app.get("/crypto/overview", async () => crypto.overview());
app.post("/crypto/cycle", async () => crypto.runCycle());
app.post("/market/jobs/:id", async (request) => {
  const params = request.params as { id: string };
  const body = request.body as { date?: unknown } | undefined;
  if (params.id === "backfill_kr" || params.id === "backfill_us") {
    return { status: "ok", detail: await simulation.backfill(params.id === "backfill_kr" ? "KR" : "US") };
  }
  return simulation.runJob(params.id, typeof body?.date === "string" ? body.date : undefined);
});

app.post("/sync/bankapi", async () => bankApiSync.pullOnce());
app.post("/notifications/spending/check", async () => spendingNotification.checkAndNotify());
app.post("/notifications/spending/daily", async () => spendingNotification.sendDailySummary());
app.post("/notifications/budget/check", async () => spendingNotification.checkAndNotify());
app.post("/notifications/budget/daily", async () => spendingNotification.sendDailySummary());
// AI 트레이더(국내) 하루 손익 보고. 국내 종가 정산(kr_close) 뒤에 자동으로 나간다.
app.post("/notifications/ai/daily", async (request) => {
  const body = request.body as { date?: unknown; force?: unknown } | undefined;
  const date = typeof body?.date === "string" ? body.date : kstDateKey(new Date());
  return { detail: await aiReporter.send("KR", date, { force: body?.force === true }) };
});
app.post("/notifications/portfolio/daily", async (request) => {
  const body = request.body as { force?: unknown } | undefined;
  return portfolio.sendDailyBriefing({ force: body?.force === true });
});
app.post("/notifications/test", async (request, reply) => {
  const body = request.body as { kind?: unknown; scenario?: unknown } | undefined;
  const kind = body?.kind;
  const scenario = body?.scenario;

  if (kind !== "budgetChanged" && kind !== "daily") {
    return reply.code(400).send({
      error: "Bad Request",
      message: "kind must be budgetChanged or daily."
    });
  }

  if (scenario !== undefined && !isTestBudgetChangedScenario(scenario)) {
    return reply.code(400).send({
      error: "Bad Request",
      message: "scenario must be expenseOnly, incomeOnly, expenseGreater, or incomeGreater."
    });
  }

  return spendingNotification.sendTestNotification(kind, scenario);
});

bankApiSync.start();
dailySpendingScheduler.start();
portfolioScheduler.start();
if (config.marketSimulationEnabled) {
  marketScheduler.start();
  cryptoTimer = setInterval(() => {
    void crypto.tick().catch((error: unknown) => console.error(error));
  }, 60_000);
}
if (config.categorization.enabled) {
  categorizationScheduler.start();
}

const shutdown = async () => {
  bankApiSync.stop();
  dailySpendingScheduler.stop();
  portfolioScheduler.stop();
  marketScheduler.stop();
  if (cryptoTimer) clearInterval(cryptoTimer);
  marketStore.close();
  categorizationScheduler.stop();
  await app.close();
  database.close();
};

process.on("SIGINT", () => {
  void shutdown().then(() => process.exit(0));
});

process.on("SIGTERM", () => {
  void shutdown().then(() => process.exit(0));
});

await app.listen({
  host: config.host,
  port: config.port
});

function isTestBudgetChangedScenario(value: unknown): value is TestBudgetChangedScenario {
  return value === "expenseOnly" ||
    value === "incomeOnly" ||
    value === "expenseGreater" ||
    value === "incomeGreater";
}
