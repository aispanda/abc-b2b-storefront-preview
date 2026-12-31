import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-screens.fixtures.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-screens.json'), 'utf8'));
const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const ACTION_LWR_COMPONENTS = new Set(['Button', 'Checkout Button', 'Request Quote', 'Reorder Button']);
const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];

function isAction(component) {
  if (ACTION_LWR_COMPONENTS.has(component.lwrComponent)) return true;
  return component.lwrComponent === 'Cart Items' && component.name === 'Remove cart line';
}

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

        const visible = Object.values(fixture.dataPoints).filter(
          (point) => point.componentIds.includes(component.id) && point.shownInStateIds.includes(state.stateId),
        );
        await expect(rootLocator.locator(`[data-owner="${component.id}"]`)).toHaveCount(visible.length);
        for (const point of visible) {
          const field = rootLocator.locator(`[data-owner="${component.id}"][data-dp="${point.id}"]`);
          await expect(field).toHaveCount(1);
          if (point.kind === 'message') {
            await expect(field).toHaveText(point.value);
            await expect(field).toHaveClass(`state-notice state-notice--${state.noticeTone}`);
            await expect(field).toHaveAttribute('role', ALERT_STATES.includes(state.stateId) ? 'alert' : 'status');
          } else if (point.kind === 'image') {
            await expect(field.locator('[role="img"]')).toHaveAttribute('aria-label', point.value);
          } else {
            await expect(field).toContainText(point.name);
            await expect(field).toContainText(point.value);
          }
        }

        const actionButton = rootLocator.locator(':scope > .screen-action');
        if (isAction(component)) {
          await expect(actionButton).toHaveCount(1);
          await expect(actionButton).toHaveText(component.name);
          if (state.disabledComponentIds.includes(component.id)) await expect(actionButton).toBeDisabled();
          else await expect(actionButton).toBeEnabled();
        } else {
          await expect(actionButton).toHaveCount(0);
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
  expect(Object.keys(storyIndex.entries)).toHaveLength(666);
});
