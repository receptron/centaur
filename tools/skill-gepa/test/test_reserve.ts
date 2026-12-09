import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HELD_OUT_CANDIDATES_RESERVED, RESERVE_SAFETY_FACTOR, heldOutReserveUsd, searchMustStop } from '../src/reserve.ts';

test('the reserve scales with the observed cost per case and the held-out size', () => {
  const perCase = 0.5;
  assert.equal(heldOutReserveUsd(perCase * 4, 4, 2), perCase * 2 * HELD_OUT_CANDIDATES_RESERVED * RESERVE_SAFETY_FACTOR);
});

test('no training cases or no held-out cases reserve nothing', () => {
  assert.equal(heldOutReserveUsd(3, 0, 2), 0);
  assert.equal(heldOutReserveUsd(3, 4, 0), 0);
});

test('the search stops when one more worst-case call would reach into the reserve', () => {
  assert.equal(searchMustStop(5, 2, 7, 15), false);
  assert.equal(searchMustStop(6.5, 2, 7, 15), true);
});
