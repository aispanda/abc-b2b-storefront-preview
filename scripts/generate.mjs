#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUANTITY_COPY_KEYS, QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES, formatQuantityRule, splitIds } from '../src/lib/quantity.js';
import { validateFixtureData } from './lib/fixture-validator.mjs';
import { assertNoLegacyPalette } from './lib/palette-guard.mjs';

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
  'DeliveryGuide/design/tokens.json',
  'DeliveryGuide/design/dxp-hook-inventory.json',
];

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
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

function csvObjects(text) {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((name) => name.trim());
  return rows.slice(1).map((cells) => Object.fromEntries(header.map((name, index) => [name, (cells[index] ?? '').trim()])));
}

async function readSource(relativePath) {
  if (sourceDir) {
    return fs.readFileSync(path.join(sourceDir, relativePath), 'utf8');
  }
  const url = `https://raw.githubusercontent.com/${upstream.repo}/${upstream.commit}/${relativePath}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`upstream_fetch_failed ${url}: HTTP ${response.status}`);
  }
  return response.text();
}

function formatTokenValue(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.join(', ');
  if (value && typeof value === 'object' && 'value' in value && 'unit' in value) {
    return `${value.value}${value.unit}`;
  }
  if (value && typeof value === 'object' && 'value' in value) return formatTokenValue(value.value);
  return String(value);
}

function flattenTokens(node, prefix = [], output = []) {
  for (const [key, value] of Object.entries(node || {})) {
    const next = [...prefix, key];
    if (value && typeof value === 'object' && !Array.isArray(value) && '$value' in value) {
      output.push({
        path: next.join('.'),
        cssName: next.join('-'),
        value: formatTokenValue(value.$value),
      });
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenTokens(value, next, output);
    }
  }
  return output;
}

function hexToRgb(value) {
  const match = /^#([0-9a-f]{6})$/i.exec(String(value).trim());
  if (!match) return null;
  const number = Number.parseInt(match[1], 16);
  return { r: (number >> 16) & 255, g: (number >> 8) & 255, b: number & 255 };
}

function isBrightBlue(value) {
  const rgb = hexToRgb(value);
  if (!rgb) return false;
  return rgb.b > 180 && rgb.b > rgb.r + 45 && rgb.b > rgb.g + 25;
}

function isGreenBrandHex(value) {
  const rgb = hexToRgb(value);
  if (!rgb) return false;
  return rgb.g > rgb.r + 20 && rgb.g > rgb.b + 10;
}

function renderJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function loadSpecTokens() {
  const text = fs.readFileSync(path.join(root, 'fixtures/registers/tokens.csv'), 'utf8');
  return csvObjects(text);
}

function renderTokensCss(dxpHooks, previewLayer, specTokens = []) {
  const activeHooks = dxpHooks.filter((hook) => hook.tier === 'T2' || hook.tier === 'T3');
  const previewFallback = previewLayer.tokens;
  const sldsVersion = previewLayer?.source?.version || 'verified';
  const lines = [
    '/* GENERATED — SINGLE TOKEN FILE. Layers: upstream DeliveryGuide/design/tokens.json,',
    '   dxp-hook-inventory.json, and fixtures/registers/tokens.csv (slice spec tokens).',
    '   Do not hand-edit; do not add a second token CSS file (REG-TOK-001).',
    `   Upstream: ${upstream.repo} @ ${upstream.commit}.`,
    '   salesforce_standard: only T2 literal fallbacks and T3 dxp dependencies; 24 unknown U hooks stay unset.',
    `   preview_fallback: verified Salesforce Lightning Design System ${sldsVersion} preview values; not LWR runtime org values. */`,
    ':root {',
    '  /* salesforce_standard */',
  ];
  for (const hook of activeHooks) {
    const kind = hook.tier === 'T2' ? 'literal fallback' : 'dependency';
    lines.push(`  ${hook.hook}: ${hook.cssValue}; /* ${hook.tier} ${kind} */`);
  }
  lines.push('', '  /* preview_fallback (SLDS preview values) */');
  const specNames = new Set(specTokens.map((row) => row.name));
  for (const key of Object.keys(previewFallback).sort()) {
    if (specNames.has(`--${key}`)) continue; // tokens.csv row replaces upstream value (defined once)
    const source = previewLayer?.tokenSources?.[key];
    const sourceNote = source ? ` — ${source}` : '';
    lines.push(`  --${key}: ${previewFallback[key]}; /* SLDS ${sldsVersion}${sourceNote} */`);
  }
  if (specTokens.length) {
    lines.push('', '  /* slice spec tokens (fixtures/registers/tokens.csv) */');
    for (const row of specTokens) {
      lines.push(`  ${row.name}: ${row.value}; /* ${row.role} */`);
    }
  }
  lines.push('}');
  const css = `${lines.join('\n')}\n`;
  assertNoLegacyPalette(css, 'src/styles/tokens.generated.css');
  return css;
}

async function loadUpstream() {
  const texts = {};
  for (const relativePath of SOURCE_FILES) {
    texts[relativePath] = await readSource(relativePath);
  }
  return {
    components: csvObjects(texts['DeliveryGuide/data/source/components.csv']),
    dataPoints: csvObjects(texts['DeliveryGuide/data/source/data-points.csv']),
    screenStates: csvObjects(texts['DeliveryGuide/data/source/screen-states.csv']),
    uiCopyRows: csvObjects(texts['DeliveryGuide/data/source/ui-copy.csv']),
    tokens: JSON.parse(texts['DeliveryGuide/design/tokens.json']),
    dxpInventory: JSON.parse(texts['DeliveryGuide/design/dxp-hook-inventory.json']),
  };
}

function buildOutputs(input) {
  const screenId = 'SCR-015';
  const componentId = 'CMP-107';
  const components = input.components;
  const target = components.find((row) => row.id === componentId);
  if (!target) throw new Error(`missing component ${componentId}`);

  const selectedComponentIds = new Set([target.id]);
  const parentChain = [];
  let current = target;
  while (current) {
    const parentId = splitIds(current.parentIds)[0];
    if (!parentId || parentId === screenId) break;
    const parent = components.find((row) => row.id === parentId);
    if (!parent) throw new Error(`missing parent component ${parentId} for ${current.id}`);
    parentChain.push(parent);
    selectedComponentIds.add(parent.id);
    current = parent;
  }

  const rawStates = input.screenStates.filter((row) => row.screenId === screenId);
  if (!rawStates.length) throw new Error(`missing states for ${screenId}`);
  const stateById = new Map(rawStates.map((row) => [row.stateId, row]));
  for (const required of QUANTITY_STATE_ORDER) {
    if (!stateById.has(required)) throw new Error(`missing required screen state ${screenId}:${required}`);
  }
  const screenStates = QUANTITY_STATE_ORDER.map((stateId) => stateById.get(stateId));
  for (const state of screenStates) {
    for (const disabledId of splitIds(state.disabledComponentIds)) selectedComponentIds.add(disabledId);
  }
  for (const id of selectedComponentIds) {
    if (!components.some((row) => row.id === id)) throw new Error(`missing related component ${id}`);
  }
  const selectedComponents = components
    .filter((row) => selectedComponentIds.has(row.id))
    .sort((a, b) => a.id.localeCompare(b.id));

  const dataPoints = input.dataPoints
    .filter((row) => splitIds(row.componentIds).includes(componentId))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (!dataPoints.length) throw new Error(`missing data points for ${componentId}`);

  const uiCopyKeys = new Set();
  for (const state of screenStates) uiCopyKeys.add(state.messageKey);
  for (const point of dataPoints) {
    if (point.copyKey) uiCopyKeys.add(point.copyKey);
    if (point.helpTextKey) uiCopyKeys.add(point.helpTextKey);
  }
  for (const key of Object.values(QUANTITY_COPY_KEYS)) uiCopyKeys.add(key);
  const uiCopy = {};
  for (const key of [...uiCopyKeys].sort()) {
    const row = input.uiCopyRows.find((item) => item.key === key);
    if (!row) throw new Error(`missing ui copy key ${key}`);
    uiCopy[key] = row.text;
  }

  const tokensJson = input.tokens;
  const inkValue = tokensJson?.color?.ink?.$value;
  if (!inkValue || isBrightBlue(inkValue)) {
    throw new Error(`body text candidate token must not be bright blue: ${String(inkValue)}`);
  }
  const flattenedTokens = flattenTokens(tokensJson).sort((a, b) => a.cssName.localeCompare(b.cssName));

  const dxpInventory = input.dxpInventory;
  if (!dxpInventory || dxpInventory.schemaVersion !== 1 || !Array.isArray(dxpInventory.hooks)) {
    throw new Error('missing or invalid dxp hook inventory');
  }
  const dxpHooks = [...dxpInventory.hooks].sort((a, b) => a.hook.localeCompare(b.hook));
  const tierCounts = { T1: 0, T2: 0, T3: 0, U: 0, T4: 0 };
  for (const hook of dxpHooks) {
    if (!/^--dxp-[a-z0-9-]+$/.test(hook.hook)) throw new Error(`invalid dxp hook name: ${hook.hook}`);
    if (!(hook.tier in tierCounts)) throw new Error(`invalid dxp tier for ${hook.hook}: ${hook.tier}`);
    tierCounts[hook.tier] += 1;
    if (hook.standardValue !== null) throw new Error(`unverified standard value for ${hook.hook}`);
    if (hook.tier === 'U') {
      if (hook.fallback !== null || hook.cssValue !== null || (hook.dependencies || []).length) {
        throw new Error(`unknown hook must stay unset/null: ${hook.hook}`);
      }
    } else if (hook.tier === 'T2') {
      if (!hook.fallback || hook.cssValue !== hook.fallback || /#[0-9a-f]{3,8}/i.test(hook.cssValue)) {
        throw new Error(`invalid T2 literal fallback for ${hook.hook}`);
      }
    } else if (hook.tier === 'T3') {
      const match = /^var\((--dxp-[a-z0-9-]+)\)$/.exec(hook.cssValue || '');
      if (!match || !(hook.dependencies || []).includes(match[1])) {
        throw new Error(`invalid T3 variable dependency for ${hook.hook}`);
      }
    } else {
      throw new Error(`tier ${hook.tier} is not supported in this inventory: ${hook.hook}`);
    }
  }
  const expectedTiers = { T1: 0, T2: 6, T3: 7, U: 24, T4: 0 };
  for (const [tier, expected] of Object.entries(expectedTiers)) {
    if (tierCounts[tier] !== expected) throw new Error(`dxp tier ${tier} expected ${expected}, got ${tierCounts[tier]}`);
  }
  if (dxpHooks.length !== 37) throw new Error(`expected 37 dxp hooks, got ${dxpHooks.length}`);

  const previewLayer = tokensJson?.dxpHooks?.layers?.preview_fallback;
  const previewLayerTokens = previewLayer?.tokens;
  if (!previewLayerTokens || typeof previewLayerTokens !== 'object' || !previewLayerTokens['color-ink']) {
    throw new Error('missing preview_fallback token layer');
  }
  if (!previewLayer?.source?.name?.includes('Salesforce Lightning Design System') || !previewLayer.source.version) {
    throw new Error('preview_fallback must cite the verified Salesforce Lightning Design System source and version');
  }
  const requiredPreviewTokens = [
    'color-bg', 'color-surface', 'color-surface-2', 'color-surface-3', 'color-ink', 'color-ink-muted',
    'color-line', 'color-accent', 'color-accent-ink', 'color-on-accent', 'color-disabled-bg',
    'color-disabled-ink', 'color-disabled-line', 'color-focus', 'color-amber-bg', 'color-amber-ink',
    'color-positive-bg', 'color-positive-ink', 'color-negative-bg', 'color-negative-ink', 'shadow-card',
  ];
  for (const key of requiredPreviewTokens) {
    if (!previewLayerTokens[key]) throw new Error(`missing required preview_fallback token ${key}`);
  }
  for (const [key, value] of Object.entries(previewLayerTokens)) {
    if (!/^[a-z0-9-]+$/.test(key) || typeof value !== 'string' || !value) {
      throw new Error(`invalid preview_fallback token ${key}`);
    }
    if (key.includes('accent') && isGreenBrandHex(value)) {
      throw new Error(`green brand token is not allowed in preview fallback: ${key}`);
    }
  }
  assertNoLegacyPalette(Object.values(previewLayerTokens).join(' '), 'preview_fallback tokens');
  if (tokensJson?.dxpHooks?.layers?.salesforce_standard?.standardValues !== null) {
    throw new Error('salesforce standard values must remain null until verified');
  }

  const tokensPayload = {
    schemaVersion: 2,
    status: 'slds-preview',
    source: {
      repo: upstream.repo,
      commit: upstream.commit,
      path: 'DeliveryGuide/design/tokens.json',
      inventory: 'DeliveryGuide/design/dxp-hook-inventory.json',
    },
    tokens: Object.fromEntries(Object.keys(previewLayerTokens).sort().map((key) => [key, previewLayerTokens[key]])),
    dxpHooks: {
      source: dxpInventory.source,
      summary: dxpInventory.summary,
      hooks: Object.fromEntries(dxpHooks.map((hook) => [hook.hook, {
        tier: hook.tier,
        standardValue: hook.standardValue,
        fallback: hook.fallback,
        dependencies: hook.dependencies || [],
        cssValue: hook.cssValue,
      }])),
    },
    layers: tokensJson?.dxpHooks?.layers || {},
  };

  const rule = {
    minimum: 2,
    maximum: 10,
    increment: 2,
    candidate: true,
    copyKey: QUANTITY_COPY_KEYS.quantityRule,
    text: formatQuantityRule(uiCopy, { minimum: 2, maximum: 10, increment: 2 }),
    sourceDataPointIds: ['DP-110', 'DP-111', 'DP-112'],
  };
  const fixtureQuantities = {
    loading: null,
    available: 2,
    'out-of-stock': 2,
    'invalid-quantity': 5,
    error: 2,
    unavailable: 2,
    'price-missing': 2,
  };
  const fixtures = {
    schemaVersion: 1,
    synthetic: true,
    generatedBy: 'scripts/generate.mjs',
    upstream: { repo: upstream.repo, commit: upstream.commit },
    screenId,
    componentId,
    rule,
    states: screenStates.map((state) => {
      const disabled = splitIds(state.disabledComponentIds);
      const storyName = QUANTITY_STORY_NAMES[state.stateId];
      const acIds = splitIds(state.acIds);
      const gapMatch = String(state.nextAction || '').match(/Named gap:\s*(.+)$/i);
      const gap = acIds.length ? '' : (gapMatch ? gapMatch[1].trim() : 'no acceptance criterion covers this state');
      return {
        storyName,
        stateId: state.stateId,
        trigger: state.trigger,
        nextAction: state.nextAction,
        messageKey: state.messageKey,
        message: uiCopy[state.messageKey],
        helperKey: QUANTITY_COPY_KEYS.quantityHelp,
        helperText: uiCopy[QUANTITY_COPY_KEYS.quantityHelp],
        ruleKey: rule.copyKey,
        ruleText: rule.text,
        disabledComponentIds: disabled,
        actions: {
          addToCartDisabled: disabled.includes('CMP-109'),
          requestQuoteDisabled: disabled.includes('CMP-110'),
        },
        initialQuantity: fixtureQuantities[state.stateId],
        acIds,
        gap,
      };
    }),
  };
  const fixtureProblems = validateFixtureData(fixtures);
  if (fixtureProblems.length) throw new Error(`generated fixture invalid:\n${fixtureProblems.join('\n')}`);

  const quantitySelector = {
    schemaVersion: 1,
    generatedBy: 'scripts/generate.mjs',
    upstream: { repo: upstream.repo, commit: upstream.commit },
    target: { screenId, componentId },
    component: target,
    parentChain: parentChain.map((row) => row.id),
    componentsById: Object.fromEntries(selectedComponents.map((row) => [row.id, row])),
    screenStates: screenStates.map((state) => ({
      ...state,
      disabledComponentIds: splitIds(state.disabledComponentIds),
      acIds: splitIds(state.acIds),
      message: uiCopy[state.messageKey],
    })),
    dataPoints: dataPoints.map((point) => ({
      ...point,
      shownInStateIds: splitIds(point.shownInStateIds),
      componentIds: splitIds(point.componentIds),
      acIds: splitIds(point.acIds),
    })),
    uiCopy,
    preview: { storyNames: QUANTITY_STORY_NAMES, fixtureRule: rule, bodyTextToken: 'color.ink' },
  };

  const previewNoticeKey = 'storefront.preview.synthetic.notice';
  const previewNoticeRow = input.uiCopyRows.find((row) => row.key === previewNoticeKey);
  if (!previewNoticeRow || !previewNoticeRow.text) {
    throw new Error('missing ui copy key ' + previewNoticeKey);
  }

  return [
    { path: 'src/generated/preview-notice.json', content: renderJson({
      schemaVersion: 1,
      upstream: { repo: upstream.repo, commit: upstream.commit },
      key: previewNoticeKey,
      text: previewNoticeRow.text,
    }) },
    { path: 'src/generated/quantity-selector.json', content: renderJson(quantitySelector) },
    { path: 'fixtures/quantity-selector.fixtures.json', content: renderJson(fixtures) },
    { path: 'src/generated/tokens.json', content: renderJson(tokensPayload) },
    { path: 'src/styles/tokens.generated.css', content: renderTokensCss(dxpHooks, previewLayer, loadSpecTokens()) },
  ];
}

const outputs = buildOutputs(await loadUpstream());
let failed = false;
for (const output of outputs) {
  const targetPath = path.join(root, output.path);
  if (checkMode) {
    const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf8') : null;
    if (existing !== output.content) {
      failed = true;
      console.error(`ERROR generated_file_drift ${output.path}: regenerate with npm run generate`);
    } else {
      console.log(`PASS generate ${output.path}`);
    }
  } else {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, output.content);
    console.log(`WROTE ${output.path}`);
  }
}
if (failed) process.exit(1);
