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
const dataPoints = Object.fromEntries(catalog.dataPoints.map((point) => [point.id, point]));
const catalogById = Object.fromEntries(catalog.components.map((component) => [component.id, component]));
const LEAF_SELECTORS = {
  'CMP-101': 'img[data-testid="product-image"], [role="img"]',
  'CMP-103': '.product-title',
  'CMP-104': '.price-block',
  'CMP-105': '.product-description',
  'CMP-106': '.component-select',
  'CMP-112': '.bundle-list',
  'CMP-114': '.state-notice',
};

function eventId(componentId, stateId) {
  const id = `scr-015-storefront-component-catalog--cmp-${componentId.split('-')[1]}-${stateId}`;
  if (!storyIndex.entries[id]) throw new Error(`Missing catalog story for ${componentId} ${stateId}`);
  return id;
}

function dataPointVisible(dataPointId, stateId) {
  return Boolean(dataPoints[dataPointId]?.shownInStateIds.includes(stateId));
}

function componentVisibleInState(componentId, stateId) {
  const component = catalogById[componentId];
  if (!component || !component.dataPointIds.length) return false;
  return component.dataPointIds.some((dataPointId) => dataPointVisible(dataPointId, stateId));
}

function containerVisibleChildren(componentId, stateId) {
  if (componentId === 'CMP-102') {
    return catalogById['CMP-102'].childIds.filter((childId) => componentVisibleInState(childId, stateId));
  }
  return catalogById['CMP-111'].childIds.filter((childId) => (childId === 'CMP-113'
    ? stateId === 'available'
    : componentVisibleInState(childId, stateId)));
}

