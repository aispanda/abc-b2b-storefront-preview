#!/usr/bin/env node
// Generates src/generated/ui-copy.json from fixtures/registers/ui-copy.csv
// (human-edited, key,text,screenIds,componentIds,notes — same schema as upstream ui-copy.csv).
// Never hand-edit the generated JSON; edit the CSV and regenerate.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';
const root = new URL('..', import.meta.url).pathname;
const rows = parseCsv(readFileSync(join(root, 'fixtures/registers/ui-copy.csv'), 'utf8'));
const copy = Object.fromEntries(rows.map((r) => [r.key, r.text]));
const out = `${JSON.stringify({ generatedBy: 'scripts/generate-ui-copy.mjs',
  source: 'fixtures/registers/ui-copy.csv', copy }, null, 2)}\n`;
const path = join(root, 'src/generated/ui-copy.json');
if (process.argv.includes('--check')) {
  if (!existsSync(path) || readFileSync(path, 'utf8') !== out) {
    console.error('FAIL ui-copy generate drift: src/generated/ui-copy.json (run node scripts/generate-ui-copy.mjs)');
    process.exit(1);
  }
  console.log(`PASS ui-copy generate:check rows=${rows.length}`);
} else { writeFileSync(path, out); console.log(`WROTE src/generated/ui-copy.json rows=${rows.length}`); }
