import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pagesCatalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-pages.json'), 'utf8'));
const screenFixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-screens.fixtures.json'), 'utf8'));
const componentFixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-components.fixtures.json'), 'utf8'));
const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const ACTION_LWR_COMPONENTS = new Set(['Button', 'Checkout Button', 'Request Quote', 'Reorder Button']);

function isAction(component) {
  if (ACTION_LWR_COMPONENTS.has(component.lwrComponent)) return true;
  return component.lwrComponent === 'Cart Items' && component.name === 'Remove cart line';
}

function descendants(screenFixture, componentId) {
  const component = screenFixture.components[componentId];
  return component.childIds.flatMap((childId) => [childId, ...descendants(screenFixture, childId)]);
}

function storyId(screen, stateId) {
  const title = `Pages/${screen.id} ${screen.title}`;
  const suffix = `--page-${stateId}`;
  const entry = Object.values(storyIndex.entries).find((item) => item.title === title && item.id.endsWith(suffix));
  if (!entry) throw new Error(`Missing page story ${title} / ${stateId}`);
  return entry.id;
}

async function openPage(page, screen, stateId) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(storyId(screen, stateId))}&viewMode=story`);
  await expect(page.locator(`[data-page-screen="${screen.id}"][data-page-state="${stateId}"]`)).toBeVisible();
  await expect(page.locator('#error-message')).toHaveText('');
}

for (const screen of pagesCatalog.pages) {
  test(`${screen.id} ${screen.title}: all ${screen.states.length} full-page states render with one message, correct actions and axe 0`, async ({ page }) => {
    const fixture = screen.layout === 'product' ? componentFixtures : screenFixtures.screens[screen.id];
    for (const state of screen.states) {
      await openPage(page, screen, state.stateId);
      const root = page.locator(`[data-page-screen="${screen.id}"][data-page-state="${state.stateId}"]`);
      await expect(root.locator('.preview-header h1')).toHaveText(screen.title);
      await expect(root.locator('.storefront-header')).toBeVisible();
      await expect(root.locator('.storefront-nav')).toBeVisible();
      await expect(root.locator('.storefront-footer')).toBeVisible();
      await expect(root.locator('[data-testid="page-synthetic-notice"]')).toContainText('All preview data is synthetic');
      await expect(root.locator('[data-testid="page-state-message"]')).toHaveCount(1);
      await expect(root.locator('[data-testid="page-state-message"]')).toHaveText(state.message);
      await expect(root.getByText(state.message, { exact: true })).toHaveCount(1);
      await expect(root.locator('.storefront-page-title')).toHaveText(screen.title);
      if (state.stateId === 'placeholder') {
        await expect(root.locator('[data-testid="page-placeholder-badge"]')).toBeVisible();
        await expect(root.locator('[data-testid="page-placeholder-badge"]')).toContainText('Placeholder state');
        await expect(root).toHaveAttribute('data-page-placeholder', 'true');
      }

      if (screen.layout === 'standard') {
        const visibleTopLevel = screen.topLevelByState[state.stateId];
        const expectedComponentIds = new Set(visibleTopLevel.flatMap((id) => [id, ...descendants(fixture, id)]));
        for (const componentId of screen.componentIds) {
          const fixtureComponent = fixture.components[componentId];
          const component = root.locator(`[data-screen="${screen.id}"][data-component="${componentId}"]`);
          if (!expectedComponentIds.has(componentId)) {
            await expect(component).toHaveCount(0);
            continue;
          }
          await expect(component).toHaveCount(1);
          const head = component.locator(':scope > .screen-component-head');
          if (isAction(fixtureComponent)) {
            const action = component.locator(':scope > .screen-action');
            await expect(action).toHaveCount(1);
            if (state.disabledComponentIds.includes(componentId)) await expect(action).toBeDisabled();
            else await expect(action).toBeEnabled();
            await expect(head.locator('.screen-disabled-badge')).toHaveCount(0);
          } else if (state.disabledComponentIds.includes(componentId)) {
            await expect(head.locator('.screen-disabled-badge')).toHaveText('Disabled in this state');
          } else {
            await expect(head.locator('.screen-disabled-badge')).toHaveCount(0);
          }
          if (fixtureComponent.disposition === 'gap') {
            await expect(head.locator('.screen-gap-badge')).toHaveText('GAP placeholder');
            await expect(component.locator(':scope > .screen-gap-note')).toContainText('GAP:');
          } else {
            await expect(head.locator('.screen-gap-badge')).toHaveCount(0);
          }
        }
      } else {
        if (state.stateId === 'available') {
          for (const componentId of screen.componentIds) {
            await expect(root.locator(`[data-component="${componentId}"]`)).toHaveCount(1);
          }
        } else {
          for (const componentId of screen.topLevelComponentIds) {
            await expect(root.locator(`[data-component="${componentId}"]`)).toHaveCount(1);
          }
        }
        if (state.stateId === 'unavailable') {
          await expect(root.getByRole('button', { name: 'Add to cart' })).toHaveCount(0);
          await expect(root.getByRole('button', { name: 'Request quote' })).toHaveCount(0);
        } else {
          const addToCart = root.getByRole('button', { name: 'Add to cart' });
          const requestQuote = root.getByRole('button', { name: 'Request quote' });
          await expect(addToCart).toHaveCount(1);
          await expect(requestQuote).toHaveCount(1);
          if (state.disabledComponentIds.includes('CMP-109')) await expect(addToCart).toBeDisabled();
          else await expect(addToCart).toBeEnabled();
          if (state.disabledComponentIds.includes('CMP-110')) await expect(requestQuote).toBeDisabled();
          else await expect(requestQuote).toBeEnabled();
        }
      }

      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations).toEqual([]);
    }
  });
}

test('page story index exposes 136 full-page stories and keeps 530 existing stories', () => {
  const pageEntries = Object.values(storyIndex.entries).filter((entry) => entry.title.startsWith('Pages/'));
  expect(pageEntries).toHaveLength(136);
  expect(pagesCatalog.pages).toHaveLength(30);
  expect(pagesCatalog.pages.reduce((sum, screen) => sum + screen.states.length, 0)).toBe(136);
  expect(pagesCatalog.pages.filter((screen) => screen.layout === 'standard')).toHaveLength(29);
  expect(pagesCatalog.pages.find((screen) => screen.id === 'SCR-015').layout).toBe('product');
  expect(Object.keys(storyIndex.entries)).toHaveLength(666);
});

test('region order puts notice first, filters before results, and hides the empty no-results layout', async ({ page }) => {
  const cart = pagesCatalog.pages.find((screen) => screen.id === 'SCR-001');
  await openPage(page, cart, 'populated');
  const cartOrder = await page.locator('.storefront-page .screen-page-body > .screen-component').evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute('data-component')),
  );
  expect(cartOrder[0]).toBe('CMP-126');
  expect(cartOrder.indexOf('CMP-115')).toBeLessThan(cartOrder.indexOf('CMP-124'));

  const plp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-013');
  await openPage(page, plp, 'populated');
  const plpChildren = await page.locator('[data-component="CMP-136"] > .screen-children > .screen-component').evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute('data-component')),
  );
  expect(plpChildren).toEqual(['CMP-138', 'CMP-137']);

  const search = pagesCatalog.pages.find((screen) => screen.id === 'SCR-014');
  await openPage(page, search, 'results');
  const searchChildren = await page.locator('[data-component="CMP-139"] > .screen-children > .screen-component').evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute('data-component')),
  );
  expect(searchChildren).toEqual(['CMP-141', 'CMP-142', 'CMP-140']);
  await expect(page.locator('[data-component="CMP-143"]')).toHaveCount(0);

  await openPage(page, search, 'no-results');
  await expect(page.locator('[data-component="CMP-139"]')).toHaveCount(0);
  await expect(page.locator('[data-component="CMP-143"]')).toHaveCount(1);
  await expect(page.locator('[data-component="CMP-143"]')).toBeVisible();
});
