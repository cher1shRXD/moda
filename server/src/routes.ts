import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { CodexCategorizationService } from "./codexCategorization.js";
import type { ModaDatabase } from "./database.js";
import type { PortfolioService } from "./portfolio.js";
import {
  asObject,
  assertUuid,
  parseCreateGoal,
  parseCreateTransaction,
  parseInteger,
  parseIsoDate,
  parseOptionalIsoDate,
  parseSignedInteger,
  parseString,
  parseUpdateGoal,
  parseUpdateTransaction
} from "./validation.js";

type RouteDeps = {
  database: ModaDatabase;
  categorization?: CodexCategorizationService;
  portfolio?: PortfolioService;
};

type IdParams = {
  id: string;
};

export function registerRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const { database, categorization, portfolio } = deps;

  app.get("/health", async () => ({
    ok: true
  }));

  app.get("/snapshot", async (request) => {
    const query = request.query as { from?: string; to?: string };

    return {
      balance: database.getBalance(),
      settings: database.getBudgetSettings(),
      today: database.getToday(),
      transactions: database.listTransactionsWithCounting({
        from: query.from ? parseIsoDate(query.from, "from") : undefined,
        to: query.to ? parseIsoDate(query.to, "to") : undefined
      })
    };
  });

  app.get("/balance", async () => database.getBalance());

  app.put("/balance", async (request) => {
    const body = asObject(request.body);
    const balance = database.updateBalance({
      currentBalance: body.currentBalance === undefined
        ? undefined
        : parseInteger(body.currentBalance, "currentBalance"),
      minimumBalance: body.minimumBalance === undefined
        ? undefined
        : parseInteger(body.minimumBalance, "minimumBalance")
    });
    return balance;
  });

  app.put("/balance/current", async (request) => {
    const body = asObject(request.body);
    const balance = database.updateBalance({
      currentBalance: parseInteger(body.currentBalance, "currentBalance")
    });
    return balance;
  });

  app.put("/balance/minimum", async (request) => {
    const body = asObject(request.body);
    const balance = database.updateBalance({
      minimumBalance: parseInteger(body.minimumBalance, "minimumBalance")
    });
    return balance;
  });

  app.get("/today", async () => database.getToday());

  app.get("/settings", async () => database.getBudgetSettings());

  app.get("/portfolio", async (_request, reply) => {
    if (!portfolio) {
      return reply.code(503).send({ error: "Service Unavailable", message: "Portfolio is not configured." });
    }
    return portfolio.getPortfolio();
  });

  // 보유 종목 목록을 통째로 바꾼다. [{ code, name, averagePrice, quantity }]
  app.put("/portfolio/holdings", async (request) => {
    const body = asObject(request.body);
    if (!Array.isArray(body.holdings)) {
      throw new Error("holdings must be an array.");
    }
    return database.replaceHoldings(body.holdings.map((value, index) => {
      const holding = asObject(value);
      const code = parseString(holding.code, `holdings[${index}].code`);
      if (!/^[0-9A-Z]{6}$/.test(code)) {
        throw new Error(`holdings[${index}].code must be a 6-character KRX code.`);
      }
      const averagePrice = Number(holding.averagePrice);
      if (!Number.isFinite(averagePrice) || averagePrice < 0) {
        throw new Error(`holdings[${index}].averagePrice must be a non-negative number.`);
      }
      return {
        code,
        name: parseString(holding.name, `holdings[${index}].name`),
        averagePrice,
        quantity: parseInteger(holding.quantity, `holdings[${index}].quantity`)
      };
    }));
  });

  app.put("/settings", async (request) => {
    const body = asObject(request.body);
    database.updateBudgetSettings({
      monthlyBudget: parseInteger(body.monthlyBudget, "monthlyBudget")
    });
    return database.getToday();
  });

  // 이전 기록을 무시하고 오늘부터 새로 계산한다. 데이터는 지우지 않는다.
  app.post("/settings/restart", async (request) => {
    const body = asObject(request.body);
    database.restartTracking(parseInteger(body.monthlyBudget, "monthlyBudget"));
    return database.getToday();
  });

  app.get("/goals", async (request) => {
    const query = request.query as { includeArchived?: string };
    return database.listGoals({
      includeArchived: query.includeArchived === "true"
    });
  });

  app.post("/goals", async (request, reply) => {
    const input = parseCreateGoal(request.body);
    const goal = database.createGoal({
      ...input,
      id: randomUUID()
    });

    return reply.code(201).send(goal);
  });

  app.get<{ Params: IdParams }>("/goals/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const goal = database.getGoal(id);
    if (!goal) {
      return reply.code(404).send({ error: "Not Found", message: "Goal not found." });
    }

    return goal;
  });

  app.patch<{ Params: IdParams }>("/goals/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const goal = database.updateGoal(id, parseUpdateGoal(request.body));
    if (!goal) {
      return reply.code(404).send({ error: "Not Found", message: "Goal not found." });
    }

    return goal;
  });

  app.post<{ Params: IdParams }>("/goals/:id/use", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const goal = database.resolveGoal(id, "used");
    if (!goal) {
      return reply.code(404).send({ error: "Not Found", message: "Goal not found." });
    }

    return goal;
  });

  app.post<{ Params: IdParams }>("/goals/:id/release", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const goal = database.resolveGoal(id, "released");
    if (!goal) {
      return reply.code(404).send({ error: "Not Found", message: "Goal not found." });
    }

    return goal;
  });

  app.delete<{ Params: IdParams }>("/goals/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const deleted = database.deleteGoal(id);
    if (!deleted) {
      return reply.code(404).send({ error: "Not Found", message: "Goal not found." });
    }

    return reply.code(204).send();
  });

  app.get("/transactions", async (request) => {
    const query = request.query as { from?: string; to?: string };
    return database.listTransactions({
      from: parseOptionalIsoDate(query.from, "from"),
      to: parseOptionalIsoDate(query.to, "to")
    });
  });

  app.get("/transactions/day/:date", async (request) => {
    const params = request.params as { date: string };
    const start = parseIsoDate(`${params.date}T00:00:00.000Z`, "date");
    const end = parseIsoDate(`${params.date}T23:59:59.999Z`, "date");
    return database.listTransactions({ from: start, to: end });
  });

  app.post("/transactions", async (request, reply) => {
    const transaction = database.createTransaction(parseCreateTransaction(request.body));
    return reply.code(201).send(transaction);
  });

  app.post("/transactions/categorize", async (request, reply) => {
    if (!categorization) {
      return reply.code(503).send({
        error: "Service Unavailable",
        message: "Codex categorization is not configured."
      });
    }

    return categorization.runOnce();
  });

  app.post("/transactions/refine-daily-food", async (request, reply) => {
    if (!categorization) {
      return reply.code(503).send({
        error: "Service Unavailable",
        message: "Codex categorization is not configured."
      });
    }

    return categorization.refineDailyFoodOnce();
  });

  app.get<{ Params: IdParams }>("/transactions/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const transaction = database.getTransaction(id);
    if (!transaction) {
      return reply.code(404).send({ error: "Not Found", message: "Transaction not found." });
    }

    return transaction;
  });

  app.patch<{ Params: IdParams }>("/transactions/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const transaction = database.updateTransaction(id, parseUpdateTransaction(request.body));
    if (!transaction) {
      return reply.code(404).send({ error: "Not Found", message: "Transaction not found." });
    }

    return database.listTransactionsWithCounting({ from: transaction.date, to: transaction.date })
      .find((item) => item.id === transaction.id) ?? transaction;
  });

  app.delete<{ Params: IdParams }>("/transactions/:id", async (request, reply) => {
    const id = assertUuid(request.params.id);
    const deleted = database.deleteTransaction(id);
    if (!deleted) {
      return reply.code(404).send({ error: "Not Found", message: "Transaction not found." });
    }

    return reply.code(204).send();
  });

  app.post("/apns/device-tokens", async (request, reply) => {
    const body = asObject(request.body);
    const token = parseString(body.token, "token").replace(/\s/g, "");
    const environment = body.environment === "production" ? "production" : "sandbox";

    const record = database.upsertDeviceToken({
      id: randomUUID(),
      token,
      environment
    });

    return reply.code(201).send(record);
  });

  app.get("/apns/device-tokens", async () => database.listDeviceTokens());
}
