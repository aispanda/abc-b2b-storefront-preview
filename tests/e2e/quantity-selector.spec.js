import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/quantity-selector.fixtures.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/quantity-selector.json'), 'utf8'));

const storyIndex = JSON.parse(fs.readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
const STORY_TITLE = 'SCR-015/CMP-107 Quantity Selector';
const normalizeStoryName = (value) => String(value ?? '').replace(/[^a-z0-9]/gi, '').toLowerCase();

function storyId(storyName) {
  const entry = Object.values(storyIndex.entries).find(
    (item) => item.title === STORY_TITLE && normalizeStoryName(item.name) === normalizeStoryName(storyName),
  );
  if (!entry) throw new Error(`Story not found in storybook index: ${storyName}`);
  return entry.id;
}

async function openStory(page, storyName) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(storyId(storyName))}&viewMode=story`);
  const fixture = fixtures.states.find((state) => state.storyName === storyName);
  await expect(page.locator(`[data-state="${fixture.stateId}"]`)).toBeVisible();
}

const labels = {
  quantity: data.uiCopy['storefront.pdp.quantity.label'],
  addToCart: data.uiCopy['storefront.pdp.addToCart.label'],
  requestQuote: data.uiCopy['storefront.pdp.requestQuote.label'],
};

for (const fixture of fixtures.states) {
  test(`${fixture.storyName}: renders expected state, copy, action flags, rule and no axe violations`, async ({ page }) => {
    await openStory(page, fixture.storyName);
    const input = page.getByLabel(labels.quantity);
    const addToCart = page.getByRole('button', { name: labels.addToCart });
    const requestQuote = page.getByRole('button', { name: labels.requestQuote });
    const notice = page.getByTestId('state-message');
    const root = page.locator('[data-state]');

    await expect(root).toHaveAttribute('data-state', fixture.stateId);
    if (fixture.stateId === 'available') {
      await expect(notice).toHaveCount(0);
    } else {
      await expect(notice).toHaveText(fixture.message);
    }
    await expect(page.getByTestId('quantity-help')).toHaveText(fixture.helperText);
    if (fixture.actions.addToCartDisabled) await expect(addToCart).toBeDisabled();
    else await expect(addToCart).toBeEnabled();
    if (fixture.actions.requestQuoteDisabled) await expect(requestQuote).toBeDisabled();
    else await expect(requestQuote).toBeEnabled();

    const editable = ['available', 'invalid-quantity'].includes(fixture.stateId);
    if (editable) {
      await expect(input).toBeEnabled();
      await expect(page.getByTestId('quantity-rule')).toHaveText(fixtures.rule.text);
    } else {
      await expect(input).toBeDisabled();
      await expect(page.getByTestId('quantity-rule')).toHaveCount(0);
    }
    await expect(input).toHaveAttribute('aria-invalid', String(fixture.stateId === 'invalid-quantity'));

    const bodyColor = await page.evaluate(() => getComputedStyle(document.body).color);
    expect(bodyColor).toBe('rgb(21, 53, 50)');
    expect(bodyColor).not.toBe('rgb(0, 0, 255)');

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
}

test('Available: live input changes resolve invalid and valid states', async ({ page }) => {
  await openStory(page, 'Available');
  const input = page.getByLabel(labels.quantity);
  const root = page.locator('[data-state]');
  const addToCart = page.getByRole('button', { name: labels.addToCart });
  const requestQuote = page.getByRole('button', { name: labels.requestQuote });

  await input.fill('6');
  await expect(input).toHaveValue('6');
  await expect(root).toHaveAttribute('data-state', 'available');
  await expect(page.getByTestId('state-message')).toHaveCount(0);
  await expect(addToCart).toBeEnabled();

  await input.fill('5');
  await expect(root).toHaveAttribute('data-state', 'invalid-quantity');
  await expect(page.getByTestId('state-message')).toHaveText('Enter a quantity that matches the purchase rule');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();

  await input.fill('11');
  await expect(root).toHaveAttribute('data-state', 'invalid-quantity');

  await input.fill('10');
  await expect(root).toHaveAttribute('data-state', 'available');
  await expect(addToCart).toBeEnabled();
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByTestId('state-message')).toHaveCount(0);
});

test('InvalidQuantity: correcting the quantity returns to Available', async ({ page }) => {
  await openStory(page, 'InvalidQuantity');
  const input = page.getByLabel(labels.quantity);
  const root = page.locator('[data-state]');
  await expect(input).toHaveValue('5');
  await expect(root).toHaveAttribute('data-state', 'invalid-quantity');
  await input.fill('4');
  await expect(root).toHaveAttribute('data-state', 'available');
  await expect(page.getByRole('button', { name: labels.addToCart })).toBeEnabled();
});
