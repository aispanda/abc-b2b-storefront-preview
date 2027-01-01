import React from 'react';
import { copy } from '../lib/ui-copy.js';
import { expect } from '@storybook/test';
import { StorefrontComponent } from '../components/StorefrontComponents.jsx';
import fixtures from '../../fixtures/storefront-components.fixtures.json';

function stateFor(stateId) { return fixtures.states.find((state) => state.stateId === stateId); }
function Frame({ componentId, stateId }) {
  const component = fixtures.components[componentId];
  const state = stateFor(stateId);
  return (
    <main className="preview-shell">
      <div className="preview-page">
        <header className="preview-header">
          <p className="preview-eyebrow">SCR-015 / {componentId}</p>
          <h1 className="preview-title">{component.name}</h1>
          <p className="preview-subtitle">{copy('storybook.story.componentsSubtitle')}</p>
          <p className="story-meta">{copy('storybook.story.componentMeta', { name: component.name, state: stateId, trigger: state.trigger })}</p>
        </header>
        <StorefrontComponent componentId={componentId} stateId={stateId} />
      </div>
    </main>
  );
}

function makeStory(componentId, stateId) {
  const component = fixtures.components[componentId];
  return {
    name: `${componentId} ${component.name} — ${stateId}`,
    render: () => <Frame componentId={componentId} stateId={stateId} />,
    play: async ({ canvasElement }) => {
      const root = canvasElement.querySelector('[data-component="' + componentId + '"]');
      expect(root).not.toBeNull();
      expect(root.getAttribute('data-component')).toBe(componentId);
      expect(root.getAttribute('data-state')).toBe(stateId);
      expect(root.getAttribute('aria-label')).toBe(component.name);
    },
  };
}

