import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_FILE_CHARS, MAX_TOTAL_CHARS, outputWithFiles } from '../src/written.ts';

test('the reply alone when nothing was written', () => {
  assert.equal(outputWithFiles('  hello \n', []), 'hello');
});

test('written files follow the reply, in path order, each labelled', () => {
  const out = outputWithFiles('Wrote it.', [
    { relativePath: 'b.json', text: '{"b":1}' },
    { relativePath: 'a.json', text: '{"assessment": "possible_hit"}' },
  ]);
  assert.equal(out, 'Wrote it.\n\n=== file: a.json ===\n{"assessment": "possible_hit"}\n\n=== file: b.json ===\n{"b":1}');
});

test('an empty reply still shows the file', () => {
  assert.equal(outputWithFiles('', [{ relativePath: 'x', text: 'y' }]), '=== file: x ===\ny');
});

test('a huge file and a huge total are clipped', () => {
  const one = outputWithFiles('', [{ relativePath: 'x', text: 'z'.repeat(MAX_FILE_CHARS + 10) }]);
  assert.ok(one.endsWith('…[clipped]') && one.length < MAX_FILE_CHARS + 100);
  const many = outputWithFiles('', Array.from({ length: 10 }, (_, i) => ({ relativePath: `f${i}`, text: 'z'.repeat(MAX_FILE_CHARS) })));
  assert.ok(many.length <= MAX_TOTAL_CHARS + 20);
});
