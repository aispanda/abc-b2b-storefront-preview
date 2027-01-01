// W0-D checker expansion (layout side): REG-OBJ-005..008 /
// REG-FIELD / REG-LAYOUT / REG-PATH / REG-ACTION. Contracts §5 +
// wave0 brief W0-D. REG-OBJ-001..004 stay in check-objects.mjs;
// REG-MOB-001..004 stay in check-mobile-tables.mjs (REG-LAYOUT-002
// extends it, never weakens it).
//
// Staging: W0-C registers (field-types.csv, actions.csv,
// page-layouts.json, paths.json) and per-object additions
// (iconColor/listViews/tabs/statusPath) land via sibling agents /
// integrator. Absent additions are named GAPs; `--strict` makes
// them failures post-merge. Anything present is always enforced,
// including duplicate related lists (PR36 gap) on the clean tree.
// `--seeded` applies tests/fixtures/checker-seeds/layout-seeds.json.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const maybe = (p) => (existsSync(join(root, p)) ? read(p) : null);
const jsonMaybe = (p) => { const s = maybe(p); return s ? JSON.parse(s) : null; };

export const FIELD_TYPES = new Set(['text', 'number', 'percent', 'currency',
  'boolean', 'picklist', 'multipicklist', 'date', 'datetime', 'email',
  'phone', 'url', 'address', 'textarea', 'richtext', 'formula', 'rollup',
  'lookup', 'badge']);
const REGIONS = new Set(['header', 'subheader', 'main', 'sidebar']);
const PLACEMENTS = new Set(['header', 'list', 'row', 'related', 'modal', 'path',
  'related-list', 'list-header', 'app-shell']);

