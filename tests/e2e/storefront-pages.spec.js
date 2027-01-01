import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { isActionComponent } from '../../src/lib/page-applicability.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pagesCatalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-pages.json'), 'utf8'));
const screenFixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-screens.fixtures.json'), 'utf8'));
const componentFixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-components.fixtures.json'), 'utf8'));
const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tools/automation-v2/baseline.json'), 'utf8'));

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
      const buyerSlice = state.stateId === 'populated' && ['SCR-001', 'SCR-013'].includes(screen.id);
      if (!buyerSlice) await expect(root.locator('.preview-header h1')).toHaveText(screen.title);
      await expect(root.locator('.storefront-header')).toBeVisible();
      await expect(root.locator('.storefront-nav')).toBeVisible();
      await expect(root.locator('.storefront-footer')).toBeVisible();
      await expect(root.locator('[data-testid="page-synthetic-notice"]')).toContainText('All preview data is synthetic');
      if (!buyerSlice) await expect(root.locator('.preview-subtitle')).toHaveText('Synthetic screen preview. Navigation and unconnected actions are illustrative.');
      await expect(root.locator('[data-testid="page-state-message"]')).toHaveCount(1);
      await expect(root.locator('[data-testid="page-state-message"]')).toHaveText(state.message);
      await expect(root.getByText(state.message, { exact: true })).toHaveCount(1);
      await expect(root.locator('.storefront-page-title')).toHaveText(buyerSlice ? (screen.id === 'SCR-013' ? 'Category' : 'Cart') : screen.title);
      if (state.stateId === 'placeholder') {
        await expect(root.locator('[data-testid="page-placeholder-badge"]')).toBeVisible();
        await expect(root.locator('[data-testid="page-placeholder-badge"]')).toContainText('Placeholder state');
        await expect(root).toHaveAttribute('data-page-placeholder', 'true');
      }

      if (screen.layout === 'standard') {
        const expectedComponentIds = new Set(screen.visibleComponentIdsByState[state.stateId]);
        for (const componentId of screen.componentIds) {
          const fixtureComponent = fixture.components[componentId];
          const component = root.locator(`[data-screen="${screen.id}"][data-component="${componentId}"]`);
          if (!expectedComponentIds.has(componentId)) {
            await expect(component).toHaveCount(0);
            continue;
          }
          await expect(component).toHaveCount(buyerSlice && componentId === 'CMP-126' ? 0 : 1);
          if (buyerSlice && componentId === 'CMP-126') continue;
          const head = component.locator(':scope > .screen-component-head');
          if (isActionComponent(fixtureComponent) && buyerSlice) {
            const buyerLabel = { 'CMP-119': 'Remove', 'CMP-124': 'Checkout', 'CMP-125': 'Request quote' }[componentId];
            await expect(component.getByRole('button', { name: buyerLabel, exact: true })).toHaveCount(1);
            await expect(component.locator(':scope > .screen-component-head')).toHaveCount(0);
          } else if (isActionComponent(fixtureComponent)) {
            const staticAction = component.locator(':scope > .screen-action-placeholder, :scope > .screen-action-example');
            await expect(component.locator(':scope > .screen-action')).toHaveCount(0);
            await expect(staticAction).toHaveCount(1);
            const disabledFlag = state.disabledComponentIds.includes(componentId) ? 'true' : 'false';
            await expect(staticAction).toHaveAttribute('data-fixture-disabled', disabledFlag);
            await expect(staticAction).toContainText('no action connected');
            if (fixtureComponent.disposition === 'gap') {
              await expect(component.locator(':scope > .screen-action-placeholder')).toHaveCount(1);
              await expect(component.locator(':scope > .screen-action-placeholder')).toContainText('GAP placeholder');
            } else {
              await expect(component.locator(':scope > .screen-action-example')).toHaveCount(1);
            }
            await expect(head.locator('.screen-disabled-badge')).toHaveCount(0);
          } else if (buyerSlice) {
            await expect(component.locator(':scope > .screen-component-head')).toHaveCount(0);
          } else if (state.disabledComponentIds.includes(componentId)) {
            await expect(head.locator('.screen-disabled-badge')).toHaveText('Disabled in this state');
          } else {
            await expect(head.locator('.screen-disabled-badge')).toHaveCount(0);
          }
          if (buyerSlice) {
            await expect(head).toHaveCount(0);
          } else if (fixtureComponent.disposition === 'gap') {
            await expect(head.locator('.screen-gap-badge')).toHaveText('GAP placeholder');
            await expect(component.locator(':scope > .screen-gap-note')).toContainText('GAP:');
          } else {
            await expect(head.locator('.screen-gap-badge')).toHaveCount(0);
          }
        }
        if (!buyerSlice) await expect(root.locator('button')).toHaveCount(0);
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
  expect(Object.keys(storyIndex.entries)).toHaveLength(baseline.stories.length); // derived: 666 contract + journey/interaction inventory
});

