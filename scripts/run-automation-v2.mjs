#!/usr/bin/env node
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildPageContract } from './check-page-contracts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.env.AUTOMATION_V2_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'automation-v2-'));
fs.mkdirSync(outDir, { recursive: true });
const indexPath = path.join(root, 'storybook-static/index.json');

function fail(message, stdout = '', stderr = '') {
  if (stdout) console.error(stdout);
  if (stderr) console.error(stderr);
  throw new Error(message);
}

function runNode(label, script, args) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.status !== 0) fail(`${label} exited ${result.status}`, result.stdout || '', result.stderr || '');
  return result.stdout;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : null;
      server.close(() => (port ? resolve(port) : reject(new Error('could not allocate free port'))));
    });
  });
}

async function main() {
  if (!fs.existsSync(indexPath)) fail('storybook-static/index.json missing; run build-storybook first');
  const contractPath = path.join(outDir, 'contract.json');
  fs.writeFileSync(contractPath, JSON.stringify(buildPageContract()));
  const gateOutput = runNode('gate', 'tools/automation-v2/gate.mjs', ['storybook-static/index.json', contractPath]);
  fs.writeFileSync(path.join(outDir, 'gate-result.json'), gateOutput);
  const gate = JSON.parse(gateOutput);
  if (gate.result !== 'PASS' || (gate.errors || []).length) fail('automation v2 gate did not pass', gateOutput);
  if (gate.storyCount !== gate.contractStoryCount + gate.additionalStoryCount) fail('automation v2 gate inventory counts are inconsistent', gateOutput);
  console.log(`PASS automation-v2 gate: baseline=${gate.baseline} stories=${gate.storyCount} contractStories=${gate.contractStoryCount} additionalStories=${gate.additionalStoryCount} errors=0`);

  const seedsOutput = runNode('seeds', 'tools/automation-v2/seeds.mjs', ['scripts/lib/page-contract-checker.mjs']);
  fs.writeFileSync(path.join(outDir, 'seed-result.json'), seedsOutput);
  const seeds = JSON.parse(seedsOutput);
  if (seeds.result !== 'PASS' || seeds.caught !== 40) fail('automation v2 seeds did not catch 40 mutations', seedsOutput);
  console.log(`PASS automation-v2 seeds: caught=${seeds.caught} missedByV1Contract=${seeds.missedByV1Contract}`);

  const port = await freePort();
  const server = spawn(process.execPath, ['scripts/serve-storybook.mjs', String(port), '127.0.0.1'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverStderr = '';
  server.stderr.on('data', (chunk) => { serverStderr += chunk; });
  try {
    const started = Date.now();
    let ready = false;
    while (Date.now() - started < 30000) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/index.json`);
        if (response.ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    if (!ready) fail('artifact server did not become ready', '', serverStderr);

    const live = spawnSync(process.execPath, ['tools/automation-v2/live.mjs'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        USE_CHROME: process.env.USE_CHROME || '1',
        AUTOMATION_V2_PORT: String(port),
      },
      timeout: 300000,
      maxBuffer: 20 * 1024 * 1024,
    });
    fs.writeFileSync(path.join(outDir, 'artifact-result.json'), live.stdout || '');
    if (live.status !== 0) fail(`artifact live exited ${live.status}`, live.stdout || '', live.stderr || '');
    const artifact = JSON.parse(live.stdout);
    if (artifact.result !== 'PASS' || artifact.blocked || (artifact.failures || []).length || artifact.observations !== 272) {
      fail('artifact live did not pass 272 observations', live.stdout || '');
    }
    console.log(`PASS automation-v2 artifact: observations=${artifact.observations} failures=0 baseline=${artifact.baseline}`);
    console.log(`Evidence directory: ${outDir}`);
    console.log('RESULT: PASS automation-v2');
  } finally {
    server.kill('SIGTERM');
  }
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  console.error('RESULT: FAIL automation-v2');
  process.exit(1);
}
