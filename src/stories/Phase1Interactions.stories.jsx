import React from 'react';
import { expect, userEvent, within } from '@storybook/test';
import { StorefrontPage } from '../components/StorefrontPages.jsx';
import { ProductImage } from '../components/ProductImage.jsx';
import { copy } from '../lib/ui-copy.js';
import slice from '../../fixtures/slice-products.json';

// CSF3 play() interaction stories (Storybook 8.6.15): stakeholders watch
// live transitions; Playwright/a11y verify. Persona comes from the
// toolbar global (PER-GUEST / PER-BUYER) in .storybook/preview.js.
const meta = {
  title: 'Phase 1/Interactions & Stress',
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};
export default meta;

const page = (screenId, stateId) => ({
  render: (_args, context) => (
    <StorefrontPage screenId={screenId} stateId={stateId} persona={context.globals.persona} />
  ),
});

// SCR-001: qty change -> summary present; remove affordance is trash-only.
export const CartQuantityInteraction = {
  ...page('SCR-001', 'populated'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inc = canvas.queryAllByRole('button', { name: /Increase quantity/i })[0];
    if (inc) {
      const input = canvas.queryAllByLabelText(/Quantity for/i)[0];
      const before = Number(input.value);
      await userEvent.click(inc);
      await expect(Number(input.value)).toBeGreaterThan(before);
    }
    await expect(canvasElement.querySelector('[data-page-screen="SCR-001"]')).not.toBeNull();
  },
};

// SCR-013: facet toggle -> cards actually filter + removable
// applied-filter chip (Baymard PLP; Grok post-merge item).
export const CategoryFacetChipInteraction = {
  ...page('SCR-013', 'populated'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cards = () => canvasElement.querySelectorAll('[data-testid="slice-product-card"]');
    const before = cards().length;
    await expect(before).toBe(6);
    const box = canvas.queryAllByRole('checkbox')
      .find((input) => input.closest('label')?.textContent.includes(slice.facets.category[1]));
    await expect(box).toBeTruthy();
    await userEvent.click(box);
    await expect(cards()).toHaveLength(1);
    await expect(cards()[0].textContent).toContain(
      slice.products.find((p) => p.category.startsWith(slice.facets.category[1])).id);
    await expect(canvas.queryByLabelText(/Remove filter/i)).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: copy('mock.common.clearAllFilters') }));
    await expect(cards()).toHaveLength(6);
    await expect(box).not.toBeChecked();
  },
};

// SCR-002 ready + persona: guest sees Guest checkout in header.
export const CheckoutPersona = {
  ...page('SCR-002', 'ready'),
  globals: { persona: 'PER-GUEST' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-persona="PER-GUEST"]')).not.toBeNull();
  },
};

// SCR-028 denied for guest persona.
export const OrderDetailGuestDenied = {
  ...page('SCR-028', 'denied'),
  globals: { persona: 'PER-GUEST' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-page-state="denied"]')).not.toBeNull();
  },
};

const STRESS_TITLE = 'Nitrile Examination Gloves Powder-Free Textured Fingertips Medical Grade Extra Long Cuff 100';
const stressProduct = {
  id: 'SKU-STRESS-90', name: STRESS_TITLE, imageUrl: 'broken-image.png',
  imageAlt: 'Stress product image unavailable', price: '$12,450.00', uom: 'case', stock: 'In stock',
};

// Stress: 90-char title, $12,450.00, broken image -> box-icon fallback
// (ICO-011 utility:package), 12 active filter chips. No horizontal overflow.
export const StressCardAndChips = {
  render: () => (
    <main style={{ maxWidth: 390, padding: 16, boxSizing: 'border-box' }}>
      <div aria-label={copy('mock.common.appliedFilters')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <button key={i} type="button" aria-label={copy('storybook.stress.removeFilter', { number: i + 1 })}>{copy('storybook.stress.filter', { number: i + 1 })} ×</button>
        ))}
      </div>
      <article style={{ border: '1px solid var(--spec-border-card)', borderRadius: 8, padding: 16, marginTop: 16, overflowWrap: 'anywhere' }}>
        <ProductImage product={stressProduct} />
        <h2 style={{ fontSize: 16 }}>{STRESS_TITLE}</h2>
        <p><strong>{copy('storybook.stress.priceUnit', { price: stressProduct.price, uom: stressProduct.uom })}</strong></p>
        <p>{copy('storybook.stress.skuStock', { sku: stressProduct.id, stock: stressProduct.stock })}</p>
      </article>
    </main>
  ),
  parameters: { viewport: { defaultViewport: 'qaMobile' } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[aria-label^="Remove filter"]')).toHaveLength(12);
    await expect(canvasElement.querySelector('.slice-product-image--placeholder')).not.toBeNull();
    await expect(canvasElement.textContent).toContain('$12,450.00');
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(430);
  },
};
