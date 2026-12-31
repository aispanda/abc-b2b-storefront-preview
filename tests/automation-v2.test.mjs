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

test('automation v2 kit is frozen at PR #22 and its 37 seeded mutations catch exact diagnostics', () => {
  assert.equal(baseline.sha, '6c5716284d5f9d702cae3b6b8fa3d2048ac7fa7c');
  assert.equal(
    crypto.createHash('sha256').update(baselineBytes).digest('hex'),
    'c887e2426d370394881b6d5f6971215084eb15e087723dcb7e23241afcffc863',
    'baseline.json content hash must remain pinned; baseline changes require a separate reviewed commit',
  );
  assert.equal(baseline.stories.length, 666);
  assert.equal(Object.keys(baseline.pages).length, 136);
  const result = spawnSync(process.execPath, ['tools/automation-v2/seeds.mjs', 'scripts/lib/page-contract-checker.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const seeds = JSON.parse(result.stdout);
  assert.equal(seeds.result, 'PASS');
  assert.equal(seeds.caught, 37);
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
