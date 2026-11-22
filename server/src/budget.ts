import type { BudgetMonthRecord, TodaySnapshot, TransactionRecord } from "./types.js";

// 오늘 하루 예산 = (이번 달 생활비 − 어제까지 쓴 돈) ÷ 이번 달 남은 날(오늘 포함)
//
// 이 계좌는 주거래 통장에서 생활비만 옮겨 받는 계좌라서 잔액과 입금 시점은 계산에 쓰지 않는다.
// 이 계좌에서 나간 돈만 센다. 매달 처음부터 다시 계산하므로 틀린 값이 다음 달로 넘어가지 않는다.

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const REFUND_WINDOW_DAYS = 14;

export type BudgetInput = {
  now: Date;
  transactions: TransactionRecord[];
  ownerName?: string;
  // 이 글자가 보낸 사람 칸에 찍힌 입금을 생활비로 본다 (자동이체 받는분 메모)
  depositKeyword?: string;
};

export type BudgetSource = "deposit" | "provisional";

export function isBudgetDeposit(transaction: TransactionRecord, keyword?: string): boolean {
  const word = keyword?.replace(/\s/g, "");
  return transaction.kind === "income" &&
    transaction.excluded !== true &&
    Boolean(word) &&
    transaction.title.replace(/\s/g, "").includes(word!);
}

export type CountedTransactions = {
  // 이 거래가 계산에 들어가는지. 출금이면 "쓴 돈", 입금이면 "이번 달 생활비에 더한 돈".
  isCounted: (transaction: TransactionRecord) => boolean;
  // 사람이 정하지 않았을 때 자동으로 뺀 이유
  autoReason: (transaction: TransactionRecord) => "owner" | "refund" | "budget" | null;
};

export function countedTransactions(transactions: TransactionRecord[], ownerName?: string, depositKeyword?: string): CountedTransactions {
  const refunded = refundPairs(transactions, ownerName);
  const autoReason = (transaction: TransactionRecord): "owner" | "refund" | "budget" | null => {
    if (isBudgetDeposit(transaction, depositKeyword)) return "budget";
    if (refunded.has(transaction.id)) return "refund";
    if (transaction.kind === "expense" && isOwnerName(transaction.title, ownerName)) return "owner";
    return null;
  };

  return {
    autoReason,
    isCounted: (transaction) => {
      // excluded: null이면 자동, true면 빼기, false면 넣기
      if (transaction.excluded !== null) {
        return !transaction.excluded;
      }
      if (transaction.kind === "income") {
        // 생활비 입금만 센다. 그 밖의 입금은 언제 얼마나 옮기든 숫자가 흔들리지 않게 무시한다.
        return isBudgetDeposit(transaction, depositKeyword);
      }
      return autoReason(transaction) === null;
    }
  };
}

export function computeToday(input: BudgetInput): TodaySnapshot {
  const today = kstDay(input.now);
  // 기록은 첫 생활비 입금이 들어온 날부터 시작한다. 그 전 거래는 보지 않는다.
  const firstDeposit = input.transactions
    .filter((transaction) => isBudgetDeposit(transaction, input.depositKeyword) && kstDay(new Date(transaction.date)) <= today)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];
  if (!firstDeposit) {
    return waitingSnapshot(today, input.depositKeyword);
  }
  const trackingStartDay = kstDay(new Date(firstDeposit.date));
  const trackingStartAt = kstDayStartIso(trackingStartDay);
  const tracked = input.transactions.filter((transaction) => kstDay(new Date(transaction.date)) >= trackingStartDay);
  const counted = countedTransactions(tracked, input.ownerName, input.depositKeyword);
  const shared = { allTransactions: input.transactions, depositKeyword: input.depositKeyword };

  const month = monthState({ day: today, trackingStartDay, transactions: tracked, counted, ...shared });
  const yesterday = today - 1 >= trackingStartDay && kstMonthStart(today - 1) === kstMonthStart(today)
    ? monthState({ day: today - 1, trackingStartDay, transactions: tracked, counted, ...shared })
    : undefined;

  const elapsedDays = Math.max(today - month.startDay + 1, 1);
  const spentThisMonth = month.spentBeforeDay + month.spentOnDay;
  const averageDailySpending = Math.round(spentThisMonth / elapsedDays);
  const remainingAfterToday = Math.max(month.remainingDays - 1, 0);
  const leftAfterToday = month.budgetAmount - spentThisMonth;

  return {
    // 앱에서 "오늘부터 시작"을 누르기 전까지는 예전 설정값이 있어도 설정 전으로 본다.
    isConfigured: true,
    trackingStartAt,
    month: kstMonthKey(today),
    budgetAmount: month.budgetAmount,
    budgetSource: month.budgetSource,
    depositAmount: month.depositAmount,
    depositKeyword: input.depositKeyword ?? null,
    addedAmount: month.addedAmount,
    spentThisMonth,
    remainingBudget: leftAfterToday,
    dailyAmount: month.dailyAmount,
    spentAmount: month.spentOnDay,
    availableAmount: Math.max(month.dailyAmount - month.spentOnDay, 0),
    overspentAmount: Math.max(month.spentOnDay - month.dailyAmount, 0),
    usagePercent: month.dailyAmount > 0
      ? Math.min(100, Math.max(0, Math.round((month.spentOnDay / month.dailyAmount) * 100)))
      : 100,
    remainingDays: month.remainingDays,
    tomorrowDailyAmount: remainingAfterToday > 0 ? Math.floor(Math.max(leftAfterToday, 0) / remainingAfterToday) : 0,
    averageDailySpending,
    projectedLeftover: leftAfterToday - averageDailySpending * remainingAfterToday,
    yesterdayDailyAmount: yesterday?.dailyAmount ?? null,
    changeSummary: yesterday || today === trackingStartDay
      ? changeSummary(month, yesterday)
      : `${Number(kstMonthKey(today).slice(5))}월 생활비가 새로 시작됐어요.`,
    months: budgetMonths({ today, trackingStartDay, transactions: tracked, counted, ...shared })
  };
}

