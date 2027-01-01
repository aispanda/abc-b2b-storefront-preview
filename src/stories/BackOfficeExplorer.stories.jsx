import React, { useState } from 'react';
import '../styles/admin-theme.css';
import { BackOfficeExplorer } from '../components/admin-explorer/BackOfficeExplorer.jsx';

// View-only back-office explorer stories (desktop 1280x800 default
// viewport; switch to QA Mobile 390x844 in the toolbar).
function ExplorerAt({ hash }) {
  useState(() => { window.location.hash = hash; });
  return <BackOfficeExplorer />;
}

export default { title: 'BackOffice/Explorer' };

export const OrdersListView = { render: () => <ExplorerAt hash="#/orders" /> };
export const OrderDetail = { render: () => <ExplorerAt hash="#/orders/ORD-10471/show" /> };
export const ProductsListView = { render: () => <ExplorerAt hash="#/products" /> };
export const ProductDetail = { render: () => <ExplorerAt hash="#/products/SKU-NIT-100/show" /> };
