import type { ApnsClient } from "./apns.js";
import type { ModaDatabase } from "./database.js";
import type { TodaySnapshot, TransactionRecord } from "./types.js";

type NotificationCheckResult = {
  changed: boolean;
  previousAvailableAmount?: number;
  current: TodaySnapshot;
  sent: number;
  skipped: number;
  failures: Array<{ token: string; reason?: string; status?: number }>;
};

export type TestNotificationKind = "budgetChanged" | "daily";
export type TestBudgetChangedScenario = "expenseOnly" | "incomeOnly" | "expenseGreater" | "incomeGreater";

type NotificationSendSummary = {
  sent: number;
  skipped: number;
  failures: Array<{ token: string; reason?: string; status?: number }>;
};

type NotificationPayload = {
  title: string;
  body: string;
  data?: Record<string, string | number | boolean | null>;
};

const LAST_AVAILABLE_AMOUNT_KEY = "budget:last_available_amount";
const LAST_POLL_AT_KEY = "budget:last_poll_at";
const LAST_NOTIFICATION_DATE_KEY = "budget:last_notification_date";
const DAILY_SUMMARY_SENT_DATE_KEY = "budget:daily_summary_sent_date";

export class BudgetNotificationService {
  constructor(
    private readonly database: ModaDatabase,
    private readonly apnsClient: ApnsClient
  ) {}

  async checkAndNotify(newTransactions?: TransactionRecord[]): Promise<NotificationCheckResult> {
    const polledAt = new Date().toISOString();
    const current = this.snapshot();
    const previousText = this.database.getNotificationState(LAST_AVAILABLE_AMOUNT_KEY);
    const previousAvailableAmount = previousText === undefined ? undefined : Number(previousText);
    const previousPollAt = this.database.getNotificationState(LAST_POLL_AT_KEY);
    const today = kstDateKey(new Date());
    const previousDate = this.database.getNotificationState(LAST_NOTIFICATION_DATE_KEY);

    if (previousDate !== today) {
      this.savePollState(current.availableAmount, polledAt, today);
      return {
        changed: false,
        previousAvailableAmount,
        current,
        sent: 0,
        skipped: 0,
        failures: []
      };
    }

    const recentTransactions = newTransactions ?? this.transactionsSince(previousPollAt, polledAt);

    if (recentTransactions.length === 0) {
      this.savePollState(current.availableAmount, polledAt, today);
      return {
        changed: false,
        previousAvailableAmount,
        current,
        sent: 0,
        skipped: 0,
        failures: []
      };
    }

    const recentFlow = flowFromTransactions(recentTransactions, previousPollAt, polledAt);
    const budgetChanged = previousAvailableAmount !== undefined && previousAvailableAmount !== current.availableAmount;
    const payload = {
      title: recentFlowTitle(recentFlow.minutes, recentFlow.spentAmount, recentFlow.incomeAmount),
      body: budgetChanged ? `이 흐름을 유지하려면 오늘 ${won(current.availableAmount)} 사용할 수 있어요.` : "",
      data: {
        kind: "budget_changed",
        minutes: recentFlow.minutes,
        netSpentAmount: recentFlow.spentAmount - recentFlow.incomeAmount,
        spentAmount: recentFlow.spentAmount,
        incomeAmount: recentFlow.incomeAmount,
        availableAmount: current.availableAmount,
        overspentAmount: current.overspentAmount,
        dailyAmount: current.dailyAmount,
        totalSpentAmount: current.spentAmount,
        usagePercent: current.usagePercent
      }
    };

    const results = await Promise.all(
      this.database.listDeviceTokens().map((token) => this.apnsClient.send(token, payload))
    );
    this.savePollState(current.availableAmount, polledAt, today);

    return {
      changed: true,
      previousAvailableAmount,
      current,
      sent: results.filter((result) => result.sent).length,
      skipped: results.filter((result) => !result.sent && result.reason === "APNs is not configured.").length,
      failures: results
        .filter((result) => !result.sent && result.reason !== "APNs is not configured.")
        .map((result) => ({
          token: result.token,
          reason: result.reason,
          status: result.status
        }))
    };
  }

