#!/usr/bin/env node
// REG-PAR (proposed rule family): the four extraction registers.
//  001 header drift or duplicate key
//  002 selector row points at a capture or token that does not exist
//  003 part marked verified-org, or gated block, without a desktop org measurement
//  004 measurement with no selector row that asks for it
//  005 replica story missing from the generated CRM catalogue
import fs from 'node:fs';
import path from 'node:path';
import { HEADERS, ORG_VIEWPORTS, ROOT, TOKEN_VIEWPORT, parseProps, readRegister, registerPath, tokenResolver } from '../tools/org-extract/lib.mjs';

const KEYS = {
  selectors: (r) => r.partId, 'org-captures': (r) => `${r.orgPageId}/${r.stateId}`,
  'org-measurements': (r) => `${r.partId}/${r.viewport}/${r.prop}`, 'visual-ratchet': (r) => `${r.partId}/${r.viewport}`,
};
export function checkParity({ headers, rows, storyIds, hasToken }) {
  const f = [];
  for (const [name, expected] of Object.entries(HEADERS)) {
    if (headers[name] !== expected) f.push(`REG-PAR-001 ${name}.csv header drift: ${headers[name]}`);
    const seen = new Set();
    for (const key of rows[name].map(KEYS[name])) {
      if (seen.has(key)) f.push(`REG-PAR-001 ${name}.csv duplicate ${key}`);
      seen.add(key);
    }
  }
  const captures = new Map(rows['org-captures'].map((c) => [KEYS['org-captures'](c), c]));
  const measured = new Set(rows['org-measurements'].map(KEYS['org-measurements']));
  const asked = new Set();
  for (const p of rows.selectors) {
    const enums = { tier: ['exact', 'light'], gate: ['off', 'report', 'block'], status: ['candidate', 'verified-org'], action: ['', 'hover', 'focus'] };
    for (const [k, allowed] of Object.entries(enums))
      if (!allowed.includes(p[k])) f.push(`REG-PAR-002 ${p.partId} ${k} "${p[k]}"`);
    if (!captures.has(`${p.orgPageId}/${p.stateId}`)) f.push(`REG-PAR-002 ${p.partId} no capture ${p.orgPageId}/${p.stateId}`);
    for (const { prop, token } of parseProps(p.props)) {
      const key = `${p.partId}/${TOKEN_VIEWPORT}/${prop}`;
      for (const viewport of ORG_VIEWPORTS) asked.add(`${p.partId}/${viewport}/${prop}`);
      if (token && !hasToken(token)) f.push(`REG-PAR-002 ${p.partId} unknown token ${token}`);
      if ((p.status === 'verified-org' || p.gate === 'block') && !measured.has(key))
        f.push(`REG-PAR-003 ${p.partId} ${prop} has no org measurement`);
    }
  }
  for (const key of measured) if (!asked.has(key)) f.push(`REG-PAR-004 measurement ${key} not asked for`);
  for (const c of rows['org-captures'])
    if (c.storyId && !storyIds.has(c.storyId)) f.push(`REG-PAR-005 ${c.orgPageId}/${c.stateId} story ${c.storyId} missing`);
  return f;
}

const names = Object.keys(HEADERS);
const resolve = tokenResolver();
const live = {
  headers: Object.fromEntries(names.map((n) => [n, fs.readFileSync(registerPath(n), 'utf8').split('\n')[0].trim()])),
  rows: Object.fromEntries(names.map((n) => [n, readRegister(n)])),
  storyIds: new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/crm-pages.json'), 'utf8')).pages.map((p) => p.storyId)),
  hasToken: (t) => resolve(t) !== undefined,
};
if (process.argv.includes('--seeded')) {
  const part = { partId: 'P', orgPageId: 'ORG-001', stateId: 'S', props: 'height:--t', tier: 'exact', gate: 'report', status: 'candidate', action: '' };
  const capture = { orgPageId: 'ORG-001', stateId: 'S', storyId: 'crm-a--b' };
  const base = (over = {}) => ({ headers: { ...HEADERS, ...over.headers },
    rows: { selectors: [part], 'org-captures': [capture], 'org-measurements': [], 'visual-ratchet': [], ...over.rows },
    storyIds: new Set(['crm-a--b']), hasToken: (t) => t === '--t' });
  const seeds = [
    ['REG-PAR-001', base({ headers: { selectors: 'partId' } })],
    ['REG-PAR-001', base({ rows: { selectors: [part, part] } })],
    ['REG-PAR-002', base({ rows: { selectors: [{ ...part, props: 'height:--nope' }] } })],
    ['REG-PAR-002', base({ rows: { selectors: [{ ...part, stateId: 'Other' }] } })],
    ['REG-PAR-003', base({ rows: { selectors: [{ ...part, gate: 'block' }] } })],
    ['REG-PAR-004', base({ rows: { 'org-measurements': [{ partId: 'Gone', viewport: TOKEN_VIEWPORT, prop: 'height' }] } })],
    ['REG-PAR-005', base({ rows: { 'org-captures': [{ ...capture, storyId: 'crm-x--y' }] } })],
  ];
  const caught = seeds.filter(([rule, input]) => checkParity(input).some((x) => x.startsWith(rule))).length;
  const clean = checkParity(base());
  console.log(`${caught === seeds.length && !clean.length ? 'PASS' : 'FAIL'} seeded REG-PAR caught=${caught}/${seeds.length} clean=${clean.length}`);
  process.exit(caught === seeds.length && !clean.length ? 0 : 1);
}
const findings = checkParity(live);
if (findings.length) { console.error(`FAIL REG-PAR\n${findings.join('\n')}`); process.exit(1); }
const count = (k, v) => live.rows.selectors.filter((p) => p[k] === v).length;
console.log(`PASS REG-PAR parts=${live.rows.selectors.length} verified-org=${count('status', 'verified-org')} block=${count('gate', 'block')} report=${count('gate', 'report')} measurements=${live.rows['org-measurements'].length}`);
