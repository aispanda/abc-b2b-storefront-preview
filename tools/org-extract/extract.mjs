#!/usr/bin/env node
// Measure named parts on the live org or on our built Storybook.
//   node tools/org-extract/extract.mjs --side org     [--page ORG-001] [--discover]
//   node tools/org-extract/extract.mjs --side replica
// Private inputs, never in the repo:
//   ORG_BASE_URL  https://<my-domain>.lightning.force.com
//   ORG_PRIVATE   folder holding state.json (Playwright storageState) and
//                 records.json, for example {"Account":"001...","Order":"801..."}
//   SCREENSHOT_LIBRARY  folder for images
// Facts go to fixtures/registers/org-measurements.csv. Images stay in the library.
// Only navigates, hovers, focuses and clicks the `activate` tab. It never saves.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import {
  HEADERS, NEUTRAL_CSS, ORG_VIEWPORTS, isLandmark, measureSettled, readRegister,
  registerPath, replicaSelector, splitPseudo, toCsv,
} from './lib.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const need = (name) => process.env[name] || (() => { throw new Error(`${name} is not set`); })();
const side = arg('--side');
const onlyPage = arg('--page');
const discover = process.argv.includes('--discover');

function targetUrl(capture, records) {
  if (side === 'replica')
    return `${process.env.REPLICA_BASE_URL || 'http://127.0.0.1:6006'}/iframe.html?id=${capture.storyId}&viewMode=story`;
  return need('ORG_BASE_URL').replace(/\/$/, '') + capture.orgPath.replace(/\{(\w+)\}/g, (_, object) => {
    if (!records[object]) throw new Error(`records.json has no ${object} id`);
    return records[object];
  });
}

// Class and role outline used to confirm selectors. Prints no record text.
async function printOutline(root) {
  const seen = await root.locator('[class*="slds-"], [role]').filter({ visible: true }).evaluateAll((els) => {
    const out = {};
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const cls = [...el.classList].filter((c) => c.startsWith('slds-')).join('.');
      const key = `${el.localName}${cls ? `.${cls}` : ''}${el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : ''}`;
      out[key] ??= { count: 0, box: [r.x, r.y, r.width, r.height].map(Math.round).join(' ') };
      out[key].count += 1;
    }
    return out;
  });
  for (const [key, v] of Object.entries(seen)) console.log(`${v.count}\t${v.box}\t${key}`);
}

// Reports are public: no org address or record id may reach the console.
const redact = (text) => String(text).split('\n')[0].replace(/https?:\/\/\S+/g, '<url>');

// Table landmarks are compared as header + first body row. A live org table
// element can exclude its sticky header from its own box, while the replica
// contains every fixture row; comparing the whole table therefore reports a
// data-count SIZE instead of a style diff.
async function screenshotLandmark(page, root, locator, file) {
  if (root !== page || await locator.evaluate((el) => el.tagName !== 'TABLE')) {
    await locator.screenshot({ path: file, style: NEUTRAL_CSS });
    return;
  }
  const clip = await locator.evaluate((table) => {
    const rect = (el) => el.getBoundingClientRect();
    const visible = (el) => { const r = rect(el); return r.width > 0 && r.height > 0; };
    const header = [];
    const thead = table.querySelector('thead');
    if (thead) {
      for (const th of thead.querySelectorAll('th')) {
        if (visible(th)) header.push(rect(th));
        else for (const child of th.querySelectorAll('*')) if (visible(child)) header.push(rect(child));
      }
      if (!header.length && visible(thead)) header.push(rect(thead));
    }
    const firstRow = table.querySelector('tbody tr');
    const rowBox = firstRow && visible(firstRow) ? rect(firstRow) : null;
    const boxes = rowBox ? [...header, rowBox] : header;
    if (!boxes.length) return null;
    const tableBox = rect(table);
    const top = Math.min(...boxes.map((r) => r.top));
    const bottom = Math.max(...boxes.map((r) => r.bottom));
    return { x: tableBox.x, y: top, width: tableBox.width, height: bottom - top };
  });
  if (!clip) { await locator.screenshot({ path: file, style: NEUTRAL_CSS }); return; }
  await page.screenshot({ path: file, clip, style: NEUTRAL_CSS });
}

