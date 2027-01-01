import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcile } from '../scripts/reconcile-tokens.mjs';
import { normalise, sameValue, tokenResolver } from '../tools/org-extract/lib.mjs';

const token = (name, value, source = 'candidate') => ({ name, value, role: name, source, notes: 'n' });
const run = (tokens, seen) => reconcile({
  tokens, resolve: tokenResolver(tokens.map((t) => `  ${t.name}: ${t.value};`).join('\n')),
  parts: seen.map(([name, , prop], i) => ({ partId: `P${i}`, props: `${prop}:${name}` })),
  measurements: seen.map(([, value, prop], i) => ({ partId: `P${i}`, prop, value, capturedAt: '2027-01-01' })),
});

test('reconcile confirms, changes, aliases and never writes locked or settled rows', () => {
  const { next, report } = run([
    token('--a', '0.25rem'), token('--b', '#111111'), token('--c', '#222222'), token('--d', '5px', 'slice spec'),
    token('--spec-accent-hover', '#0168bd'),
  ], [['--a', '4px', 'height'], ['--b', '#333333', 'color'], ['--c', '#333333', 'color'],
    ['--d', '9px', 'height'], ['--spec-accent-hover', '#066afe', 'color']]);
  assert.deepEqual(report.map(([kind]) => kind), ['CONFIRMED', 'CHANGED', 'CHANGED', 'REVIEW', 'LOCKED']);
  assert.deepEqual(next.map((t) => t.value), ['0.25rem', '#333333', 'var(--b)', '5px', '#0168bd']);
  assert.equal(next[0].source, 'verified-org');
});
test('two parts that disagree about one token are a conflict, not a guess', () => {
  const { next, report } = run([token('--a', '4px')], [['--a', '8px', 'height'], ['--a', '20px', 'height']]);
  assert.equal(report[0][0], 'CONFLICT'); assert.equal(next[0].source, 'candidate');
});
test('values compare in canonical form', () => {
  assert.equal(normalise('rgba(24, 24, 24, 0.5)'), '#18181880');
  assert.ok(sameValue('box-shadow', '0 2px 8px 0 rgba(24,24,24,0.16)', 'rgba(24, 24, 24, 0.16) 0px 2px 8px 0px'));
  assert.ok(sameValue('height', '40.6px', '40px')); assert.ok(!sameValue('height', '42px', '40px'));
  assert.ok(!sameValue('color', '#0176d3', '#066afe'));
});