const meta = {
  title: 'SCR-015/Storefront Component Catalog',
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP101_loading = makeStory('CMP-101', 'loading');
export const CMP101_available = makeStory('CMP-101', 'available');
export const CMP101_outOfStock = makeStory('CMP-101', 'out-of-stock');
export const CMP101_invalidQuantity = makeStory('CMP-101', 'invalid-quantity');
export const CMP101_error = makeStory('CMP-101', 'error');
export const CMP101_unavailable = makeStory('CMP-101', 'unavailable');
export const CMP101_priceMissing = makeStory('CMP-101', 'price-missing');
export const CMP102_loading = makeStory('CMP-102', 'loading');
export const CMP102_available = makeStory('CMP-102', 'available');
export const CMP102_outOfStock = makeStory('CMP-102', 'out-of-stock');
export const CMP102_invalidQuantity = makeStory('CMP-102', 'invalid-quantity');
export const CMP102_error = makeStory('CMP-102', 'error');
export const CMP102_unavailable = makeStory('CMP-102', 'unavailable');
export const CMP102_priceMissing = makeStory('CMP-102', 'price-missing');
export const CMP103_loading = makeStory('CMP-103', 'loading');
export const CMP103_available = makeStory('CMP-103', 'available');
export const CMP103_outOfStock = makeStory('CMP-103', 'out-of-stock');
export const CMP103_invalidQuantity = makeStory('CMP-103', 'invalid-quantity');
export const CMP103_error = makeStory('CMP-103', 'error');
export const CMP103_unavailable = makeStory('CMP-103', 'unavailable');
export const CMP103_priceMissing = makeStory('CMP-103', 'price-missing');
export const CMP104_loading = makeStory('CMP-104', 'loading');
export const CMP104_available = makeStory('CMP-104', 'available');
export const CMP104_outOfStock = makeStory('CMP-104', 'out-of-stock');
export const CMP104_invalidQuantity = makeStory('CMP-104', 'invalid-quantity');
export const CMP104_error = makeStory('CMP-104', 'error');
export const CMP104_unavailable = makeStory('CMP-104', 'unavailable');
export const CMP104_priceMissing = makeStory('CMP-104', 'price-missing');
export const CMP105_loading = makeStory('CMP-105', 'loading');
export const CMP105_available = makeStory('CMP-105', 'available');
export const CMP105_outOfStock = makeStory('CMP-105', 'out-of-stock');
export const CMP105_invalidQuantity = makeStory('CMP-105', 'invalid-quantity');
export const CMP105_error = makeStory('CMP-105', 'error');
export const CMP105_unavailable = makeStory('CMP-105', 'unavailable');
export const CMP105_priceMissing = makeStory('CMP-105', 'price-missing');
export const CMP106_loading = makeStory('CMP-106', 'loading');
export const CMP106_available = makeStory('CMP-106', 'available');
export const CMP106_outOfStock = makeStory('CMP-106', 'out-of-stock');
export const CMP106_invalidQuantity = makeStory('CMP-106', 'invalid-quantity');
export const CMP106_error = makeStory('CMP-106', 'error');
export const CMP106_unavailable = makeStory('CMP-106', 'unavailable');
export const CMP106_priceMissing = makeStory('CMP-106', 'price-missing');
export const CMP108_loading = makeStory('CMP-108', 'loading');
export const CMP108_available = makeStory('CMP-108', 'available');
export const CMP108_outOfStock = makeStory('CMP-108', 'out-of-stock');
export const CMP108_invalidQuantity = makeStory('CMP-108', 'invalid-quantity');
export const CMP108_error = makeStory('CMP-108', 'error');
export const CMP108_unavailable = makeStory('CMP-108', 'unavailable');
export const CMP108_priceMissing = makeStory('CMP-108', 'price-missing');
export const CMP109_loading = makeStory('CMP-109', 'loading');
export const CMP109_available = makeStory('CMP-109', 'available');
export const CMP109_outOfStock = makeStory('CMP-109', 'out-of-stock');
export const CMP109_invalidQuantity = makeStory('CMP-109', 'invalid-quantity');
export const CMP109_error = makeStory('CMP-109', 'error');
export const CMP109_unavailable = makeStory('CMP-109', 'unavailable');
export const CMP109_priceMissing = makeStory('CMP-109', 'price-missing');
export const CMP110_loading = makeStory('CMP-110', 'loading');
export const CMP110_available = makeStory('CMP-110', 'available');
export const CMP110_outOfStock = makeStory('CMP-110', 'out-of-stock');
export const CMP110_invalidQuantity = makeStory('CMP-110', 'invalid-quantity');
export const CMP110_error = makeStory('CMP-110', 'error');
export const CMP110_unavailable = makeStory('CMP-110', 'unavailable');
export const CMP110_priceMissing = makeStory('CMP-110', 'price-missing');
export const CMP111_loading = makeStory('CMP-111', 'loading');
export const CMP111_available = makeStory('CMP-111', 'available');
export const CMP111_outOfStock = makeStory('CMP-111', 'out-of-stock');
export const CMP111_invalidQuantity = makeStory('CMP-111', 'invalid-quantity');
export const CMP111_error = makeStory('CMP-111', 'error');
export const CMP111_unavailable = makeStory('CMP-111', 'unavailable');
export const CMP111_priceMissing = makeStory('CMP-111', 'price-missing');
export const CMP112_loading = makeStory('CMP-112', 'loading');
export const CMP112_available = makeStory('CMP-112', 'available');
export const CMP112_outOfStock = makeStory('CMP-112', 'out-of-stock');
export const CMP112_invalidQuantity = makeStory('CMP-112', 'invalid-quantity');
export const CMP112_error = makeStory('CMP-112', 'error');
export const CMP112_unavailable = makeStory('CMP-112', 'unavailable');
export const CMP112_priceMissing = makeStory('CMP-112', 'price-missing');
export const CMP113_loading = makeStory('CMP-113', 'loading');
export const CMP113_available = makeStory('CMP-113', 'available');
export const CMP113_outOfStock = makeStory('CMP-113', 'out-of-stock');
export const CMP113_invalidQuantity = makeStory('CMP-113', 'invalid-quantity');
export const CMP113_error = makeStory('CMP-113', 'error');
export const CMP113_unavailable = makeStory('CMP-113', 'unavailable');
export const CMP113_priceMissing = makeStory('CMP-113', 'price-missing');
export const CMP114_loading = makeStory('CMP-114', 'loading');
export const CMP114_available = makeStory('CMP-114', 'available');
export const CMP114_outOfStock = makeStory('CMP-114', 'out-of-stock');
export const CMP114_invalidQuantity = makeStory('CMP-114', 'invalid-quantity');
export const CMP114_error = makeStory('CMP-114', 'error');
export const CMP114_unavailable = makeStory('CMP-114', 'unavailable');
export const CMP114_priceMissing = makeStory('CMP-114', 'price-missing');
