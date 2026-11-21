import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type {
  BalanceRecord,
  CategorizedTransactionExample,
  CreateGoalInput,
  CreateTransactionInput,
  DeviceTokenRecord,
  GoalRecord,
  BudgetSettingsRecord,
  HoldingRecord,
  GoalStatus,
  TodaySnapshot,
  TransactionKind,
  TransactionFlow,
  TransactionRecord,
  UncategorizedTransactionGroup,
  UpdateGoalInput,
  UpdateTransactionInput
} from "./types.js";
import { computeToday, countedTransactions, kstDay, kstDayStartIso } from "./budget.js";

type GoalRow = {
  id: string;
  title: string;
  target_amount: number;
  due_date: string;
  status: GoalStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type TransactionRow = {
  id: string;
  external_id: string | null;
  date: string;
  title: string;
  amount: number;
  kind: "income" | "expense";
  flow: TransactionFlow | null;
  category: string | null;
  excluded: number | null;
  bank_api_json: string | null;
  created_at: string;
  updated_at: string;
};

type UncategorizedTransactionGroupRow = {
  title: string;
  kind: "income" | "expense";
  count: number;
  min_amount: number;
  max_amount: number;
  latest_date: string;
};

type BalanceRow = {
  current_balance: number;
  minimum_balance: number;
  updated_at: string;
};

type DeviceTokenRow = {
  id: string;
  token: string;
  environment: "sandbox" | "production";
  created_at: string;
  updated_at: string;
};

type NotificationStateRow = {
  key: string;
  value: string | null;
  updated_at: string;
};

export class ModaDatabase {
  private readonly db: DatabaseSync;

  constructor(databasePath: string, private readonly options: { ownerName?: string } = {}) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    this.db = new DatabaseSync(databasePath);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.migrate();
  }

  close(): void {
    this.db.close();
  }

  getBalance(): BalanceRecord {
    const row = this.db
      .prepare("SELECT current_balance, minimum_balance, updated_at FROM account_state WHERE id = 1")
      .get() as BalanceRow | undefined;

    if (!row) {
      const now = new Date().toISOString();
      this.db
        .prepare("INSERT INTO account_state (id, current_balance, minimum_balance, updated_at) VALUES (1, 0, 0, ?)")
        .run(now);
      return { currentBalance: 0, minimumBalance: 0, updatedAt: now };
    }

    return mapBalance(row);
  }

  updateBalance(input: { currentBalance?: number; minimumBalance?: number }): BalanceRecord {
    const current = this.getBalance();
    const next = {
      currentBalance: input.currentBalance ?? current.currentBalance,
      minimumBalance: input.minimumBalance ?? current.minimumBalance,
      updatedAt: new Date().toISOString()
    };

    this.db
      .prepare(
        `UPDATE account_state
         SET current_balance = ?, minimum_balance = ?, updated_at = ?
         WHERE id = 1`
      )
      .run(next.currentBalance, next.minimumBalance, next.updatedAt);

    return next;
  }

  getBudgetSettings(): BudgetSettingsRecord {
    const row = this.db
      .prepare("SELECT monthly_allowance, tracking_start_at, updated_at FROM living_expense_settings WHERE id = 1")
      .get() as { monthly_allowance: number; tracking_start_at: string | null; updated_at: string } | undefined;

    if (!row) {
      return { monthlyBudget: 0, trackingStartAt: null, updatedAt: new Date().toISOString() };
    }

    return { monthlyBudget: row.monthly_allowance, trackingStartAt: row.tracking_start_at, updatedAt: row.updated_at };
  }

  updateBudgetSettings(input: { monthlyBudget?: number; trackingStartAt?: string | null }): BudgetSettingsRecord {
    const current = this.getBudgetSettings();
    const next = {
      monthlyBudget: input.monthlyBudget ?? current.monthlyBudget,
      trackingStartAt: input.trackingStartAt === undefined ? current.trackingStartAt : input.trackingStartAt,
      updatedAt: new Date().toISOString()
    };
    this.db
      .prepare(
        `INSERT INTO living_expense_settings (id, monthly_allowance, cycle_start_day, tracking_start_at, updated_at)
         VALUES (1, ?, 1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           monthly_allowance = excluded.monthly_allowance,
           tracking_start_at = excluded.tracking_start_at,
           updated_at = excluded.updated_at`
      )
      .run(next.monthlyBudget, next.trackingStartAt, next.updatedAt);
    return next;
  }

  // 이전 데이터는 지우지 않고, 오늘 0시(KST) 이전 거래를 계산에서 무시한다.
  restartTracking(monthlyBudget: number, now: Date = new Date()): BudgetSettingsRecord {
    return this.updateBudgetSettings({ monthlyBudget, trackingStartAt: kstDayStartIso(kstDay(now)) });
  }

  listTransactionsWithCounting(filters: { from?: string; to?: string }) {
    const counted = countedTransactions(this.listTransactions({}), this.options.ownerName);
    return this.listTransactions(filters).map((transaction) => ({
      ...transaction,
      isCounted: counted.isCounted(transaction),
      autoReason: counted.autoReason(transaction)
    }));
  }

  listHoldings(): HoldingRecord[] {
    const rows = this.db
      .prepare("SELECT code, name, average_price, quantity, updated_at FROM holdings ORDER BY sort_order ASC, code ASC")
      .all() as { code: string; name: string; average_price: number; quantity: number; updated_at: string }[];
    return rows.map((row) => ({
      code: row.code,
      name: row.name,
      averagePrice: row.average_price,
      quantity: row.quantity,
      updatedAt: row.updated_at
    }));
  }

  replaceHoldings(input: { code: string; name: string; averagePrice: number; quantity: number }[]): HoldingRecord[] {
    const now = new Date().toISOString();
    this.db.exec("BEGIN");
    try {
      this.db.exec("DELETE FROM holdings");
      const insert = this.db.prepare(
        "INSERT INTO holdings (code, name, average_price, quantity, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
      );
      input.forEach((holding, index) => {
        insert.run(holding.code, holding.name, holding.averagePrice, holding.quantity, index, now);
      });
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    return this.listHoldings();
  }

  getToday(now: Date = new Date()): TodaySnapshot {
    const settings = this.getBudgetSettings();
    return computeToday({
      now,
      monthlyBudget: settings.monthlyBudget,
      trackingStartAt: settings.trackingStartAt,
      transactions: this.listTransactions({}),
      ownerName: this.options.ownerName
    });
  }

  listGoals(options: { includeArchived?: boolean } = {}): GoalRecord[] {
    const where = options.includeArchived ? "" : "WHERE status = 'active'";
    const rows = this.db
      .prepare(`SELECT * FROM goals ${where} ORDER BY due_date ASC, created_at ASC`)
      .all() as GoalRow[];
    return rows.map(mapGoal);
  }

  createGoal(input: CreateGoalInput & { id: string }): GoalRecord {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO goals (id, title, target_amount, due_date, status, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'active', NULL, ?, ?)`
      )
      .run(input.id, input.title, input.targetAmount, input.dueDate, now, now);

    return this.getGoal(input.id)!;
  }

  getGoal(id: string): GoalRecord | undefined {
    const row = this.db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as GoalRow | undefined;
    return row ? mapGoal(row) : undefined;
  }

  updateGoal(id: string, input: UpdateGoalInput): GoalRecord | undefined {
    const current = this.getGoal(id);
    if (!current) {
      return undefined;
    }

    const next = {
      title: input.title ?? current.title,
      targetAmount: input.targetAmount ?? current.targetAmount,
      dueDate: input.dueDate ?? current.dueDate,
      updatedAt: new Date().toISOString()
    };

    this.db
      .prepare(
        `UPDATE goals
         SET title = ?, target_amount = ?, due_date = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(next.title, next.targetAmount, next.dueDate, next.updatedAt, id);

    return this.getGoal(id);
  }

  resolveGoal(id: string, status: Exclude<GoalStatus, "active">): GoalRecord | undefined {
    const current = this.getGoal(id);
    if (!current) {
      return undefined;
    }

    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE goals SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?")
      .run(status, now, now, id);

    return this.getGoal(id);
  }

  deleteGoal(id: string): boolean {
    const now = new Date().toISOString();
    const result = this.db
      .prepare("UPDATE goals SET status = 'released', completed_at = ?, updated_at = ? WHERE id = ? AND status = 'active'")
      .run(now, now, id);
    return result.changes > 0;
  }

  listTransactions(filters: { from?: string; to?: string }): TransactionRecord[] {
    const conditions: string[] = [];
    const values: string[] = [];

    if (filters.from) {
      conditions.push("date >= ?");
      values.push(filters.from);
    }

    if (filters.to) {
      conditions.push("date <= ?");
      values.push(filters.to);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT * FROM transactions ${where} ORDER BY date DESC, created_at DESC`)
      .all(...values) as TransactionRow[];

    return rows.map(mapTransaction);
  }

  listUncategorizedTransactionGroups(limit: number): UncategorizedTransactionGroup[] {
    return this.listTransactionGroups("flow IS NULL", [], limit);
  }

  listDailyFoodTransactionGroups(limit: number): UncategorizedTransactionGroup[] {
    return this.listTransactionGroups("flow = 'daily' AND category = '식사'", [], limit);
  }

  private listTransactionGroups(whereClause: string, values: Array<string | number | null>, limit: number): UncategorizedTransactionGroup[] {
    const rows = this.db
      .prepare(
        `SELECT title,
                kind,
                COUNT(*) AS count,
                MIN(amount) AS min_amount,
                MAX(amount) AS max_amount,
                MAX(date) AS latest_date
         FROM transactions
         WHERE ${whereClause}
         GROUP BY title, kind
         ORDER BY latest_date DESC
         LIMIT ?`
      )
      .all(...values, limit) as UncategorizedTransactionGroupRow[];

    return rows.map((row) => ({
      key: transactionCategoryKey(row.kind, row.title),
      title: row.title,
      kind: row.kind,
      count: row.count,
      minAmount: row.min_amount,
      maxAmount: row.max_amount,
      latestDate: row.latest_date
    }));
  }

  listCategorizedTransactionExamples(limit: number): CategorizedTransactionExample[] {
    const rows = this.db
      .prepare(
        `SELECT title,
                kind,
                flow,
                category,
                COUNT(*) AS count,
                MIN(amount) AS min_amount,
                MAX(amount) AS max_amount,
                MAX(date) AS latest_date
         FROM transactions
         WHERE flow IS NOT NULL
         GROUP BY title, kind, flow, category
         ORDER BY count DESC, latest_date DESC
         LIMIT ?`
      )
      .all(limit) as Array<UncategorizedTransactionGroupRow & { flow: TransactionFlow; category: string | null }>;

    return rows.map((row) => ({
      key: transactionCategoryKey(row.kind, row.title),
      title: row.title,
      kind: row.kind,
      flow: row.flow,
      category: row.category ?? flowTitle(row.flow),
      count: row.count,
      minAmount: row.min_amount,
      maxAmount: row.max_amount,
      latestDate: row.latest_date
    }));
  }

  applyTransactionClassifications(input: { key: string; flow: TransactionFlow; category: string | null }[]): { updatedTransactions: number } {
    return this.applyClassifications(input, "flow IS NULL");
  }

  replaceDailyFoodClassifications(input: { key: string; flow: TransactionFlow; category: string | null }[]): { updatedTransactions: number } {
    return this.applyClassifications(input, "flow = 'daily' AND category = '식사'", true);
  }

  private applyClassifications(
    input: { key: string; flow: TransactionFlow; category: string | null }[],
    whereClause: string,
    foodOnly = false
  ): { updatedTransactions: number } {
    const now = new Date().toISOString();
    const update = this.db.prepare(
      `UPDATE transactions
       SET flow = ?, category = ?, updated_at = ?
       WHERE ${whereClause} AND kind = ? AND title = ?`
    );
    let updatedTransactions = 0;

    for (const item of input) {
      const parsed = parseTransactionCategoryKey(item.key);
      if (!parsed) {
        continue;
      }

      if (!isValidClassification(parsed.kind, item.flow, item.category)) {
        continue;
      }
      if (foodOnly && (item.flow !== "daily" || !dailyFoodCategories.has(normalizedCategory(item.category)))) {
        continue;
      }

      updatedTransactions += Number(update.run(item.flow, item.category, now, parsed.kind, parsed.title).changes);
    }

    return { updatedTransactions };
  }

  createTransaction(input: CreateTransactionInput): TransactionRecord {
    return this.upsertTransaction(input).transaction;
  }

  upsertTransaction(input: CreateTransactionInput): { transaction: TransactionRecord; inserted: boolean } {
    assertClassification(input.kind, input.flow ?? null, input.category ?? null);
    const existing = input.externalId
      ? this.db.prepare("SELECT id FROM transactions WHERE external_id = ?").get(input.externalId) as { id: string } | undefined
      : undefined;
    const now = new Date().toISOString();
    const id = input.id ?? randomUUID();
    this.db
      .prepare(
        `INSERT INTO transactions (id, external_id, date, title, amount, kind, flow, category, excluded, bank_api_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(external_id) DO UPDATE SET
           date = excluded.date,
           title = excluded.title,
           amount = excluded.amount,
           kind = excluded.kind,
           flow = COALESCE(transactions.flow, excluded.flow),
           category = COALESCE(transactions.category, excluded.category),
           bank_api_json = COALESCE(excluded.bank_api_json, transactions.bank_api_json),
           updated_at = excluded.updated_at`
      )
      .run(
        id,
        input.externalId ?? null,
        input.date,
        input.title,
        input.amount,
        input.kind,
        input.flow ?? null,
        input.category ?? null,
        excludedValue(input.excluded),
        stringifyBankApi(input.bankApi),
        now,
        now
      );

    const key = input.externalId
      ? this.db.prepare("SELECT id FROM transactions WHERE external_id = ?").get(input.externalId) as { id: string }
      : { id };

    return {
      transaction: this.getTransaction(key.id)!,
      inserted: existing === undefined
    };
  }

  getTransaction(id: string): TransactionRecord | undefined {
    const row = this.db.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as TransactionRow | undefined;
    return row ? mapTransaction(row) : undefined;
  }

  updateTransaction(id: string, input: UpdateTransactionInput): TransactionRecord | undefined {
    const current = this.getTransaction(id);
    if (!current) {
      return undefined;
    }

    const next = {
      externalId: input.externalId ?? current.externalId,
      date: input.date ?? current.date,
      title: input.title ?? current.title,
      amount: input.amount ?? current.amount,
      kind: input.kind ?? current.kind,
      flow: input.flow === undefined ? current.flow : input.flow,
      category: input.category === undefined ? current.category : input.category,
      excluded: input.excluded === undefined ? current.excluded : input.excluded,
      bankApi: input.bankApi === undefined ? current.bankApi : input.bankApi,
      updatedAt: new Date().toISOString()
    };
    assertClassification(next.kind, next.flow, next.category);

    this.db
      .prepare(
        `UPDATE transactions
         SET external_id = ?, date = ?, title = ?, amount = ?, kind = ?, flow = ?, category = ?, excluded = ?, bank_api_json = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        next.externalId,
        next.date,
        next.title,
        next.amount,
        next.kind,
        next.flow,
        next.category,
        excludedValue(next.excluded),
        stringifyBankApi(next.bankApi),
        next.updatedAt,
        id
      );

    return this.getTransaction(id);
  }

  deleteTransaction(id: string): boolean {
    const result = this.db.prepare("DELETE FROM transactions WHERE id = ?").run(id);
    return result.changes > 0;
  }

  upsertDeviceToken(input: { id: string; token: string; environment: "sandbox" | "production" }): DeviceTokenRecord {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO apns_device_tokens (id, token, environment, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(token, environment) DO UPDATE SET updated_at = excluded.updated_at`
      )
      .run(input.id, input.token, input.environment, now, now);

    const row = this.db
      .prepare("SELECT * FROM apns_device_tokens WHERE token = ? AND environment = ?")
      .get(input.token, input.environment) as DeviceTokenRow;

    return mapDeviceToken(row);
  }

  listDeviceTokens(): DeviceTokenRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM apns_device_tokens ORDER BY updated_at DESC")
      .all() as DeviceTokenRow[];
    return rows.map(mapDeviceToken);
  }

  getNotificationState(key: string): string | undefined {
    const row = this.db
      .prepare("SELECT key, value, updated_at FROM notification_state WHERE key = ?")
      .get(key) as NotificationStateRow | undefined;

    return row?.value ?? undefined;
  }

  setNotificationState(key: string, value: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notification_state (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      )
      .run(key, value, now);
  }

  getSyncCursor(source: string): string | undefined {
    const row = this.db
      .prepare("SELECT cursor FROM sync_cursors WHERE source = ?")
      .get(source) as { cursor: string | null } | undefined;
    return row?.cursor ?? undefined;
  }

  setSyncCursor(source: string, cursor: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO sync_cursors (source, cursor, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(source) DO UPDATE SET cursor = excluded.cursor, updated_at = excluded.updated_at`
      )
      .run(source, cursor, now);
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS account_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        current_balance INTEGER NOT NULL DEFAULT 0 CHECK (current_balance >= 0),
        minimum_balance INTEGER NOT NULL DEFAULT 0 CHECK (minimum_balance >= 0),
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS daily_budget_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        adjustment INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS living_expense_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        monthly_allowance INTEGER NOT NULL DEFAULT 700000 CHECK (monthly_allowance >= 0),
        cycle_start_day INTEGER NOT NULL DEFAULT 1 CHECK (cycle_start_day >= 1 AND cycle_start_day <= 28),
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS monthly_results (
        month TEXT PRIMARY KEY,
        allowance_amount INTEGER NOT NULL CHECK (allowance_amount >= 0),
        spent_amount INTEGER NOT NULL CHECK (spent_amount >= 0),
        saved_amount INTEGER NOT NULL CHECK (saved_amount >= 0),
        overspent_amount INTEGER NOT NULL CHECK (overspent_amount >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS goals (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        target_amount INTEGER NOT NULL CHECK (target_amount >= 0),
        due_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'released')),
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        external_id TEXT UNIQUE,
        date TEXT NOT NULL,
        title TEXT NOT NULL,
        amount INTEGER NOT NULL CHECK (amount >= 0),
        kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
        flow TEXT,
        category TEXT,
        bank_api_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);

      CREATE TABLE IF NOT EXISTS apns_device_tokens (
        id TEXT PRIMARY KEY,
        token TEXT NOT NULL,
        environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(token, environment)
      );

      CREATE TABLE IF NOT EXISTS sync_cursors (
        source TEXT PRIMARY KEY,
        cursor TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS holdings (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        average_price REAL NOT NULL CHECK (average_price >= 0),
        quantity INTEGER NOT NULL CHECK (quantity >= 0),
        sort_order INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notification_state (
        key TEXT PRIMARY KEY,
        value TEXT,
        updated_at TEXT NOT NULL
      );
    `);

    this.addColumnIfMissing("goals", "status", "TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'released'))");
    this.addColumnIfMissing("goals", "completed_at", "TEXT");
    this.addColumnIfMissing("transactions", "category", "TEXT");
    this.addColumnIfMissing("transactions", "flow", "TEXT");
    this.addColumnIfMissing("transactions", "bank_api_json", "TEXT");
    this.addColumnIfMissing("transactions", "excluded", "INTEGER");
    this.addColumnIfMissing("living_expense_settings", "tracking_start_at", "TEXT");
    this.migrateLegacyTransactionCategories();
  }

  private migrateLegacyTransactionCategories(): void {
    const mappings: Array<{ categories: string[]; flow: TransactionFlow; category: string | null }> = [
      { categories: ["식비"], flow: "daily", category: "식사" },
      { categories: ["카페"], flow: "daily", category: "카페" },
      { categories: ["편의점"], flow: "daily", category: "편의점" },
      { categories: ["교통"], flow: "daily", category: "교통" },
      { categories: ["운동"], flow: "daily", category: "운동" },
      { categories: ["문화", "구독"], flow: "daily", category: "여가" },
      { categories: ["쇼핑"], flow: "variable", category: "쇼핑" },
      { categories: ["의료"], flow: "variable", category: "건강" },
      { categories: ["공과금"], flow: "variable", category: "공과금" },
      { categories: ["주거", "교육", "금융", "기타", "정산", "미용"], flow: "variable", category: "기타 변수" },
      { categories: ["이체"], flow: "transfer", category: null }
    ];
    const now = new Date().toISOString();
    const update = this.db.prepare("UPDATE transactions SET flow = ?, category = ?, updated_at = ? WHERE flow IS NULL AND category = ?");
    for (const mapping of mappings) {
      for (const category of mapping.categories) {
        update.run(mapping.flow, mapping.category, now, category);
      }
    }
    this.db.prepare("UPDATE transactions SET flow = 'livingExpense', category = NULL, updated_at = ? WHERE flow IS NULL AND kind = 'income' AND category = '생활비'").run(now);
    this.db.prepare("UPDATE transactions SET category = '쇼핑', updated_at = ? WHERE flow = 'variable' AND category = '개인구매'").run(now);
  }

  private addColumnIfMissing(table: string, column: string, definition: string): void {
    const rows = this.db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!rows.some((row) => row.name === column)) {
      this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
    }
  }
}

function mapBalance(row: BalanceRow): BalanceRecord {
  return {
    currentBalance: row.current_balance,
    minimumBalance: row.minimum_balance,
    updatedAt: row.updated_at
  };
}

function mapGoal(row: GoalRow): GoalRecord {
  return {
    id: row.id,
    title: row.title,
    targetAmount: row.target_amount,
    dueDate: row.due_date,
    status: row.status,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTransaction(row: TransactionRow): TransactionRecord {
  return {
    id: row.id,
    externalId: row.external_id,
    date: row.date,
    title: row.title,
    amount: row.amount,
    kind: row.kind,
    flow: row.flow,
    category: row.category,
    excluded: row.excluded === null ? null : row.excluded === 1,
    bankApi: parseBankApi(row.bank_api_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function transactionCategoryKey(kind: "income" | "expense", title: string): string {
  return `${kind}:${Buffer.from(title, "utf8").toString("base64url")}`;
}

function parseTransactionCategoryKey(key: string): { kind: "income" | "expense"; title: string } | undefined {
  const separator = key.indexOf(":");
  if (separator < 0) {
    return undefined;
  }

  const kind = key.slice(0, separator);
  if (kind !== "income" && kind !== "expense") {
    return undefined;
  }

  try {
    return {
      kind,
      title: Buffer.from(key.slice(separator + 1), "base64url").toString("utf8")
    };
  } catch {
    return undefined;
  }
}

function stringifyBankApi(value: Record<string, unknown> | null | undefined): string | null {
  if (!value) {
    return null;
  }

  return JSON.stringify(value);
}

function parseBankApi(value: string | null): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function normalizedCategory(category: string | null | undefined): string {
  const trimmed = category?.trim() ?? "";
  if (trimmed.length === 0 || trimmed === "정산" || trimmed === "미용") {
    return "기타";
  }

  return trimmed;
}

function isValidClassification(kind: TransactionKind, flow: TransactionFlow | null, category: string | null): boolean {
  if (flow === null) {
    return category === null;
  }
  if (flow === "livingExpense") {
    return kind === "income" && category === null;
  }
  if (flow === "transfer" || flow === "other") {
    return category === null;
  }
  return (flow === "daily" && dailyCategories.has(normalizedCategory(category))) ||
    (flow === "variable" && variableCategories.has(normalizedCategory(category)));
}

function assertClassification(kind: TransactionKind, flow: TransactionFlow | null, category: string | null): void {
  if (!isValidClassification(kind, flow, category)) {
    throw new Error("거래 흐름과 세부 카테고리 조합이 올바르지 않습니다.");
  }
}

const dailyCategories = new Set(["식사", "카페", "장보기", "편의점", "교통", "운동", "여가", "생활소비"]);
const dailyFoodCategories = new Set(["식사", "카페", "편의점"]);
const variableCategories = new Set(["경조사", "건강", "여행", "선물", "쇼핑", "공과금", "기타 변수"]);

function flowTitle(flow: TransactionFlow): string {
  switch (flow) {
  case "daily": return "일상 생활비";
  case "variable": return "변수 지출";
  case "livingExpense": return "생활비";
  case "transfer": return "이체";
  case "other": return "기타 입출금";
  }
}

function excludedValue(value: boolean | null | undefined): number | null {
  if (value === undefined || value === null) {
    return null;
  }
  return value ? 1 : 0;
}

function mapDeviceToken(row: DeviceTokenRow): DeviceTokenRecord {
  return {
    id: row.id,
    token: row.token,
    environment: row.environment,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
