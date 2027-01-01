import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/quantity-selector.fixtures.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/quantity-selector.json'), 'utf8'));
const notice = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/preview-notice.json'), 'utf8'));

const labels = {
  quantity: data.uiCopy['storefront.pdp.quantity.label'],
  addToCart: data.uiCopy['storefront.pdp.addToCart.label'],
  requestQuote: data.uiCopy['storefront.pdp.requestQuote.label'],
};

async function openEmbed(page, stateId) {
  await page.goto(`/embed.html?state=${stateId}`);
  await expect(page.locator(`[data-state="${stateId}"]`)).toBeVisible();
  await expect(page.getByTestId('embed-notice')).toHaveText(notice.text);
}

for (const fixture of fixtures.states) {
  test(`compact embed ${fixture.storyName}: state, notice and accessibility`, async ({ page }) => {
    await openEmbed(page, fixture.stateId);
    const input = page.getByLabel(labels.quantity, { exact: true });
    const addToCart = page.getByRole('button', { name: labels.addToCart });
    const requestQuote = page.getByRole('button', { name: labels.requestQuote });
    const noticeRegion = page.getByTestId('state-message');
    const rootState = page.locator('[data-state]');

    await expect(rootState).toHaveAttribute('data-state', fixture.stateId);
    await expect(page.locator('.preview-title')).toHaveCount(0);
    await expect(page.locator('.preview-header')).toHaveCount(0);
    await expect(page.locator('.preview-disclaimer')).toHaveCount(0);
    await expect(page.locator('.preview-shell')).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    await expect(page.locator('.quantity-card')).toBeVisible();

    if (fixture.stateId === 'available') {
      await expect(noticeRegion).toHaveCount(0);
    } else {
      await expect(noticeRegion).toHaveText(fixture.message);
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

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
}

test('compact embed supports hash state and keeps validation behaviour', async ({ page }) => {
  await page.goto('/embed.html#invalid-quantity');
  await expect(page.locator('[data-state="invalid-quantity"]')).toBeVisible();
  const input = page.getByLabel(labels.quantity, { exact: true });
  const addToCart = page.getByRole('button', { name: labels.addToCart });
  const requestQuote = page.getByRole('button', { name: labels.requestQuote });

  await expect(input).toHaveValue('5');
  await expect(page.getByTestId('state-message')).toHaveText('Enter a quantity that matches the purchase rule');
  await expect(addToCart).toBeDisabled();
  await expect(requestQuote).toBeEnabled();
  await input.fill('4');
  await expect(page.locator('[data-state="available"]')).toBeVisible();
  await expect(page.getByTestId('state-message')).toHaveCount(0);
  await expect(addToCart).toBeEnabled();
});

test('compact embed preserves keyboard focus outline', async ({ page }) => {
  await openEmbed(page, 'available');
  const input = page.getByLabel(labels.quantity, { exact: true });
  await input.focus();
  const focus = await input.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineColor: style.outlineColor,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      borderColor: style.borderTopColor,
    };
  });
  expect(focus.outlineStyle).toBe('solid');
  expect(focus.outlineWidth).toBe('2px');
  expect(focus.outlineColor).toBe('rgb(11, 92, 171)');
  expect(focus.borderColor).toBe('rgb(11, 92, 171)');
});

test('compact embed fits narrow mobile widths with no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 323, height: 720 });
  for (const fixture of fixtures.states) {
    await openEmbed(page, fixture.stateId);
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      cardWidth: Math.round(document.querySelector('.quantity-card').getBoundingClientRect().width),
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
    expect(metrics.cardWidth).toBeLessThanOrEqual(metrics.clientWidth);
  }
});

test('compact embed posts its content height to the parent', async ({ page }) => {
  await page.goto('/embed.html?state=available');
  const height = await page.evaluate(() => new Promise((resolve) => {
    const listener = (event) => {
      if (event.data?.type === 'quantity-embed-height' && event.data.state === 'invalid-quantity') {
        window.removeEventListener('message', listener);
        resolve(event.data.height);
      }
    };
    window.addEventListener('message', listener);
    const iframe = document.createElement('iframe');
    iframe.src = new URL('/embed.html?state=invalid-quantity', location.href).href;
    iframe.style.width = '323px';
    iframe.style.height = '600px';
    document.body.append(iframe);
  }));
  expect(height).toBeGreaterThan(0);
});
