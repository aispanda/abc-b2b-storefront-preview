import React from 'react';
import {
  ProductCard, Filters, Listing, Field, StorefrontJourneyApp, ProductPage,
  Checkout, AuthPage, ProfilePage, AddressesPage, AddressForm,
  journeyProducts, journeyFixtures,
} from '../components/StorefrontJourney.jsx';
import { copy } from '../lib/ui-copy.js';
import { OrderSummary } from '../components/OrderSummary.jsx';
import { computeCartTotals } from '../lib/commercial-rules.js';
import '../styles/mock-site.css';

// Canonical interactive components: the clickable mock renders these
// exact components (src/mock-site.jsx is a thin entry). No duplicates.
const meta = { title: 'Phase 1/Journey Components', parameters: { layout: 'fullscreen' } };
export default meta;
const noop = () => {};
const subtotal = journeyProducts[0].price * 2;
const totals = computeCartTotals({ lines: [{ quantity: 2, unitPrice: journeyProducts[0].price }] });
const cart = [{ sku: journeyProducts[0].id, quantity: 2 }];

export const JourneyApp = { render: () => <StorefrontJourneyApp /> };
export const Card = { render: () => <ProductCard p={journeyProducts[0]} add={noop} go={noop} /> };
export const CardSlice = { render: () => <ProductCard p={journeyProducts[0]} variant="slice" /> };
export const FiltersJourney = {
  render: () => {
    const [sel, setSel] = React.useState({ category: [], brand: [] });
    return <Filters cats={[...new Set(journeyProducts.map((p) => p.category))]}
      brands={[...new Set(journeyProducts.map((p) => p.brand))]} sel={sel} setSel={setSel} />;
  },
};
export const ListingPage = {
  render: () => {
    const [sort, setSort] = React.useState('relevance');
    return <Listing title={copy('mock.common.category')} items={journeyProducts}
      add={noop} go={noop} sort={sort} setSort={setSort} />;
  },
};
export const FormField = { render: () => <Field label={copy('mock.common.fullName')} /> };
export const Product = { render: () => <ProductPage sku={journeyProducts[0].id} add={noop} go={noop} /> };
export const CheckoutPage = {
  render: () => <Checkout cart={cart} totals={totals} go={noop} user={null} onPlace={noop} />,
};
export const Auth = { render: () => <AuthPage kind="login" go={noop} setUser={noop} setNotice={noop} /> };
export const Profile = {
  render: () => <ProfilePage profile={journeyFixtures.profile} setProfile={noop} setNotice={noop} />,
};
export const Addresses = { render: () => <AddressesPage addresses={[]} setAddresses={noop} go={noop} setNotice={noop} /> };
export const Address = { render: () => <AddressForm go={noop} onSave={noop} /> };

export const OrderSummaryRows = { render: () => (
  <OrderSummary rows={[
    { label: copy('mock.common.subtotal'), value: subtotal },
    { label: copy('mock.common.shipping'), value: totals.shipping || copy('mock.common.free') },
    { label: copy('mock.common.tax'), value: totals.tax },
    { label: copy('mock.common.total'), value: totals.total, grand: true },
  ]} />) };
export const OrderSummarySlice = { render: () => (
  <OrderSummary variant="slice" rows={[
    { label: copy('mock.common.subtotal'), value: subtotal },
    { label: copy('mock.common.total'), value: totals.total, grand: true },
  ]} />) };

export const QuoteRequest = {
  render: () => <QuotePanel user={null} onClose={noop}
    items={[{ sku: journeyProducts[4].id, name: journeyProducts[4].name, quantity: 1 }]} />,
};