  async sendDailySummary(): Promise<NotificationCheckResult & { alreadySent: boolean; date: string }> {
    const date = kstDateKey(new Date());
    const lastSentDate = this.database.getNotificationState(DAILY_SUMMARY_SENT_DATE_KEY);
    const current = this.snapshot();

    if (lastSentDate === date || !current.isConfigured) {
      return {
        alreadySent: true,
        date,
        changed: false,
        current,
        sent: 0,
        skipped: 0,
        failures: []
      };
    }

    const payload = {
      title: dailySummaryTitle(current),
      body: dailySummaryBody(current),
      data: {
        kind: "daily_budget_summary",
        date,
        availableAmount: current.availableAmount,
        overspentAmount: current.overspentAmount,
        dailyAmount: current.dailyAmount,
        spentAmount: current.spentAmount,
        usagePercent: current.usagePercent,
        remainingDays: current.remainingDays,
        remainingBudget: current.remainingBudget
      }
    };

    const results = await Promise.all(
      this.database.listDeviceTokens().map((token) => this.apnsClient.send(token, payload))
    );

    this.database.setNotificationState(DAILY_SUMMARY_SENT_DATE_KEY, date);
    this.saveBudgetState(current.availableAmount, date);

    return {
      alreadySent: false,
      date,
      changed: true,
      current,
      sent: results.filter((result) => result.sent).length,
      skipped: results.filter((result) => !result.sent && result.reason === "APNs is not configured.").length,
      failures: results
        .filter((result) => !result.sent && result.reason !== "APNs is not configured.")
        .map((result) => ({
          token: result.token,
          reason: result.reason,
          status: result.status
        }))
    };
  }

  async sendTestNotification(kind: TestNotificationKind, scenario?: TestBudgetChangedScenario): Promise<NotificationSendSummary & {
    kind: TestNotificationKind;
    current: TodaySnapshot;
    tokenCount: number;
  }> {
    const current = this.snapshot();
    const tokenCount = this.database.listDeviceTokens().length;
    const polledAt = new Date().toISOString();
    const previousPollAt = this.database.getNotificationState(LAST_POLL_AT_KEY);
    const recentFlow = scenario === undefined
      ? this.recentFlow(previousPollAt, polledAt)
      : testRecentFlow(scenario);
    const payload: NotificationPayload = kind === "budgetChanged"
      ? {
          title: recentFlowTitle(recentFlow.minutes, recentFlow.spentAmount, recentFlow.incomeAmount),
          body: `이 흐름을 유지하려면 오늘 ${won(current.availableAmount)} 사용할 수 있어요.`,
          data: {
            kind: "budget_changed_test",
            minutes: recentFlow.minutes,
            netSpentAmount: recentFlow.spentAmount - recentFlow.incomeAmount,
            spentAmount: recentFlow.spentAmount,
            incomeAmount: recentFlow.incomeAmount,
            availableAmount: current.availableAmount,
            overspentAmount: current.overspentAmount,
            dailyAmount: current.dailyAmount,
            totalSpentAmount: current.spentAmount,
            usagePercent: current.usagePercent
          }
        }
      : {
          title: dailySummaryTitle(current),
          body: dailySummaryBody(current),
          data: {
            kind: "daily_budget_summary_test",
            date: kstDateKey(new Date()),
            availableAmount: current.availableAmount,
            overspentAmount: current.overspentAmount,
            dailyAmount: current.dailyAmount,
            spentAmount: current.spentAmount,
            usagePercent: current.usagePercent,
            remainingDays: current.remainingDays,
            remainingBudget: current.remainingBudget
          }
        };

    const summary = await this.sendToAll(payload);

    return {
      kind,
      current,
      tokenCount,
      ...summary
    };
  }

  private snapshot(): TodaySnapshot {
    return this.database.getToday();
  }

  private recentFlow(
    previousPollAt: string | undefined,
    polledAt: string
  ): { minutes: number; spentAmount: number; incomeAmount: number } {
    return flowFromTransactions(this.transactionsSince(previousPollAt, polledAt), previousPollAt, polledAt);
  }

  private transactionsSince(previousPollAt: string | undefined, polledAt: string): TransactionRecord[] {
    const polledTime = Date.parse(polledAt);
    const previousTime = previousPollAt ? Date.parse(previousPollAt) : polledTime;
    const validPreviousTime = Number.isFinite(previousTime) ? previousTime : polledTime;
    const validPolledTime = Number.isFinite(polledTime) ? polledTime : validPreviousTime;

    return this.database.listTransactions({}).filter((transaction) => {
      const createdAt = Date.parse(transaction.createdAt);
      return Number.isFinite(createdAt) && createdAt > validPreviousTime && createdAt <= validPolledTime;
    });
  }

