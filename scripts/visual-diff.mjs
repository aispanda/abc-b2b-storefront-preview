#!/usr/bin/env node
// Local only: compares the text-free landmark images from both extractor runs
// with odiff. A landmark may never get worse than its best recorded result.
import fs from 'node:fs';
import path from 'node:path';
import { compare } from 'odiff-bin';
import { HEADERS, ORG_VIEWPORTS, TOKEN_VIEWPORT, readRegister, registerPath, toCsv } from '../tools/org-extract/lib.mjs';

const SLACK = 0.2; // percentage points, covers antialiasing noise
const library = process.env.SCREENSHOT_LIBRARY;
if (!library) { console.error('STOP SCREENSHOT_LIBRARY is not set'); process.exit(3); }
const dir = (side, viewport) => path.join(library, 'diff', side, viewport);
const pngDims = (file) => {
  const b = fs.readFileSync(file);
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
};
const best = new Map(readRegister('visual-ratchet').map((r) => [`${r.partId}|${r.viewport}`, r]));
let failed = 0; let pairs = 0;
const files = ORG_VIEWPORTS.flatMap((viewport) => (fs.existsSync(dir('org', viewport))
  ? fs.readdirSync(dir('org', viewport)).filter((f) => f.endsWith('.png')).map((file) => ({ viewport, file })) : []));
for (const { viewport, file } of files) {
  fs.mkdirSync(dir('result', viewport), { recursive: true });
  const gated = viewport === TOKEN_VIEWPORT; // 390x844 is printed, never failed
  const partId = file.slice(0, -4);
  const replica = path.join(dir('replica', viewport), file);
  if (!fs.existsSync(replica)) { console.log(`UNBUILT\t${partId}\t${viewport}`); continue; }
  pairs += 1;
  const r = await compare(path.join(dir('org', viewport), file), replica, path.join(dir('result', viewport), file),
    { threshold: 0.1, antialiasing: true, failOnLayoutDiff: true });
  if (!r.match && r.reason === 'layout-diff') {
    console.log(`SIZE\t${partId}\t${viewport}\tbox differs; org(expected) ${pngDims(path.join(dir('org', viewport), file))} replica(actual) ${pngDims(replica)}; fix the measured height or width first`);
    if (gated) failed += 1;
    continue;
  }
  const pct = r.match ? 0 : Math.round(r.diffPercentage * 100) / 100;
  const key = `${partId}|${viewport}`;
  const was = best.has(key) ? Number(best.get(key).diffPercent) : null;
  const worse = was !== null && pct > was + SLACK;
  if (worse && gated) failed += 1;
  if (was === null || pct < was)
    best.set(key, { partId, viewport, diffPercent: pct, capturedAt: new Date().toISOString().slice(0, 10) });
  console.log(`${worse ? 'WORSE' : 'OK'}\t${partId}\t${viewport}\t${pct}%\tbest ${was ?? 'none'}`);
}
fs.writeFileSync(registerPath('visual-ratchet'), toCsv(HEADERS['visual-ratchet'], [...best.values()]));
console.log(`pairs=${pairs} failed=${failed}`);
process.exit(failed || !pairs ? 1 : 0);