type MonthStateInput = {
  day: number;
  trackingStartDay: number;
  transactions: TransactionRecord[];
  counted: CountedTransactions;
  allTransactions: TransactionRecord[];
  depositKeyword?: string;
};

type MonthState = ReturnType<typeof monthState>;

function monthState(input: MonthStateInput) {
  const calendarStart = kstMonthStart(input.day);
  const nextMonthStart = kstMonthStart(input.day, 1);
  const startDay = Math.max(calendarStart, input.trackingStartDay);
  const dayOf = (transaction: TransactionRecord) => kstDay(new Date(transaction.date));

  // 1순위: 이번 달 들어온 생활비 입금. 실제로 옮긴 돈이라 날짜 비례 없이 그대로 쓴다.
  const depositAmount = sum(input.transactions.filter((transaction) =>
    isBudgetDeposit(transaction, input.depositKeyword) &&
    dayOf(transaction) >= calendarStart && dayOf(transaction) < nextMonthStart && dayOf(transaction) <= input.day
  ));
  // 2순위: 아직 안 들어왔으면(1일이 휴일 등) 가장 최근 달의 생활비 입금액을 임시로 쓴다.
  const previousDeposit = depositAmount > 0 ? 0 : lastMonthDeposit(input.allTransactions, calendarStart, input.depositKeyword);
  const budgetSource: BudgetSource = depositAmount > 0 ? "deposit" : "provisional";
  const baseBudget = depositAmount > 0 ? depositAmount : previousDeposit;

  const inMonth = input.transactions.filter((transaction) =>
    dayOf(transaction) >= startDay && dayOf(transaction) < nextMonthStart && input.counted.isCounted(transaction)
  );
  // 생활비 입금은 이미 baseBudget에 들어갔으니, 따로 더한 입금(용돈 등)만 추가로 센다.
  const addedAmount = sum(inMonth.filter((item) =>
    item.kind === "income" && !isBudgetDeposit(item, input.depositKeyword) && dayOf(item) <= input.day
  ));
  const expenses = inMonth.filter((item) => item.kind === "expense");
  const spentBeforeDay = sum(expenses.filter((item) => dayOf(item) < input.day));
  const spentOnDay = sum(expenses.filter((item) => dayOf(item) === input.day));
  const budgetAmount = baseBudget + addedAmount;
  const remainingDays = Math.max(nextMonthStart - input.day, 1);
  const dailyAmount = Math.floor(Math.max(budgetAmount - spentBeforeDay, 0) / remainingDays);

  return { startDay, budgetAmount, budgetSource, depositAmount, addedAmount, spentBeforeDay, spentOnDay, remainingDays, dailyAmount };
}

function lastMonthDeposit(transactions: TransactionRecord[], beforeDay: number, keyword?: string): number {
  const byMonth = new Map<number, number>();
  for (const transaction of transactions) {
    const day = kstDay(new Date(transaction.date));
    if (day >= beforeDay || !isBudgetDeposit(transaction, keyword)) continue;
    const month = kstMonthStart(day);
    byMonth.set(month, (byMonth.get(month) ?? 0) + transaction.amount);
  }
  const latest = Math.max(...byMonth.keys(), -Infinity);
  return Number.isFinite(latest) ? byMonth.get(latest) ?? 0 : 0;
}

