export type TransactionKind = "income" | "expense";
export type TransactionFlow = "daily" | "variable" | "livingExpense" | "transfer" | "other";
export type GoalStatus = "active" | "used" | "released";

export type BalanceRecord = {
  currentBalance: number;
  minimumBalance: number;
  updatedAt: string;
};

export type GoalRecord = {
  id: string;
  title: string;
  targetAmount: number;
  dueDate: string;
  status: GoalStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TransactionRecord = {
  id: string;
  externalId: string | null;
  date: string;
  title: string;
  amount: number;
  kind: TransactionKind;
  flow: TransactionFlow | null;
  category: string | null;
  // null이면 자동 판단, true면 계산에서 빼기, false면 넣기
  // (출금: 쓴 돈에 포함 여부 / 입금: 이번 달 생활비에 더할지 여부)
  excluded: boolean | null;
  bankApi: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type DeviceTokenRecord = {
  id: string;
  token: string;
  environment: "sandbox" | "production";
  createdAt: string;
  updatedAt: string;
};

export type BudgetMonthRecord = {
  month: string;
  budgetAmount: number;
  spentAmount: number;
  leftoverAmount: number;
  isCurrent: boolean;
};

export type TodaySnapshot = {
  isConfigured: boolean;
  // 첫 생활비 입금이 들어온 날 0시(KST). 그 전이면 null
  trackingStartAt: string | null;
  month: string;
  budgetAmount: number;
  // deposit: 이번 달 생활비 입금 / provisional: 이번 달 입금 전이라 지난달 금액
  budgetSource: "deposit" | "provisional";
  depositAmount: number;
  depositKeyword: string | null;
  addedAmount: number;
  spentThisMonth: number;
  remainingBudget: number;
  dailyAmount: number;
  spentAmount: number;
  availableAmount: number;
  overspentAmount: number;
  usagePercent: number;
  remainingDays: number;
  tomorrowDailyAmount: number;
  averageDailySpending: number;
  projectedLeftover: number;
  yesterdayDailyAmount: number | null;
  changeSummary: string;
  months: BudgetMonthRecord[];
};

export type NotificationStateRecord = {
  key: string;
  value: string | null;
  updatedAt: string;
};

export type AtomicSnapshot = {
  balance: BalanceRecord;
  today: TodaySnapshot;
  goals: GoalRecord[];
  transactions: TransactionRecord[];
};

export type CreateGoalInput = {
  title: string;
  targetAmount: number;
  dueDate: string;
};

export type UpdateGoalInput = Partial<CreateGoalInput>;

export type CreateTransactionInput = {
  id?: string;
  externalId?: string | null;
  date: string;
  title: string;
  amount: number;
  kind: TransactionKind;
  flow?: TransactionFlow | null;
  category?: string | null;
  excluded?: boolean | null;
  bankApi?: Record<string, unknown> | null;
};

export type UpdateTransactionInput = Partial<CreateTransactionInput>;

export type UncategorizedTransactionGroup = {
  key: string;
  title: string;
  kind: TransactionKind;
  count: number;
  minAmount: number;
  maxAmount: number;
  latestDate: string;
};

export type CategorizedTransactionExample = UncategorizedTransactionGroup & {
  flow: TransactionFlow;
  category: string;
};

export type HoldingRecord = {
  code: string;
  name: string;
  averagePrice: number;
  quantity: number;
  updatedAt: string;
};

export type PortfolioHoldingSnapshot = HoldingRecord & {
  price: number | null;
  dayChange: number;
  dayChangeRate: number;
  dayChangeAmount: number;
  costAmount: number;
  valueAmount: number;
  profitAmount: number;
  profitRate: number;
  marketStatus: string;
  tradedAt: string | null;
};

export type PortfolioSnapshot = {
  holdings: PortfolioHoldingSnapshot[];
  costAmount: number;
  valueAmount: number;
  profitAmount: number;
  profitRate: number;
  dayChangeAmount: number;
  dayChangeRate: number;
  tradedAt: string | null;
  isMarketOpen: boolean;
  quoteError: boolean;
};
