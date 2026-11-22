import path from "node:path";

export type ServerConfig = {
  host: string;
  port: number;
  apiKey: string;
  databasePath: string;
  marketDatabasePath: string;
  marketSimulationEnabled: boolean;
  aiTraderEnabled: boolean;
  aiModel?: string;
  aiReasoningEffort?: string;
  ownerName?: string;
  budgetDepositKeyword: string;
  bankApi: {
    syncEnabled: boolean;
    syncIntervalMs: number;
    baseUrl: string;
    apiKey?: string;
    secretKey?: string;
    bankCode: string;
    accountNumber?: string;
    accountPassword?: string;
    residentNumber?: string;
    lookbackDays: number;
    ignoreBefore?: string;
  };
  categorization: {
    enabled: boolean;
    codexCommand: string;
    codexModel?: string;
    dailyHour: number;
    dailyMinute: number;
    maxGroups: number;
  };
  apns: {
    teamId?: string;
    keyId?: string;
    bundleId: string;
    privateKeyPath?: string;
  };
};

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

function numberEnv(name: string, fallback: number): number {
  const value = optionalEnv(name);
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanEnv(name: string, fallback: boolean): boolean {
  const value = optionalEnv(name);
  if (!value) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

export function loadConfig(): ServerConfig {
  const databasePath = optionalEnv("MODA_DATABASE_PATH") ?? "./data/moda.sqlite";

  return {
    host: optionalEnv("MODA_HOST") ?? "127.0.0.1",
    port: numberEnv("MODA_PORT", 8080),
    apiKey: optionalEnv("MODA_API_KEY") ?? "dev-moda-api-key",
    databasePath: path.resolve(process.cwd(), databasePath),
    marketDatabasePath: path.resolve(
      process.cwd(),
      optionalEnv("MODA_MARKET_DATABASE_PATH") ?? path.join(path.dirname(databasePath), "market.sqlite")
    ),
    marketSimulationEnabled: booleanEnv("MODA_MARKET_SIMULATION_ENABLED", true),
    aiTraderEnabled: booleanEnv("MODA_AI_TRADER_ENABLED", true),
    aiModel: optionalEnv("MODA_AI_MODEL") ?? "gpt-5.6-luna",
    aiReasoningEffort: optionalEnv("MODA_AI_REASONING_EFFORT") ?? "low",
    ownerName: optionalEnv("MODA_OWNER_NAME"),
    budgetDepositKeyword: optionalEnv("MODA_BUDGET_DEPOSIT_KEYWORD") ?? "생활비",
    bankApi: {
      syncEnabled: booleanEnv("MODA_BANKAPI_SYNC_ENABLED", false),
      syncIntervalMs: numberEnv("MODA_BANKAPI_SYNC_INTERVAL_MS", 300_000),
      baseUrl: optionalEnv("MODA_BANKAPI_BASE_URL") ?? "https://api.bankapi.co.kr",
      apiKey: optionalEnv("MODA_BANKAPI_KEY"),
      secretKey: optionalEnv("MODA_BANKAPI_SECRET_KEY"),
      bankCode: optionalEnv("MODA_BANKAPI_BANK_CODE") ?? "KB",
      accountNumber: optionalEnv("MODA_BANKAPI_ACCOUNT_NUMBER"),
      accountPassword: optionalEnv("MODA_BANKAPI_ACCOUNT_PASSWORD"),
      residentNumber: optionalEnv("MODA_BANKAPI_RESIDENT_NUMBER"),
      lookbackDays: numberEnv("MODA_BANKAPI_LOOKBACK_DAYS", 7),
      ignoreBefore: optionalEnv("MODA_BANKAPI_IGNORE_BEFORE")
    },
    categorization: {
      enabled: booleanEnv("MODA_CODEX_CATEGORIZATION_ENABLED", false),
      codexCommand: optionalEnv("MODA_CODEX_COMMAND") ?? "codex",
      // 비우면 Codex 기본 모델. ChatGPT 계정 로그인에서는 gpt-5.5 같은 이름을 지정하면 거부된다.
      codexModel: optionalEnv("MODA_CODEX_MODEL"),
      dailyHour: numberEnv("MODA_CODEX_CATEGORIZATION_HOUR", 0),
      dailyMinute: numberEnv("MODA_CODEX_CATEGORIZATION_MINUTE", 0),
      maxGroups: numberEnv("MODA_CODEX_CATEGORIZATION_MAX_GROUPS", 120)
    },
    apns: {
      teamId: optionalEnv("MODA_APNS_TEAM_ID"),
      keyId: optionalEnv("MODA_APNS_KEY_ID"),
      bundleId: optionalEnv("MODA_APNS_BUNDLE_ID") ?? "me.cher1shrxd.moda",
      privateKeyPath: optionalEnv("MODA_APNS_PRIVATE_KEY_PATH")
    }
  };
}