async function openStory(page, componentId, stateId) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(eventId(componentId, stateId))}&viewMode=story`);
  await expect(page.locator(`[data-component="${componentId}"][data-state="${stateId}"]`)).toBeVisible();
  await expect(page.locator('#error-message')).toHaveText('');
}

for (const component of catalog.components.filter((item) => item.id !== 'CMP-107')) {
  test(`${component.id} ${component.name}: all seven states render with axe 0`, async ({ page }) => {
    for (const state of catalog.states) {
      const stateId = state.stateId;
      await openStory(page, component.id, stateId);
      const root = page.locator(`[data-component="${component.id}"][data-state="${stateId}"]`);
      await expect(root).toBeVisible();
      await expect(root).toHaveAttribute('data-component', component.id);
      await expect(root).toHaveAttribute('data-state', stateId);
      await expect(page.locator('.preview-header h1')).toHaveText(component.name);

      if (LEAF_SELECTORS[component.id]) {
        const expected = componentVisibleInState(component.id, stateId);
        await expect(root.locator(LEAF_SELECTORS[component.id])).toHaveCount(expected ? 1 : 0);
      }

      if (component.id === 'CMP-101') {
        if (dataPointVisible('DP-105', stateId)) {
          const media = root.locator('[role="img"]');
          await expect(media).toHaveAttribute('aria-label', 'Image placeholder');
          await expect(media).toContainText('Image placeholder');
        } else if (dataPointVisible('DP-104', stateId)) {
          const img = root.locator('img[data-testid="product-image"]');
          await expect(img).toHaveAttribute('alt', 'Box of powder-free nitrile exam gloves, medium');
          expect(await img.evaluate((n) => n.complete && n.naturalWidth > 0)).toBe(true);
        } else {
          await expect(root.locator('[role="img"]')).toHaveCount(0);
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-102') {
        const visibleChildren = containerVisibleChildren('CMP-102', stateId);
        await expect(root.locator('[data-child]')).toHaveCount(visibleChildren.length);
        for (const childId of catalogById['CMP-102'].childIds) {
          const child = root.locator(`[data-child="${childId}"]`);
          if (visibleChildren.includes(childId)) await expect(child).toHaveCount(1);
          else await expect(child).toHaveCount(0);
        }
        const hasTitle = visibleChildren.includes('CMP-103');
        const hasPrice = visibleChildren.includes('CMP-104');
        const hasDescription = visibleChildren.includes('CMP-105');
        const hasVariation = visibleChildren.includes('CMP-106');
        if (hasTitle) await expect(root).toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
        else await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
        if (hasDescription) await expect(root).toContainText('MedSupply Pro · PPE / Gloves · SKU-NIT-100');
        else await expect(root).not.toContainText('MedSupply Pro · PPE / Gloves · SKU-NIT-100');
        if (hasPrice) {
          await expect(root.locator('[data-child="CMP-104"]')).toContainText('$18.49');
          await expect(root.locator('[data-child="CMP-104"]')).toContainText('Price includes tax');
        } else {
          await expect(root).not.toContainText('$18.49');
          await expect(root).not.toContainText('Price includes tax');
        }
        if (hasVariation) await expect(root.locator('[data-child="CMP-106"]').getByLabel('Size')).toBeEnabled();
        else await expect(root.getByLabel('Size')).toHaveCount(0);
        if (visibleChildren.length === 0) {
          await expect(root.locator('[data-container-message]')).toHaveCount(1);
          await expect(root.locator('[data-container-message]')).toHaveText(state.message);
        } else {
          await expect(root.locator('[data-container-message]')).toHaveCount(0);
        }
      }
      if (component.id === 'CMP-103') {
        const visible = componentVisibleInState('CMP-103', stateId);
        if (visible) await expect(root.locator('h2')).toHaveText('Nitrile Exam Gloves, Powder-Free, Medium');
        else {
          await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-104') {
        const visible = dataPointVisible('DP-106', stateId);
        if (visible) {
          await expect(root.locator('.price-block')).toContainText('$18.49');
          await expect(root.locator('.price-block')).toContainText('Price includes tax');
        } else {
          await expect(root).not.toContainText('$18.49');
          await expect(root).not.toContainText('Price includes tax');
          await expect(root).not.toContainText('Price unavailable for this product');
          await expect(root.locator('[data-leaf-message]')).toHaveCount(0);
        }
      }
      if (component.id === 'CMP-105') {
        const visible = componentVisibleInState('CMP-105', stateId);
        if (visible) await expect(root.locator('.product-description')).toContainText('MedSupply Pro · PPE / Gloves · SKU-NIT-100');
        else {
          await expect(root).not.toContainText('MedSupply Pro · PPE / Gloves · SKU-NIT-100');
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-106') {
        const visible = dataPointVisible('DP-108', stateId);
        if (visible) {
          await expect(root.getByLabel('Size')).toBeEnabled();
          await expect(root.getByLabel('Size').locator('option')).toHaveCount(2);
        } else {
          await expect(root.getByLabel('Size')).toHaveCount(0);
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-108') {
        if (stateId === 'unavailable') {
          await expect(root.getByRole('button')).toHaveCount(0);
          await expect(root.locator('.quantity-input')).toHaveCount(0);
          await expect(root.locator('[data-container-message]')).toHaveCount(1);
          await expect(root.locator('[data-container-message]')).toHaveText(state.message);
          await expect(root).not.toContainText('Quantity');
          await expect(root).not.toContainText('Add to cart');
          await expect(root).not.toContainText('Request quote');
        } else {
          await expect(root.locator('[data-state]')).toHaveAttribute('data-state', stateId);
          const addToCart = root.getByRole('button', { name: 'Add to cart' });
          const requestQuote = root.getByRole('button', { name: 'Request quote' });
          await expect(addToCart).toHaveCount(1);
          await expect(requestQuote).toHaveCount(1);
          if (state.disabledComponentIds.includes('CMP-109')) await expect(addToCart).toBeDisabled();
          else await expect(addToCart).toBeEnabled();
          if (state.disabledComponentIds.includes('CMP-110')) await expect(requestQuote).toBeDisabled();
          else await expect(requestQuote).toBeEnabled();
          if (stateId === 'available') {
            await expect(root.locator('.state-notice')).toHaveCount(0);
            await expect(root).toContainText('Target price: $16.99.');
          } else {
            await expect(root.locator('.state-notice')).toHaveCount(1);
            await expect(root.locator('.state-notice')).toHaveText(state.message);
            await expect(root).not.toContainText('Target price');
          }
        }
      }
      if (component.id === 'CMP-109') {
        if (stateId === 'unavailable') {
          await expect(root.getByRole('button')).toHaveCount(0);
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        } else {
          const button = root.getByRole('button', { name: 'Add to cart' });
          if (state.disabledComponentIds.includes('CMP-109')) await expect(button).toBeDisabled();
          else await expect(button).toBeEnabled();
        }
      }
      if (component.id === 'CMP-110') {
        if (stateId === 'unavailable') {
          await expect(root.getByRole('button')).toHaveCount(0);
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        } else {
          const button = root.getByRole('button', { name: 'Request quote' });
          if (state.disabledComponentIds.includes('CMP-110')) await expect(button).toBeDisabled();
          else await expect(button).toBeEnabled();
          if (stateId === 'available') await expect(root).toContainText('Target price: $16.99.');
          else await expect(root).not.toContainText('Target price');
        }
      }
      if (component.id === 'CMP-111') {
        const visibleChildren = containerVisibleChildren('CMP-111', stateId);
        await expect(root.locator('[data-child]')).toHaveCount(visibleChildren.length);
        for (const childId of catalogById['CMP-111'].childIds) {
          const child = root.locator(`[data-child="${childId}"]`);
          if (visibleChildren.includes(childId)) await expect(child).toHaveCount(1);
          else await expect(child).toHaveCount(0);
        }
        if (visibleChildren.length === 0) {
          await expect(root.getByRole('heading', { name: 'Bundle and set' })).toHaveCount(0);
          await expect(root).not.toContainText('Bundle and set');
          await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100)');
          await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
          await expect(root).not.toContainText('Add selected products');
          await expect(root.locator('[data-container-message]')).toHaveCount(1);
          await expect(root.locator('[data-container-message]')).toHaveText(state.message);
        } else {
          await expect(root.getByRole('heading', { name: 'Bundle and set' })).toHaveCount(1);
          await expect(root.locator('[data-container-message]')).toHaveCount(0);
          await expect(root.locator('[data-child="CMP-112"]')).toContainText('Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100)');
          await expect(root.locator('[data-child="CMP-112"]')).toContainText('Qty 2');
          await expect(root.locator('[data-child="CMP-113"]')).toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
          await expect(root.locator('[data-child="CMP-113"]').getByRole('button', { name: 'Add selected products' })).toBeEnabled();
        }
      }
      if (component.id === 'CMP-112') {
        const visible = componentVisibleInState('CMP-112', stateId);
        if (visible) {
          await expect(root.locator('.bundle-list')).toContainText('Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100)');
          await expect(root.locator('.bundle-list')).toContainText('Qty 2');
        } else {
          await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium (SKU-NIT-100)');
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-113') {
        if (stateId === 'available') {
          await expect(root.locator('.bundle-list')).toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
          await expect(root.getByRole('button', { name: 'Add selected products' })).toBeEnabled();
        } else {
          await expect(root).not.toContainText('Nitrile Exam Gloves, Powder-Free, Medium');
          await expect(root.getByRole('button', { name: 'Add selected products' })).toHaveCount(0);
          await expect(root.locator('[data-leaf-message]')).toHaveText(state.message);
        }
      }
      if (component.id === 'CMP-114') {
        const notice = root.locator('.state-notice');
        await expect(notice).toHaveText(state.message);
        const fixtureState = fixtures.states.find((item) => item.stateId === stateId);
        await expect(notice).toHaveClass(`state-notice state-notice--${fixtureState.noticeTone}`);
        await expect(notice).toHaveAttribute(
          'role',
          ['invalid-quantity', 'error', 'unavailable'].includes(stateId) ? 'alert' : 'status',
        );
      }

      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations).toEqual([]);
    }
  });
}

test('CMP-108 quantity changes control the separate Add to cart action in both directions', async ({ page }) => {
  await openStory(page, 'CMP-108', 'available');
  let root = page.locator('[data-component="CMP-108"][data-state="available"]');
  let input = root.getByLabel('Quantity', { exact: true });
  let addToCart = root.getByRole('button', { name: 'Add to cart' });
  let requestQuote = root.getByRole('button', { name: 'Request quote' });
  await expect(addToCart).toBeEnabled();
  await input.fill('5');
  await expect(root.locator('.state-notice')).toHaveText('Enter a quantity that matches the purchase rule');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();
  await expect(root).not.toContainText('Target price');
  await input.fill('4');
  await expect(root.locator('.state-notice')).toHaveCount(0);
  await expect(addToCart).toBeEnabled();
  await expect(requestQuote).toBeEnabled();
  await expect(root).toContainText('Target price: $16.99.');
  await input.fill('');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();

  await openStory(page, 'CMP-108', 'invalid-quantity');
  root = page.locator('[data-component="CMP-108"][data-state="invalid-quantity"]');
  input = root.getByLabel('Quantity', { exact: true });
  addToCart = root.getByRole('button', { name: 'Add to cart' });
  requestQuote = root.getByRole('button', { name: 'Request quote' });
  await expect(input).toHaveValue('5');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();
  await input.fill('4');
  await expect(root.locator('.state-notice')).toHaveCount(0);
  await expect(addToCart).toBeEnabled();
  await input.fill('5');
  await expect(root.locator('.state-notice')).toHaveText('Enter a quantity that matches the purchase rule');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();
});

test('catalog exposes 91 new stories and covers every non-pilot component', () => {
  const catalogStories = Object.values(storyIndex.entries).filter((entry) => entry.title === STORY_TITLE);
  expect(catalogStories).toHaveLength(91);
  const covered = new Set(catalogStories.map((entry) => `CMP-${entry.id.match(/cmp-(\d+)/)[1]}`));
  expect(covered.size).toBe(13);
  expect(covered.has('CMP-107')).toBe(false);
});
