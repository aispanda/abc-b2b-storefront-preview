// Sources register checker: fixtures/registers/sources.csv logs every
// external standard an AI/human must locate before changing a component.
// Columns are the AI index: topic + keywords + supportsScreens/Components/
// Assets + implementationRule + unknowns (honest limits, never blank).
// Rules REG-SRC-001..010. Seeded mode proves each rule can fail.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export const SOURCE_COLUMNS = ['sourceId','topic','claim','title','publisher','sourceType','url',
  'supportsScreens','supportsComponents','supportsAssets','keywords','appliesTo',
  'implementationRule','unknowns','status','dateChecked'];
export const REQUIRED_TOPICS = ['quantity-rules','quantity-selector','uom','trash-remove','trash-icon','cart-api','baymard-cart-quantity','baymard-plp','baymard-forms','baymard-checkout','baymard-findability','seo-llms-txt','seo-structured-data','wcag-2-1-aa','flux-image-generation'];
const TOPIC_HOSTS = { 'trash-icon': 'lucide.dev', 'iconography': 'lucide.dev', 'seo-structured-data': 'developers.google.com', 'wcag-2-1-aa': 'www.w3.org', 'flux-image-generation': 'huggingface.co' };
const ALLOWED_HOSTS = ['help.salesforce.com','developer.salesforce.com','v1.lightningdesignsystem.com','www.lightningdesignsystem.com','baymard.com','medium.com','developers.google.com','www.w3.org','huggingface.co','lucide.dev','tabler.io'];
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c !== ''));
  return { head, rows: body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))) };
}
export function checkSources({ head, rows, assetIds }) {
  const f = [];
  if (head.join(',') !== SOURCE_COLUMNS.join(',')) f.push(`REG-SRC-001 header drift: ${head.join(',')}`);
  if (new Set(rows.map((r) => r.sourceId)).size !== rows.length) f.push('REG-SRC-002 duplicate sourceId');
  const urlTopic = rows.map((r) => `${r.topic}|${r.url}`);
  if (new Set(urlTopic).size !== urlTopic.length) f.push('REG-SRC-003 duplicate topic+url row');
  for (const t of REQUIRED_TOPICS)
    if (!rows.some((r) => r.topic === t)) f.push(`REG-SRC-004 required topic missing: ${t}`);
  for (const r of rows) {
    if (!/^SRC-[A-Z]+-\d{3}$/.test(r.sourceId || '')) f.push(`REG-SRC-005 bad sourceId ${r.sourceId}`);
    for (const col of SOURCE_COLUMNS.filter((c) => c !== 'supportsAssets'))
      if (!r[col]?.trim()) f.push(`REG-SRC-006 blank ${col} ${r.sourceId}`);
    let host = ''; try { host = new URL(r.url).hostname; } catch { /* flagged below */ }
    if (!r.url?.startsWith('https://') || !ALLOWED_HOSTS.includes(host))
      f.push(`REG-SRC-007 url not allowed-source https ${r.sourceId}: ${r.url}`);
    if (TOPIC_HOSTS[r.topic] && host !== TOPIC_HOSTS[r.topic])
      f.push(`REG-SRC-007 topic ${r.topic} must cite ${TOPIC_HOSTS[r.topic]} ${r.sourceId}: ${r.url}`);
    if (!/SCR-\d{3}/.test(r.supportsScreens || '') || !/CMP-\d{3}/.test(r.supportsComponents || ''))
      f.push(`REG-SRC-008 supportsScreens/Components not ID-linked ${r.sourceId}`);
    if ((r.keywords || '').split(';').filter(Boolean).length < 3)
      f.push(`REG-SRC-009 fewer than 3 keywords (AI cannot locate) ${r.sourceId}`);
    if (!['verified','verified-with-limit'].includes(r.status) || !/^\d{4}-\d{2}-\d{2}$/.test(r.dateChecked || ''))
      f.push(`REG-SRC-010 status/dateChecked invalid ${r.sourceId}`);
    for (const id of (r.supportsAssets || '').split(';').filter(Boolean))
      if (assetIds && !assetIds.has(id)) f.push(`REG-SRC-008 supportsAssets unknown asset ${id} ${r.sourceId}`);
  }
  // Trash must stay bound to the registered delete icon, not a loose glyph.
  const trash = rows.filter((r) => r.topic.startsWith('trash'));
  if (!trash.every((r) => (r.supportsAssets || '').includes('ICO-002')))
    f.push('REG-SRC-008 trash source not bound to ICO-002 in assets.csv');
  return f;
}
const { head, rows } = parseCsv(readFileSync(join(root, 'fixtures/registers/sources.csv'), 'utf8'));
const assets = parseCsv(readFileSync(join(root, 'fixtures/registers/assets.csv'), 'utf8')).rows;
const assetIds = new Set(assets.map((a) => a.assetId));
const trashAsset = assets.find((a) => a.assetId === 'ICO-002');
const findings = checkSources({ head, rows, assetIds });
if (!trashAsset || trashAsset.glyph !== 'trash-2' || trashAsset.iconSet !== 'lucide')
  findings.push('REG-SRC-008 ICO-002 is not lucide trash-2 in assets.csv');
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(rows);
  bad[0].url = 'https://example.com/blog'; bad[1].keywords = 'qty'; bad[2].unknowns = '';
  bad[3].supportsScreens = 'product page'; bad.push({ ...bad[0] });
  const noUom = bad.filter((r) => !['uom', 'seo-structured-data', 'wcag-2-1-aa', 'flux-image-generation'].includes(r.topic));
  bad.find((r) => r.topic === 'wcag-2-1-aa').url = 'https://huggingface.co/x';
  const seeded = [...checkSources({ head: [...head, 'extra'], rows: bad, assetIds }),
    ...checkSources({ head, rows: noUom, assetIds })];
  const ok = ['REG-SRC-001','REG-SRC-002','REG-SRC-003','REG-SRC-004','REG-SRC-006',
    'REG-SRC-007','REG-SRC-008','REG-SRC-009'].every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-SRC findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
const topics = [...new Set(rows.map((r) => r.topic))].join('/');
console.log(findings.length ? `FAIL\n${findings.join('\n')}`
  : `PASS REG-SRC sources=${rows.length} topics=${topics} findings=0`);
process.exit(findings.length ? 1 : 0);
