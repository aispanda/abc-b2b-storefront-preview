#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFERRED_POINT_IDS, isActionComponent } from '../src/lib/page-applicability.js';
import { sliceCartTotals } from '../src/lib/commercial-rules.js';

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
const PAGE_STORY_DIR = 'src/stories/pages';
const PDP_STATE_ORDER = ['loading', 'available', 'out-of-stock', 'invalid-quantity', 'error', 'unavailable', 'price-missing'];
// Local fixture corrections for upstream copy mistakes that must survive
// regeneration. SCR-031 is the Profile menu (Account Switcher), not a quote.
const STATE_COPY_FIXES = {
  'SCR-031/open': {
    trigger: 'The buyer opened the profile menu to choose an account (Source: SRC-004).',
    nextAction: 'Choose the account to switch to.',
  },
};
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

const sliceTotals = sliceCartTotals(JSON.parse(fs.readFileSync(path.join(root, 'fixtures/slice-products.json'), 'utf8')));
const SLICE_VALUES = {
  'DP-123': 'Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100) — MedSupply Pro, box of 100, $18.49 each',
  'DP-125': '$36.98',
  'DP-126': '$36.98',
  'DP-127': sliceTotals.couponCode,
  'DP-128': `−$${sliceTotals.disc.toFixed(2)} (${sliceTotals.couponCode})`,
  'DP-147': 'SKU-NIT-100 · SKU-SYR-10 · SKU-MSK-N95',
  'DP-148': 'Nitrile Exam Gloves $18.49 in stock · Luer-Lock Syringe $9.85 out of stock · N95 Respirator price on request',
};
function syntheticValue(point) {
  if (SLICE_VALUES[point.id]) return SLICE_VALUES[point.id];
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
    const fix = STATE_COPY_FIXES[`${screen.id}/${state.stateId}`] || {};
    return {
      stateId: state.stateId,
      trigger: fix.trigger ?? state.trigger,
      disabledComponentIds: splitIds(state.disabledComponentIds),
      messageKey: state.messageKey,
      message,
      nextAction: fix.nextAction ?? state.nextAction,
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
    "import { copy } from '../../lib/ui-copy.js';",
    '',
    'const SCREEN_ID = ' + JSON.stringify(screen.id) + ';',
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
    "          <p className=\"preview-subtitle\">{copy('storybook.story.componentsSubtitle')}</p>",
    "          <p className=\"story-meta\">{copy('storybook.chrome.syntheticFixture', { title: screen.title, component: component.name, state: stateId, trigger: state.trigger })}</p>",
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

function regionRank(component) {
  const name = component.name.toLowerCase();
  const lwr = component.lwrComponent;
  const setting = component.lwrSetting || '';
  if (lwr === 'Page' || setting === 'State message' || setting === 'Message panel' || name.includes('state notice')) return 10;
  if (lwr === 'Filters' || lwr === 'Sort Menu') return 20;
  if (lwr === 'Results Layout' || lwr === 'Results' || lwr === 'Order List' || lwr === 'Order Details' || lwr === 'Content') return 30;
  if (lwr === 'No Results Layout') return 35;
  if (lwr === 'Button' || lwr === 'Checkout Button' || lwr === 'Request Quote' || lwr === 'Reorder Button' || name === 'remove cart line') return 50;
  if (lwr.includes('Summary') || lwr.includes('Promotions')) return 40;
  return 35;
}

function sortComponents(components) {
  return [...components].sort((a, b) => (regionRank(a) - regionRank(b)) || a.id.localeCompare(b.id));
}

function visibleComponentsByState(screen, topLevelByState, componentOrder) {
  const byId = new Map(screen.components.map((component) => [component.id, component]));
  const definedPoints = (componentId) => screen.dataPoints.filter((point) => point.componentIds.includes(componentId));
  const visibleFor = (componentId, stateId) => definedPoints(componentId)
    .filter((point) => point.shownInStateIds.includes(stateId) && !DEFERRED_POINT_IDS.has(point.id));
  const orderIndex = new Map(componentOrder.map((id, index) => [id, index]));
  const output = {};

  for (const state of screen.states) {
    const stateId = state.stateId;
    function visit(componentId, isTopLevel, parentHasNonActionContent) {
      const component = byId.get(componentId);
      if (!component) return { visible: false, ids: new Set() };
      const action = isActionComponent(component);
      const ownEvidence = visibleFor(componentId, stateId).length > 0;
      if (action) {
        const isVisible = isTopLevel || ownEvidence || parentHasNonActionContent;
        return { visible: isVisible, ids: isVisible ? new Set([componentId]) : new Set() };
      }
      const ids = new Set();
      let hasNonActionContent = ownEvidence;
      const children = component.childIds.map((childId) => byId.get(childId)).filter(Boolean);
      const nonActionChildren = children.filter((child) => !isActionComponent(child));
      const actionChildren = children.filter((child) => isActionComponent(child));
      for (const child of nonActionChildren) {
        const result = visit(child.id, false, false);
        if (result.visible) {
          for (const id of result.ids) ids.add(id);
          hasNonActionContent = true;
        }
      }
      for (const child of actionChildren) {
        const result = visit(child.id, false, hasNonActionContent);
        if (result.visible) for (const id of result.ids) ids.add(id);
      }
      let isVisible;
      if (component.childIds.length > 0) isVisible = ownEvidence || ids.size > 0;
      else if (definedPoints(componentId).length === 0) isVisible = true;
      else isVisible = ownEvidence;
      if (isVisible) ids.add(componentId);
      else ids.clear();
      return { visible: isVisible, ids };
    }
    const visibleIds = new Set();
    for (const topLevelId of topLevelByState[stateId]) {
      const result = visit(topLevelId, true, false);
      if (result.visible) for (const id of result.ids) visibleIds.add(id);
    }
    output[stateId] = componentOrder.filter((id) => visibleIds.has(id) && byId.has(id));
  }
  return output;
}

function pageFromCatalogScreen(screen) {
  const byId = new Map(screen.components.map((component) => [component.id, component]));
  const componentIds = screen.components.map((component) => component.id).sort();
  const componentOrder = sortComponents(screen.components).map((component) => component.id);
  const topLevelComponents = sortComponents(screen.components.filter((component) => component.parentIds.includes(screen.id)));
  const topLevelComponentIds = topLevelComponents.map((component) => component.id);
  const gapComponentIds = screen.components
    .filter((component) => component.disposition === 'gap')
    .map((component) => component.id)
    .sort();
  const resultsLayoutIds = topLevelComponents.filter((component) => component.lwrComponent === 'Results Layout').map((component) => component.id);
  const noResultsLayoutIds = topLevelComponents.filter((component) => component.lwrComponent === 'No Results Layout').map((component) => component.id);
  const topLevelByState = {};
  for (const state of screen.states) {
    let ids = topLevelComponentIds;
    if (resultsLayoutIds.length && noResultsLayoutIds.length) {
      ids = state.stateId === 'no-results'
        ? topLevelComponentIds.filter((id) => !resultsLayoutIds.includes(id))
        : topLevelComponentIds.filter((id) => !noResultsLayoutIds.includes(id));
    }
    for (const id of ids) if (!byId.has(id)) throw new Error(`missing top-level component ${id} for ${screen.id}`);
    topLevelByState[state.stateId] = ids;
  }
  return {
    id: screen.id,
    title: screen.title,
    route: screen.route,
    purpose: screen.purpose,
    status: screen.status,
    layout: 'standard',
    componentIds,
    componentOrder,
    topLevelComponentIds,
    topLevelByState,
    visibleComponentIdsByState: visibleComponentsByState(screen, topLevelByState, componentOrder),
    gapComponentIds,
    states: screen.states,
  };
}

const pdpScreen = externalScreens.find((screen) => screen.id === 'SCR-015');
if (!pdpScreen) throw new Error('missing SCR-015 screen row');
const pdpRawComponents = componentsByScreen.get('SCR-015') || [];
const pdpRawStates = statesByScreen.get('SCR-015') || [];
const pdpStateById = new Map(pdpRawStates.map((state) => [state.stateId, state]));
const pdpStates = PDP_STATE_ORDER.map((stateId) => {
  const state = pdpStateById.get(stateId);
  if (!state) throw new Error(`missing SCR-015 state ${stateId}`);
  return {
    stateId: state.stateId,
    trigger: state.trigger,
    disabledComponentIds: splitIds(state.disabledComponentIds),
    messageKey: state.messageKey,
    message: uiCopy[state.messageKey] || '',
    nextAction: state.nextAction,
    acIds: splitIds(state.acIds),
    noticeTone: NOTICE_TONES[state.stateId] || 'neutral',
  };
});
const pdpComponentIds = pdpRawComponents.map((component) => component.id).sort();
const pdpTopLevelIds = pdpRawComponents
  .filter((component) => splitIds(component.parentIds).includes('SCR-015'))
  .map((component) => component.id)
  .sort();
const pdpPage = {
  id: pdpScreen.id,
  title: pdpScreen.title,
  route: pdpScreen.route,
  purpose: pdpScreen.purpose,
  status: pdpScreen.status,
  layout: 'product',
  componentIds: pdpComponentIds,
  componentOrder: pdpComponentIds,
  topLevelComponentIds: pdpTopLevelIds,
  topLevelByState: Object.fromEntries(pdpStates.map((state) => [state.stateId, pdpTopLevelIds])),
  gapComponentIds: pdpRawComponents
    .filter((component) => component.disposition === 'gap')
    .map((component) => component.id)
    .sort(),
  states: pdpStates,
};
const pageCatalogScreens = [...screens.map(pageFromCatalogScreen), pdpPage]
  .sort((a, b) => a.id.localeCompare(b.id));
const pageCatalog = {
  schemaVersion: 1,
  generatedBy: 'scripts/generate-screen-catalog.mjs',
  synthetic: true,
  upstream: { repo: upstream.repo, commit: upstream.commit },
  pages: pageCatalogScreens,
};

const pageStoryOutputs = pageCatalogScreens.map((page) => {
  const title = `Pages/${page.id} ${page.title}`;
  const lines = [
    "import React from 'react';",
    "import { expect } from '@storybook/test';",
    "import { StorefrontPage } from '../../components/StorefrontPages.jsx';",
    "import pages from '../../../src/generated/storefront-pages.json';",
    '',
    'const SCREEN_ID = ' + JSON.stringify(page.id) + ';',
    '',
    'function makeStory(stateId) {',
    `  const page = pages.pages.find((item) => item.id === SCREEN_ID);`,
    '  const state = page.states.find((item) => item.stateId === stateId);',
    '  return {',
    '    name: `Page ${stateId}`,',
    '    render: () => <StorefrontPage screenId={SCREEN_ID} stateId={stateId} />,',
    '    play: async ({ canvasElement }) => {',
    '      const root = canvasElement.querySelector(\'[data-page-screen="\' + SCREEN_ID + \'"][data-page-state="\' + stateId + \'"]\');',
    '      expect(root).not.toBeNull();',
    '      expect(root.querySelector(\'.storefront-header\')).not.toBeNull();',
    '      expect(root.querySelector(\'.storefront-nav\')).not.toBeNull();',
    '      expect(root.querySelector(\'.storefront-footer\')).not.toBeNull();',
    '      expect(root.querySelectorAll(\'[data-testid="page-state-message"]\')).toHaveLength(1);',
    '      expect(root.querySelector(\'[data-testid="page-state-message"]\').textContent).toContain(state.message);',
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
  const pageExportName = (stateId) => `Page_${stateId.replace(/[^a-z0-9]/gi, '_').replace(/_([a-z])/g, (_, char) => char.toUpperCase())}`;
  for (const state of page.states) {
    lines.push(`export const ${pageExportName(state.stateId)} = makeStory('${state.stateId}');`);
  }
  lines.push('');
  return { path: `${PAGE_STORY_DIR}/${page.id}.stories.jsx`, content: lines.join('\n') };
});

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
  { path: 'src/generated/storefront-pages.json', content: renderJson(pageCatalog) },
  ...storyOutputs,
  ...pageStoryOutputs,
];

let failed = false;
if (!checkMode) {
  for (const [storyDir, generated] of [
    [STORY_DIR, storyOutputs],
    [PAGE_STORY_DIR, pageStoryOutputs],
  ]) {
    const resolvedDir = path.join(root, storyDir);
    fs.mkdirSync(resolvedDir, { recursive: true });
    const expectedStories = new Set(generated.map((output) => path.basename(output.path)));
    for (const existing of fs.readdirSync(resolvedDir)) {
      if (existing.endsWith('.stories.jsx') && !expectedStories.has(existing)) {
        fs.rmSync(path.join(resolvedDir, existing));
      }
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
