// Deterministic record derivation for the view-only back-office
// explorer, from the existing JSON fixtures only (no new data files).
// Orders: order-detail fixtures (8) carry items + totals. Products:
// slice products (6, full fields) plus every SKU referenced by an
// order item, derived from that item's own productName/unitPrice, so
// referential integrity holds with zero dead links (REG-OBJ-002).
import slice from '../../fixtures/slice-products.json' with { type: 'json' };
import orderDetailBff from '../data/mock-bff/order-detail.json' with { type: 'json' };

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

export const adminRecords = {
  orders,
  products: [...productsById.values()],
  orderItems,
};
