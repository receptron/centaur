import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import type { CliArgs } from './args.ts';
import { parseArgs } from './args.ts';
import { Budget, runClaude } from './claude.ts';
import type { EvalSettings } from './evaluate.ts';
import { candidateHash, scoreCandidate, scoreCase } from './evaluate.ts';
import type { Fixture, FixtureVerdict } from './fixtures.ts';
import { parseFixtureFile } from './fixtures.ts';
import type { Pool } from './gepa.ts';
import { runGepa } from './gepa.ts';
import { mean } from './score.ts';
import type { FinalChoice } from './selection.ts';
import { chooseFinal, rankByMean, seededRandom } from './selection.ts';
import { MIN_USABLE_FIXTURES, splitFixtures } from './split.ts';
import type { ReflectionRow } from './teacher.ts';
import { buildTeacherPrompt, extractCandidate, frontmatterName } from './teacher.ts';
import { heldOutReserveUsd, searchMustStop } from './reserve.ts';

const STUDENT_TIMEOUT_MS = 600_000;
const EXIT_NOT_ENOUGH_FIXTURES = 2;
const log = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

async function loadFixtures(dir: string): Promise<FixtureVerdict[]> {
  const files = (await readdir(dir).catch(() => [])).filter((f) => /\.ya?ml$/.test(f)).sort();
  const perFile = await Promise.all(files.map(async (f) => parseFixtureFile(await readFile(path.join(dir, f), 'utf8'), f.replace(/\.ya?ml$/, ''))));
  return perFile.flat();
}

const usableOf = (verdicts: readonly FixtureVerdict[]): Fixture[] => verdicts.flatMap((v) => (v.usable ? [v.fixture] : []));

function printPlan(args: CliArgs, verdicts: readonly FixtureVerdict[], split: { train: Fixture[]; validation: Fixture[] }): void {
  log(`skill:     ${args.skillFile}`);
  log(`fixtures:  ${args.fixturesDir}`);
  verdicts.forEach((v) => log(v.usable ? `  usable    ${v.fixture.id}` : `  skipped   ${v.id}: ${v.reason}`));
  log(`split:     ${split.train.length} to learn from, ${split.validation.length} held out to choose with`);
  log(`models:    student ${args.student}, judge ${args.judge}, teacher ${args.teacher}`);
  log(`limits:    ${args.maxMetricCalls} scored cases, ${args.maxIterations} teacher rounds, spend cap $${args.maxUsd} (per call $${args.perCallUsd})`);
  log(`output:    ${args.outDir}  (the original SKILL.md is never written)`);
}

function makeSettings(args: CliArgs, budget: Budget): EvalSettings {
  return {
    workDir: args.outDir,
    models: { student: args.student, judge: args.judge, teacher: args.teacher },
    budget,
    studentTimeoutMs: STUDENT_TIMEOUT_MS,
    perCallCapUsd: args.perCallUsd,
    studentFailures: { streak: 0 },
  };
}

function makePropose(settings: EvalSettings, expectedName: string | null) {
  return async (parentMd: string, rows: readonly ReflectionRow[]): Promise<string | null> => {
    const reply = await runClaude(
      ['--model', settings.models.teacher, '--disable-slash-commands', '--tools', '', '--max-budget-usd', String(settings.perCallCapUsd), buildTeacherPrompt(parentMd, rows)],
      { cwd: settings.workDir, timeoutMs: STUDENT_TIMEOUT_MS, budget: settings.budget },
    );
    const extracted = extractCandidate(reply.text, expectedName);
    if (!extracted.ok) log(`  teacher reply refused: ${extracted.reason}`);
    return extracted.ok ? extracted.markdown : null;
  };
}

/** `stoppedBecause`: why held-out scoring ended before every finalist was scored; null when none was cut short. */
type HeldOut = { means: Map<string, number>; rows: Map<string, ReflectionRow[]>; stoppedBecause: string | null };

/** Score the original and the best few candidates on the items GEPA never saw. */
async function scoreHeldOut(settings: EvalSettings, pool: Pool, originalId: string, validation: readonly Fixture[], finalists: number): Promise<HeldOut> {
  const ids = [originalId, ...rankByMean(pool.trainScores).filter((id) => id !== originalId).slice(0, finalists)];
  const means = new Map<string, number>();
  const rows = new Map<string, ReflectionRow[]>();
  if (!pool.trainScores.has(originalId)) return { means, rows, stoppedBecause: 'skipped: the original was never scored on training' };
  for (const id of ids) {
    const scored = await scoreCandidate(settings, pool.texts.get(id) ?? '', validation).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (scored instanceof Error) {
      log(`  held-out scoring of ${id} stopped: ${scored.message}`);
      return { means, rows, stoppedBecause: `held-out scoring of ${id} stopped: ${scored.message}` };
    }
    rows.set(id, scored);
    means.set(id, mean(scored.map((r) => r.score)));
  }
  return { means, rows, stoppedBecause: null };
}