test('region order puts notice first, filters before results, and hides the empty no-results layout', async ({ page }) => {
  const pdp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-015');
  await openPage(page, pdp, 'available');
  const pdpImg = page.locator('img[data-testid="product-image"]');
  await expect(pdpImg).toHaveCount(1);
  await expect(pdpImg).toHaveAttribute('alt', 'Box of powder-free nitrile exam gloves, medium');
  expect(await pdpImg.evaluate((n) => n.complete && n.naturalWidth > 0)).toBe(true);

  // PDP gallery: one main image left, small thumbnails below it, buy box right with no overlap.
  const thumbs = page.locator('[data-testid^="product-image-thumb-"]');
  await expect(thumbs).toHaveCount(2);
  const galleryBox = await page.locator('.slice-pdp-gallery').boundingBox();
  const mainBox = await pdpImg.boundingBox();
  const thumbBox = await thumbs.nth(1).boundingBox();
  const detailsBox = await page.locator('.product-page-details').boundingBox();
  expect(mainBox.width).toBeLessThanOrEqual(560);
  expect(Math.round(thumbBox.width)).toBe(64);
  expect(Math.round(thumbBox.height)).toBe(48); // 64 wide, native 4/3
  expect(thumbBox.y).toBeGreaterThanOrEqual(mainBox.y + mainBox.height - 1);
  expect(detailsBox.x).toBeGreaterThanOrEqual(galleryBox.x + galleryBox.width - 1);
  await thumbs.nth(1).click();
  await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(pdpImg).toHaveCount(1);
  await expect(pdpImg).toHaveAttribute('alt', 'Nitrile exam gloves detail view');
  expect(await pdpImg.evaluate((n) => n.complete && n.naturalWidth > 0)).toBe(true);
  await thumbs.nth(0).click();
  await expect(pdpImg).toHaveAttribute('alt', 'Box of powder-free nitrile exam gloves, medium');

  const cart = pagesCatalog.pages.find((screen) => screen.id === 'SCR-001');
  await openPage(page, cart, 'populated');
  const cartImg = page.locator('img[data-testid="product-image"]');
  await expect(cartImg).toHaveCount(1);
  await expect(cartImg).toHaveAttribute('alt', 'Box of powder-free nitrile exam gloves, medium');
  expect(await cartImg.evaluate((n) => n.complete && n.naturalWidth > 0)).toBe(true);
  const cartOrder = await page.locator('.slice-cart-layout .screen-page-body > .screen-component').evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute('data-component')),
  );
  expect(cartOrder).toEqual(['CMP-115', 'CMP-121', 'CMP-120', 'CMP-124', 'CMP-125']);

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