async function main() {
  if (!['org', 'replica'].includes(side)) throw new Error('--side org|replica is required');
  const isOrg = side === 'org';
  const library = need('SCREENSHOT_LIBRARY');
  const records = isOrg ? JSON.parse(fs.readFileSync(path.join(need('ORG_PRIVATE'), 'records.json'), 'utf8')) : {};
  const parts = readRegister('selectors');
  const captures = readRegister('org-captures')
    .filter((c) => (!onlyPage || c.orgPageId === onlyPage) && (isOrg || c.storyId));
  const capturedAt = new Date().toISOString().slice(0, 10);
  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({
    deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'America/New_York',
    colorScheme: 'light', reducedMotion: 'reduce',
    ...(isOrg ? { storageState: path.join(need('ORG_PRIVATE'), 'state.json') } : {}),
  });
  const measured = []; const problems = [];
  try {
    for (const viewport of discover ? ORG_VIEWPORTS.slice(0, 1) : ORG_VIEWPORTS) for (const capture of captures) {
      const [width, height] = viewport.split('x').map(Number);
      const diffDir = path.join(library, 'diff', side, viewport);
      fs.mkdirSync(diffDir, { recursive: true });
      const name = `${capture.orgPageId}/${capture.stateId} ${viewport}`;
      const mine = parts.filter((p) => p.orgPageId === capture.orgPageId && p.stateId === capture.stateId
        && (isOrg || p.gate !== 'off'));
      if (!mine.length) continue;
      const page = await context.newPage();
      await page.setViewportSize({ width, height });
      try {
        const url = targetUrl(capture, records);
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);
        if (isOrg && new URL(page.url()).host !== new URL(url).host)
          throw Object.assign(new Error('session expired: refresh state.json'), { fatal: true });
        if (isOrg && capture.activate) await page.locator(capture.activate).first().click({ timeout: 20000 });
        const root = isOrg && capture.frame ? page.frameLocator(capture.frame) : page;
        if (discover) { console.log(`# ${name}`); await page.waitForTimeout(8000); await printOutline(root); continue; }
        const selectorOf = isOrg ? (p) => p.orgSelector : replicaSelector;
        const { rows, missing } = await measureSettled(page, root, mine, selectorOf);
        missing.forEach((id) => problems.push(`${name} ${id}: no visible match`));
        measured.push(...rows.map((r) => ({ ...r, viewport, capturedAt })));
        for (const part of mine.filter((p) => isLandmark(p) && p.tier === 'exact' && !missing.includes(p.partId))) {
          const landmark = root.locator(splitPseudo(selectorOf(part)).selector).filter({ visible: true }).first();
          await screenshotLandmark(page, root, landmark, path.join(diffDir, `${part.partId}.png`));
        }
        if (isOrg) {
          const dir = path.join(library, 'salesforce-reference', capture.orgPageId, 'page', width < 768 ? 'mobile' : 'desktop');
          fs.mkdirSync(dir, { recursive: true });
          await page.screenshot({ path: path.join(dir, `${capturedAt}__org__${capture.stateId}__${viewport}.png`) });
        }
        console.log(`${name}: parts=${mine.length - missing.length}/${mine.length} values=${rows.length}`);
      } catch (error) {
        if (error.fatal) throw error;
        problems.push(`${name}: ${redact(error.message)}`);
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
  if (discover) return;
  if (isOrg) {
    // Replace only what was measured now; an unreachable page keeps its last facts.
    const key = (r) => `${r.partId}|${r.viewport}|${r.prop}`;
    const merged = new Map(readRegister('org-measurements').map((r) => [key(r), r]));
    measured.forEach((r) => merged.set(key(r), r));
    const rows = [...merged.values()].sort((a, b) => (key(a) < key(b) ? -1 : 1));
    fs.writeFileSync(registerPath('org-measurements'), toCsv(HEADERS['org-measurements'], rows));
    const found = new Set(measured.map((r) => r.partId));
    fs.writeFileSync(registerPath('selectors'), toCsv(HEADERS.selectors,
      parts.map((p) => (found.has(p.partId) ? { ...p, status: 'verified-org' } : p))));
  }
  console.log(`${side}: values=${measured.length} problems=${problems.length}`);
  problems.forEach((p) => console.error(`GAP ${p}`));
  if (problems.length) process.exitCode = 1;
}

main().catch((error) => { console.error(`STOP ${redact(error.message)}`); process.exit(3); });
