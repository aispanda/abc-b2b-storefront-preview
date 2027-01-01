import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DEFERRED_POINT_IDS, isActionComponent } from '../../src/lib/page-applicability.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-screens.fixtures.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-screens.json'), 'utf8'));
const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];

function storyId(screen, componentId, stateId) {
  const title = `${screen.id} ${screen.title}`;
  const suffix = `--cmp-${componentId.split('-')[1]}-${stateId}`;
  const entry = Object.values(storyIndex.entries).find((item) => item.title === title && item.id.endsWith(suffix));
  if (!entry) throw new Error(`Missing story ${title} / ${componentId} / ${stateId}`);
  return entry.id;
}

async function openStory(page, screen, componentId, stateId) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(storyId(screen, componentId, stateId))}&viewMode=story`);
  await expect(page.locator(`[data-screen="${screen.id}"][data-component="${componentId}"][data-state="${stateId}"]`)).toBeVisible();
  await expect(page.locator('#error-message')).toHaveText('');
}

for (const screen of catalog.screens) {
  for (const component of screen.components) {
    test(`${screen.id} ${component.id} ${component.name}: all ${screen.states.length} states render with axe 0`, async ({ page }) => {
      const fixture = fixtures.screens[screen.id];
      const fixtureComponent = fixture.components[component.id];
      for (const state of screen.states) {
        await openStory(page, screen, component.id, state.stateId);
        const rootLocator = page.locator(`[data-screen="${screen.id}"][data-component="${component.id}"][data-state="${state.stateId}"]`);
        await expect(rootLocator).toBeVisible();
        await expect(rootLocator).toHaveAttribute('data-screen', screen.id);
        await expect(rootLocator).toHaveAttribute('data-component', component.id);
        await expect(rootLocator).toHaveAttribute('data-state', state.stateId);
        await expect(rootLocator).toHaveAttribute('aria-label', component.name);
        await expect(page.locator('.preview-header h1')).toHaveText(component.name);
        await expect(rootLocator.locator(':scope > .screen-component-head .screen-component-name')).toHaveText(fixtureComponent.name);

        const sliceFilters = state.stateId === 'populated' && screen.id === 'SCR-013' && component.id === 'CMP-138';
        const sliceCards = state.stateId === 'populated' && screen.id === 'SCR-013' && component.id === 'CMP-137';
        const sliceSummary = state.stateId === 'populated' && screen.id === 'SCR-001' && component.id === 'CMP-120';
        const sliceButtons = state.stateId === 'populated' && screen.id === 'SCR-013' && ['CMP-136', 'CMP-137', 'CMP-138'].includes(component.id);

        if (sliceCards) {
          await expect(rootLocator.locator('.slice-products [data-testid="slice-product-card"]')).toHaveCount(6);
        } else if (sliceSummary) {
          const summary = rootLocator.locator('[data-testid="slice-cart-summary"]');
          await expect(summary).toBeVisible();
          await expect(summary.locator('dt')).toHaveCount(5);
          await expect(summary.locator('dd').last()).toContainText('35.94');
        } else {
          const visible = Object.values(fixture.dataPoints).filter(
            (point) => point.componentIds.includes(component.id)
              && point.shownInStateIds.includes(state.stateId)
              && !DEFERRED_POINT_IDS.has(point.id),
          );
          await expect(rootLocator.locator(`[data-owner="${component.id}"]`)).toHaveCount(visible.length);
          for (const point of visible) {
            const field = rootLocator.locator(`[data-owner="${component.id}"][data-dp="${point.id}"]`);
            await expect(field).toHaveCount(1);
            if (point.kind === 'message') {
              await expect(field).toHaveText(point.value);
              await expect(field).toHaveClass(`state-notice state-notice--${point.value === state.message ? state.noticeTone : 'neutral'}`);
              await expect(field).toHaveAttribute('role', ALERT_STATES.includes(state.stateId) ? 'alert' : 'status');
            } else if (point.kind === 'image') {
              await expect(field.locator('[role="img"]')).toHaveAttribute('aria-label', point.value);
            } else {
              await expect(field).toContainText(point.name);
              await expect(field).toContainText(point.value);
            }
          }
        }
        if (sliceFilters) await expect(rootLocator.locator('[data-testid="slice-filters"]').first()).toBeVisible();

        const staticAction = rootLocator.locator(':scope > .screen-action-placeholder, :scope > .screen-action-example');
        if (sliceButtons) {
          await expect(rootLocator.locator('button').first()).toBeVisible();
        } else {
          await expect(rootLocator.locator('button')).toHaveCount(0);
        }
        if (isActionComponent(fixtureComponent)) {
          await expect(rootLocator.locator(':scope > .screen-action')).toHaveCount(0);
          await expect(staticAction).toHaveCount(1);
          const disabledFlag = state.disabledComponentIds.includes(component.id) ? 'true' : 'false';
          await expect(staticAction).toHaveAttribute('data-fixture-disabled', disabledFlag);
          await expect(staticAction).toContainText('no action connected');
          if (fixtureComponent.disposition === 'gap') {
            await expect(rootLocator.locator(':scope > .screen-action-placeholder')).toHaveCount(1);
            await expect(rootLocator.locator(':scope > .screen-action-placeholder')).toContainText('GAP placeholder');
            await expect(staticAction).toContainText(component.name);
          } else {
            await expect(rootLocator.locator(':scope > .screen-action-example')).toHaveCount(1);
            await expect(staticAction).toContainText(component.name);
          }
        } else {
          await expect(staticAction).toHaveCount(0);
        }
        for (const childId of component.childIds) {
          await expect(rootLocator.locator(`:scope > .screen-children > [data-component="${childId}"]`)).toHaveCount(1);
        }

        const accessibility = await new AxeBuilder({ page }).analyze();
        expect(accessibility.violations).toEqual([]);
      }
    });
  }
}

test('screen story index exposes all non-PDP screen component states', () => {
  const titles = new Set(catalog.screens.map((screen) => `${screen.id} ${screen.title}`));
  const entries = Object.values(storyIndex.entries).filter((entry) => titles.has(entry.title));
  const expected = catalog.screens.reduce((sum, screen) => sum + screen.components.length * screen.states.length, 0);
  expect(entries).toHaveLength(expected);
  expect(expected).toBe(432);
  expect(Object.keys(storyIndex.entries)).toHaveLength(685); // 666 contract previews + 14 journey + 5 interaction/stress
});
