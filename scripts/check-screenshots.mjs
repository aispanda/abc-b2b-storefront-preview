#!/usr/bin/env node
// REG-SHOT checker (W0-A): fixtures/registers/screenshots.csv + evidence.csv
// Contracts: docs/crm-replication/contracts.md sections 2-3, 5.
//  001 exact headers, unique SHOT-###/EVD-###, required fields, valid enums
//  002 filePath/domDumpPath exist, sha256 matches bytes, pixel dims match
//  003 screenId resolves (storefront screens fixture or ORG-001..008)
//  004 zero orphan images in docs/screenshots/ and ../evidence/ (private)
//  005 size budget <= 358400 bytes per shot
//  006 domDump JSON parses, tokenCount>0, nodes.length>0;
//      #066afe flagged on storybook/mock-site shots (brand lock #0176d3)
// Screenshots are private demo-org evidence: filePath may be repo-relative,
// evidence-root-relative (../evidence), or library:<path> inside the private
// SCREENSHOT_LIBRARY folder. Never absolute, never public repo copies of org
// shots. Without the library (CI) those rows are counted as library_unchecked. Empty-but-valid registers pass (Wave 1 fills rows).
// --seeded proves each rule can fail, one isolated seed per rule, in memory.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';

export const SHOT_HEADER =
  'shotId,screenId,stateId,viewport,density,sourceType,sourceUrl,filePath,sha256,widthPx,heightPx,bytes,domDumpPath,capturedAt,notes';
export const EVIDENCE_HEADER =
  'evidenceId,pageId,object,viewport,density,sourceType,filePath,sha256,screenshotId,storyId,gapStatus,capturedAt,notes';
const VIEWPORTS = new Set(['1280x800', '390x844']);
const DENSITIES = new Set(['comfy', 'compact']);
const SOURCE_TYPES = new Set(['org-reference', 'storybook', 'mock-site']);
const GAP_STATUSES = new Set(['captured', 'partial', 'blocked']);
const MAX_BYTES = 358400;
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

// Pixel dimensions from file bytes: PNG IHDR, JPEG SOF0-15, WebP VP8/VP8L/VP8X.
export function imageDims(buf) {
  if (buf.length >= 24 && buf.toString('ascii', 1, 4) === 'PNG')
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
    return null;
  }
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8X')
      return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (kind === 'VP8 ')
      return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) };
    }
  }
  return null;
}