export function checkLayout(input, { strict = false } = {}) {
  const f = []; const gaps = [];
  const gap = (code, msg) => (strict ? f : gaps).push(`${code} GAP ${msg}`);
  const objects = input.schema.objects;
  const fieldTypes = input.fieldTypes
    ? new Set(input.fieldTypes.map((r) => r.type)) : FIELD_TYPES;
  if (!input.fieldTypes) gap('REG-FIELD-001', 'field-types.csv not landed yet (W0-C); contract type set used');

  for (const [name, obj] of Object.entries(objects)) {
    const fields = obj.fields || {};
    // REG-OBJ-005 iconColor/highlightFields/listViews/tabs.
    for (const key of ['iconColor', 'highlightFields', 'listViews', 'tabs'])
      if (obj[key] == null) gap('REG-OBJ-005', `${name} ${key} not landed yet (W0-C)`);
    if (obj.iconColor && !input.tokenNames.has(obj.iconColor))
      f.push(`REG-OBJ-005 ${name} iconColor ${obj.iconColor} not a token`);
    for (const hf of obj.highlightFields || [])
      if (!fields[hf]) f.push(`REG-OBJ-005 ${name} highlightField ${hf} unresolved`);
    for (const lv of obj.listViews || []) {
      if (!input.uiCopyKeys.has(lv.nameKey))
        f.push(`REG-OBJ-005 ${name} listView ${lv.id} nameKey ${lv.nameKey} not in ui-copy`);
      for (const c of lv.columns || [])
        if (!fields[c]) f.push(`REG-OBJ-005 ${name} listView ${lv.id} column ${c} unresolved`);
    }
    for (const tab of obj.tabs || [])
      if (!input.uiCopyKeys.has(tab.labelKey))
        f.push(`REG-OBJ-005 ${name} tab ${tab.id} labelKey ${tab.labelKey} not in ui-copy`);
    // REG-OBJ-006 statusPath where a status field exists.
    if (fields.status?.type === 'picklist' && !obj.statusPath)
      gap('REG-OBJ-006', `${name} has status picklist, no statusPath yet (W0-C)`);
    if (obj.statusPath && !fields[obj.statusPath.field])
      f.push(`REG-OBJ-006 ${name} statusPath.field ${obj.statusPath.field} unresolved`);
    // REG-OBJ-007 duplicate related lists fail (PR36 known gap).
    const seen = new Map();
    for (const rl of obj.relatedLists || []) {
      const key = `${rl.childResource}|${rl.foreignKey}`;
      if (seen.has(key))
        f.push(`REG-OBJ-007 ${name} duplicate related list ${key} (also ${seen.get(key)})`);
      seen.set(key, rl.titleKey);
      // REG-OBJ-008 related sort/limit/actions/columns resolve.
      const child = objects[rl.childResource];
      if (!child) { f.push(`REG-OBJ-008 ${name} related child ${rl.childResource} unresolved`); continue; }
      for (const c of rl.columns || [])
        if (!child.fields[c]) f.push(`REG-OBJ-008 ${name}->${rl.childResource} column ${c} unresolved`);
      if (rl.sort && !child.fields[rl.sort.field])
        f.push(`REG-OBJ-008 ${name}->${rl.childResource} sort field ${rl.sort.field} unresolved`);
      if (rl.limit != null && !(Number.isInteger(rl.limit) && rl.limit > 0))
        f.push(`REG-OBJ-008 ${name}->${rl.childResource} limit ${rl.limit} not a positive integer`);
      for (const a of rl.actions || [])
        if (input.actionIds && !input.actionIds.has(a))
          f.push(`REG-OBJ-008 ${name}->${rl.childResource} action ${a} not in actions.csv`);
      if (rl.emptyLabelKey && !input.uiCopyKeys.has(rl.emptyLabelKey))
        f.push(`REG-OBJ-008 ${name}->${rl.childResource} emptyLabelKey ${rl.emptyLabelKey} not in ui-copy`);
    }
    // REG-FIELD-001..004.
    for (const [fname, field] of Object.entries(fields)) {
      if (!fieldTypes.has(field.type))
        f.push(`REG-FIELD-001 ${name}.${fname} type ${field.type} not in field-types`);
      if (field.type === 'picklist' && !(field.picklistValues || []).length)
        gap('REG-FIELD-002', `${name}.${fname} picklist without picklistValues yet`);
      for (const pv of field.picklistValues || []) {
        if (!input.uiCopyKeys.has(pv.labelKey))
          f.push(`REG-FIELD-002 ${name}.${fname} picklist ${pv.value} labelKey ${pv.labelKey} not in ui-copy`);
        if (pv.colorToken && !input.tokenNames.has(pv.colorToken))
          f.push(`REG-FIELD-002 ${name}.${fname} picklist ${pv.value} colorToken ${pv.colorToken} not a token`);
      }
      if (field.type === 'lookup') {
        const rel = field.relationship;
        if (!rel) gap('REG-FIELD-003', `${name}.${fname} lookup without relationship/reverseLabelKey yet`);
        else if (rel.reverseLabelKey && !input.uiCopyKeys.has(rel.reverseLabelKey))
          f.push(`REG-FIELD-003 ${name}.${fname} reverseLabelKey ${rel.reverseLabelKey} not in ui-copy`);
      }
      for (const attr of ['required', 'readonly', 'unique', 'externalId'])
        if (field[attr] != null && typeof field[attr] !== 'boolean')
          f.push(`REG-FIELD-004 ${name}.${fname} ${attr} must be boolean, got ${JSON.stringify(field[attr])}`);
    }
    // REG-PATH-001..003 on inline statusPath.
    checkPath(f, name, obj, obj.statusPath, input);
    // REG-ACTION-001..003 on inline object actions.
    for (const a of obj.actions || []) checkAction(f, `${name}.${a.id}`, a, input);
  }

  // paths.json (W0-C) entries get the same REG-PATH treatment.
  if (!input.paths) gap('REG-PATH-001', 'paths.json not landed yet (W0-C)');
  for (const p of input.paths?.paths || input.paths || []) {
    const obj = objects[p.object];
    if (!obj) { f.push(`REG-PATH-001 path object ${p.object} unresolved`); continue; }
    checkPath(f, p.object, obj,
      { field: p.picklist || p.field, steps: p.steps }, input);
  }
  // actions.csv (W0-C).
  if (!input.actions) gap('REG-ACTION-001', 'actions.csv not landed yet (W0-C)');
  for (const a of input.actions || [])
    checkAction(f, a.actionId, { ...a, mutation: a.mutation === 'true' }, input);

  // REG-LAYOUT-001 regions valid; 002 mobile stacking (extends
  // REG-MOB: stacked-card checker must stay wired); 003 density.
  if (!input.pageLayouts) gap('REG-LAYOUT-001', 'page-layouts.json not landed yet (W0-C)');
  for (const [id, layout] of Object.entries(input.pageLayouts?.layouts || {})) {
    for (const region of Object.keys(layout.regions || {}))
      if (!REGIONS.has(region)) f.push(`REG-LAYOUT-001 ${id} region ${region} invalid`);
    const stack = layout.responsive?.['390']?.stacking || layout.mobileStacking;
    if (!stack?.length)
      f.push(`REG-LAYOUT-002 ${id} no 390px stacking order (columns would clip)`);
    else for (const region of stack)
      if (!REGIONS.has(region)) f.push(`REG-LAYOUT-002 ${id} stacking region ${region} invalid`);
    for (const d of layout.densities || [])
      if (!['comfy', 'compact'].includes(d))
        f.push(`REG-LAYOUT-003 ${id} density ${d} not comfy|compact`);
  }
  if (!input.mobileCheckerWired)
    f.push('REG-LAYOUT-002 REG-MOB checker (check-mobile-tables.mjs) missing/unwired');
  if (![...input.tokenNames].some((t) => /density|row-height/.test(t)))
    gap('REG-LAYOUT-003', 'density tokens not landed yet (W0-B)');
  return { findings: f, gaps };
}

