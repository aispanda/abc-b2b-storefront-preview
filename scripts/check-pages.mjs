#!/usr/bin/env node
// REG-PAGE checker (G0): fixtures/registers/pages.csv.
// Rules allocated by the coordinator for G0:
//  001 exact header
//  002 unique (pageId, state)
//  003 mode enum: list, detail, modal, dashboard
//  004 recordSelector grammar (first | none | id:<recordId>) and recordId exists
//      in fixtures/registers/admin-records.json
//  005 every patternId resolves in fixtures/registers/patterns.csv
//  006 state is a story-matrix state of the page-shell fixed by mode:
//      list -> SchemaListView, detail -> SchemaRecordDetail,
//      modal -> SchemaRecordModal, dashboard -> AnalyticsCanvas
//  007 density enum and viewports subset {1280x800, 390x844}
// --seeded proves each rule catches its isolated failure, in memory.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from './lib/seo-register.mjs';

export const PAGES_HEADER = 'pageId,object,mode,recordSelector,patternIds,state,density,viewports';
export const PAGE_SHELLS = Object.freeze({
  list: 'SchemaListView',
  detail: 'SchemaRecordDetail',
  modal: 'SchemaRecordModal',
  dashboard: 'AnalyticsCanvas',
});
const DENSITIES = new Set(['comfy', 'compact']);
const VIEWPORTS = new Set(['1280x800', '390x844']);

