#!/usr/bin/env node
// VQA-SEO checker: register covers all 30 catalog screens, only public
// catalog indexable, canonical clean, JSON-LD/OG present where indexable,
// sitemap/robots agree with the register. --seeded proves failures fail.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, checkSeoRegister, checkSitemapRobots, buildSitemap, buildRobots } from './lib/seo-register.mjs';
const root = new URL('..', import.meta.url).pathname;
const rows = parseCsv(readFileSync(join(root, 'fixtures/registers/seo-metadata.csv'), 'utf8'));
const screenIds = JSON.parse(readFileSync(join(root, 'src/generated/storefront-pages.json'), 'utf8')).pages.map((p) => p.id);
const { products } = JSON.parse(readFileSync(join(root, 'fixtures/slice-products.json'), 'utf8'));
const sitemap = readFileSync(join(root, 'public/sitemap.xml'), 'utf8');
const robots = readFileSync(join(root, 'public/robots.txt'), 'utf8');
const findings = [...checkSeoRegister({ rows, screenIds }), ...checkSitemapRobots({ rows, sitemap, robots })];
if (sitemap !== buildSitemap({ rows, products })) findings.push('VQA-SEO-009 sitemap.xml drift from register (regenerate)');
if (robots !== buildRobots({ rows })) findings.push('VQA-SEO-010 robots.txt drift from register (regenerate)');
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(rows);
  bad.find((r) => r.screenId === 'SCR-001').indexable = 'true';           // private indexable
  bad.find((r) => r.screenId === 'SCR-002').sitemapInclude = 'true';      // noindex in sitemap
  bad.find((r) => r.screenId === 'SCR-013').canonicalTemplate = '{origin}/category?utm_source=x';
  bad.find((r) => r.screenId === 'SCR-015' && r.indexable === 'true').jsonLdSchemaType = 'none';
  bad.splice(bad.findIndex((r) => r.screenId === 'SCR-027'), 1);          // missing screen
  const seeded = [...checkSeoRegister({ rows: bad, screenIds }),
    ...checkSitemapRobots({ rows, sitemap: sitemap.replace('</urlset>', '<url><loc>https://storefront.example.com/cart</loc></url></urlset>'), robots: robots.replace('Disallow: /orders\n', '') })];
  const ok = ['VQA-SEO-001', 'VQA-SEO-004', 'VQA-SEO-005', 'VQA-SEO-006', 'VQA-SEO-007', 'VQA-SEO-009', 'VQA-SEO-010']
    .every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-SEO findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
if (findings.length) { console.error(`FAIL VQA-SEO\n${findings.join('\n')}`); process.exit(1); }
console.log(`PASS VQA-SEO rows=${rows.length} screens=${screenIds.length} indexable=${rows.filter((r) => r.indexable === 'true').length}`);
