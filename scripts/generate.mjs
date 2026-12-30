#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUANTITY_COPY_KEYS, QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES, formatQuantityRule, splitIds } from '../src/lib/quantity.js';
import { validateFixtureData } from './lib/fixture-validator.mjs';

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

function renderJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function renderTokensCss(tokens) {
  const lines = [
    '/* CANDIDATE TOKENS — generated from upstream DeliveryGuide/design/tokens.json.',
    `   Upstream: ${upstream.repo} @ ${upstream.commit}.`,
    '   Candidate, not final brand tokens. Body text uses --color-ink, never accent or bright blue. */',
    ':root {',
  ];
  for (const token of tokens) {
    lines.push(`  --${token.cssName}: ${token.value}; /* candidate token */`);
  }
  lines.push('}');
  return `${lines.join('\n')}\n`;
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
  const tokensPayload = {
    schemaVersion: 1,
    status: 'candidate',
    source: { repo: upstream.repo, commit: upstream.commit, path: 'DeliveryGuide/design/tokens.json' },
    tokens: Object.fromEntries(flattenedTokens.map((token) => [token.path, token.value])),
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
      const gap = acIds.length ? '' : (gapMatch ? gapMatch[1].trim() : '');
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
    { path: 'src/styles/tokens.generated.css', content: renderTokensCss(flattenedTokens) },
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
