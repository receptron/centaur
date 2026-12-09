import assert from 'node:assert/strict';
import { test } from 'node:test';

import { candidateHash } from '../src/evaluate.ts';
import type { Fixture } from '../src/fixtures.ts';
import type { GepaDeps } from '../src/gepa.ts';
import { MAX_CONSECUTIVE_UNUSABLE, ORIGINAL_UNSCORED, runGepa } from '../src/gepa.ts';
import { seededRandom } from '../src/selection.ts';
import type { ReflectionRow } from '../src/teacher.ts';

const fixtures: Fixture[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, description: 'd', input: id, mustContain: [], mustNotContain: [] }));

/** A candidate's score on every item is the number of "+" in its text, over ten. */
const plusScore = (md: string): number => Math.min(1, (md.match(/\+/g) ?? []).length / 10);

function deps(overrides: Partial<GepaDeps> = {}): GepaDeps & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    scoreCase: async (md, f): Promise<ReflectionRow> => {
      calls.push(`${candidateHash(md)}:${f.id}`);
      return { fixtureId: f.id, input: f.input, output: '', score: plusScore(md), feedback: '' };
    },
    propose: async (parent) => `${parent}+`,
    random: seededRandom('t'),
    log: () => {},
    outOfBudget: () => false,
    ...overrides,
  };
}

const settings = { maxMetricCalls: 40, minibatchSize: 2, maxIterations: 50 };

test('improving children join the pool and the best one is found', async () => {
  const d = deps();
  const pool = await runGepa(d, settings, 'skill', fixtures);
  const best = Math.max(...[...pool.trainScores.values()].map((v) => v[0]));
  assert.ok(best > 0, 'some child improved on the original');
  assert.equal(pool.stoppedBecause, 'metric-call budget used');
  assert.equal(pool.metricCalls, d.calls.length);
});

test('a (candidate, fixture) pair is scored at most once', async () => {
  const d = deps();
  await runGepa(d, settings, 'skill', fixtures);
  assert.equal(new Set(d.calls).size, d.calls.length);
});

test('a child that does not beat its parent is dropped from the pool', async () => {
  const d = deps({ propose: async (parent) => `${parent} reworded ${Math.random()}` });
  const pool = await runGepa(d, { ...settings, maxIterations: 3 }, 'skill', fixtures);
  assert.equal(pool.texts.size, 1);
  assert.equal(pool.trainScores.size, 1);
  assert.equal(pool.stoppedBecause, 'iteration cap reached');
});

test('repeated unusable teacher replies stop the run', async () => {
  const d = deps({ propose: async () => null });
  const pool = await runGepa(d, settings, 'skill', fixtures);
  assert.match(pool.stoppedBecause, /unusable/);
  assert.equal(pool.texts.size, 1);
  assert.equal(MAX_CONSECUTIVE_UNUSABLE, 3);
});

test('the spend check stops the run before the next step', async () => {
  let steps = 0;
  const d = deps({ outOfBudget: () => steps++ >= 2 });
  const pool = await runGepa(d, settings, 'skill', fixtures);
  assert.equal(pool.stoppedBecause, 'spend cap reached');
});

test('an error mid-step ends the run and keeps the pool', async () => {
  let n = 0;
  const d = deps({
    propose: async (parent) => {
      n += 1;
      if (n === 3) throw new Error('boom');
      return `${parent}+`;
    },
  });
  const pool = await runGepa(d, settings, 'skill', fixtures);
  assert.equal(pool.stoppedBecause, 'stopped by an error: boom');
  assert.ok(pool.texts.size >= 2, 'children accepted before the error are kept');
});

test('a child identical to a pool member is not rescored', async () => {
  const d = deps({ propose: async () => 'skill' });
  const pool = await runGepa(d, { ...settings, maxIterations: 4 }, 'skill', fixtures);
  assert.equal(pool.texts.size, 1);
  assert.equal(pool.metricCalls, fixtures.length);
});

test('the metric-call limit holds inside a step, not only between steps', async () => {
  const limit = fixtures.length + 3;
  const d = deps();
  const pool = await runGepa(d, { maxMetricCalls: limit, minibatchSize: 2, maxIterations: 50 }, 'skill', fixtures);
  assert.ok(pool.metricCalls <= limit, `${pool.metricCalls} scored cases, limit ${limit}`);
  assert.equal(pool.stoppedBecause, 'metric-call budget used');
});

test('a failure while scoring the original ends the run with a reason instead of throwing', async () => {
  const d = deps({ scoreCase: async () => Promise.reject(new Error('sandbox could not start')) });
  const pool = await runGepa(d, settings, 'skill', fixtures);
  assert.ok(pool.stoppedBecause.startsWith(ORIGINAL_UNSCORED), pool.stoppedBecause);
  assert.equal(pool.trainScores.size, 0);
});
