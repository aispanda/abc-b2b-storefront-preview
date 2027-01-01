#!/usr/bin/env node
// Generates src/generated/seo-metadata.json + public/sitemap.xml +
// public/robots.txt + public/llms.txt from fixtures/registers/seo-metadata.csv (human-edited)
// and fixtures/slice-products.json (catalog instances for the sitemap).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, buildSitemap, buildRobots, buildLlmsTxt, SEO_ORIGIN } from './lib/seo-register.mjs';
const root = new URL('..', import.meta.url).pathname;
const rows = parseCsv(readFileSync(join(root, 'fixtures/registers/seo-metadata.csv'), 'utf8'));
const { products } = JSON.parse(readFileSync(join(root, 'fixtures/slice-products.json'), 'utf8'));
const outputs = {
  'src/generated/seo-metadata.json': `${JSON.stringify({ generatedBy: 'scripts/generate-seo.mjs', source: 'fixtures/registers/seo-metadata.csv', origin: SEO_ORIGIN, rows }, null, 2)}\n`,
  'public/sitemap.xml': buildSitemap({ rows, products }),
  'public/robots.txt': buildRobots({ rows }),
  'public/llms.txt': buildLlmsTxt({ rows, products }),
};
if (process.argv.includes('--check')) {
  const drift = Object.entries(outputs).filter(([p, c]) => !existsSync(join(root, p)) || readFileSync(join(root, p), 'utf8') !== c);
  if (drift.length) { console.error(`FAIL seo generate drift: ${drift.map(([p]) => p).join(', ')} (run node scripts/generate-seo.mjs)`); process.exit(1); }
  console.log(`PASS seo generate:check rows=${rows.length}`);
} else {
  for (const [p, c] of Object.entries(outputs)) { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), c); console.log(`WROTE ${p}`); }
}