// rows/evidenceRows: parsed CSV objects. files: Map path -> Buffer for every
// referenced file that exists (key = row filePath/domDumpPath as written).
// orphans: image paths on disk with no register row.
export function checkScreenshots({ header, rows, evidenceHeader, evidenceRows = [], screenIds, files, orphans = [], hasLibrary = true }) {
  const f = [];
  if (header !== SHOT_HEADER) f.push(`REG-SHOT-001 screenshots.csv header drift: ${header}`);
  if (evidenceHeader !== undefined && evidenceHeader !== EVIDENCE_HEADER)
    f.push(`REG-SHOT-001 evidence.csv header drift: ${evidenceHeader}`);
  const seen = new Set();
  for (const r of rows) {
    if (!/^SHOT-\d{3}$/.test(r.shotId || '')) f.push(`REG-SHOT-001 bad shotId ${r.shotId}`);
    if (seen.has(r.shotId)) f.push(`REG-SHOT-001 duplicate shotId ${r.shotId}`);
    seen.add(r.shotId);
    for (const k of ['screenId', 'stateId', 'viewport', 'density', 'sourceType', 'sourceUrl',
      'filePath', 'sha256', 'widthPx', 'heightPx', 'bytes', 'capturedAt'])
      if (!r[k]) f.push(`REG-SHOT-001 ${r.shotId} blank required ${k}`);
    if (r.viewport && !VIEWPORTS.has(r.viewport)) f.push(`REG-SHOT-001 ${r.shotId} bad viewport ${r.viewport}`);
    if (r.density && !DENSITIES.has(r.density)) f.push(`REG-SHOT-001 ${r.shotId} bad density ${r.density}`);
    if (r.sourceType && !SOURCE_TYPES.has(r.sourceType)) f.push(`REG-SHOT-001 ${r.shotId} bad sourceType ${r.sourceType}`);
    if (r.sha256 && !/^[0-9a-f]{64}$/.test(r.sha256)) f.push(`REG-SHOT-001 ${r.shotId} sha256 not lowercase hex`);
    if (r.capturedAt && Number.isNaN(Date.parse(r.capturedAt))) f.push(`REG-SHOT-001 ${r.shotId} capturedAt not ISO8601`);
    if (r.screenId && !screenIds.has(r.screenId) && !/^ORG-00[1-8]$/.test(r.screenId))
      f.push(`REG-SHOT-003 ${r.shotId} screenId ${r.screenId} unresolved`);
    const buf = files.get(r.filePath);
    const inLibrary = /^library:/.test(r.filePath || '');
    if (r.filePath && (isAbsolute(r.filePath) || /^library:(\/|.*\.\.)/.test(r.filePath)))
      f.push(`REG-SHOT-002 ${r.shotId} filePath must be relative (library:<path>), not ${r.filePath}`);
    if (r.sourceType === 'org-reference' && r.filePath && !inLibrary)
      f.push(`REG-SHOT-002 ${r.shotId} org image must stay in the private library (library:<path>)`);
    if (r.filePath && !buf && (hasLibrary || !inLibrary)) f.push(`REG-SHOT-002 ${r.shotId} filePath missing ${r.filePath}`);
    if (buf) {
      if (sha256(buf) !== r.sha256) f.push(`REG-SHOT-002 ${r.shotId} sha256 mismatch ${r.filePath}`);
      if (buf.length !== Number(r.bytes)) f.push(`REG-SHOT-002 ${r.shotId} bytes ${r.bytes} != actual ${buf.length}`);
      const dims = imageDims(buf);
      if (!dims) f.push(`REG-SHOT-002 ${r.shotId} unparseable image ${r.filePath}`);
      else if (dims.w !== Number(r.widthPx) || dims.h !== Number(r.heightPx))
        f.push(`REG-SHOT-002 ${r.shotId} dims ${r.widthPx}x${r.heightPx} != actual ${dims.w}x${dims.h}`);
      if (buf.length > MAX_BYTES) f.push(`REG-SHOT-005 ${r.shotId} ${buf.length} bytes > ${MAX_BYTES} budget`);
    }
    if (Number(r.bytes) > MAX_BYTES) f.push(`REG-SHOT-005 ${r.shotId} declared bytes ${r.bytes} > ${MAX_BYTES} budget`);
    if (r.domDumpPath) {
      const dump = files.get(r.domDumpPath);
      if (!dump) f.push(`REG-SHOT-002 ${r.shotId} domDumpPath missing ${r.domDumpPath}`);
      else {
        let parsed = null;
        try { parsed = JSON.parse(dump.toString('utf8')); }
        catch { f.push(`REG-SHOT-006 ${r.shotId} domDump not JSON ${r.domDumpPath}`); }
        if (parsed) {
          if (!(parsed.tokenCount > 0)) f.push(`REG-SHOT-006 ${r.shotId} domDump tokenCount not >0`);
          if (!Array.isArray(parsed.nodes) || !parsed.nodes.length)
            f.push(`REG-SHOT-006 ${r.shotId} domDump nodes empty`);
        }
        if (r.sourceType !== 'org-reference' && /#066afe/i.test(dump.toString('utf8')))
          f.push(`REG-SHOT-006 ${r.shotId} #066afe in domDump (brand lock #0176d3)`);
      }
    }
    if (r.sourceType !== 'org-reference' && /#066afe/i.test(r.notes || ''))
      f.push(`REG-SHOT-006 ${r.shotId} #066afe in notes (brand lock #0176d3)`);
  }
  for (const p of orphans) f.push(`REG-SHOT-004 orphan image not in screenshots.csv: ${p}`);
  const evSeen = new Set();
  for (const r of evidenceRows) {
    if (!/^EVD-\d{3}$/.test(r.evidenceId || '')) f.push(`REG-SHOT-001 bad evidenceId ${r.evidenceId}`);
    if (evSeen.has(r.evidenceId)) f.push(`REG-SHOT-001 duplicate evidenceId ${r.evidenceId}`);
    evSeen.add(r.evidenceId);
    if (!/^ORG-00[1-8]$/.test(r.pageId || '')) f.push(`REG-SHOT-001 ${r.evidenceId} bad pageId ${r.pageId}`);
    if (!VIEWPORTS.has(r.viewport)) f.push(`REG-SHOT-001 ${r.evidenceId} bad viewport ${r.viewport}`);
    if (!DENSITIES.has(r.density)) f.push(`REG-SHOT-001 ${r.evidenceId} bad density ${r.density}`);
    if (!SOURCE_TYPES.has(r.sourceType)) f.push(`REG-SHOT-001 ${r.evidenceId} bad sourceType ${r.sourceType}`);
    if (!GAP_STATUSES.has(r.gapStatus)) f.push(`REG-SHOT-001 ${r.evidenceId} bad gapStatus ${r.gapStatus}`);
    if (r.screenshotId && !seen.has(r.screenshotId))
      f.push(`REG-SHOT-003 ${r.evidenceId} screenshotId ${r.screenshotId} unresolved`);
  }
  return f;
}

function listImages(dir, base) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listImages(p, base));
    else if (IMAGE_EXT.test(e.name)) out.push(relative(base, p));
  }
  return out;
}