function reportMarkdown(args: CliArgs, pool: Pool, originalId: string, heldOut: HeldOut, choice: FinalChoice, spentUsd: number): string {
  const lines = [
    `# skill-gepa report: ${path.basename(path.dirname(args.skillFile))}`,
    '',
    `- Stopped because: ${pool.stoppedBecause || 'finished'}`,
    `- Held-out check: ${heldOut.stoppedBecause ?? 'every finalist scored'}`,
    `- Scored cases: ${pool.metricCalls}; spend: $${spentUsd.toFixed(2)} of $${args.maxUsd}`,
    `- Verdict: ${choice.adopt ? `ADOPT ${choice.id} (held-out lift ${choice.margin.toFixed(3)})` : `KEEP THE ORIGINAL — ${choice.reason}`}`,
    '',
    '| candidate | held-out mean | training mean | lines |',
    '|---|---:|---:|---:|',
    ...[...heldOut.means.entries()].map(([id, m]) => {
      const text = pool.texts.get(id) ?? '';
      return `| ${id}${id === originalId ? ' (original)' : ''} | ${m.toFixed(3)} | ${mean(pool.trainScores.get(id) ?? []).toFixed(3)} | ${text.split('\n').length} |`;
    }),
    '',
    'Held-out cases are few: read the lift as a direction, not a measurement, and re-run before trusting a small one.',
  ];
  return `${lines.join('\n')}\n`;
}

async function writeResults(args: CliArgs, pool: Pool, originalId: string, heldOut: HeldOut, choice: FinalChoice, spentUsd: number): Promise<void> {
  const finalistDir = path.join(args.outDir, 'finalists');
  await mkdir(finalistDir, { recursive: true });
  await Promise.all([...heldOut.means.keys()].map((id) => writeFile(path.join(finalistDir, `${id}.md`), pool.texts.get(id) ?? '', 'utf8')));
  if (choice.adopt) await writeFile(path.join(args.outDir, 'best.SKILL.md'), pool.texts.get(choice.id) ?? '', 'utf8');
  const json = { args, stoppedBecause: pool.stoppedBecause, heldOutStoppedBecause: heldOut.stoppedBecause, metricCalls: pool.metricCalls, spentUsd, choice, heldOut: Object.fromEntries(heldOut.rows), trainScores: Object.fromEntries(pool.trainScores) };
  await writeFile(path.join(args.outDir, 'report.json'), `${JSON.stringify(json, null, 2)}\n`, 'utf8');
  await writeFile(path.join(args.outDir, 'report.md'), reportMarkdown(args, pool, originalId, heldOut, choice, spentUsd), 'utf8');
}

async function tune(args: CliArgs, originalMd: string, split: { train: Fixture[]; validation: Fixture[] }): Promise<void> {
  await mkdir(args.outDir, { recursive: true });
  const budget = new Budget(args.maxUsd, args.perCallUsd);
  const settings = makeSettings(args, budget);
  const originalId = candidateHash(originalMd);
  // First asked right after the original is scored on training, so that spend is the original's cost alone.
  const reserve: { usd?: number } = {};
  const reserveFor = (): number => (reserve.usd ??= heldOutReserveUsd(budget.spent, split.train.length, split.validation.length));
  const deps = {
    scoreCase: (md: string, fixture: Fixture) => scoreCase(settings, md, fixture),
    propose: makePropose(settings, frontmatterName(originalMd)),
    random: seededRandom(args.seed),
    log,
    outOfBudget: () => searchMustStop(budget.spent, budget.perCallUsd, reserveFor(), budget.capUsd),
  };
  const pool = await runGepa(deps, { maxMetricCalls: args.maxMetricCalls, minibatchSize: args.minibatch, maxIterations: args.maxIterations }, originalMd, split.train);
  log(`search stopped: ${pool.stoppedBecause} (held-out reserve $${reserveFor().toFixed(2)}, spent $${budget.spent.toFixed(2)})`);
  const heldOut = await scoreHeldOut(settings, pool, originalId, split.validation, args.finalists);
  const choice = chooseFinal(heldOut.means, originalId, args.minMargin);
  await writeResults(args, pool, originalId, heldOut, choice, budget.spent);
  log(`report: ${path.join(args.outDir, 'report.md')}`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), new Date());
  const originalMd = await readFile(args.skillFile, 'utf8');
  const verdicts = await loadFixtures(args.fixturesDir);
  const usable = usableOf(verdicts);
  const split = splitFixtures(usable, args.seed);
  printPlan(args, verdicts, split);
  if (usable.length < MIN_USABLE_FIXTURES) {
    log(`\nNOT ENOUGH FIXTURES: ${usable.length} usable, ${MIN_USABLE_FIXTURES} needed. Write more with /skill-fixtures first.`);
    process.exit(EXIT_NOT_ENOUGH_FIXTURES);
  }
  if (!args.yes) return log('\nPlan only. Re-run with --yes to spend money on it.');
  await tune(args, originalMd, split);
}

main().catch((err: unknown) => {
  process.stderr.write(`[skill-gepa] ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
