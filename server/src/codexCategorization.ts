import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import type { ServerConfig } from "./config.js";
import type { ModaDatabase } from "./database.js";
import type { CategorizedTransactionExample, TransactionFlow, UncategorizedTransactionGroup } from "./types.js";

type CodexCategoryItem = {
  key: string;
  flow: TransactionFlow | null;
  category: string | null;
};

type CodexCategoryResult = {
  items: CodexCategoryItem[];
};

const MAX_REFERENCE_EXAMPLES = 80;

export class CodexCategorizationService {
  constructor(
    private readonly config: ServerConfig["categorization"],
    private readonly database: ModaDatabase
  ) {}

  async runOnce(): Promise<{
    classifiedGroups: number;
    skippedGroups: number;
    updatedTransactions: number;
  }> {
    const groups = this.database.listUncategorizedTransactionGroups(this.config.maxGroups);
    if (groups.length === 0) {
      return { classifiedGroups: 0, skippedGroups: 0, updatedTransactions: 0 };
    }

    const examples = this.database.listCategorizedTransactionExamples(MAX_REFERENCE_EXAMPLES);
    const result = await this.classify(groups, examples);
    const classifications = result.items
      .map((item) => ({
        key: item.key,
        flow: cleanFlow(item.flow),
        category: cleanCategory(item.category)
      }))
      .filter((item): item is { key: string; flow: TransactionFlow; category: string | null } => item.flow !== null);

    const { updatedTransactions } = this.database.applyTransactionClassifications(classifications);
    return {
      classifiedGroups: classifications.length,
      skippedGroups: groups.length - classifications.length,
      updatedTransactions
    };
  }

  async refineDailyFoodOnce(): Promise<{
    classifiedGroups: number;
    skippedGroups: number;
    updatedTransactions: number;
  }> {
    const groups = this.database.listDailyFoodTransactionGroups(this.config.maxGroups);
    if (groups.length === 0) {
      return { classifiedGroups: 0, skippedGroups: 0, updatedTransactions: 0 };
    }

    const examples = this.database.listCategorizedTransactionExamples(MAX_REFERENCE_EXAMPLES);
    const result = await this.classify(groups, examples, "dailyFood");
    const classifications = result.items
      .map((item) => ({ key: item.key, flow: cleanFlow(item.flow), category: cleanCategory(item.category) }))
      .filter((item): item is { key: string; flow: TransactionFlow; category: string | null } =>
        item.flow === "daily" && ["식사", "카페", "편의점"].includes(item.category ?? "")
      );
    const { updatedTransactions } = this.database.replaceDailyFoodClassifications(classifications);

    return {
      classifiedGroups: classifications.length,
      skippedGroups: groups.length - classifications.length,
      updatedTransactions
    };
  }

  private async classify(
    groups: UncategorizedTransactionGroup[],
    examples: CategorizedTransactionExample[],
    scope: "all" | "dailyFood" = "all"
  ): Promise<CodexCategoryResult> {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "moda-codex-category-"));
    const schemaPath = path.join(tempDir, "schema.json");
    const outputPath = path.join(tempDir, "result.json");

    try {
      await fs.writeFile(schemaPath, JSON.stringify(outputSchema));

      const args = [
        "exec",
        "--ephemeral",
        "--skip-git-repo-check",
        "--ignore-rules",
        "--sandbox",
        "read-only",
        "--output-schema",
        schemaPath,
        "--output-last-message",
        outputPath,
        "-"
      ];

      if (this.config.codexModel) {
        args.push("--model", this.config.codexModel);
      }

      const { stdout, stderr } = await runCodex(this.config.codexCommand, args, promptFor(groups, examples, scope), {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NO_COLOR: "1"
        },
        timeout: 180_000,
        maxBuffer: 1024 * 1024
      });

      const raw = await readCodexOutput(outputPath, stdout, stderr);
      return parseCodexResult(raw);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  }
}

export function runCodex(
  command: string,
  args: string[],
  input: string,
  options: { cwd: string; env: NodeJS.ProcessEnv; timeout: number; maxBuffer: number }
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ["pipe", "pipe", "pipe"]
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      finish(new Error("Codex categorization timed out."));
    }, options.timeout);

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutChunks.push(chunk);
      if (Buffer.concat(stdoutChunks).length > options.maxBuffer) {
        child.kill("SIGTERM");
        finish(new Error("Codex categorization stdout exceeded maxBuffer."));
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderrChunks.push(chunk);
      if (Buffer.concat(stderrChunks).length > options.maxBuffer) {
        child.kill("SIGTERM");
        finish(new Error("Codex categorization stderr exceeded maxBuffer."));
      }
    });

    child.on("error", finish);
    child.on("close", (code) => {
      if (code === 0) {
        finish();
      } else {
        finish(new Error(`Codex categorization exited with code ${code}.`));
      }
    });

    child.stdin.end(input);

    function finish(error?: Error): void {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      const stdout = Buffer.concat(stdoutChunks).toString("utf8");
      const stderr = Buffer.concat(stderrChunks).toString("utf8");

      if (error) {
        reject(new Error(`${error.message} ${stderr}`.trim()));
      } else {
        resolve({ stdout, stderr });
      }
    }
  });
}

