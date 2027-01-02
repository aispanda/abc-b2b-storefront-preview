// W0-D checker expansion (evidence side): REG-EVID / REG-TOK /
// REG-RPT-008..010 / REG-WIDGET. Contracts: docs/crm-replication/
// contracts.md §5 (W0-00) + wave0 brief W0-D. Existing checkers
// (REG-RPT-001..007, no-hardcode, tokens, mobile) are unchanged.
//
// Staging: Wave 0 registers (evidence.csv, screenshots.csv,
// chart colours 5-8) land via sibling agents/integrator. Absent
// additions are reported as named GAPs, not failures, so the clean
// tree stays green; `--strict` turns every gap into a failure for
// post-merge enforcement. Anything present is always enforced.
// `--seeded` applies tests/fixtures/checker-seeds/evidence-seeds.json
// (one seed per rule) to a clone and requires every rule to catch.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const maybe = (p) => (existsSync(join(root, p)) ? read(p) : null);

// Renderer subset today (WidgetRenderer.jsx); expand only with a shell.
export const TILE_SUBSET = new Set(['tile/widget', 'tile/container',
  'tile/column', 'tile/row', 'tile/text', 'tile/badge', 'tile/chart',
  'tile/table', 'tile/progress', 'tile/icon']);
// $attrs keys the report engine fills (report-engine.js widgetData).
export const ENGINE_ATTRS = new Set(['title', 'kpiLabel', 'measureLabel',
  'series', 'columns', 'rows', 'chartType']);
// Chart shells actually implemented; chart-types.csv `implemented`
// column (when W0-C/integrator adds it) overrides this set.
export const IMPLEMENTED_CHARTS = new Set(['column', 'table']);
// Pre-Wave-0 storefront patterns predate the evidence register; they are recorded
// explicitly in fixtures/registers/DEFERRED.md as legacy gaps, not silently waived.
export const LEGACY_PATTERN_IDS = new Set(['PAT-QTY-001', 'PAT-REM-001', 'PAT-BUY-001',
  'PAT-CARD-001', 'PAT-FLT-001', 'PAT-FORM-001', 'PAT-CHK-001', 'PAT-NAV-001',
  'PAT-ICO-001', 'PAT-SEO-001', 'PAT-IMG-001']);
const REPORT_KEYS = new Set(['columns', 'groupRows', 'groupColumns',
  'filters', 'summaryFields', 'calculatedFields', 'sort', 'blocks',
  'rowLimit', 'drillDown']);
const TOKEN_SOURCES = /^(verified-org|verified-slds-doc|candidate|slice spec|alias|owner|analytics POC|image spec|SLDS)/;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