  private savePollState(availableAmount: number, polledAt: string, date: string): void {
    this.database.setNotificationState(LAST_AVAILABLE_AMOUNT_KEY, String(availableAmount));
    this.database.setNotificationState(LAST_POLL_AT_KEY, polledAt);
    this.database.setNotificationState(LAST_NOTIFICATION_DATE_KEY, date);
  }

  private saveBudgetState(availableAmount: number, date: string): void {
    this.database.setNotificationState(LAST_AVAILABLE_AMOUNT_KEY, String(availableAmount));
    this.database.setNotificationState(LAST_NOTIFICATION_DATE_KEY, date);
  }

  private async sendToAll(payload: NotificationPayload): Promise<NotificationSendSummary> {
    const results = await Promise.all(
      this.database.listDeviceTokens().map((token) => this.apnsClient.send(token, payload))
    );

    return {
      sent: results.filter((result) => result.sent).length,
      skipped: results.filter((result) => !result.sent && result.reason === "APNs is not configured.").length,
      failures: results
        .filter((result) => !result.sent && result.reason !== "APNs is not configured.")
        .map((result) => ({
          token: result.token,
          reason: result.reason,
          status: result.status
        }))
    };
  }
}

export function kstDateKey(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const year = kst.getUTCFullYear();
  const month = `${kst.getUTCMonth() + 1}`.padStart(2, "0");
  const day = `${kst.getUTCDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function dailySummaryTitle(current: TodaySnapshot): string {
  return `오늘은 ${won(current.dailyAmount)}까지 써도 괜찮아요`;
}

function dailySummaryBody(current: TodaySnapshot): string {
  const remaining = current.remainingBudget >= 0
    ? `이번 달 생활비가 ${won(current.remainingBudget)} 남았어요.`
    : `이번 달 생활비를 ${won(-current.remainingBudget)} 넘겼어요.`;
  return `${current.changeSummary} ${remaining}`;
}

function won(amount: number): string {
  return `${Math.max(Math.round(amount), 0).toLocaleString("ko-KR")}원`;
}

function recentFlowTitle(minutes: number, spentAmount: number, incomeAmount: number): string {
  if (spentAmount > 0 && incomeAmount > 0) {
    if (spentAmount > incomeAmount) {
      return `지난 ${minutes}분간 ${won(spentAmount)} 사용했고 ${won(incomeAmount)} 입금되어 총 ${won(spentAmount - incomeAmount)} 사용됐어요.`;
    }

    if (incomeAmount > spentAmount) {
      return `지난 ${minutes}분간 ${won(spentAmount)} 사용했고 ${won(incomeAmount)} 입금되어 입금된 금액 중 ${won(incomeAmount - spentAmount)} 남았어요.`;
    }

    return `지난 ${minutes}분간 ${won(spentAmount)} 사용했고 ${won(incomeAmount)} 입금되어 서로 상쇄됐어요.`;
  }

  if (spentAmount > 0) {
    return `지난 ${minutes}분간 ${won(spentAmount)} 사용했어요.`;
  }

  if (incomeAmount > 0) {
    return `지난 ${minutes}분간 ${won(incomeAmount)} 입금됐어요.`;
  }

  return `지난 ${minutes}분간 사용한 돈은 없어요.`;
}

function flowFromTransactions(
  transactions: TransactionRecord[],
  previousPollAt: string | undefined,
  polledAt: string
): { minutes: number; spentAmount: number; incomeAmount: number } {
  const polledTime = Date.parse(polledAt);
  const previousTime = previousPollAt ? Date.parse(previousPollAt) : polledTime;
  const validPreviousTime = Number.isFinite(previousTime) ? previousTime : polledTime;
  const validPolledTime = Number.isFinite(polledTime) ? polledTime : validPreviousTime;
  const minutes = Math.max(1, Math.ceil((validPolledTime - validPreviousTime) / 60_000));
  const spentAmount = transactions
    .filter((transaction) => transaction.kind === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const incomeAmount = transactions
    .filter((transaction) => transaction.kind === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  return { minutes, spentAmount, incomeAmount };
}

function testRecentFlow(scenario: TestBudgetChangedScenario): { minutes: number; spentAmount: number; incomeAmount: number } {
  switch (scenario) {
  case "expenseOnly":
    return { minutes: 5, spentAmount: 12_900, incomeAmount: 0 };
  case "incomeOnly":
    return { minutes: 5, spentAmount: 0, incomeAmount: 30_000 };
  case "expenseGreater":
    return { minutes: 5, spentAmount: 43_000, incomeAmount: 20_000 };
  case "incomeGreater":
    return { minutes: 5, spentAmount: 12_000, incomeAmount: 50_000 };
  }
}
