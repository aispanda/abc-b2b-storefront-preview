#!/usr/bin/env node
// Compares org-measurements.csv with the token each value is mapped to in
// selectors.csv. Default: report. --apply: writes candidate rows in tokens.csv
// and marks them verified-org. Locked and non-candidate rows are never written.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LOCKED_TOKENS, TOKEN_VIEWPORT, normalise, parseProps, readRegister, registerPath, sameValue, toCsv, tokenResolver,
} from '../tools/org-extract/lib.mjs';

export function reconcile({ parts, measurements, tokens, resolve }) {
  const observed = new Map();
  for (const part of parts) for (const { prop, token } of parseProps(part.props)) {
    if (!token) continue;
    for (const m of measurements.filter((r) => r.partId === part.partId && r.prop === prop))
      observed.set(token, [...(observed.get(token) || []), { ...m, prop }]);
  }
  const next = tokens.map((t) => ({ ...t }));
  const report = [];
  for (const [name, seen] of observed) {
    const { value, prop, capturedAt } = seen[0];
    const current = resolve(name);
    if (seen.some((s) => !sameValue(prop, s.value, value))) {
      report.push(['CONFLICT', name, current, seen.map((s) => `${s.partId}=${s.value}`).join(' ')]); continue;
    }
    const same = current !== undefined && sameValue(prop, current, value);
    if (LOCKED_TOKENS.has(name)) { report.push([same ? 'MATCH' : 'LOCKED', name, current, value]); continue; }
    const row = next.find((t) => t.name === name);
    if (!row) { report.push([same ? 'MATCH' : 'UPSTREAM', name, current, value]); continue; }
    if (row.source !== 'candidate') { report.push([same ? 'MATCH' : 'REVIEW', name, current, value]); continue; }
    if (!same) {
      // REG-TOK-005: one literal hex lives in one row, others alias it.
      const owner = next.find((t) => t !== row && normalise(t.value) === normalise(value) && /^#/.test(t.value));
      row.value = owner ? `var(${owner.name})` : value;
    }
    row.source = 'verified-org';
    row.notes = `${row.notes}; org ${capturedAt}`;
    report.push([same ? 'CONFIRMED' : 'CHANGED', name, current, value]);
  }
  return { next, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tokens = readRegister('tokens');
  const { next, report } = reconcile({
    parts: readRegister('selectors'), tokens,
    measurements: readRegister('org-measurements').filter((m) => m.viewport === TOKEN_VIEWPORT), resolve: tokenResolver(),
  });
  report.forEach((r) => console.log(r.join('\t')));
  const left = (rows) => rows.filter((t) => t.source === 'candidate').length;
  console.log(`candidate tokens: ${left(tokens)} -> ${left(next)}`);
  if (process.argv.includes('--apply')) {
    fs.writeFileSync(registerPath('tokens'), toCsv('name,value,role,source,notes', next));
    console.log('WROTE tokens.csv; now run npm run generate');
  }
  if (report.some(([kind]) => kind === 'CONFLICT')) process.exit(1);
}