function main() {
  const root = new URL('..', import.meta.url).pathname;
  const evidenceRoot = join(root, '..', 'evidence');
  const shotText = readFileSync(join(root, 'fixtures/registers/screenshots.csv'), 'utf8');
  const evText = readFileSync(join(root, 'fixtures/registers/evidence.csv'), 'utf8');
  const rows = parseCsv(shotText);
  const evidenceRows = parseCsv(evText);
  const screens = JSON.parse(readFileSync(join(root, 'fixtures/storefront-screens.fixtures.json'), 'utf8'));
  const screenIds = new Set(Object.keys(screens.screens || {}));
  const library = process.env.SCREENSHOT_LIBRARY || '';
  const pages = parseCsv(readFileSync(join(root, 'fixtures/registers/pages.csv'), 'utf8'));
  for (const page of pages) screenIds.add(page.pageId);
  const resolve = (p) => p.startsWith('library:')
    ? [library && join(library, p.slice(8))].find((c) => c && existsSync(c))
    : [p, join(root, p), join(evidenceRoot, p), join(root, '..', p)]
    .find((c) => isAbsolute(c) && existsSync(c) && statSync(c).isFile());
  const files = new Map();
  for (const r of rows) for (const p of [r.filePath, r.domDumpPath]) {
    if (!p || files.has(p)) continue;
    const abs = resolve(p);
    if (abs) files.set(p, readFileSync(abs));
  }
  const registered = new Set(rows.map((r) => r.filePath));
  const onDisk = [
    ...listImages(join(root, 'docs/screenshots'), root),
    ...listImages(evidenceRoot, join(root, '..')),
  ];
  const orphans = onDisk.filter((p) =>
    ![...registered].some((r) => r === p || r.endsWith(`/${p}`) || p.endsWith(`/${r}`)));
  const findings = checkScreenshots({
    header: shotText.split('\n')[0].trim(), rows,
    evidenceHeader: evText.split('\n')[0].trim(), evidenceRows,
    screenIds, files, orphans, hasLibrary: Boolean(library),
  });
  const unchecked = library ? 0 : rows.filter((r) => r.filePath.startsWith('library:')).length;

  if (process.argv.includes('--seeded')) {
    // One isolated seed per rule; synthetic PNG header (dims only) + dump.
    const png = (w, h, pad = 0) => {
      const b = Buffer.alloc(33 + pad);
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
      b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii');
      b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20);
      return b;
    };
    const img = png(1280, 800);
    const dump = Buffer.from(JSON.stringify({ tokenCount: 3, nodes: [{ tag: 'div' }] }));
    const good = {
      shotId: 'SHOT-001', screenId: 'ORG-001', stateId: 'default', viewport: '1280x800',
      density: 'comfy', sourceType: 'org-reference', sourceUrl: 'org:account-list',
      filePath: 'library:ORG-001/shot-1280.png', sha256: sha256(img),
      widthPx: '1280', heightPx: '800', bytes: String(img.length),
      domDumpPath: 'evidence/ORG-001/dom-dump.json',
      capturedAt: '2027-01-01T00:00:00Z', notes: '',
    };
    const base = { header: SHOT_HEADER, evidenceHeader: EVIDENCE_HEADER, evidenceRows: [],
      screenIds, files: new Map([[good.filePath, img], [good.domDumpPath, dump]]), orphans: [] };
    const run = (patch = {}, over = {}) =>
      checkScreenshots({ ...base, rows: [{ ...good, ...patch }], ...over });
    const seeds = [
      ['REG-SHOT-001', run({ density: 'roomy' })],
      ['REG-SHOT-001', run({}, { header: 'shotId,screenId' })],
      ['REG-SHOT-002', run({ sha256: '0'.repeat(64) })],
      ['REG-SHOT-002', run({ widthPx: '390' })],
      ['REG-SHOT-002', run({ filePath: 'library:ORG-001/missing.png' })],
      ['REG-SHOT-002', run({ filePath: '/srv/shot.png' })],
      ['REG-SHOT-002', run({ filePath: 'docs/screenshots/org.png' })],
      ['REG-SHOT-003', run({ screenId: 'ORG-099' })],
      ['REG-SHOT-004', run({}, { orphans: ['evidence/ORG-002/shot-1280.png'] })],
      ['REG-SHOT-005', run({ bytes: String(MAX_BYTES + 1) })],
      ['REG-SHOT-006', run({}, { files: new Map([[good.filePath, img],
        [good.domDumpPath, Buffer.from('{"tokenCount":0,"nodes":[]}')]]) })],
      ['REG-SHOT-006', run({ sourceType: 'storybook' }, { files: new Map([[good.filePath, img],
        [good.domDumpPath, Buffer.from('{"tokenCount":1,"nodes":[{}],"brand":"#066AFE"}')]]) })],
    ];
    const clean = run();
    const caught = seeds.filter(([rule, got]) => got.some((x) => x.startsWith(rule))).length;
    const ok = !clean.length && caught === seeds.length && !findings.length;
    console.log(ok
      ? `PASS seeded REG-SHOT seeds=${seeds.length} caught=${caught} rules=6 clean=0 findings`
      : `FAIL seeded caught=${caught}/${seeds.length} clean=${clean.join('; ')} live=${findings.join('; ')}`);
    process.exit(ok ? 0 : 1);
  }
  if (findings.length) { console.error(`FAIL REG-SHOT\n${findings.join('\n')}`); process.exit(1); }
  console.log(`PASS REG-SHOT shots=${rows.length} evidence=${evidenceRows.length} screens=${screenIds.size} orphans=0 library_unchecked=${unchecked}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
