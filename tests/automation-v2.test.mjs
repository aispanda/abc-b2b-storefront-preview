import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baselinePath = path.join(root, 'tools/automation-v2/baseline.json');
const baselineBytes = fs.readFileSync(baselinePath);
const baseline = JSON.parse(baselineBytes.toString('utf8'));

test('automation v2 page contract is frozen at PR #22, index inventory is 690, and its 40 seeded mutations catch exact diagnostics', () => {
  assert.equal(baseline.sha, '6c5716284d5f9d702cae3b6b8fa3d2048ac7fa7c');
  assert.equal(
    crypto.createHash('sha256').update(baselineBytes).digest('hex'),
    '4cbf359ab47e32eaaa053ff4e2ab2516819bd3eeed6dba915918617a085d6350',
    'baseline.json content hash must remain pinned; baseline changes require a separate reviewed commit',
  );
  // Full Storybook index inventory: 666 page-contract previews
  // (136 page-state + 530 component-state) plus 15 journey stories
  // (including QuoteRequest), 5 interaction/stress stories and
  // 4 back-office explorer stories.
  assert.equal(baseline.stories.length, 690);
  assert.equal(baseline.inventory.storyCount, 690);
  assert.equal(baseline.inventory.contractStoryCount, 666);
  assert.equal(baseline.contract.totalStoryCount, 666);
  assert.equal(baseline.inventory.additionalStoryCount, 24);
  assert.deepEqual(baseline.inventory.additionalStoriesByImportPath, {
    './src/stories/Phase1Interactions.stories.jsx': 5,
    './src/stories/StorefrontJourney.stories.jsx': 15,
    './src/stories/BackOfficeExplorer.stories.jsx': 4,
  });
  assert.ok(baseline.stories.some(([id]) => id === 'phase-1-journey-components--quote-request'));
  assert.equal(Object.keys(baseline.pages).length, 136);
  const result = spawnSync(process.execPath, ['tools/automation-v2/seeds.mjs', 'scripts/lib/page-contract-checker.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const seeds = JSON.parse(result.stdout);
  assert.equal(seeds.result, 'PASS');
  assert.equal(seeds.caught, 40);
  assert.equal(seeds.missedByV1Contract, 20);
});

test('automation v2 gate passes the frozen baseline index and contract', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'automation-v2-gate-'));
  const entries = Object.fromEntries(baseline.stories.map(([id, importPath, title, type]) => [id, { id, importPath, title, type }]));
  const indexPath = path.join(dir, 'index.json');
  const contractPath = path.join(dir, 'contract.json');
  fs.writeFileSync(indexPath, JSON.stringify({ entries }));
  fs.writeFileSync(contractPath, JSON.stringify(baseline.contract));
  const result = spawnSync(process.execPath, ['tools/automation-v2/gate.mjs', indexPath, contractPath], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const gate = JSON.parse(result.stdout);
  assert.equal(gate.result, 'PASS');
  assert.equal(gate.storyCount, 690);
  assert.equal(gate.contractStoryCount, 666);
  assert.equal(gate.additionalStoryCount, 24);
  assert.deepEqual(gate.errors, []);
});

test('automation v2 gate fails with review status on a mutated candidate contract', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'automation-v2-gate-negative-'));
  const entries = Object.fromEntries(baseline.stories.map(([id, importPath, title, type]) => [id, { id, importPath, title, type }]));
  const indexPath = path.join(dir, 'index.json');
  const contractPath = path.join(dir, 'contract.json');
  const mutated = structuredClone(baseline.contract);
  mutated.pdpFeedback[0].addToCartDisabled = !mutated.pdpFeedback[0].addToCartDisabled;
  fs.writeFileSync(indexPath, JSON.stringify({ entries }));
  fs.writeFileSync(contractPath, JSON.stringify(mutated));
  const result = spawnSync(process.execPath, ['tools/automation-v2/gate.mjs', indexPath, contractPath], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  const gate = JSON.parse(result.stdout);
  assert.equal(gate.result, 'REVIEW');
  assert.ok(gate.errors.some((error) => error.startsWith('pdpFeedback.available/2.addToCartDisabled')));
});

test('automation v2 gate fails with review status on missing, extra and mutated index stories', () => {
  const cases = [
    ['missing', (entries) => { delete entries['phase-1-journey-components--quote-request']; },
      'index.missing.phase-1-journey-components--quote-request'],
    ['extra', (entries) => {
      entries['phase-1-journey-components--seeded-extra'] = {
        id: 'phase-1-journey-components--seeded-extra',
        importPath: './src/stories/StorefrontJourney.stories.jsx',
        title: 'Phase 1/Journey Components',
        type: 'story',
      };
    }, 'index.extra.phase-1-journey-components--seeded-extra'],
    ['mutated', (entries) => {
      entries['phase-1-interactions-stress--stress-card-and-chips'] = {
        ...entries['phase-1-interactions-stress--stress-card-and-chips'],
        title: 'Phase 1/Mutated',
      };
    }, 'index.mutated.phase-1-interactions-stress--stress-card-and-chips'],
  ];
  for (const [name, mutate, expectedError] of cases) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `automation-v2-gate-${name}-`));
    const entries = Object.fromEntries(baseline.stories.map(([id, importPath, title, type]) => [id, { id, importPath, title, type }]));
    mutate(entries);
    const indexPath = path.join(dir, 'index.json');
    const contractPath = path.join(dir, 'contract.json');
    fs.writeFileSync(indexPath, JSON.stringify({ entries }));
    fs.writeFileSync(contractPath, JSON.stringify(baseline.contract));
    const result = spawnSync(process.execPath, ['tools/automation-v2/gate.mjs', indexPath, contractPath], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 1, `${name}: ${result.stdout}\n${result.stderr}`);
    const gate = JSON.parse(result.stdout);
    assert.equal(gate.result, 'REVIEW', name);
    assert.ok(gate.errors.includes('index.membership'), `${name}: ${gate.errors}`);
    assert.ok(gate.errors.includes(expectedError), `${name}: ${gate.errors}`);
  }
});