function checkPath(f, name, obj, path, input) {
  if (!path) return;
  const field = obj.fields?.[path.field];
  const values = new Set((field?.picklistValues || []).map((v) => v.value));
  const seen = new Set();
  for (const step of path.steps || []) {
    if (seen.has(step.value)) f.push(`REG-PATH-001 ${name} duplicate step ${step.value}`);
    seen.add(step.value);
    if (values.size && !values.has(step.value))
      f.push(`REG-PATH-001 ${name} step ${step.value} not a ${path.field} picklist value`);
    if (step.labelKey && !input.uiCopyKeys.has(step.labelKey))
      f.push(`REG-PATH-003 ${name} step ${step.value} labelKey ${step.labelKey} not in ui-copy`);
    for (const kf of step.keyFields || [])
      if (!obj.fields[kf]) f.push(`REG-PATH-002 ${name} step ${step.value} keyField ${kf} unresolved`);
    if (step.guidanceKey && !input.uiCopyKeys.has(step.guidanceKey))
      f.push(`REG-PATH-003 ${name} step ${step.value} guidanceKey ${step.guidanceKey} not in ui-copy`);
  }
  if (!(path.steps || []).length) f.push(`REG-PATH-001 ${name} statusPath has no steps`);
}

function checkAction(f, id, a, input) {
  if (a.labelKey && !input.uiCopyKeys.has(a.labelKey))
    f.push(`REG-ACTION-001 ${id} labelKey ${a.labelKey} not in ui-copy`);
  if (a.placement && !PLACEMENTS.has(a.placement))
    f.push(`REG-ACTION-001 ${id} placement ${a.placement} invalid`);
  if (a.confirmKey && !input.uiCopyKeys.has(a.confirmKey))
    f.push(`REG-ACTION-002 ${id} confirmKey ${a.confirmKey} not in ui-copy`);
  if (/delete|remove|discard/i.test(id) && !a.confirmKey)
    f.push(`REG-ACTION-002 ${id} destructive action without confirmKey`);
  if (a.mutation === true)
    f.push(`REG-ACTION-003 ${id} mutation=true; back office is view-only`);
}

function load() {
  const actionsCsv = maybe('fixtures/registers/actions.csv');
  const actions = actionsCsv ? parseCsv(actionsCsv) : null;
  const fieldTypesCsv = maybe('fixtures/registers/field-types.csv');
  const pkg = JSON.parse(read('package.json'));
  return {
    schema: JSON.parse(read('fixtures/registers/objects-schema.json')),
    uiCopyKeys: new Set(parseCsv(read('fixtures/registers/ui-copy.csv')).map((r) => r.key)),
    tokenNames: new Set(parseCsv(read('fixtures/registers/tokens.csv')).map((r) => r.name)),
    fieldTypes: fieldTypesCsv ? parseCsv(fieldTypesCsv) : null,
    actions,
    actionIds: actions ? new Set(actions.map((a) => a.actionId)) : null,
    paths: jsonMaybe('fixtures/registers/paths.json'),
    pageLayouts: jsonMaybe('fixtures/registers/page-layouts.json'),
    mobileCheckerWired: existsSync(join(root, 'scripts/check-mobile-tables.mjs'))
      && (pkg.scripts['check:all'] || '').includes('mobile'),
  };
}

