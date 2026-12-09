import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Budget, BudgetExceeded, failedCallCost, parseReply } from '../src/claude.ts';

test('a call is allowed only while a whole per-call cap still fits under the total', () => {
  const budget = new Budget(5, 2);
  budget.assertRoom();
  budget.charge(3);
  budget.assertRoom();
  budget.charge(0.5);
  assert.throws(() => budget.assertRoom(), BudgetExceeded);
});

test('a per-call cap larger than the total refuses the first call', () => {
  assert.throws(() => new Budget(1, 2).assertRoom(), BudgetExceeded);
});

test('a failed call is charged what it reported, or its whole cap when it reported nothing', () => {
  assert.equal(failedCallCost(0.4, 2), 0.4);
  assert.equal(failedCallCost(0, 2), 2);
});

test('only an object with a string result is a successful reply', () => {
  assert.deepEqual(parseReply('{"result":"ok","total_cost_usd":0.3,"num_turns":2}'), { text: 'ok', costUsd: 0.3, turns: 2, failed: false });
  assert.equal(parseReply('{"total_cost_usd":0.3}').failed, true);
  assert.equal(parseReply('{"total_cost_usd":0.3}').costUsd, 0.3);
  assert.equal(parseReply('not json').failed, true);
  assert.equal(parseReply('null').failed, true);
  assert.equal(parseReply('').failed, true);
});
