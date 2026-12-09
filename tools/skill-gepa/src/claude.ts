import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const MAX_BUFFER_BYTES = 64 * 1024 * 1024;

/** `failed`: the process exited non-zero, timed out or could not start — not the same as an empty answer. */
export type ClaudeReply = { text: string; costUsd: number; turns: number; failed: boolean };

/**
 * Total spend across every call in the run. Each call may cost up to its own per-call cap, so a call is
 * refused unless that whole amount still fits: the run can reach the cap but not pass it.
 */
export class Budget {
  private spentUsd = 0;
  readonly capUsd: number;
  readonly perCallUsd: number;
  constructor(capUsd: number, perCallUsd: number) {
    this.capUsd = capUsd;
    this.perCallUsd = perCallUsd;
  }
  get spent(): number {
    return this.spentUsd;
  }
  charge(usd: number): void {
    this.spentUsd += usd;
  }
  assertRoom(): void {
    if (this.spentUsd + this.perCallUsd > this.capUsd) {
      throw new BudgetExceeded(`spend cap $${this.capUsd.toFixed(2)} reached ($${this.spentUsd.toFixed(2)} spent)`);
    }
  }
}

export class BudgetExceeded extends Error {}

/** A failed call that reported no cost (killed, timed out) may still have spent up to its cap: charge the cap. */
export const failedCallCost = (reportedUsd: number, perCallUsd: number): number => (reportedUsd > 0 ? reportedUsd : perCallUsd);

const stdoutOf = (err: unknown): string => {
  if (typeof err !== 'object' || err === null || !('stdout' in err)) return '';
  return typeof err.stdout === 'string' ? err.stdout : '';
};

const readNumber = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** The JSON envelope `claude -p` prints. Anything that is not an object with a string `result` is a failed call. */
export function parseReply(stdout: string): ClaudeReply {
  const failedReply = (costUsd: number): ClaudeReply => ({ text: '', costUsd, turns: 0, failed: true });
  try {
    const parsed: unknown = JSON.parse(stdout);
    if (typeof parsed !== 'object' || parsed === null) return failedReply(0);
    const record: Record<string, unknown> = { ...parsed };
    if (typeof record.result !== 'string') return failedReply(readNumber(record.total_cost_usd));
    return { text: record.result, costUsd: readNumber(record.total_cost_usd), turns: readNumber(record.num_turns), failed: false };
  } catch {
    return failedReply(0);
  }
}

/** One `claude -p` call, JSON output, charged to the budget. A failed call returns an empty reply, not a throw. */
export async function runClaude(args: readonly string[], opts: { cwd: string; timeoutMs: number; budget: Budget }): Promise<ClaudeReply> {
  opts.budget.assertRoom();
  try {
    const { stdout } = await execFileP('claude', ['-p', '--output-format', 'json', '--no-session-persistence', ...args], {
      cwd: opts.cwd,
      timeout: opts.timeoutMs,
      maxBuffer: MAX_BUFFER_BYTES,
    });
    const reply = parseReply(stdout);
    opts.budget.charge(reply.failed ? failedCallCost(reply.costUsd, opts.budget.perCallUsd) : reply.costUsd);
    return reply;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`[skill-gepa] claude -p failed in ${opts.cwd}: ${message.slice(0, 300)}\n`);
    opts.budget.charge(failedCallCost(parseReply(stdoutOf(err)).costUsd, opts.budget.perCallUsd));
    return { text: '', costUsd: 0, turns: 0, failed: true };
  }
}