export function checkPages({ header, rows = [], patternIds = new Set(), storyStates = new Map(), recordIds = new Set() }) {
  const findings = [];
  if (header !== PAGES_HEADER) findings.push(`REG-PAGE-001 pages.csv header drift: ${header}`);

  const seen = new Map();
  for (const [index, row] of rows.entries()) {
    const rowNo = index + 2;
    const pageId = row.pageId ?? '';
    const state = row.state ?? '';
    if (!pageId || !state) {
      findings.push(`REG-PAGE-002 row ${rowNo} requires non-blank pageId and state`);
    }
    const key = `${pageId}\u0000${state}`;
    if (seen.has(key)) {
      findings.push(`REG-PAGE-002 duplicate (pageId,state) ${pageId}/${state} at rows ${seen.get(key)} and ${rowNo}`);
    } else {
      seen.set(key, rowNo);
    }

    const mode = row.mode ?? '';
    const shell = Object.hasOwn(PAGE_SHELLS, mode) ? PAGE_SHELLS[mode] : null;
    if (!shell) {
      findings.push(`REG-PAGE-003 ${pageId || '(blank)'} invalid mode "${mode}" (allowed: list, detail, modal, dashboard)`);
    }

    const selector = row.recordSelector ?? '';
    if (!/^(first|none|id:.+)$/.test(selector)) {
      findings.push(`REG-PAGE-004 ${pageId}/${state} recordSelector "${selector}" must be first|none|id:<recordId>`);
    } else if (selector.startsWith('id:')) {
      const recordId = selector.slice(3);
      if (!recordIds.has(recordId)) {
        findings.push(`REG-PAGE-004 ${pageId}/${state} recordSelector id:${recordId} not found in admin-records.json`);
      }
    }

    const patternText = row.patternIds ?? '';
    const ids = patternText.split(';');
    if (!patternText || ids.some((id) => !id || !patternIds.has(id))) {
      findings.push(`REG-PAGE-005 ${pageId}/${state} patternIds "${patternText}" must resolve in patterns.csv`);
    }

    if (shell) {
      const allowed = storyStates.get(`CRM/${shell}`) || storyStates.get(shell);
      if (!allowed || !allowed.has(state)) {
        findings.push(`REG-PAGE-006 ${pageId}/${state} state "${state}" is not a ${shell} story-matrix state`);
      }
    }

    if (!DENSITIES.has(row.density)) {
      findings.push(`REG-PAGE-007 ${pageId}/${state} invalid density "${row.density ?? ''}" (allowed: comfy, compact)`);
    }
    const viewportText = row.viewports ?? '';
    const viewports = viewportText.split(';');
    if (!viewportText || viewports.some((viewport) => !VIEWPORTS.has(viewport))) {
      findings.push(`REG-PAGE-007 ${pageId}/${state} viewports "${viewportText}" must be a semicolon-separated subset of 1280x800,390x844`);
    }
  }
  return findings;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8');

function load() {
  const pagesText = read('fixtures/registers/pages.csv');
  const patternIds = new Set(parseCsv(read('fixtures/registers/patterns.csv')).map((row) => row.patternId).filter(Boolean));
  const storyStates = new Map();
  for (const row of parseCsv(read('docs/crm-replication/story-matrix.csv'))) {
    if (!row.storyTitle || !row.state) continue;
    if (!storyStates.has(row.storyTitle)) storyStates.set(row.storyTitle, new Set());
    storyStates.get(row.storyTitle).add(row.state);
  }
  const schema = JSON.parse(read('fixtures/registers/objects-schema.json')).objects || {};
  const records = JSON.parse(read('fixtures/registers/admin-records.json'));
  const recordIds = new Set();
  for (const [collection, list] of Object.entries(records)) {
    if (!Array.isArray(list)) continue;
    const idField = schema[collection]?.idField || 'id';
    for (const record of list) {
      if (!record) continue;
      for (const value of [record[idField], record.id]) {
        if (value != null && value !== '') recordIds.add(String(value));
      }
    }
  }
  return {
    input: {
      header: pagesText.split('\n')[0].trim(),
      rows: parseCsv(pagesText),
      patternIds,
      storyStates,
      recordIds,
    },
  };
}

function main() {
  const { input } = load();
  const findings = checkPages(input);

  if (process.argv.includes('--seeded')) {
    const storyStates = new Map([
      ['CRM/SchemaListView', new Set(['Default', 'Empty'])],
      ['CRM/SchemaRecordDetail', new Set(['Details'])],
      ['CRM/SchemaRecordModal', new Set(['Create'])],
      ['CRM/AnalyticsCanvas', new Set(['Dashboard'])],
    ]);
    const good = {
      pageId: 'orders-list', object: 'orders', mode: 'list', recordSelector: 'none',
      patternIds: 'PAT-HDR-001', state: 'Default', density: 'comfy', viewports: '1280x800;390x844',
    };
    const base = {
      header: PAGES_HEADER,
      rows: [good],
      patternIds: new Set(['PAT-HDR-001']),
      storyStates,
      recordIds: new Set(['ACC-1']),
    };
    const run = (patch = {}, over = {}) => checkPages({
      ...base,
      ...over,
      rows: [{ ...good, ...patch }],
    });
    const seeds = [
      ['REG-PAGE-001', run({}, { header: 'pageId,object' })],
      ['REG-PAGE-002', checkPages({ ...base, rows: [good, { ...good }] })],
      ['REG-PAGE-003', run({ mode: 'grid' })],
      ['REG-PAGE-004', run({ recordSelector: 'firstRecord' })],
      ['REG-PAGE-004', run({ recordSelector: 'id:missing' })],
      ['REG-PAGE-005', run({ patternIds: 'PAT-MISSING' })],
      ['REG-PAGE-006', run({ state: 'Details' })],
      ['REG-PAGE-007', run({ density: 'roomy' })],
      ['REG-PAGE-007', run({ viewports: '1024x768' })],
    ];
    const clean = run();
    const caught = seeds.filter(([rule, got]) => got.some((finding) => finding.startsWith(rule))).length;
    const ok = !clean.length && caught === seeds.length && !findings.length;
    console.log(ok
      ? `PASS seeded REG-PAGE seeds=${seeds.length} caught=${caught} rules=7 clean=0 live=0`
      : `FAIL seeded REG-PAGE caught=${caught}/${seeds.length} clean=${clean.join('; ') || 'none'} live=${findings.join('; ') || 'none'}`);
    process.exit(ok ? 0 : 1);
  }

  if (findings.length) {
    console.error(`FAIL REG-PAGE\n${findings.join('\n')}`);
    process.exit(1);
  }
  console.log(`PASS REG-PAGE pages=${input.rows.length} findings=0`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