test('PDP quantity feedback syncs Add to cart, one message region, aria-describedby and resets at both widths', async ({ page }) => {
  const pdp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-015');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });

    await openPage(page, pdp, 'available');
    let root = page.locator('[data-page-screen="SCR-015"][data-page-state="available"]');
    let input = root.getByLabel('Quantity', { exact: true });
    let addToCart = root.getByRole('button', { name: 'Add to cart' });
    let message = root.locator('[data-testid="page-state-message"]');
    await expect(input).toHaveValue('2');
    await expect(addToCart).toBeEnabled();
    await expect(message).toHaveText('Product is available');
    await expect(message.locator('.state-notice')).toHaveAttribute('role', 'status');

    await input.fill('7');
    await input.press('Tab');
    await expect(addToCart).toBeDisabled();
    await expect(message).toHaveText('Enter a quantity that matches the purchase rule');
    await expect(message.locator('.state-notice')).toHaveAttribute('role', 'alert');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(await input.getAttribute('aria-describedby')).toContain('product-state-message');
    await expect(root.locator('#product-state-message')).toHaveText('Enter a quantity that matches the purchase rule');

    await input.fill('10');
    await input.press('Tab');
    await expect(addToCart).toBeEnabled();
    await expect(message).toHaveText('Product is available');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(await input.getAttribute('aria-describedby')).not.toContain('product-state-message');
    await expect(root).toHaveAttribute('data-page-state', 'available');

    await openPage(page, pdp, 'invalid-quantity');
    root = page.locator('[data-page-screen="SCR-015"][data-page-state="invalid-quantity"]');
    input = root.getByLabel('Quantity', { exact: true });
    addToCart = root.getByRole('button', { name: 'Add to cart' });
    message = root.locator('[data-testid="page-state-message"]');
    await expect(input).toHaveValue('5');
    await expect(addToCart).toBeDisabled();
    await expect(message).toHaveText('Enter a quantity that matches the purchase rule');
    await expect(message.locator('.state-notice')).toHaveAttribute('role', 'alert');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(await input.getAttribute('aria-describedby')).toContain('product-state-message');

    await input.fill('10');
    await input.press('Tab');
    await expect(addToCart).toBeEnabled();
    await expect(message).toHaveText('Product is available');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(await input.getAttribute('aria-describedby')).not.toContain('product-state-message');
    await expect(root).toHaveAttribute('data-page-state', 'invalid-quantity');
  }
});

test('empty cart hides populated line, promotion and summary panels', async ({ page }) => {
  const cart = pagesCatalog.pages.find((screen) => screen.id === 'SCR-001');
  await openPage(page, cart, 'empty');
  for (const componentId of ['CMP-115', 'CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-120', 'CMP-121', 'CMP-122', 'CMP-123']) {
    await expect(page.locator(`[data-screen="SCR-001"][data-component="${componentId}"]`)).toHaveCount(0);
  }
  for (const label of ['Cart line product', 'Cart line quantity', 'Remove cart line', 'Cart promotions', 'Cart summary']) {
    await expect(page.getByText(label, { exact: true })).toHaveCount(0);
  }
  await expect(page.locator('[data-component="CMP-126"]')).toBeVisible();
  await expect(page.getByText('Your cart is empty', { exact: true })).toHaveCount(1);
  const checkout = page.locator('[data-component="CMP-124"] .screen-action-example');
  await expect(checkout).toHaveAttribute('data-fixture-disabled', 'true');
  await expect(checkout).toContainText('no action connected');
});

test('placeholder actions are static annotations and nav uses static labels', async ({ page }) => {
  const login = pagesCatalog.pages.find((screen) => screen.id === 'SCR-004');
  await openPage(page, login, 'signed-out');
  const root = page.locator('[data-page-screen="SCR-004"][data-page-state="signed-out"]');
  await expect(root.getByRole('button', { name: 'Primary action' })).toHaveCount(0);
  await expect(root.locator('.screen-action-placeholder')).toHaveCount(1);
  await expect(root.locator('.screen-action-placeholder')).toContainText('GAP placeholder — static example; no action connected');
  await expect(root.locator('.screen-gap-badge')).toHaveCount(3);
  await expect(root.locator('.storefront-nav-link, .storefront-nav a, .storefront-header a')).toHaveCount(0);
  await expect(root.locator('.storefront-nav-label')).toHaveCount(7);
  await expect(root.locator('.storefront-nav-label').first()).toHaveText('Home');
});

