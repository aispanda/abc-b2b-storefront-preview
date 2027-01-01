#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const checkMode = args.includes('--check');
const sourceDirIndex = args.indexOf('--source-dir');
const sourceDir = sourceDirIndex >= 0 ? path.resolve(process.cwd(), args[sourceDirIndex + 1] || '') : null;
const upstream = JSON.parse(fs.readFileSync(path.join(root, 'upstream.json'), 'utf8'));
const SOURCE_FILES = [
  'DeliveryGuide/data/source/components.csv',
  'DeliveryGuide/data/source/data-points.csv',
  'DeliveryGuide/data/source/screen-states.csv',
  'DeliveryGuide/data/source/ui-copy.csv',
];
const STATE_ORDER = ['loading', 'available', 'out-of-stock', 'invalid-quantity', 'error', 'unavailable', 'price-missing'];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else quoted = false;
      } else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') field += char;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

function csvObjects(text) {
  const rows = parseCsv(text);
  const header = rows[0].map((name) => name.trim());
  return rows.slice(1).map((cells) => Object.fromEntries(header.map((name, index) => [name, (cells[index] ?? '').trim()])));
}

async function readSource(relativePath) {
  if (sourceDir) return fs.readFileSync(path.join(sourceDir, relativePath), 'utf8');
  const url = `https://raw.githubusercontent.com/${upstream.repo}/${upstream.commit}/${relativePath}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`upstream_fetch_failed ${url}: HTTP ${response.status}`);
  return response.text();
}

const splitIds = (value) => String(value ?? '').split(';').map((item) => item.trim()).filter(Boolean);
const renderJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

const texts = {};
for (const file of SOURCE_FILES) texts[file] = await readSource(file);
const allComponents = csvObjects(texts[SOURCE_FILES[0]]);
const allComponentsById = new Map(allComponents.map((row) => [row.id, row]));
function rootScreen(component) {
  const seen = new Set();
  let current = component;
  while (current) {
    if (seen.has(current.id)) throw new Error(`cycle in component hierarchy: ${current.id}`);
    seen.add(current.id);
    const screenParent = splitIds(current.parentIds).find((id) => id.startsWith('SCR-'));
    if (screenParent) return screenParent;
    const parentId = splitIds(current.parentIds).find((id) => allComponentsById.has(id));
    current = parentId ? allComponentsById.get(parentId) : null;
  }
  return null;
}
const components = allComponents.filter((row) => rootScreen(row) === 'SCR-015').sort((a, b) => a.id.localeCompare(b.id));
const componentIds = new Set(components.map((row) => row.id));
const dataPoints = csvObjects(texts[SOURCE_FILES[1]]).filter((row) => splitIds(row.componentIds).some((id) => componentIds.has(id)));
const screenStates = csvObjects(texts[SOURCE_FILES[2]]).filter((row) => row.screenId === 'SCR-015');
const uiCopyRows = csvObjects(texts[SOURCE_FILES[3]]);
const uiCopy = Object.fromEntries(uiCopyRows.filter((row) => row.key.startsWith('storefront.')).map((row) => [row.key, row.text]));
const childrenByParent = new Map();
for (const component of components) {
  for (const parentId of splitIds(component.parentIds)) {
    if (!componentIds.has(parentId)) continue;
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
    childrenByParent.get(parentId).push(component.id);
  }
}
const byId = new Map(components.map((row) => [row.id, row]));
function levelOf(id, seen = new Set()) {
  if (seen.has(id)) throw new Error(`cycle in component hierarchy: ${id}`);
  seen.add(id);
  const component = byId.get(id);
  const parents = splitIds(component?.parentIds).filter((parentId) => componentIds.has(parentId));
  if (!parents.length) return 0;
  return 1 + Math.max(...parents.map((parentId) => levelOf(parentId, new Set(seen))));
}
const pointsByComponent = new Map();
for (const point of dataPoints) {
  for (const componentId of splitIds(point.componentIds)) {
    if (!pointsByComponent.has(componentId)) pointsByComponent.set(componentId, []);
    pointsByComponent.get(componentId).push(point.id);
  }
}
const stateRows = STATE_ORDER.map((stateId) => {
  const row = screenStates.find((item) => item.screenId === 'SCR-015' && item.stateId === stateId);
  if (!row) throw new Error(`missing screen state ${stateId}`);
  return {
    stateId,
    trigger: row.trigger,
    disabledComponentIds: splitIds(row.disabledComponentIds),
    messageKey: row.messageKey,
    message: uiCopy[row.messageKey] || '',
    nextAction: row.nextAction,
    acIds: splitIds(row.acIds),
  };
});

const catalog = {
  schemaVersion: 1,
  generatedBy: 'scripts/generate-components.mjs',
  synthetic: true,
  upstream: { repo: upstream.repo, commit: upstream.commit },
  screenId: 'SCR-015',
  stateOrder: STATE_ORDER,
  components: components.map((component) => {
    const id = component.id;
    const childIds = (childrenByParent.get(id) || []).sort();
    return {
      id,
      name: component.name,
      parentIds: splitIds(component.parentIds),
      childIds,
      leaf: childIds.length === 0,
      level: levelOf(id),
      lwrComponent: component.lwrComponent,
      lwrSetting: component.lwrSetting,
      disposition: component.disposition,
      sourceIds: splitIds(component.sourceIds),
      notes: component.notes,
      dataPointIds: (pointsByComponent.get(id) || []).sort(),
    };
  }),
  states: stateRows,
  dataPoints: dataPoints.map((point) => ({
    id: point.id,
    name: point.name,
    kind: point.kind,
    sourceSystem: point.sourceSystem,
    sourceObject: point.sourceObject,
    sourceField: point.sourceField,
    apiStatus: point.apiStatus,
    copyKey: point.copyKey,
    helpTextKey: point.helpTextKey,
    shownInStateIds: splitIds(point.shownInStateIds),
    componentIds: splitIds(point.componentIds),
    acIds: splitIds(point.acIds),
    notes: point.notes,
  })),
  uiCopy,
};

const fixtures = {
  schemaVersion: 1,
  synthetic: true,
  generatedBy: 'scripts/generate-components.mjs',
  upstream: { repo: upstream.repo, commit: upstream.commit },
  screenId: 'SCR-015',
  product: {
    title: 'Nitrile Exam Gloves, Powder-Free, Medium',
    description: 'MedSupply Pro · PPE / Gloves · SKU-NIT-100 · box of 100 · In stock: 1,240 · Rating 4.7 (312 reviews) · Size: Medium · Material: Nitrile · Latex-free.',
    price: '$18.49 (list $22.99) per box of 100',
    priceHelp: 'Price includes tax',
    priceMissing: uiCopy['storefront.pdp.price.missing'],
    imageAlt: uiCopy['storefront.pdp.image.alt'],
    imagePlaceholder: uiCopy['storefront.pdp.image.placeholder'],
    variationLabel: 'Size',
    variations: ['Medium', 'Large'],
    bundleItems: [
      ['Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100)', 2],
      ['N95 Respirator, Fit-Tested (SKU-MSK-N95)', 1],
    ],
    quoteTargetPrice: '$16.99',
    setItems: ['Nitrile Exam Gloves, Powder-Free, Medium', 'N95 Respirator, Fit-Tested'],
  },
  states: stateRows.map((state) => ({
    ...state,
    noticeTone: state.stateId === 'available'
      ? 'positive'
      : ['loading'].includes(state.stateId)
        ? 'neutral'
        : ['out-of-stock', 'price-missing'].includes(state.stateId)
          ? 'warning'
          : 'negative',
  })),
  components: Object.fromEntries(catalog.components.map((component) => [component.id, {
    ...component,
    storyStates: STATE_ORDER,
  }])),
};

const outputs = [
  { path: 'src/generated/storefront-components.json', content: renderJson(catalog) },
  { path: 'fixtures/storefront-components.fixtures.json', content: renderJson(fixtures) },
];

let failed = false;
for (const output of outputs) {
  const target = path.join(root, output.path);
  if (checkMode) {
    const existing = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (existing !== output.content) {
      failed = true;
      console.error(`ERROR generated_file_drift ${output.path}: regenerate with npm run generate`);
    } else console.log(`PASS generate ${output.path}`);
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, output.content);
    console.log(`WROTE ${output.path}`);
  }
}
if (failed) process.exit(1);
