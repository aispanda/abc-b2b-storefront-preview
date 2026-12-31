#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEFERRED_POINT_IDS, isActionComponent } from '../src/lib/page-applicability.js';
import { resolveQuantityState } from '../src/lib/quantity.js';
import { checkPageContract, PDP_STATES } from './lib/page-contract-checker.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

export function buildPageContract() {
  const pageCatalog = readJson('src/generated/storefront-pages.json');
  const screenCatalog = readJson('src/generated/storefront-screens.json');
  const componentCatalog = readJson('src/generated/storefront-components.json');
  const screenFixtures = readJson('fixtures/storefront-screens.fixtures.json');
  const componentFixtures = readJson('fixtures/storefront-components.fixtures.json');
  const quantityFixtures = readJson('fixtures/quantity-selector.fixtures.json');
  const quantitySelectorData = readJson('src/generated/quantity-selector.json');

  const pageStateCount = pageCatalog.pages.reduce((sum, page) => sum + page.states.length, 0);
  const componentStateStoryCount = screenCatalog.screens.reduce((sum, screen) => sum + screen.components.length * screen.states.length, 0)
    + componentCatalog.components.length * componentCatalog.states.length;
  const gapCount = pageCatalog.pages.reduce((sum, page) => sum + page.gapComponentIds.length, 0);
  const pages = pageCatalog.pages.map((page) => {
    const fixture = screenFixtures.screens[page.id];
    const stateIds = page.states.map((state) => state.stateId);
    const visibleDataPointIdsByState = fixture
      ? Object.fromEntries(stateIds.map((stateId) => [stateId, Object.values(fixture.dataPoints)
        .filter((point) => point.shownInStateIds.includes(stateId) && !DEFERRED_POINT_IDS.has(point.id))
        .map((point) => point.id)]))
      : null;
    const actionComponentIds = fixture
      ? Object.values(fixture.components).filter(isActionComponent).map((component) => component.id).sort()
      : [];
    const hasPlaceholder = page.states.some((state) => state.stateId === 'placeholder');
    const reviewMetadata = page.route && page.states.every((state) => state.trigger && state.nextAction) && page.componentIds.length
      ? ['route', 'trigger', 'nextAction', 'componentIds']
      : [];
    return {
      id: page.id,
      layout: page.layout,
      states: page.states.map((state) => ({ stateId: state.stateId })),
      componentIds: page.componentIds,
      gapComponentIds: page.gapComponentIds,
      visibleComponentIdsByState: page.visibleComponentIdsByState || null,
      visibleDataPointIdsByState,
      actionComponentIds,
      actionPresentation: page.layout === 'product' ? 'interactive-validated' : 'static-annotated',
      gapPresentation: page.gapComponentIds.length ? 'visible-badge-and-note' : 'not-applicable',
      placeholderTreatment: page.id === 'SCR-020' && hasPlaceholder ? 'distinct-badge' : null,
      reviewMetadata,
      technicalDisclosure: 'compact-details',
      deferredNotes: page.id === 'SCR-001' ? ['DP-129'] : [],
    };
  });

  const feedbackFor = (scenario, quantity) => {
    const resolved = resolveQuantityState(scenario, quantity, quantityFixtures.rule);
    const stateInfo = quantitySelectorData.screenStates.find((state) => state.stateId === resolved);
    const message = componentFixtures.states.find((state) => state.stateId === resolved).message;
    return {
      scenario,
      quantity,
      resolved,
      message,
      addToCartDisabled: stateInfo.disabledComponentIds.includes('CMP-109'),
      requestQuoteDisabled: stateInfo.disabledComponentIds.includes('CMP-110'),
      role: ['invalid-quantity', 'error', 'unavailable'].includes(resolved) ? 'alert' : 'status',
      ariaInvalid: resolved === 'invalid-quantity',
      describedByIncludesMessage: resolved !== 'available',
    };
  };
  const pdpFeedback = [
    feedbackFor('available', 2),
    feedbackFor('available', 7),
    feedbackFor('available', 10),
    feedbackFor('invalid-quantity', 5),
    feedbackFor('invalid-quantity', 10),
  ];
  const pdpRestrictions = PDP_STATES.map((stateId) => {
    const stateInfo = componentFixtures.states.find((state) => state.stateId === stateId);
    return {
      stateId,
      hasBuyActions: stateId !== 'unavailable',
      addToCartDisabled: stateInfo.disabledComponentIds.includes('CMP-109'),
      requestQuoteDisabled: stateInfo.disabledComponentIds.includes('CMP-110'),
    };
  });

  return {
    schemaVersion: 1,
    synthetic: true,
    pageCount: pageCatalog.pages.length,
    pageStateCount,
    componentStateStoryCount,
    totalStoryCount: pageStateCount + componentStateStoryCount,
    gapCount,
    pages,
    pdpFeedback,
    pdpRestrictions,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2);
  const contractIndex = args.indexOf('--contract');
  const contract = contractIndex >= 0
    ? JSON.parse(fs.readFileSync(path.resolve(process.cwd(), args[contractIndex + 1] || ''), 'utf8'))
    : buildPageContract();
  const errors = checkPageContract(contract);
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error(`RESULT: FAIL (${errors.length} contract errors)`);
    process.exit(1);
  }
  console.log(`PASS page-contracts: pages=${contract.pageCount} pageStates=${contract.pageStateCount} componentStories=${contract.componentStateStoryCount} total=${contract.totalStoryCount} gaps=${contract.gapCount}`);
  console.log(`PASS pdp-feedback: ${contract.pdpFeedback.length} transitions and ${contract.pdpRestrictions.length} scenario restrictions checked`);
  console.log('RESULT: PASS');
}