function applySeeds(input, seeds) {
  const x = structuredClone(input);
  x.tokenNames = new Set(input.tokenNames); x.uiCopyKeys = new Set(input.uiCopyKeys);
  const obj = (n) => x.schema.objects[n];
  for (const s of seeds) {
    if (s.kind === 'badHighlightField') obj(s.object).highlightFields = [s.field];
    if (s.kind === 'statusPathWrongField')
      obj(s.object).statusPath = { field: s.field, steps: [{ value: 'x' }] };
    if (s.kind === 'duplicateRelatedList')
      obj(s.object).relatedLists.push(structuredClone(obj(s.object).relatedLists[0]));
    if (s.kind === 'relatedBadColumn') obj(s.object).relatedLists[0].columns = [s.column];
    if (s.kind === 'unknownFieldType') obj(s.object).fields[s.field].type = s.type;
    if (s.kind === 'picklistBadLabel')
      obj(s.object).fields[s.field].picklistValues =
        [{ value: 'X', labelKey: s.labelKey, colorToken: s.colorToken }];
    if (s.kind === 'reverseLabelMissing')
      obj(s.object).fields[s.field].relationship = { type: 'lookup', reverseLabelKey: s.reverseLabelKey };
    if (s.kind === 'requiredNotBoolean') obj(s.object).fields[s.field].required = s.required;
    // Distinct layout ids per seed: seeds must not overwrite each other.
    const layouts = () => (x.pageLayouts ??= { layouts: {} }).layouts;
    if (s.kind === 'badRegion')
      layouts().seedRegion = { regions: { [s.region]: [] }, responsive: { 390: { stacking: ['main'] } } };
    if (s.kind === 'noMobileStacking')
      layouts().seedStacking = { regions: { main: [] } };
    if (s.kind === 'badDensity')
      layouts().seedDensity = { regions: { main: [] }, responsive: { 390: { stacking: ['main'] } }, densities: [s.density] };
    if (s.kind === 'pathStepNotPicklist') {
      obj('orders').fields.status.picklistValues =
        [{ value: 'Shipped', labelKey: 'mock.common.status' }];
      obj('orders').statusPath = { field: 'status', steps: [{ value: s.value }] };
    }
    if (s.kind === 'pathKeyFieldMissing')
      obj('shipmentGroups').statusPath = { field: 'status', steps: [{ value: 'Shipped', keyFields: [s.field] }] };
    if (s.kind === 'pathGuidanceMissing')
      obj('orderItems').statusPath = { field: 'status', steps: [{ value: 'Shipped', guidanceKey: s.guidanceKey }] };
    if (s.kind === 'actionBadLabel')
      (x.actions ??= []).push({ actionId: 'seedAction', labelKey: s.labelKey, placement: s.placement, mutation: 'false' });
    if (s.kind === 'destructiveNoConfirm')
      (x.actions ??= []).push({ actionId: s.actionId, placement: 'row', mutation: 'false' });
    if (s.kind === 'mutatingAction')
      (x.actions ??= []).push({ actionId: s.actionId, placement: 'header', mutation: String(s.mutation) });
  }
  if (x.actions) x.actionIds = new Set(x.actions.map((a) => a.actionId));
  return x;
}

if (process.argv[1]?.endsWith('check-layout.mjs')) {
  const strict = process.argv.includes('--strict');
  const input = load();
  const clean = checkLayout(input, { strict });
  if (process.argv.includes('--seeded')) {
    const seeds = JSON.parse(read('tests/fixtures/checker-seeds/layout-seeds.json')).seeds;
    const seeded = checkLayout(applySeeds(input, seeds));
    const caught = seeds.filter((s) => seeded.findings.some((x) => x.startsWith(s.rule)));
    console.log(`check-layout seeded: ${caught.length}/${seeds.length} rules seeded and caught (unit: rules)`);
    const missing = seeds.filter((s) => !caught.includes(s)).map((s) => s.rule);
    if (missing.length || clean.findings.length) {
      console.error('FAIL missing', missing, 'clean findings', clean.findings); process.exit(1);
    }
    console.log(`check-layout seeded PASS (${seeded.findings.length} seeded findings, clean gaps=${clean.gaps.length})`);
  } else if (clean.findings.length) {
    console.error('check-layout FAIL\n' + clean.findings.join('\n')); process.exit(1);
  } else console.log(`check-layout PASS findings=0 gaps=${clean.gaps.length}${strict ? ' (strict)' : ''}`
    + (clean.gaps.length ? `\n${clean.gaps.join('\n')}` : ''));
}
