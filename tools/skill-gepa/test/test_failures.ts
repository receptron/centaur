import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_CONSECUTIVE_STUDENT_FAILURES, nextFailureStreak, streakIsFatal } from '../src/failures.ts';

test('a success resets the streak and a failure extends it', () => {
  assert.equal(nextFailureStreak(2, false), 0);
  assert.equal(nextFailureStreak(2, true), 3);
});

test('the run stops only once the streak reaches the limit', () => {
  assert.equal(streakIsFatal(MAX_CONSECUTIVE_STUDENT_FAILURES - 1), false);
  assert.equal(streakIsFatal(MAX_CONSECUTIVE_STUDENT_FAILURES), true);
});
