import type { CodexCategorizationService } from "./codexCategorization.js";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export class CodexCategorizationScheduler {
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly service: CodexCategorizationService,
    private readonly hour = 0,
    private readonly minute = 0
  ) {}

  start(): void {
    this.scheduleNext();
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private scheduleNext(): void {
    const delay = Math.max(nextKstTime(new Date(), this.hour, this.minute).getTime() - Date.now(), 1_000);
    this.timer = setTimeout(() => {
      void this.service
        .runOnce()
        .then((result) => {
          console.log({
            event: "codex_categorization_completed",
            ...result
          });
        })
        .catch((error: unknown) => {
          console.error(error);
        })
        .finally(() => {
          this.scheduleNext();
        });
    }, delay);
  }
}

function nextKstTime(now: Date, hour: number, minute: number): Date {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  let next = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), hour, minute) - KST_OFFSET_MS);
  if (next <= now) {
    next = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1, hour, minute) - KST_OFFSET_MS);
  }

  return next;
}