export function checkEvidence(input, { strict = false } = {}) {
  const f = []; const gaps = []; const recordedGaps = [];
  const gap = (code, msg) => (strict ? f : gaps).push(`${code} GAP ${msg}`);

  // REG-EVID-004 (proposed) a storyId is a real generated story or is marked
  // pending:<planned id>. Before this rule no CRM evidence or pattern row resolved.
  const checkStory = (owner, storyId) => {
    if (storyId && !storyId.startsWith('pending:') && !input.storyIds.has(storyId))
      f.push(`REG-EVID-004 ${owner} storyId ${storyId} is not a generated story; fix it or mark pending:`);
  };
  for (const p of input.patterns) checkStory(p.patternId, p.storyId);

  // REG-EVID-001 shell/pattern evidenceId+storyId (new Lightning
  // patterns PAT-HDR/PATH/TAB/... must carry both; legacy patterns
  // are a named gap until W0-E/integrator backfills).
  for (const p of input.patterns) {
    const isShell = /^PAT-(HDR|PATH|TAB|REL|ACT|LCH|SRCH|TOAST|MODAL|POP|ACC|PROG|MET|DASH|CHART|RPT|EMPTY|SKEL|EDIT|BULK)-/.test(p.patternId || '');
    if (isShell && (!p.evidenceId || !p.storyId))
      f.push(`REG-EVID-001 ${p.patternId} shell pattern lacks evidenceId/storyId`);
    else if (!p.evidenceId && LEGACY_PATTERN_IDS.has(p.patternId))
      recordedGaps.push(`REG-EVID-001 RECORDED-LEGACY ${p.patternId} legacy storefront pattern evidenceId pending (DEFERRED.md)`);
    else if (!p.evidenceId) gap('REG-EVID-001', `${p.patternId} no evidenceId yet`);
  }
  // REG-EVID-002/003 evidence register rows: hash present+matching,
  // gapStatus honest (captured needs screenshot+hash; partial/blocked
  // needs a named gap in notes).
  if (!input.evidenceRows) gap('REG-EVID-002', 'evidence.csv not landed yet (W0-A)');
  for (const r of input.evidenceRows || []) {
    if (!/^EVD-\d{3}$/.test(r.evidenceId || ''))
      f.push(`REG-EVID-002 evidenceId ${r.evidenceId} not EVD-###`);
    if (r.sha256 && !/^[0-9a-f]{64}$/.test(r.sha256))
      f.push(`REG-EVID-002 ${r.evidenceId} sha256 malformed`);
    if (r.filePath && r.sha256 && input.fileHashes?.[r.filePath]
      && input.fileHashes[r.filePath] !== r.sha256)
      f.push(`REG-EVID-002 ${r.evidenceId} sha256 does not match ${r.filePath}`);
    if (!['captured', 'partial', 'blocked'].includes(r.gapStatus))
      f.push(`REG-EVID-003 ${r.evidenceId} gapStatus ${r.gapStatus} invalid`);
    else if (r.gapStatus === 'captured' && (!r.screenshotId || !r.sha256))
      f.push(`REG-EVID-003 ${r.evidenceId} captured without screenshotId/sha256`);
    else if (r.gapStatus !== 'captured' && !r.notes)
      f.push(`REG-EVID-003 ${r.evidenceId} ${r.gapStatus} without named gap in notes`);
    if (!r.storyId) f.push(`REG-EVID-001 ${r.evidenceId} lacks storyId`);
    checkStory(r.evidenceId, r.storyId);
  }

  // REG-TOK-001 no raw hex/px in shell sources (comments stripped;
  // tokens.generated.css is the register output, exempt by scope).
  for (const [path, src] of Object.entries(input.shellSources)) {
    const clean = stripComments(src);
    for (const m of clean.matchAll(/#[0-9a-fA-F]{3,8}\b/g))
      f.push(`REG-TOK-001 ${path} raw hex ${m[0]} (use tokens.csv)`);
    if (/\.(jsx|js)$/.test(path))
      for (const m of clean.matchAll(/['"`]\d+(\.\d+)?px['"`]/g))
        f.push(`REG-TOK-001 ${path} raw px ${m[0]} (use tokens.csv)`);
  }
  // REG-TOK-002 every token source-tagged; 003 chart colours;
  // 004 accent lock #0176d3 / hover #0168bd, never #066AFE.
  const tokenNames = new Set(input.tokens.map((t) => t.name));
  for (const t of input.tokens)
    if (!TOKEN_SOURCES.test(t.source || ''))
      f.push(`REG-TOK-002 ${t.name} source "${t.source}" not verified-org|verified-slds-doc|candidate|known legacy`);
  for (let i = 1; i <= 4; i++)
    if (!tokenNames.has(`--chart-${i}`)) f.push(`REG-TOK-003 --chart-${i} missing`);
  for (let i = 5; i <= 8; i++)
    if (!tokenNames.has(`--chart-${i}`)) gap('REG-TOK-003', `--chart-${i} not landed yet (W0-B)`);
  // Strip per file: an unmatched /* in one source must not swallow others.
  const allSources = [...Object.values(input.shellSources), input.tokensCss || '',
    input.tokens.map((t) => t.value).join(' ')]
    .map(stripComments).join('\n');
  if (/#066afe/i.test(allSources))
    f.push('REG-TOK-004 #066AFE Cosmos blue present; owner lock is #0176d3');
  if (input.tokensCss && !/--color-accent:\s*#0176d3/i.test(input.tokensCss))
    f.push('REG-TOK-004 --color-accent is not owner-locked #0176d3');
  const hover = input.tokens.find((t) => t.name === '--spec-accent-hover');
  if (hover && hover.value.toLowerCase() !== '#0168bd')
    f.push(`REG-TOK-004 --spec-accent-hover ${hover.value} != #0168bd`);

  // REG-RPT-008 unsupported report fields fail (Duet fix: engine
  // silently ignored groupColumns/filters/blocks/rowLimit).
  for (const [id, report] of Object.entries(input.reports)) {
    for (const k of Object.keys(report))
      if (!REPORT_KEYS.has(k)) f.push(`REG-RPT-008 ${id} unknown field ${k}`);
    if ((report.groupColumns || []).length)
      f.push(`REG-RPT-008 ${id} groupColumns unsupported by engine (matrix not built)`);
    if ((report.blocks || []).length)
      f.push(`REG-RPT-008 ${id} blocks/joined unsupported (dropped by owner)`);
    if (report.rowLimit != null)
      f.push(`REG-RPT-008 ${id} rowLimit unsupported by engine`);
    for (const flt of report.filters || [])
      if (flt.op && flt.op !== 'eq')
        f.push(`REG-RPT-008 ${id} filter op ${flt.op} unsupported (eq only)`);
  }
  // REG-RPT-009 chartType resolves to an implemented shell;
  // REG-RPT-010 component KPI link or named gap + drill-down resolves.
  const implemented = input.chartTypes.some((c) => 'implemented' in c)
    ? new Set(input.chartTypes.filter((c) => c.implemented === 'true').map((c) => c.chartType))
    : IMPLEMENTED_CHARTS;
  for (const [id, dash] of Object.entries(input.dashboards))
    for (const c of dash.components || []) {
      if (!implemented.has(c.chartType))
        f.push(`REG-RPT-009 ${id} ${c.componentId} chartType ${c.chartType} has no implemented shell`);
      if (!c.kpiId && !c.kpiGap)
        f.push(`REG-RPT-010 ${id} ${c.componentId} no kpiId and no named kpiGap`);
      if (c.drillDown && !input.reports[c.drillDown.reportId])
        f.push(`REG-RPT-010 ${id} ${c.componentId} drillDown report ${c.drillDown.reportId} unresolved`);
    }

  // REG-WIDGET-001 node types in renderer subset or gap-listed;
  // 002 $attrs bindings resolve; 003 actions view-only.
  for (const [id, widget] of Object.entries(input.widgets)) {
    const declared = new Set([...ENGINE_ATTRS,
      ...Object.keys(widget.data?.$attrs || {}), ...(widget.attrsKeys || [])]);
    const gapListed = new Set(widget.gaps || []);
    const walk = (n) => {
      if (!TILE_SUBSET.has(n.definition) && !gapListed.has(n.definition))
        f.push(`REG-WIDGET-001 ${id} definition ${n.definition} outside renderer subset and not gap-listed`);
      for (const v of Object.values(n.attributes || {})) {
        if (typeof v !== 'string') continue;
        for (const m of v.matchAll(/\{\!\$attrs\.(\w+)/g))
          if (!declared.has(m[1]))
            f.push(`REG-WIDGET-002 ${id} binding $attrs.${m[1]} unresolved`);
        if (/^(create|update|delete|save|edit)Record|mutation/i.test(v)
          && /action/i.test(JSON.stringify(Object.keys(n.attributes))))
          f.push(`REG-WIDGET-003 ${id} mutating action "${v}" in view-only widget`);
      }
      if (n.attributes?.action && /create|update|delete|save/i.test(n.attributes.action))
        f.push(`REG-WIDGET-003 ${id} action ${n.attributes.action} mutates; view-only`);
      (n.children || []).forEach(walk);
    };
    if (widget.structure) walk(widget.structure);
  }
  return { findings: f, gaps, recordedGaps };
}

function load() {
  const shellSources = {};
  for (const dir of ['src/components/analytics', 'src/components/shells']) {
    if (!existsSync(join(root, dir))) continue;
    for (const name of readdirSync(join(root, dir)))
      if (/\.(jsx|js|css)$/.test(name)) shellSources[`${dir}/${name}`] = read(`${dir}/${name}`);
  }
  const evidenceCsv = maybe('fixtures/registers/evidence.csv');
  const evidenceRows = evidenceCsv ? parseCsv(evidenceCsv) : null;
  const fileHashes = {};
  for (const r of evidenceRows || [])
    if (r.filePath && existsSync(join(root, r.filePath)))
      fileHashes[r.filePath] = createHash('sha256')
        .update(readFileSync(join(root, r.filePath))).digest('hex');
  return {
    patterns: parseCsv(read('fixtures/registers/patterns.csv')),
    tokens: parseCsv(read('fixtures/registers/tokens.csv')),
    tokensCss: maybe('src/styles/tokens.generated.css'),
    reports: JSON.parse(read('fixtures/registers/reports.json')).reports,
    dashboards: JSON.parse(read('fixtures/registers/dashboards.json')).dashboards,
    chartTypes: parseCsv(read('fixtures/registers/chart-types.csv')),
    widgets: JSON.parse(read('fixtures/registers/widgets.json')).widgets,
    evidenceRows, fileHashes, shellSources,
    storyIds: new Set(JSON.parse(read('src/generated/crm-pages.json')).pages.map((p) => p.storyId)),
  };
}

function applySeeds(input, seeds) {
  const x = structuredClone(input);
  for (const s of seeds) {
    if (s.kind === 'patternWithoutEvidence') x.patterns.push({ patternId: s.patternId });
    if (s.kind === 'evidenceBadHash') (x.evidenceRows ??= []).push(
      { evidenceId: s.evidenceId, sha256: s.sha256, gapStatus: 'partial', notes: 'seed', storyId: 'x', screenshotId: 'SHOT-900' });
    if (s.kind === 'evidenceDishonestGap') (x.evidenceRows ??= []).push(
      { evidenceId: s.evidenceId, gapStatus: s.gapStatus, storyId: 'x' });
    if (s.kind === 'evidenceUnknownStory') x.patterns.push({ patternId: s.patternId, evidenceId: 'EVD-900', storyId: s.storyId });
    if (s.kind === 'shellRawHex') x.shellSources['seed.jsx'] = s.source;
    if (s.kind === 'tokenUntaggedSource') x.tokens.push({ name: s.name, value: '1px', source: s.source });
    if (s.kind === 'chartColourMissing') x.tokens = x.tokens.filter((t) => t.name !== s.remove);
    if (s.kind === 'cosmosBlue') x.shellSources['seed.css'] = s.source;
    if (s.kind === 'unsupportedReportField')
      Object.values(x.reports)[0][s.field] = s.value;
    if (s.kind === 'unimplementedChart')
      Object.values(x.dashboards)[0].components[0].chartType = s.chartType;
    if (s.kind === 'componentNoKpiNoGap')
      delete Object.values(x.dashboards)[0].components[0].kpiId;
    if (s.kind === 'unknownTile')
      Object.values(x.widgets)[0].structure.children.push(
        { type: 'block', definition: s.definition, attributes: {}, children: [] });
    if (s.kind === 'unresolvedBinding')
      Object.values(x.widgets)[0].structure.children.push(
        { type: 'block', definition: 'tile/text', attributes: { text: s.binding }, children: [] });
    if (s.kind === 'mutatingAction')
      Object.values(x.widgets)[0].structure.children.push(
        { type: 'block', definition: 'tile/text', attributes: { action: s.action }, children: [] });
  }
  return x;
}

if (process.argv[1]?.endsWith('check-evidence.mjs')) {
  const strict = process.argv.includes('--strict');
  const input = load();
  const clean = checkEvidence(input, { strict });
  if (process.argv.includes('--seeded')) {
    const seeds = JSON.parse(read('tests/fixtures/checker-seeds/evidence-seeds.json')).seeds;
    const seeded = checkEvidence(applySeeds(input, seeds));
    const caught = seeds.filter((s) => seeded.findings.some((x) => x.startsWith(s.rule)));
    console.log(`check-evidence seeded: ${caught.length}/${seeds.length} rules seeded and caught (unit: rules)`);
    const missing = seeds.filter((s) => !caught.includes(s)).map((s) => s.rule);
    if (missing.length || clean.findings.length) {
      console.error('FAIL missing', missing, 'clean findings', clean.findings); process.exit(1);
    }
    console.log(`check-evidence seeded PASS (${seeded.findings.length} seeded findings, clean gaps=${clean.gaps.length})`);
  } else if (clean.findings.length) {
    console.error('check-evidence FAIL\n' + clean.findings.join('\n')); process.exit(1);
  } else console.log(`check-evidence PASS findings=0 gaps=${clean.gaps.length}${strict ? ' (strict)' : ''} recorded_legacy=${clean.recordedGaps.length}`
    + (clean.gaps.length ? `\n${clean.gaps.join('\n')}` : '')
    + (clean.recordedGaps.length ? `\n${clean.recordedGaps.join('\n')}` : ''));
}
