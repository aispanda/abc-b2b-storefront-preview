import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { scanText } from './lib/privacy-scanner.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const privatePathFragments = ['/Us' + 'ers/', '/priv' + 'ate/var/', '/ho' + 'me/'];
const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

function trackedFiles() {
  return execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
}

test('public preview text contains no hidden names, private paths or email addresses', () => {
  const hits = [];
  for (const relative of trackedFiles()) {
    const full = path.join(root, relative);
    let text;
    try {
      text = fs.readFileSync(full, 'utf8');
    } catch {
      continue;
    }
    const tokenHits = scanText(text);
    if (tokenHits.length) hits.push(`${relative}: ${tokenHits.length} banned substring hash match(es)`);
    for (const fragment of privatePathFragments) {
      if (text.includes(fragment)) hits.push(`${relative}: private path`);
    }
    if (relative !== 'package-lock.json' && emailPattern.test(text)) hits.push(`${relative}: email address`);
  }
  assert.deepEqual(hits, []);
});
