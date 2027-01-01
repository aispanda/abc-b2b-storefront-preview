// DashboardShell POC: DB-OPS from dashboards.json — shared Account
// filter mapped per report, components rendered from widgets.json
// structure + report-engine $attrs. View-only.
import React, { useMemo, useState } from 'react';
import '../../styles/analytics.css';
import { dashboards, widgets, widgetData } from '../../lib/report-engine.js';
import { adminRecords } from '../../lib/admin-records.js';
import { copy } from '../../lib/ui-copy.js';
import { WidgetRenderer } from './WidgetRenderer.jsx';

export function AnalyticsDashboard({ dashboardId = 'DB-OPS' }) {
  const dashboard = dashboards[dashboardId];
  const [accountId, setAccountId] = useState('');
  const filter = dashboard.filters[0];
  const accounts = useMemo(() => {
    const withOrders = new Set(adminRecords.orders.map((o) => o.accountId));
    return adminRecords.accounts.filter((a) => withOrders.has(a.id));
  }, []);
  return (
    <main className="analytics-shell">
      <h1 className="analytics-heading">{copy('storybook.analytics.dbOps')}</h1>
      <label className="analytics-filter">
        {copy(filter.nameKey)}
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)}
          aria-label={copy(filter.nameKey)}>
          <option value="">{copy('storybook.analytics.allAccounts')}</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      {dashboard.components.map((component) => {
        const mappedField = filter.mapping[component.reportId];
        const filterValues = mappedField ? { [mappedField]: accountId } : {};
        const attrs = widgetData(component, filterValues);
        return (
          <WidgetRenderer key={component.componentId}
            node={widgets[component.widgetId].structure} attrs={attrs} />
        );
      })}
    </main>
  );
}
