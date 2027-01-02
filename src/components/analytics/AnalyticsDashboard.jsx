// DashboardShell: dashboards.json drives the components, filters and
// widget data; report-engine owns the aggregation over register data.
// Dashboards are display surfaces; the Account filter is a wired VIEW
// control (client-side, no writes).
import React, { useMemo, useState } from 'react';
import '../../styles/analytics.css';
import { dashboards, widgets, widgetData } from '../../lib/report-engine.js';
import { adminRecords } from '../../lib/admin-records.js';
import { copy } from '../../lib/ui-copy.js';
import { WidgetRenderer } from './WidgetRenderer.jsx';

export function AnalyticsDashboard({ dashboardId = 'DB-OPS' }) {
  const dashboard = dashboards[dashboardId];
  const [filterValue, setFilterValue] = useState('');
  const filter = dashboard.filters?.[0];
  const accounts = useMemo(() => {
    const withOrders = new Set(adminRecords.orders.map((o) => o.accountId));
    return adminRecords.accounts.filter((a) => withOrders.has(a.id));
  }, []);
  if (!dashboard) return null;
  return (
    <main className="analytics-shell" data-dashboard-id={dashboardId}>
      <h1 className="analytics-heading">{copy(dashboard.nameKey)}</h1>
      {filter ? (
        <label className="analytics-filter">
          {copy(filter.nameKey)}
          <select value={filterValue} onChange={(e) => setFilterValue(e.target.value)}
            aria-label={copy(filter.nameKey)}>
            <option value="">{copy('storybook.analytics.allAccounts')}</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
      ) : null}
      <div className="analytics-dashboard-grid">
        {dashboard.components.map((component) => {
          const mappedField = filter?.mapping?.[component.reportId];
          const filterValues = mappedField ? { [mappedField]: filterValue } : {};
          const attrs = widgetData(component, filterValues);
          const width = component.layout?.w || 12;
          return (
            <div key={component.componentId}
              className={`analytics-component analytics-component--w${width}`}
              data-report-id={component.reportId}
              data-kpi-id={component.kpiId}
              data-chart-type={component.chartType}
              data-mobile-order={component.mobileOrder}>
              <WidgetRenderer node={widgets[component.widgetId].structure} attrs={attrs} />
            </div>
          );
        })}
      </div>
    </main>
  );
}