test('review details disclosure holds technical metadata and defers DP-129', async ({ page }) => {
  const cart = pagesCatalog.pages.find((screen) => screen.id === 'SCR-001');
  await openPage(page, cart, 'populated');
  const root = page.locator('[data-page-screen="SCR-001"][data-page-state="populated"]');
  await expect(root.getByText('Coupons cannot be applied to a quoted cart', { exact: true })).toHaveCount(0);
  await expect(root.getByText('Review the products in your cart', { exact: true })).toHaveCount(1);
  const disclosure = root.locator('[data-testid="page-review-disclosure"]');
  await expect(disclosure).toBeAttached();
  await expect(disclosure.locator('summary')).toHaveText('Review details');
  await disclosure.locator('summary').click();
  await expect(disclosure).toContainText('Route: /cart');
  await expect(disclosure).toContainText('Scenario state: populated');
  await expect(disclosure).toContainText('Next step:');
  await expect(disclosure.locator('[data-testid="deferred-source-note"]')).toContainText('DP-129');
  await expect(disclosure.locator('[data-testid="deferred-source-note"]')).toBeVisible();
  await expect(root.locator('.storefront-page-meta')).toHaveCount(0);
  await expect(root.locator('.screen-component-kind')).toHaveCount(0);
  await expect(root.locator('.story-meta')).toHaveCount(0);
});

