import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Budget } from './claude.ts';
import { runClaude } from './claude.ts';
import type { Fixture } from './fixtures.ts';
import { combineScore, parseJudgeReply, scoreMechanically } from './score.ts';
import type { ReflectionRow } from './teacher.ts';
import type { WrittenFile } from './written.ts';
import { StudentKeepsFailing, nextFailureStreak, streakIsFatal } from './failures.ts';
import { MAX_FILE_CHARS, outputWithFiles } from './written.ts';

export type Models = { student: string; judge: string; teacher: string };

export type EvalSettings = {
  workDir: string;
  models: Models;
  budget: Budget;
  studentTimeoutMs: number;
  perCallCapUsd: number;
  /** Student calls that have failed in a row; shared across the run. */
  studentFailures: { streak: number };
};

export const candidateHash = (md: string): string => createHash('sha256').update(md).digest('hex').slice(0, 10);

/**
 * The candidate reaches the student as an appended system prompt, with every installed skill and command
 * disabled. The skill on disk is never written, and the installed copy of the same skill cannot answer in
 * the candidate's place. What this does NOT test is whether the description makes the skill trigger.
 */
async function writeCandidate(settings: EvalSettings, md: string): Promise<string> {
  const dir = path.join(settings.workDir, 'candidates');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${candidateHash(md)}.md`);
  await writeFile(file, md, 'utf8');
  return file;
}

const TEXT_FILE = /\.(json|md|txt|ya?ml|csv|html?)$/i;

/** Text files the student left in its case folder; anything else (or unreadable) is skipped. */
async function readWrittenFiles(dir: string): Promise<WrittenFile[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => []);
  const files = entries.filter((e) => e.isFile() && TEXT_FILE.test(e.name)).map((e) => path.join(e.parentPath, e.name));
  const read = await Promise.all(
    files.map(async (file) => {
      const text = await readFile(file, 'utf8').catch(() => null);
      return text === null ? null : { relativePath: path.relative(dir, file), text: text.slice(0, MAX_FILE_CHARS + 1) };
    }),
  );
  return read.filter((f): f is WrittenFile => f !== null);
}

/**
 * Confine the student to its case folder: file tools refuse writes outside it, and Bash runs only inside
 * Claude Code's OS sandbox — never retried outside it, and the session exits if the sandbox cannot start.
 */
const STUDENT_SETTINGS = JSON.stringify({
  permissions: { blockWritesOutsideWorkingDirectories: true },
  sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false, failIfUnavailable: true },
});

/** Each case runs in its own EMPTY folder, so a file one case wrote can neither help nor hurt the next. */
async function runStudent(settings: EvalSettings, candidateFile: string, fixture: Fixture): Promise<string> {
  const caseDir = path.join(settings.workDir, 'sandbox', `${path.basename(candidateFile, '.md')}-${candidateHash(fixture.id)}`);
  await rm(caseDir, { recursive: true, force: true });
  await mkdir(caseDir, { recursive: true });
  const prompt = `Follow the skill in your system prompt to handle this input.\n\n${fixture.input}`;
  const reply = await runClaude(
    [
      '--model', settings.models.student,
      '--disable-slash-commands',
      '--append-system-prompt-file', candidateFile,
      '--max-budget-usd', String(settings.perCallCapUsd),
      '--permission-mode', 'acceptEdits',
      '--settings', STUDENT_SETTINGS,
      prompt,
    ],
    { cwd: caseDir, timeoutMs: settings.studentTimeoutMs, budget: settings.budget },
  );
  settings.studentFailures.streak = nextFailureStreak(settings.studentFailures.streak, reply.failed);
  if (streakIsFatal(settings.studentFailures.streak)) {
    throw new StudentKeepsFailing(`${settings.studentFailures.streak} student calls failed in a row; if Bash is involved, check that the sandbox can start (/sandbox)`);
  }
  return outputWithFiles(reply.text, await readWrittenFiles(caseDir));
}

function buildJudgePrompt(fixture: Fixture, output: string): string {
  return [
    'Grade one output against what its test case asks for. Reply with ONLY a JSON object:',
    '{"score": <number 0 to 1>, "reason": "<one sentence>"}',
    '',
    `What the case tests: ${fixture.description || '(no description)'}`,
    fixture.mustContain.length > 0 ? `Text it must contain: ${JSON.stringify(fixture.mustContain)}` : '',
    fixture.mustNotContain.length > 0 ? `Text it must not contain: ${JSON.stringify(fixture.mustNotContain)}` : '',
    `Input:\n${fixture.input}`,
    `Output:\n${output || '(empty)'}`,
  ]
    .filter((line) => line !== '')
    .join('\n\n');
}

async function runJudge(settings: EvalSettings, fixture: Fixture, output: string): Promise<{ score: number; reason: string } | null> {
  if (output.trim() === '') return { score: 0, reason: 'empty output' };
  const reply = await runClaude(
    ['--model', settings.models.judge, '--disable-slash-commands', '--tools', '', '--max-budget-usd', String(settings.perCallCapUsd), buildJudgePrompt(fixture, output)],
    { cwd: settings.workDir, timeoutMs: settings.studentTimeoutMs, budget: settings.budget },
  );
  return parseJudgeReply(reply.text);
}

function feedbackFor(missing: readonly string[], forbidden: readonly string[], judgeReason: string): string {
  const parts = [
    missing.length > 0 ? `missing ${JSON.stringify(missing)}` : '',
    forbidden.length > 0 ? `contains forbidden ${JSON.stringify(forbidden)}` : '',
    judgeReason ? `judge: ${judgeReason}` : '',
  ].filter((p) => p !== '');
  return parts.length > 0 ? parts.join('; ') : 'passed';
}

/** Score one candidate on one fixture: student, then mechanical check, then judge. */
export async function scoreCase(settings: EvalSettings, candidateMd: string, fixture: Fixture): Promise<ReflectionRow> {
  const candidateFile = await writeCandidate(settings, candidateMd);
  const output = await runStudent(settings, candidateFile, fixture);
  const mechanical = scoreMechanically(output, fixture);
  const judged = await runJudge(settings, fixture, output);
  const score = combineScore(mechanical, judged?.score ?? null);
  return { fixtureId: fixture.id, input: fixture.input, output, score, feedback: feedbackFor(mechanical.missing, mechanical.forbiddenFound, judged?.reason ?? '') };
}

/** Score a candidate on every fixture given, in order. */
export async function scoreCandidate(settings: EvalSettings, candidateMd: string, fixtures: readonly Fixture[]): Promise<ReflectionRow[]> {
  const rows: ReflectionRow[] = [];
  for (const fixture of fixtures) rows.push(await scoreCase(settings, candidateMd, fixture));
  return rows;
}
