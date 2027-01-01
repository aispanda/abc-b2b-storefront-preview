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
    const input = page.getByLabel(labels.quantity, { exact: true });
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

    const computed = await page.evaluate(() => {
      const get = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor,
          color: style.color,
          borderColor: style.borderTopColor,
          borderWidth: style.borderTopWidth,
          borderStyle: style.borderTopStyle,
          boxShadow: style.boxShadow,
          fontWeight: style.fontWeight,
          width: style.width,
          minHeight: style.minHeight,
        };
      };
      return {
        body: get('body'),
        card: get('.quantity-card'),
        input: get('.quantity-input'),
        stepper: get('.quantity-stepper'),
        primary: get('.btn-primary'),
        secondary: get('.btn-secondary'),
        notice: get('.state-notice'),
      };
    });
    expect(computed.body.color).toBe('rgb(3, 45, 96)');
    expect(computed.body.background).toBe('rgb(243, 243, 243)');
    expect(computed.card.background).toBe('rgb(255, 255, 255)');
    // One separation rule: flush card uses a 1px border, no shadow.
    expect(computed.card.borderStyle).toBe('solid');
    expect(computed.card.borderWidth).toBe('1px');
    expect(computed.card.boxShadow).toBe('none');
    // No top disclaimer banner; single footer notice only.
    expect(await page.locator('.preview-disclaimer').count()).toBe(0);
    expect(computed.input.width).toBe('48px'); // segmented stepper centre
    expect(computed.input.minHeight).toBe('auto');
    if (editable) {
      expect(computed.input.background).toBe('rgb(255, 255, 255)');
      expect(computed.stepper.borderColor).toBe('rgb(116, 116, 116)');
      expect(computed.input.borderWidth).toBe('0px'); // dividers only; stepper owns outer border
      expect(computed.stepper.borderWidth).toBe('1px');
    } else {
      expect(computed.input.background).toBe('rgb(243, 243, 243)');
      expect(computed.input.borderColor).toBe('rgb(201, 201, 201)');
      expect(computed.input.color).toBe('rgb(92, 92, 92)');
    }
    if (fixture.actions.addToCartDisabled) {
      expect(computed.primary.background).toBe('rgb(243, 243, 243)');
      expect(computed.primary.borderColor).toBe('rgb(201, 201, 201)');
      expect(computed.primary.color).toBe('rgb(92, 92, 92)');
    } else {
      expect(computed.primary.background).toBe('rgb(1, 118, 211)');
      expect(computed.primary.borderColor).toBe('rgb(1, 118, 211)');
      expect(computed.primary.color).toBe('rgb(255, 255, 255)');
    }
    if (fixture.actions.requestQuoteDisabled) {
      expect(computed.secondary.background).toBe('rgb(243, 243, 243)');
      expect(computed.secondary.borderColor).toBe('rgb(201, 201, 201)');
      expect(computed.secondary.color).toBe('rgb(92, 92, 92)');
    } else {
      expect(computed.secondary.background).toBe('rgb(255, 255, 255)');
      expect(computed.secondary.borderColor).toBe('rgb(116, 116, 116)');
      expect(computed.secondary.color).toBe('rgb(1, 118, 211)');
    }
    const noticeTone = {
      loading: ['rgb(238, 244, 255)', 'rgb(3, 45, 96)'],
      'out-of-stock': ['rgb(254, 223, 208)', 'rgb(95, 62, 2)'],
      'price-missing': ['rgb(254, 223, 208)', 'rgb(95, 62, 2)'],
      'invalid-quantity': ['rgb(254, 222, 216)', 'rgb(142, 3, 15)'],
      error: ['rgb(254, 222, 216)', 'rgb(142, 3, 15)'],
      unavailable: ['rgb(254, 222, 216)', 'rgb(142, 3, 15)'],
    };
    if (fixture.stateId === 'available') {
      expect(computed.notice).toBeNull();
    } else {
      expect(computed.notice.background).toBe(noticeTone[fixture.stateId][0]);
      expect(computed.notice.color).toBe(noticeTone[fixture.stateId][1]);
      expect(computed.notice.borderStyle).toBe('none');
    }

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
}

test('Available: live input changes resolve invalid and valid states', async ({ page }) => {
  await openStory(page, 'Available');
  const input = page.getByLabel(labels.quantity, { exact: true });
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
  const input = page.getByLabel(labels.quantity, { exact: true });
  const root = page.locator('[data-state]');
  await expect(input).toHaveValue('5');
  await expect(root).toHaveAttribute('data-state', 'invalid-quantity');
  await input.fill('4');
  await expect(root).toHaveAttribute('data-state', 'available');
  await expect(page.getByRole('button', { name: labels.addToCart })).toBeEnabled();
});

test('Available: SLDS focus outline and button hover are visible and accessible', async ({ page }) => {
  await openStory(page, 'Available');
  const input = page.getByLabel(labels.quantity, { exact: true });
  const primary = page.getByRole('button', { name: labels.addToCart });
  const secondary = page.getByRole('button', { name: labels.requestQuote });

  await input.focus();
  const inputFocus = await input.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineColor: style.outlineColor,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      borderColor: style.borderTopColor,
    };
  });
  expect(inputFocus.outlineStyle).toBe('solid');
  expect(inputFocus.outlineWidth).toBe('2px');
  expect(inputFocus.outlineColor).toBe('rgb(11, 92, 171)');
  expect(inputFocus.borderColor).toBe('rgb(11, 92, 171)');

  await primary.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const primaryFocus = await primary.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineColor: style.outlineColor,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
    };
  });
  expect(primaryFocus.outlineStyle).toBe('solid');
  expect(primaryFocus.outlineWidth).toBe('2px');
  expect(primaryFocus.outlineColor).toBe('rgb(11, 92, 171)');

  await primary.hover();
  await expect(primary).toHaveCSS('background-color', 'rgb(1, 68, 134)');
  await secondary.hover();
  await expect(secondary).toHaveCSS('background-color', 'rgb(243, 243, 243)');
  await expect(secondary).toHaveCSS('color', 'rgb(1, 68, 134)');

  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});
