#!/usr/bin/env node
// REG-VIEW: audience classification + page-composition checker for the
// view-only stage (owner rulings 2027-01-01 21:46/21:57).
//  001 audience/view-tests register header + enum + duplicate rules
//  002 audience covers every selector part exactly once
//  003 an ACTION part rendered in any page composition fails, named
//  004 every VIEW part needs a recorded passing interaction test whose
//      test file exists and contains the named test
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from './lib/seo-register.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIENCE_HEADER = 'partId,audience,notes';
const VIEW_TESTS_HEADER = 'partId,control,testFile,testTitle,result';
const AUDIENCES = new Set(['DISPLAY', 'VIEW', 'ACTION']);

function walk(dir, exts = ['.jsx', '.js', '.tsx']) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { recursive: true })
    .map((entry) => path.join(dir, String(entry)))
    .filter((file) => exts.some((ext) => file.endsWith(ext)));
}

function liveInput() {
  const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
  const audienceText = read('fixtures/registers/audience.csv');
  const viewText = read('fixtures/registers/view-tests.csv');
  const selectors = parseCsv(read('fixtures/registers/selectors.csv'));
  const pendingPath = path.join(ROOT, 'fixtures/registers/pending-measurements.csv');
  const pendingParts = fs.existsSync(pendingPath) ? parseCsv(fs.readFileSync(pendingPath, 'utf8')).map((row) => row.part).filter(Boolean) : [];
  const compositionFiles = [
    ...walk('src/components/admin-explorer'),
    ...walk('src/components/crm'),
    ...walk('src/stories/crm'),
    'src/components/admin/data-table.tsx',
  ].filter((file) => fs.existsSync(path.join(ROOT, file)));
  return {
    audienceHeader: audienceText.split('\n')[0].trim(),
    audienceRows: parseCsv(audienceText),
    viewHeader: viewText.split('\n')[0].trim(),
    viewRows: parseCsv(viewText),
    partIds: new Set(selectors.map((row) => row.partId)),
    pendingIds: new Set(pendingParts),
    composition: Object.fromEntries(compositionFiles.map((file) => [file, read(file)])),
    fileExists: (file) => fs.existsSync(path.join(ROOT, file)),
    fileText: (file) => fs.readFileSync(path.join(ROOT, file), 'utf8'),
  };
}

export function checkViewOnly(input) {
  const findings = [];
  if (input.audienceHeader !== AUDIENCE_HEADER) findings.push(`REG-VIEW-001 audience.csv header drift: ${input.audienceHeader}`);
  if (input.viewHeader !== VIEW_TESTS_HEADER) findings.push(`REG-VIEW-001 view-tests.csv header drift: ${input.viewHeader}`);
  const seen = new Set();
  const byPart = new Map();
  for (const row of input.audienceRows) {
    if (seen.has(row.partId)) findings.push(`REG-VIEW-001 duplicate audience partId ${row.partId}`);
    seen.add(row.partId);
    if (!AUDIENCES.has(row.audience)) findings.push(`REG-VIEW-001 ${row.partId} invalid audience "${row.audience}" (allowed DISPLAY|VIEW|ACTION)`);
    byPart.set(row.partId, row.audience);
  }
  for (const partId of input.partIds) if (!byPart.has(partId)) findings.push(`REG-VIEW-002 selector part ${partId} missing from audience.csv`);
  for (const partId of byPart.keys()) if (!input.partIds.has(partId) && !(input.pendingIds && input.pendingIds.has(partId))) findings.push(`REG-VIEW-002 audience part ${partId} has no selectors.csv row`);

  // Composition check: any known part id quoted in a page-composition source
  // that is ACTION fails, even if it is only conditionally rendered.
  for (const [file, raw] of Object.entries(input.composition)) {
    const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const [partId, audience] of byPart) {
      if (audience !== 'ACTION') continue;
      const escaped = partId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`['"\`]${escaped}['"\`]`).test(source)) {
        findings.push(`REG-VIEW-003 page composition ${file} renders ACTION part ${partId}; excluded from pages in this stage`);
      }
    }
  }

  const viewParts = new Set([...byPart].filter(([, audience]) => audience === 'VIEW').map(([partId]) => partId));
  const passing = new Map();
  for (const row of input.viewRows) {
    if (!byPart.has(row.partId)) findings.push(`REG-VIEW-004 view-tests row ${row.control} references unknown part ${row.partId}`);
    if (byPart.get(row.partId) !== 'VIEW') findings.push(`REG-VIEW-004 view-tests row ${row.control} references ${row.partId} which is not VIEW`);
    if (!row.testFile || !input.fileExists(row.testFile)) findings.push(`REG-VIEW-004 view control ${row.partId}/${row.control} test file missing: ${row.testFile}`);
    else if (!row.testTitle || !input.fileText(row.testFile).includes(row.testTitle)) findings.push(`REG-VIEW-004 view control ${row.partId}/${row.control} test title not found in ${row.testFile}: ${row.testTitle}`);
    if (String(row.result).toLowerCase() === 'pass' && row.partId && row.control) {
      if (!passing.has(row.partId)) passing.set(row.partId, []);
      passing.get(row.partId).push(row.control);
    } else {
      findings.push(`REG-VIEW-004 view control ${row.partId}/${row.control} has no passing interaction test on record`);
    }
  }
  for (const partId of viewParts) {
    if (!passing.has(partId) || !passing.get(partId).length) {
      findings.push(`REG-VIEW-004 VIEW part ${partId} has no passing interaction test on record`);
    }
  }
  return findings;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const input = liveInput();
  if (process.argv.includes('--seeded')) {
    const seeded = {
      ...input,
      composition: {
        ...input.composition,
        'src/components/crm/seeded-action.jsx': 'export const SeededAction = () => <div data-part="Chatter.publisher" />;',
      },
      viewRows: input.viewRows.filter((row) => row.partId !== 'SchemaListView.searchBox'),
    };
    const caught = checkViewOnly(seeded);
    const hasAction = caught.some((f) => f.startsWith('REG-VIEW-003') && f.includes('Chatter.publisher'));
    const hasViewGap = caught.some((f) => f.startsWith('REG-VIEW-004') && f.includes('SchemaListView.searchBox'));
    const live = checkViewOnly(input);
    const ok = hasAction && hasViewGap && !live.length;
    console.log(ok
      ? `PASS seeded REG-VIEW caught=2 action=Chatter.publisher viewGap=SchemaListView.searchBox live=0`
      : `FAIL seeded REG-VIEW action=${hasAction} viewGap=${hasViewGap} live=${live.length}\n${caught.join('\n')}`);
    process.exit(ok ? 0 : 1);
  }
  const findings = checkViewOnly(input);
  if (findings.length) {
    console.error(`FAIL REG-VIEW\n${findings.join('\n')}`);
    process.exit(1);
  }
  const counts = input.audienceRows.reduce((acc, row) => {
    acc[row.audience] = (acc[row.audience] || 0) + 1;
    return acc;
  }, {});
  console.log(`PASS REG-VIEW parts=${input.audienceRows.length} display=${counts.DISPLAY || 0} view=${counts.VIEW || 0} action=${counts.ACTION || 0} viewTests=${input.viewRows.length}`);
}
