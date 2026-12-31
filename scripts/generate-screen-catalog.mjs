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
const SOURCE_FILES = {
  screens: 'DeliveryGuide/data/source/external-screens.csv',
  components: 'DeliveryGuide/data/source/components.csv',
  dataPoints: 'DeliveryGuide/data/source/data-points.csv',
  screenStates: 'DeliveryGuide/data/source/screen-states.csv',
  uiCopy: 'DeliveryGuide/data/source/ui-copy.csv',
};
const STORY_DIR = 'src/stories/screens';
const NOTICE_TONES = {
  loading: 'neutral',
  available: 'positive',
  populated: 'positive',
  ready: 'positive',
  results: 'positive',
  empty: 'warning',
  'no-results': 'warning',
  'price-missing': 'warning',
  'out-of-stock': 'warning',
  'invalid-quantity': 'negative',
  'validation-error': 'negative',
  error: 'negative',
  unavailable: 'negative',
  denied: 'negative',
};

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
for (const [key, file] of Object.entries(SOURCE_FILES)) texts[key] = await readSource(file);
const externalScreens = csvObjects(texts.screens).sort((a, b) => a.id.localeCompare(b.id));
const allComponents = csvObjects(texts.components).sort((a, b) => a.id.localeCompare(b.id));
const allDataPoints = csvObjects(texts.dataPoints).sort((a, b) => a.id.localeCompare(b.id));
const allStates = csvObjects(texts.screenStates);
const uiCopy = Object.fromEntries(csvObjects(texts.uiCopy)
  .filter((row) => row.key.startsWith('storefront.'))
  .map((row) => [row.key, row.text]));

const componentById = new Map(allComponents.map((row) => [row.id, row]));
function screenOf(component) {
  const seen = new Set();
  let current = component;
  while (current) {
    if (seen.has(current.id)) throw new Error(`cycle in component hierarchy: ${current.id}`);
    seen.add(current.id);
    const screenParent = splitIds(current.parentIds).find((id) => id.startsWith('SCR-'));
    if (screenParent) return screenParent;
    const parentId = splitIds(current.parentIds).find((id) => componentById.has(id));
    current = parentId ? componentById.get(parentId) : null;
  }
  return null;
}

const componentsByScreen = new Map();
for (const component of allComponents) {
  const screenId = screenOf(component);
  if (!screenId) continue;
  if (!componentsByScreen.has(screenId)) componentsByScreen.set(screenId, []);
  componentsByScreen.get(screenId).push(component);
}
const statesByScreen = new Map();
for (const state of allStates) {
  if (!statesByScreen.has(state.screenId)) statesByScreen.set(state.screenId, []);
  statesByScreen.get(state.screenId).push(state);
}

function levelOf(componentId, seen = new Set()) {
  if (seen.has(componentId)) throw new Error(`cycle in component hierarchy: ${componentId}`);
  seen.add(componentId);
  const component = componentById.get(componentId);
  const parentId = splitIds(component?.parentIds).find((id) => componentById.has(id));
  return parentId ? 1 + levelOf(parentId, new Set(seen)) : 0;
}

function syntheticValue(point) {
  if (point.copyKey && uiCopy[point.copyKey]) return uiCopy[point.copyKey];
  if (point.kind === 'number') return '2';
  if (point.kind === 'currency') return '$24.00';
  if (point.kind === 'image') return 'Synthetic product image';
  if (point.kind === 'link') return 'Synthetic linked item';
  if (point.kind === 'accessibilityLabel') return `Synthetic ${point.name.toLowerCase()}`;
  if (point.kind === 'placeholder') return `Synthetic ${point.name.toLowerCase()}`;
  if (point.kind === 'message') return `Synthetic ${point.name.toLowerCase()}`;
  if (/purchase order/i.test(point.name)) return 'PO-1001';
  if (/product code/i.test(point.name)) return 'SYN-001';
  if (/date|checked/i.test(point.name)) return '2026-12-31';
  if (/name|title/i.test(point.name)) return 'Synthetic item';
  return `Synthetic ${point.name.toLowerCase()}`;
}

