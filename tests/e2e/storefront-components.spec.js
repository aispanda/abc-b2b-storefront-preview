import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-components.fixtures.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-components.json'), 'utf8'));
const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const STORY_TITLE = 'SCR-015/Storefront Component Catalog';

function eventId(componentId, stateId) {
  const id = `scr-015-storefront-component-catalog--cmp-${componentId.split('-')[1]}-${stateId}`;
  if (!storyIndex.entries[id]) throw new Error(`Missing catalog story for ${componentId} ${stateId}`);
  return id;
}

async function openStory(page, componentId, stateId) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(eventId(componentId, stateId))}&viewMode=story`);
  await expect(page.locator(`[data-component="${componentId}"][data-state="${stateId}"]`)).toBeVisible();
}

for (const component of catalog.components.filter((item) => item.id !== 'CMP-107')) {
  test(`${component.id} ${component.name}: all seven states render with axe 0`, async ({ page }) => {
    for (const state of catalog.states) {
      await openStory(page, component.id, state.stateId);
      const root = page.locator(`[data-component="${component.id}"][data-state="${state.stateId}"]`);
      await expect(root).toBeVisible();
      await expect(root).toHaveAttribute('data-component', component.id);
      await expect(root).toHaveAttribute('data-state', state.stateId);
      await expect(page.locator('.preview-header h1')).toHaveText(component.name);

      if (component.id === 'CMP-101') {
        const media = root.locator('[role="img"]');
        if (['loading', 'error'].includes(state.stateId)) {
          await expect(media).toHaveAttribute('aria-label', 'Image placeholder');
        } else {
          await expect(media).toHaveAttribute('aria-label', 'Product image');
        }
      }
      if (component.id === 'CMP-102') {
        if (['loading', 'error'].includes(state.stateId)) await expect(root).toContainText(state.message);
        else await expect(root).toContainText('Synthetic exam gloves');
      }
      if (component.id === 'CMP-103') {
        if (['loading', 'error'].includes(state.stateId)) await expect(root).toContainText(state.message);
        else await expect(root.locator('h2')).toHaveText('Synthetic exam gloves');
      }
      if (component.id === 'CMP-104') {
        if (state.stateId === 'price-missing') await expect(root).toContainText('Price unavailable for this product');
        else if (['loading', 'error', 'unavailable'].includes(state.stateId)) await expect(root).toContainText(state.message);
        else {
          await expect(root).toContainText('$24.00');
          await expect(root).toContainText('Price includes tax');
        }
      }
      if (component.id === 'CMP-105') {
        if (['loading', 'error'].includes(state.stateId)) await expect(root).toContainText(state.message);
        else await expect(root).toContainText('Fictional product description for preview only.');
      }
      if (component.id === 'CMP-106') {
        const select = root.getByLabel('Size');
        if (['loading', 'error', 'unavailable', 'price-missing'].includes(state.stateId)) await expect(select).toBeDisabled();
        else await expect(select).toBeEnabled();
      }
      if (component.id === 'CMP-108') {
        await expect(root.locator('[data-state]')).toHaveAttribute('data-state', state.stateId);
        const addToCart = root.getByRole('button', { name: 'Add to cart' });
        const requestQuote = root.getByRole('button', { name: 'Request quote' });
        await expect(addToCart).toHaveCount(1);
        await expect(requestQuote).toHaveCount(1);
        if (state.disabledComponentIds.includes('CMP-109')) await expect(addToCart).toBeDisabled();
        else await expect(addToCart).toBeEnabled();
        if (state.disabledComponentIds.includes('CMP-110')) await expect(requestQuote).toBeDisabled();
        else await expect(requestQuote).toBeEnabled();
      }
      if (component.id === 'CMP-109') {
        const button = root.getByRole('button', { name: 'Add to cart' });
        if (state.disabledComponentIds.includes('CMP-109')) await expect(button).toBeDisabled();
        else await expect(button).toBeEnabled();
      }
      if (component.id === 'CMP-110') {
        const button = root.getByRole('button', { name: 'Request quote' });
        if (state.disabledComponentIds.includes('CMP-110')) await expect(button).toBeDisabled();
        else await expect(button).toBeEnabled();
        if (state.stateId === 'available') await expect(root).toContainText('Target price: $22.00.');
        else await expect(root).not.toContainText('Target price');
      }
      if (component.id === 'CMP-111') {
        await expect(root).toContainText('Bundle and set');
      }
      if (component.id === 'CMP-112') {
        if (state.stateId === 'available') {
          await expect(root).toContainText('Synthetic glove box');
          await expect(root).toContainText('Qty 2');
        } else await expect(root).toContainText(state.message);
      }
      if (component.id === 'CMP-113') {
        if (['loading', 'error'].includes(state.stateId)) await expect(root).toContainText(state.message);
        else {
          const button = root.getByRole('button', { name: 'Add selected products' });
          if (state.stateId === 'available') await expect(button).toBeEnabled();
          else await expect(button).toBeDisabled();
        }
      }
      if (component.id === 'CMP-114') {
        const notice = root.locator('.state-notice');
        await expect(notice).toHaveText(state.message);
        const fixtureState = fixtures.states.find((item) => item.stateId === state.stateId);
        await expect(notice).toHaveClass(`state-notice state-notice--${fixtureState.noticeTone}`);
        await expect(notice).toHaveAttribute(
          'role',
          ['invalid-quantity', 'error', 'unavailable'].includes(state.stateId) ? 'alert' : 'status',
        );
      }

      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations).toEqual([]);
    }
  });
}

test('catalog exposes 91 new stories and covers every non-pilot component', () => {
  const catalogStories = Object.values(storyIndex.entries).filter((entry) => entry.title === STORY_TITLE);
  expect(catalogStories).toHaveLength(91);
  const covered = new Set(catalogStories.map((entry) => `CMP-${entry.id.match(/cmp-(\d+)/)[1]}`));
  expect(covered.size).toBe(13);
  expect(covered.has('CMP-107')).toBe(false);
});