export async function readCodexOutput(outputPath: string, stdout: string, stderr: string): Promise<string> {
  try {
    const fileOutput = await fs.readFile(outputPath, "utf8");
    if (fileOutput.trim().length > 0) {
      return fileOutput;
    }
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw error;
    }
  }

  const stdoutOutput = extractJsonObject(stdout);
  if (stdoutOutput) {
    return stdoutOutput;
  }

  throw new Error(`Codex categorization produced no JSON output. ${stderr}`.trim());
}

function extractJsonObject(value: string): string | undefined {
  const trimmed = value.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end < start) {
    return undefined;
  }

  return trimmed.slice(start, end + 1);
}

function isMissingFileError(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT";
}

function promptFor(
  groups: UncategorizedTransactionGroup[],
  examples: CategorizedTransactionExample[],
  scope: "all" | "dailyFood"
): string {
  return [
    "너는 한국 개인 생활비 앱의 거래 카테고리 분류기다.",
    ...(scope === "dailyFood"
      ? ["이번 작업은 이미 식사로 분류된 내역을 식사, 카페, 편의점으로만 다시 나누는 작업이다. 모든 항목의 flow는 반드시 daily여야 하며 category는 식사, 카페, 편의점 중 하나여야 한다."]
      : []),
    "각 거래를 flow와 category의 2단계로 분류해라.",
    "flow=daily는 반복적인 일상 소비이며 category는 식사, 카페, 장보기, 편의점, 교통, 운동, 여가, 생활소비 중 하나다.",
    "flow=variable은 일상 평균을 흔들 수 있는 비정기 지출이며 category는 경조사, 건강, 여행, 선물, 쇼핑, 공과금, 기타 변수 중 하나다.",
    "flow=livingExpense는 생활비 계좌에 이번 달 사용할 원금을 넣는 입금뿐이며 category는 null이다.",
    "flow=transfer는 단순 계좌이체이며 category는 null이다. flow=other는 소비 상계나 생활비 원금이 아닌 애매한 입출금이며 category는 null이다.",
    "이미 분류된 참고 예시가 있으면 같은 거래명 또는 비슷한 거래명/금액대의 flow와 category를 우선 따른다.",
    "참고 예시는 사용자의 과거 수정과 이전 자동 분류 결과이므로 일반 상식보다 우선한다.",
    "입금(income)은 들어온 이유 기준으로 분류한다. 함께 결제한 식사나 장보기를 돌려받은 입금은 원래 소비와 같은 daily/variable category로 분류해 상계한다.",
    "생활비 원금 입금인지 확실하지 않으면 livingExpense로 분류하지 말고 other를 쓴다.",
    "출금(expense)은 실제 소비의 성격으로 분류한다. 장보기처럼 며칠에 걸쳐 쓰는 소비는 daily/장보기다.",
    "애매한 거래는 other/null로 두어 잘못된 계산에 섞지 마라.",
    "반드시 입력된 key마다 하나씩 반환해라.",
    JSON.stringify({
      referenceExamples: examples.map((example) => ({
        title: example.title,
        kind: example.kind,
        flow: example.flow,
        category: example.category,
        count: example.count,
        amountRange: [example.minAmount, example.maxAmount],
        latestDate: example.latestDate
      })),
      transactions: groups.map((group) => ({
        key: group.key,
        title: group.title,
        kind: group.kind,
        count: group.count,
        amountRange: [group.minAmount, group.maxAmount],
        latestDate: group.latestDate
      }))
    })
  ].join("\n");
}

function parseCodexResult(raw: string): CodexCategoryResult {
  const parsed = JSON.parse(raw) as Partial<CodexCategoryResult>;
  if (!Array.isArray(parsed.items)) {
    throw new Error("Codex categorization result must include items.");
  }

  return {
    items: parsed.items.flatMap((item) => {
      if (!item || typeof item.key !== "string") {
        return [];
      }

      return [{
        key: item.key,
        flow: isTransactionFlow(item.flow) ? item.flow : null,
        category: typeof item.category === "string" ? item.category : null
      }];
    })
  };
}

function cleanFlow(value: TransactionFlow | null): TransactionFlow | null {
  return isTransactionFlow(value) ? value : null;
}

function isTransactionFlow(value: unknown): value is TransactionFlow {
  return value === "daily" || value === "variable" || value === "livingExpense" || value === "transfer" || value === "other";
}

function cleanCategory(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const category = value.trim().replace(/\s+/g, " ");
  if (category.length === 0) {
    return null;
  }

  return category.slice(0, 20);
}

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "flow", "category"],
        properties: {
          key: { type: "string" },
          flow: { type: "string", enum: ["daily", "variable", "livingExpense", "transfer", "other"] },
          category: { type: ["string", "null"] }
        }
      }
    }
  }
};