test('buyer slice: professional filters, Remove label, one border level, axe 0', async ({ page }) => {
  const plp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-013');
  await openPage(page, plp, 'populated');
  const filters = page.getByTestId('slice-filters');
  // Role locators: getByLabel(/PPE/) also matches the Remove-filter chip
  // (aria-label "Remove filter PPE"), a strict-mode collision.
  // Empty selection initially: every product shows. Ticking a facet
  // filters the cards (shared selection), clearing restores all.
  await expect(filters.getByRole('checkbox', { name: /PPE/ })).not.toBeChecked();
  await expect(filters.getByRole('checkbox', { name: /MedSupply Pro/ })).not.toBeChecked();
  await expect(filters.getByRole('radio', { name: /\$10-\$25/ })).not.toBeChecked();
  await expect(filters).toContainText('Wound Care');
  await expect(page.getByTestId('slice-product-card')).toHaveCount(6);
  await filters.getByRole('checkbox', { name: /Injection/ }).check();
  await expect(page.getByTestId('slice-product-card')).toHaveCount(1);
  await expect(page.getByTestId('slice-product-card')).toContainText('SKU-SYR-10');
  await filters.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(filters.getByRole('checkbox', { name: /Injection/ })).not.toBeChecked();
  await expect(page.getByTestId('slice-product-card')).toHaveCount(6);
  await expect(page.getByText('Remove cart line', { exact: true })).toHaveCount(0);
  const cards = page.getByTestId('slice-product-card');
  await expect(cards).toHaveCount(6);
  // Exactly two products per deliberate state, consistent lean fields on every card.
  for (const state of ['available', 'out-of-stock', 'price-on-request']) {
    await expect(page.locator(`[data-testid="slice-product-card"][data-state="${state}"]`)).toHaveCount(2);
  }
  for (let i = 0; i < 6; i += 1) {
    await expect(cards.nth(i)).toContainText(/reviews\)/);
    await expect(cards.nth(i)).toContainText(/In stock:|Out of stock/);
    for (const dropped of ['State', 'Category', 'Size', 'Material', 'Quantity']) {
      await expect(cards.nth(i)).not.toContainText(dropped);
    }
    await expect(cards.nth(i).getByRole('button')).toHaveCount((await cards.nth(i).getAttribute('data-state')) === 'available' ? 3 : 1); // stepper -/+ plus Add, else single action
    // SKU row + state badge on every card; photo flush native 4/3, no inner panel.
    await expect(cards.nth(i).locator('.slice-product-sku')).toHaveText(/^SKU-/);
    await expect(cards.nth(i).locator('.slice-product-badge')).toHaveCount(1);
    const imgStyle = await cards.nth(i).locator('img[data-testid="product-image"]').evaluate((n) => {
      const s = getComputedStyle(n); const r = n.getBoundingClientRect();
      return { fit: s.objectFit, ratio: r.width / r.height, padding: s.paddingTop,
        background: s.backgroundColor, border: s.borderTopWidth };
    });
    expect(imgStyle.fit).toBe('contain');
    expect(Math.abs(imgStyle.ratio - 4 / 3)).toBeLessThan(0.02);
    // One separation: no fill/padding/border panel around photo inside card.
    expect(imgStyle).toMatchObject({ padding: '0px', background: 'rgba(0, 0, 0, 0)', border: '0px' });
  }
  // One bound image per product, alt text matching that exact product, all loaded.
  const expectedAlts = [
    'Box of powder-free nitrile exam gloves, medium',
    'Surgical face mask with earloops',
    'Sterile 10 mL luer-lock syringe',
    'Box of medium alcohol prep pads',
    'Fit-tested N95 respirator mask',
    'Level 2 isolation gown',
  ];
  for (let i = 0; i < 6; i += 1) {
    const img = cards.nth(i).locator('img[data-testid="product-image"]');
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAttribute('alt', expectedAlts[i]);
    expect(await img.evaluate((n) => n.complete && n.naturalWidth > 0)).toBe(true);
  }
  await expect(page.getByRole('button', { name: 'Add to cart' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Out of stock' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Request quote' })).toHaveCount(2);
  // Desktop: two-column card grid using the whitespace right of the filters.
  const columns = await page.getByTestId('slice-products').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(2);
  const boxes = await cards.evaluateAll((nodes) => nodes.slice(0, 2).map((n) => { const r = n.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; }));
  expect(boxes[1][0]).toBeGreaterThan(boxes[0][0]);
  expect(Math.abs(boxes[1][1] - boxes[0][1])).toBeLessThan(2);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const cart = pagesCatalog.pages.find((screen) => screen.id === 'SCR-001');
  await openPage(page, cart, 'populated');
  await expect(page.getByRole('button', { name: 'Remove', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Checkout', exact: true })).toBeVisible();
  await expect(page.getByText('Remove cart line', { exact: true })).toHaveCount(0);
  // Border audit: one SLDS grouping level. Top-level cart/summary/promotion
  // cards keep complete 1px borders; nested/action-only boxes have none.
  const borderOf = async (selector) => page.locator(selector).first().evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
  });
  for (const id of ['CMP-115', 'CMP-120', 'CMP-121']) {
    expect(await borderOf(`[data-screen="SCR-001"][data-component="${id}"]`)).toEqual(['1px', '1px', '1px', '1px']);
  }
  for (const id of ['CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-122', 'CMP-123', 'CMP-124', 'CMP-125']) {
    expect(await borderOf(`[data-screen="SCR-001"][data-component="${id}"]`)).toEqual(['0px', '0px', '0px', '0px']);
  }
  expect(await borderOf('.slice-cart-image')).toEqual(['0px', '0px', '0px', '0px']);
  // Desktop cart: items left, sticky summary rail right, same top edge.
  const cartMain = await page.locator('.slice-cart-main').boundingBox();
  const cartAside = await page.locator('.slice-cart-aside').boundingBox();
  expect(cartAside.x).toBeGreaterThan(cartMain.x + cartMain.width - 1);
  expect(Math.abs(cartAside.y - cartMain.y)).toBeLessThan(2);
  expect(Math.round(cartAside.width)).toBe(360);
  expect(await page.locator('.slice-cart-aside').evaluate((n) => getComputedStyle(n).position)).toBe('sticky');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // Mobile cart: single column, summary below items, no sticky rail/overflow.
  await page.setViewportSize({ width: 390, height: 844 });
  await openPage(page, cart, 'populated');
  const mobileMain = await page.locator('.slice-cart-main').boundingBox();
  const mobileAside = await page.locator('.slice-cart-aside').boundingBox();
  expect(mobileAside.y).toBeGreaterThanOrEqual(mobileMain.y + mobileMain.height - 1);
  expect(await page.locator('.slice-cart-aside').evaluate((n) => getComputedStyle(n).position)).toBe('static');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 900 });

  // PLP: no wrapper border around filter+cards; card/filter borders kept,
  // image surface inside the card has no second border.
  await openPage(page, plp, 'populated');
  expect(await borderOf('[data-screen="SCR-013"][data-component="CMP-136"]')).toEqual(['0px', '0px', '0px', '0px']);
  expect(await borderOf('[data-testid="slice-filters"]')).toEqual(['1px', '1px', '1px', '1px']);
  expect(await borderOf('[data-testid="slice-product-card"]')).toEqual(['1px', '1px', '1px', '1px']);
  expect(await borderOf('[data-testid="slice-product-card"] img[data-testid="product-image"]')).toEqual(['0px', '0px', '0px', '0px']);

  // PDP: gallery/buy-box columns are not preview panels; photo flush, no stage panel.
  const pdp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-015');
  await openPage(page, pdp, 'available');
  const panel = await page.locator('.product-page-details .component-preview').first().evaluate((node) => {
    const style = getComputedStyle(node);
    return { padding: style.paddingTop, shadow: style.boxShadow, background: style.backgroundColor };
  });
  expect(panel).toEqual({ padding: '0px', shadow: 'none', background: 'rgba(0, 0, 0, 0)' });
  expect(await borderOf('.slice-pdp-image')).toEqual(['0px', '0px', '0px', '0px']);
  const pdpImg = await page.locator('.slice-pdp-image').evaluate((n) => {
    const s = getComputedStyle(n); const r = n.getBoundingClientRect();
    return { padding: s.paddingTop, background: s.backgroundColor, ratio: r.width / r.height };
  });
  expect(pdpImg.padding).toBe('0px');
  expect(pdpImg.background).toBe('rgba(0, 0, 0, 0)');
  expect(Math.abs(pdpImg.ratio - 4 / 3)).toBeLessThan(0.02);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // VQA-GAL-001: gallery bounded, thumbs 64px wide native 4/3 (skill b2b-storefront-visual-qa).
  const stage = await page.locator('.slice-pdp-image').boundingBox();
  expect(stage.height).toBeLessThanOrEqual(520);
  // VQA-FLT-001: filters are controls, never bullets.
  await openPage(page, plp, 'populated');
  const listStyles = await filters.evaluate((n) => [...n.querySelectorAll('ul,li')].map((e) => getComputedStyle(e).listStyleType));
  expect(listStyles.every((s) => s === 'none')).toBe(true);
  await expect(filters.locator('input[type="checkbox"]').first()).toBeVisible();
  // VQA-LBL-001: no internal IDs / placeholder labels in buyer slice.
  for (const screen of [plp, pdp, cart]) {
    await openPage(page, screen, screen.id === 'SCR-015' ? 'available' : 'populated');
    const buyerText = await page.locator('[data-testid="slice-product-card"], .slice-pdp-gallery, .slice-cart-main').allInnerTexts();
    for (const text of buyerText) {
      expect(text).not.toMatch(/CMP-\d|DP-\d|Product field|Remove cart line|Lorem|TBD/);
    }
  }
  // VQA-A11Y-001: axe 0 on final PDP state.
  await openPage(page, pdp, 'available');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('SCR-013 empty filter result shows live count, message and clear restores cards at both widths', async ({ page }) => {
  const plp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-013');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await openPage(page, plp, 'populated');
    const filters = page.getByTestId('slice-filters');
    const cards = page.getByTestId('slice-product-card');
    await expect(cards).toHaveCount(6);
    await expect(page.getByTestId('slice-products-count')).toHaveText('6 products');
    await expect(filters.getByRole('checkbox', { name: 'Injection 1 product', exact: true })).toHaveCount(1);
    await filters.getByRole('checkbox', { name: /Injection/ }).check();
    await expect(cards).toHaveCount(1);
    await expect(page.getByTestId('slice-products-count')).toHaveText('1 product');
    await filters.getByRole('checkbox', { name: /SafeAir/ }).check();
    await expect(cards).toHaveCount(0);
    await expect(page.getByTestId('slice-products')).toHaveCount(1);
    await expect(page.getByTestId('slice-products-count')).toHaveText('0 products');
    await expect(page.getByText('No products found', { exact: true })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
    await expect(cards).toHaveCount(6);
    await expect(page.getByTestId('slice-products-count')).toHaveText('6 products');
    await expect(page.getByText('No products found', { exact: true })).toHaveCount(0);
    await expect(filters.getByRole('checkbox', { name: /Injection/ })).not.toBeChecked();
    await expect(filters.getByRole('checkbox', { name: /SafeAir/ })).not.toBeChecked();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
});

test('SCR-013 filter chip removal and clear-all keep keyboard focus', async ({ page }) => {
  const plp = pagesCatalog.pages.find((screen) => screen.id === 'SCR-013');
  await openPage(page, plp, 'populated');
  const filters = page.getByTestId('slice-filters');
  const firstInput = filters.locator('fieldset input').first();
  const ppe = filters.getByRole('checkbox', { name: /^PPE/ });
  const brand = filters.getByRole('checkbox', { name: /MedSupply Pro/ });
  await ppe.check();
  await brand.check();
  const ppeChip = page.getByRole('button', { name: 'Remove filter PPE' });
  const brandChip = page.getByRole('button', { name: 'Remove filter MedSupply Pro' });
  await ppeChip.focus();
  await page.keyboard.press('Enter');
  await expect(ppeChip).toHaveCount(0);
  await expect(brandChip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(brandChip).toHaveCount(0);
  await expect(firstInput).toBeFocused();
  await ppe.check();
  await brand.check();
  await page.getByRole('button', { name: 'Clear all filters', exact: true }).click();
  await expect(firstInput).toBeFocused();
});

test('VQA-SEO-001..004 slice head contract', async ({ page }) => {
  const head = () => page.evaluate(() => ({
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"][data-seo]')?.href || null,
    robots: document.querySelector('meta[name="robots"][data-seo]')?.content || null,
    description: document.querySelector('meta[name="description"][data-seo]')?.content || '',
    ogType: document.querySelector('meta[property="og:type"][data-seo]')?.content || null,
    jsonLd: [...document.querySelectorAll('script[type="application/ld+json"][data-seo]')]
      .map((n) => JSON.parse(n.textContent)),
  }));
  const plp = pagesCatalog.pages.find((s) => s.id === 'SCR-013');
  await openPage(page, plp, 'populated');
  let h = await head();
  expect(h.canonical).toMatch(/^https:\/\//); expect(h.canonical).not.toMatch(/utm|sort/);
  expect(h.title.length).toBeGreaterThanOrEqual(10); expect(h.title.length).toBeLessThanOrEqual(65);
  expect(h.description.length).toBeGreaterThanOrEqual(50);
  expect(h.jsonLd.some((b) => b['@type'] === 'CollectionPage')).toBe(true);
  expect(h.jsonLd.some((b) => b['@type'] === 'BreadcrumbList')).toBe(true);

  const pdp = pagesCatalog.pages.find((s) => s.id === 'SCR-015');
  await openPage(page, pdp, pdp.states[0].stateId);
  h = await head();
  const product = h.jsonLd.find((b) => b['@type'] === 'Product');
  expect(product?.sku).toBeTruthy(); expect(product?.offers).toBeTruthy();
  expect(h.ogType).toBe('product');

  const cart = pagesCatalog.pages.find((s) => s.id === 'SCR-001');
  await openPage(page, cart, 'populated');
  h = await head();
  expect(h.robots).toContain('noindex'); expect(h.canonical).toBeNull();
});

test('VQA-NEST: no nested card on slice and generic pages', async ({ page }) => {
  for (const [screenId, stateId] of [['SCR-013','populated'],['SCR-015','available'],['SCR-001','populated'],['SCR-002','populated'],['SCR-027','populated']]) {
    const screen = pagesCatalog.pages.find((p) => p.id === screenId);
    if (!screen.states.some((s) => s.stateId === stateId)) continue;
    await openPage(page, screen, stateId);
    const bad = await page.evaluate(() => {
      const sel = '.screen-component,.component-preview,.quantity-card,.slice-product,.slice-filters,.media-placeholder,.bundle-list li,.screen-action-example';
      const bordered = (n) => { const s = getComputedStyle(n); return parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && s.borderTopStyle !== 'dashed'; };
      const filled = (n) => n.matches('.media-placeholder,.bundle-list li,.screen-action-example');
      return [...document.querySelectorAll(sel)]
        .filter((n) => bordered(n) || filled(n))
        .filter((n) => { const a = n.parentElement?.closest(sel); return a && bordered(a); })
        .map((n) => `${n.className} inside ${n.parentElement.closest(sel).className}`);
    });
    expect(bad, `${screenId}/${stateId}`).toEqual([]);
  }
});