const screens = [];
const screenFixtures = {};
const storyOutputs = [];

for (const screen of externalScreens) {
  if (screen.id === 'SCR-015') continue;
  const rawComponents = componentsByScreen.get(screen.id) || [];
  const rawStates = statesByScreen.get(screen.id) || [];
  if (!rawComponents.length || !rawStates.length) continue;

  const componentIds = new Set(rawComponents.map((component) => component.id));
  const childrenByParent = new Map();
  for (const component of rawComponents) {
    for (const parentId of splitIds(component.parentIds)) {
      if (!componentIds.has(parentId)) continue;
      if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
      childrenByParent.get(parentId).push(component.id);
    }
  }
  const rawDataPoints = allDataPoints.filter((point) => splitIds(point.componentIds).some((id) => componentIds.has(id)));
  const dataPointIdsByComponent = new Map();
  for (const point of rawDataPoints) {
    for (const componentId of splitIds(point.componentIds)) {
      if (!componentIds.has(componentId)) continue;
      if (!dataPointIdsByComponent.has(componentId)) dataPointIdsByComponent.set(componentId, []);
      dataPointIdsByComponent.get(componentId).push(point.id);
    }
  }

  const catalogComponents = rawComponents.map((component) => {
    const childIds = (childrenByParent.get(component.id) || []).sort();
    return {
      id: component.id,
      name: component.name,
      parentIds: splitIds(component.parentIds),
      childIds,
      leaf: childIds.length === 0,
      level: levelOf(component.id),
      lwrComponent: component.lwrComponent,
      lwrSetting: component.lwrSetting,
      disposition: component.disposition,
      sourceIds: splitIds(component.sourceIds),
      notes: component.notes,
      dataPointIds: (dataPointIdsByComponent.get(component.id) || []).sort(),
    };
  });

  const catalogStates = rawStates.map((state) => {
    const message = uiCopy[state.messageKey] || '';
    if (!message) throw new Error(`missing message copy for ${screen.id}/${state.stateId}: ${state.messageKey}`);
    return {
      stateId: state.stateId,
      trigger: state.trigger,
      disabledComponentIds: splitIds(state.disabledComponentIds),
      messageKey: state.messageKey,
      message,
      nextAction: state.nextAction,
      acIds: splitIds(state.acIds),
      noticeTone: NOTICE_TONES[state.stateId] || 'neutral',
    };
  });

  const screenStateIds = new Set(catalogStates.map((state) => state.stateId));
  const catalogDataPoints = rawDataPoints.map((point) => ({
    id: point.id,
    name: point.name,
    kind: point.kind,
    sourceSystem: point.sourceSystem,
    sourceObject: point.sourceObject,
    sourceField: point.sourceField,
    apiStatus: point.apiStatus,
    copyKey: point.copyKey,
    helpTextKey: point.helpTextKey,
    shownInStateIds: splitIds(point.shownInStateIds).filter((id) => screenStateIds.has(id)),
    componentIds: splitIds(point.componentIds).filter((id) => componentIds.has(id)),
    acIds: splitIds(point.acIds),
    notes: point.notes,
  }));

  screens.push({
    id: screen.id,
    title: screen.title,
    route: screen.route,
    purpose: screen.purpose,
    status: screen.status,
    keyStates: splitIds(screen.keyStates),
    states: catalogStates,
    components: catalogComponents,
    dataPoints: catalogDataPoints,
  });

  screenFixtures[screen.id] = {
    id: screen.id,
    title: screen.title,
    route: screen.route,
    purpose: screen.purpose,
    status: screen.status,
    states: catalogStates,
    components: Object.fromEntries(catalogComponents.map((component) => [component.id, component])),
    dataPoints: Object.fromEntries(catalogDataPoints.map((point) => [point.id, { ...point, value: syntheticValue(point) }])),
  };

  const title = `${screen.id} ${screen.title}`;
  const lines = [
    "import React from 'react';",
    "import { expect } from '@storybook/test';",
    "import { ScreenComponent } from '../../components/StorefrontScreens.jsx';",
    "import fixtures from '../../../fixtures/storefront-screens.fixtures.json';",
    '',
    'const SCREEN_ID = ' + JSON.stringify(screen.id) + ';',
    'const SCREEN_TITLE = ' + JSON.stringify(screen.title) + ';',
    '',
    'function Frame({ componentId, stateId }) {',
    '  const screen = fixtures.screens[SCREEN_ID];',
    '  const component = screen.components[componentId];',
    '  const state = screen.states.find((item) => item.stateId === stateId);',
    '  return (',
    '    <main className="preview-shell">',
    '      <div className="preview-page preview-page--wide">',
    '        <header className="preview-header">',
    '          <p className="preview-eyebrow">{SCREEN_ID} / {componentId}</p>',
    '          <h1 className="preview-title">{component.name}</h1>',
    '          <p className="preview-subtitle">Synthetic preview from frozen CSV contracts. State messages and disabled actions come from the screen registers.</p>',
    '          <p className="story-meta">Synthetic fixture: {SCREEN_TITLE} | {component.name} | state {stateId} | {state.trigger}</p>',
    '        </header>',
    '        <ScreenComponent screenId={SCREEN_ID} componentId={componentId} stateId={stateId} />',
    '      </div>',
    '    </main>',
    '  );',
    '}',
    '',
    'function makeStory(componentId, stateId) {',
    '  const component = fixtures.screens[SCREEN_ID].components[componentId];',
    '  return {',
    '    name: `${componentId} ${stateId}`,',
    '    render: () => <Frame componentId={componentId} stateId={stateId} />,',
    '    play: async ({ canvasElement }) => {',
    '      const root = canvasElement.querySelector(\'[data-screen="\' + SCREEN_ID + \'"][data-component="\' + componentId + \'"]\');',
    '      expect(root).not.toBeNull();',
    '      expect(root.getAttribute(\'data-state\')).toBe(stateId);',
    '      expect(root.getAttribute(\'aria-label\')).toBe(component.name);',
    '    },',
    '  };',
    '}',
    '',
    'const meta = {',
    '  title: ' + JSON.stringify(title) + ',',
    "  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },",
    '};',
    '',
    'export default meta;',
    '',
  ];
  const exportName = (componentId, stateId) => `${componentId.replace('-', '')}_${stateId.replace(/[^a-z0-9]/gi, '_').replace(/_([a-z])/g, (_, char) => char.toUpperCase())}`;
  for (const component of catalogComponents) {
    for (const state of catalogStates) {
      lines.push(`export const ${exportName(component.id, state.stateId)} = makeStory('${component.id}', '${state.stateId}');`);
    }
  }
  lines.push('');
  storyOutputs.push({ path: `${STORY_DIR}/${screen.id}.stories.jsx`, content: lines.join('\n') });
}

const catalog = {
  schemaVersion: 1,
  generatedBy: 'scripts/generate-screen-catalog.mjs',
  synthetic: true,
  upstream: { repo: upstream.repo, commit: upstream.commit },
  screens,
  uiCopy,
};

const fixtures = {
  schemaVersion: 1,
  generatedBy: 'scripts/generate-screen-catalog.mjs',
  synthetic: true,
  upstream: { repo: upstream.repo, commit: upstream.commit },
  screens: screenFixtures,
};

const outputs = [
  { path: 'src/generated/storefront-screens.json', content: renderJson(catalog) },
  { path: 'fixtures/storefront-screens.fixtures.json', content: renderJson(fixtures) },
  ...storyOutputs,
];

let failed = false;
if (!checkMode) {
  const storyDir = path.join(root, STORY_DIR);
  fs.mkdirSync(storyDir, { recursive: true });
  const expectedStories = new Set(storyOutputs.map((output) => path.basename(output.path)));
  for (const existing of fs.readdirSync(storyDir)) {
    if (existing.endsWith('.stories.jsx') && !expectedStories.has(existing)) {
      fs.rmSync(path.join(storyDir, existing));
    }
  }
}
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
