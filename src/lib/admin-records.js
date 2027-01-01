// Deterministic record derivation for the view-only back-office
// explorer, from the existing JSON fixtures only (no new data files).
// Orders: order-detail fixtures (8) carry items + totals. Products:
// slice products (6, full fields) plus every SKU referenced by an
// order item, derived from that item's own productName/unitPrice, so
// referential integrity holds with zero dead links (REG-OBJ-002).
import slice from '../../fixtures/slice-products.json' with { type: 'json' };
import orderDetailBff from '../data/mock-bff/order-detail.json' with { type: 'json' };
import addressesBff from '../data/mock-bff/addresses.json' with { type: 'json' };
import profileBff from '../data/mock-bff/profile.json' with { type: 'json' };
import checkoutBff from '../data/mock-bff/checkout.json' with { type: 'json' };
import homeBff from '../data/mock-bff/home.json' with { type: 'json' };
import { copy } from './ui-copy.js';
import commercialRules from '../../fixtures/registers/commercial-rules.json' with { type: 'json' };

const orders = orderDetailBff.fixtures.map((f) => ({
  id: f.orderSummaryId,
  orderNumber: f.orderNumber,
  orderedDate: f.orderedDate,
  status: f.status,
  paymentMethodLabel: f.paymentMethodLabel,
  poNumber: f.poNumber,
  currencyIsoCode: f.currencyIsoCode,
  subtotal: f.subtotal,
  discountTotal: f.discountTotal,
  shippingTotal: f.shippingTotal,
  taxTotal: f.taxTotal,
  grandTotalAmount: f.grandTotalAmount,
}));

const orderItems = orderDetailBff.fixtures.flatMap((f) => (f.items || []).map((i) => ({
  id: `${f.orderSummaryId}-${i.sku}`,
  orderId: f.orderSummaryId,
  productId: i.sku,
  sku: i.sku,
  quantity: i.quantity,
  unitPrice: i.unitPrice,
  totalPrice: i.totalPrice,
  status: f.status,
})));

const productsById = new Map(slice.products.map((p) => [p.id, {
  id: p.id, name: p.name, sku: p.id, brand: p.brand, category: p.category,
  uom: p.uom, price: p.price, listPrice: p.listPrice ?? null,
  currency: p.currency, stock: p.stock, rating: p.rating, reviews: p.reviews,
}]));
for (const f of orderDetailBff.fixtures) {
  for (const i of f.items || []) {
    if (!productsById.has(i.sku)) {
      productsById.set(i.sku, {
        id: i.sku, name: i.productName, sku: i.sku, brand: null,
        category: null, uom: null, price: i.unitPrice, listPrice: null,
        currency: f.currencyIsoCode, stock: null, rating: null, reviews: null,
      });
    }
  }
}

// --- All-CRM expansion (schema-only objects, same generic engine) ---
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const accountId = (name) => (name ? `ACC-${slug(name)}` : null);

const addressesById = new Map();
for (const f of addressesBff.fixtures) {
  for (const a of f.items || []) {
    if (a.addressId && !addressesById.has(a.addressId)) {
      addressesById.set(a.addressId, {
        id: a.addressId, name: a.name, accountId: accountId(a.companyName),
        companyName: a.companyName, street: a.street, city: a.city,
        region: a.region, postalCode: a.postalCode, country: a.country,
        addressType: a.addressType, isDefault: a.isDefault ? copy('storybook.admin.yes') : copy('storybook.admin.no'),
      });
    }
  }
}
for (const f of checkoutBff.fixtures) {
  for (const a of [f.deliveryAddress, f.billingAddress]) {
    if (a?.companyName && a.companyName !== copy('mock.address.companyName')) {
      const id = `ADR-${slug(a.companyName)}-${slug(a.city || '')}`;
      if (!addressesById.has(id)) {
        addressesById.set(id, {
          id, name: a.name, accountId: accountId(a.companyName),
          companyName: a.companyName, street: a.street, city: a.city,
          region: a.region, postalCode: a.postalCode, country: a.country,
          addressType: null, isDefault: null,
        });
      }
    }
  }
}
const addresses = [...addressesById.values()];

const contactsById = new Map();
for (const f of profileBff.fixtures) {
  if (f.firstName && f.lastName) {
    const name = `${f.firstName} ${f.lastName}`;
    contactsById.set(slug(name), {
      id: `CON-${slug(name)}`, name, firstName: f.firstName, lastName: f.lastName,
      email: f.email, phoneNumber: f.phoneNumber,
      accountId: accountId(f.accountName), contactType: copy('storybook.admin.buyer'),
    });
  }
}
for (const f of checkoutBff.fixtures) {
  const g = f.guestContact;
  if (g?.name && g.email) {
    contactsById.set(slug(g.name), {
      id: `CON-${slug(g.name)}`, name: g.name, firstName: g.name.split(' ')[0],
      lastName: g.name.split(' ').slice(1).join(' '), email: g.email,
      phoneNumber: null, accountId: null, contactType: copy('storybook.admin.guest'),
    });
  }
}
const contacts = [...contactsById.values()];

const accountsById = new Map();
for (const a of addresses) {
  if (a.accountId && !accountsById.has(a.accountId)) {
    accountsById.set(a.accountId, {
      id: a.accountId, name: a.companyName, city: a.city, region: a.region,
      country: a.country,
    });
  }
}
for (const c of contacts) {
  if (c.accountId && !accountsById.has(c.accountId)) {
    const f = profileBff.fixtures.find((x) => accountId(x.accountName) === c.accountId);
    accountsById.set(c.accountId, {
      id: c.accountId, name: f.accountName, city: null, region: null, country: null,
    });
  }
}
const accounts = [...accountsById.values()];

const categoriesById = new Map();
for (const f of homeBff.fixtures) {
  for (const c of f.productCategories || []) {
    if (!categoriesById.has(c.id)) {
      categoriesById.set(c.id, {
        id: c.id, name: c.name, urlSlug: c.urlSlug, productCount: c.productCount,
      });
    }
  }
}
const categories = [...categoriesById.values()];

const deliveryMethodsById = new Map();
for (const f of checkoutBff.fixtures) {
  for (const d of f.availableDeliveryMethods || []) {
    if (!deliveryMethodsById.has(d.id)) {
      deliveryMethodsById.set(d.id, {
        id: d.id, name: d.name, shippingFee: d.shippingFee,
        estimatedTransitDays: d.estimatedTransitDays,
      });
    }
  }
}
const deliveryMethods = [...deliveryMethodsById.values()];

const promotions = [{
  id: commercialRules.coupon.code, name: commercialRules.coupon.code,
  percentOff: commercialRules.coupon.percentOff,
  appliesTo: commercialRules.coupon.appliesTo,
  taxRatePercent: commercialRules.tax.ratePercent,
}];

export const adminRecords = {
  orders,
  products: [...productsById.values()],
  orderItems,
  accounts,
  contacts,
  addresses,
  categories,
  deliveryMethods,
  promotions,
};