function budgetMonths(input: Omit<MonthStateInput, "day"> & { today: number }): BudgetMonthRecord[] {
  const months: BudgetMonthRecord[] = [];
  let cursor = kstMonthStart(input.trackingStartDay);
  while (cursor <= input.today) {
    const nextMonthStart = kstMonthStart(cursor, 1);
    const lastDay = Math.min(nextMonthStart - 1, input.today);
    const state = monthState({ ...input, day: lastDay });
    const spent = state.spentBeforeDay + state.spentOnDay;
    months.push({
      month: kstMonthKey(cursor),
      budgetAmount: state.budgetAmount,
      spentAmount: spent,
      leftoverAmount: state.budgetAmount - spent,
      isCurrent: lastDay === input.today
    });
    cursor = nextMonthStart;
  }
  return months.reverse();
}

// 같은 금액이 2주 안에 다시 들어오면 결제 취소·환불로 보고 둘 다 뺀다.
function refundPairs(transactions: TransactionRecord[], ownerName?: string): Set<string> {
  const sorted = [...transactions].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const used = new Set<string>();
  for (const income of sorted) {
    if (income.kind !== "income" || income.excluded === false || isOwnerName(income.title, ownerName)) {
      continue;
    }
    const incomeTime = Date.parse(income.date);
    const match = sorted
      .filter((expense) =>
        expense.kind === "expense" &&
        expense.amount === income.amount &&
        !used.has(expense.id) &&
        Date.parse(expense.date) <= incomeTime &&
        incomeTime - Date.parse(expense.date) <= REFUND_WINDOW_DAYS * DAY_MS
      )
      .at(-1);
    if (match) {
      used.add(match.id);
      used.add(income.id);
    }
  }
  return used;
}

function isOwnerName(title: string, ownerName?: string): boolean {
  const name = ownerName?.replace(/\s/g, "");
  return Boolean(name) && title.replace(/\s/g, "").includes(name!);
}

function waitingSnapshot(today: number, keyword?: string): TodaySnapshot {
  return {
    isConfigured: false,
    trackingStartAt: null,
    month: kstMonthKey(today),
    budgetAmount: 0,
    budgetSource: "provisional",
    depositAmount: 0,
    depositKeyword: keyword ?? null,
    addedAmount: 0,
    spentThisMonth: 0,
    remainingBudget: 0,
    dailyAmount: 0,
    spentAmount: 0,
    availableAmount: 0,
    overspentAmount: 0,
    usagePercent: 0,
    remainingDays: Math.max(kstMonthStart(today, 1) - today, 1),
    tomorrowDailyAmount: 0,
    averageDailySpending: 0,
    projectedLeftover: 0,
    yesterdayDailyAmount: null,
    changeSummary: `첫 '${keyword ?? "생활비"}' 입금이 들어오면 그날부터 기록을 시작해요.`,
    months: []
  };
}

function changeSummary(today: MonthState, yesterday: MonthState | undefined): string {
  if (!yesterday) {
    return "오늘부터 새로 시작했어요.";
  }
  const delta = today.dailyAmount - yesterday.dailyAmount;
  if (Math.abs(delta) < 100) {
    return "어제와 같은 흐름이에요.";
  }

  const reasons: string[] = [];
  if (today.addedAmount > yesterday.addedAmount) {
    reasons.push(`생활비 ${won(today.addedAmount - yesterday.addedAmount)} 추가`);
  }
  if (yesterday.spentOnDay < yesterday.dailyAmount) {
    reasons.push(`어제 ${won(yesterday.dailyAmount - yesterday.spentOnDay)} 덜 씀`);
  } else if (yesterday.spentOnDay > yesterday.dailyAmount) {
    reasons.push(`어제 ${won(yesterday.spentOnDay - yesterday.dailyAmount)} 더 씀`);
  }

  const direction = delta > 0 ? `${won(delta)} 늘었어요` : `${won(-delta)} 줄었어요`;
  return reasons.length > 0
    ? `어제보다 하루 ${direction}. (${reasons.join(" · ")})`
    : `어제보다 하루 ${direction}.`;
}

function sum(transactions: TransactionRecord[]): number {
  return transactions.reduce((total, item) => total + item.amount, 0);
}

// KST 날짜를 1970-01-01부터 센 정수 일수로 다룬다.
export function kstDay(date: Date): number {
  return Math.floor((date.getTime() + KST_OFFSET_MS) / DAY_MS);
}

export function kstDayStartIso(day: number): string {
  return new Date(day * DAY_MS - KST_OFFSET_MS).toISOString();
}

function kstMonthStart(day: number, monthOffset = 0): number {
  const date = new Date(day * DAY_MS);
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + monthOffset, 1) / DAY_MS);
}

function kstMonthKey(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 7);
}

function won(amount: number): string {
  return `${Math.max(Math.round(amount), 0).toLocaleString("ko-KR")}원`;
}
