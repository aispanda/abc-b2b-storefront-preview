// Generic report engine: filter -> group -> aggregate over register
// records. Report/dashboard/widget definitions live in
// fixtures/registers/{reports,dashboards,widgets}.json; this file is
// the one shell every report reuses (configurable-shell equation).
import reportsRegister from '../../fixtures/registers/reports.json' with { type: 'json' };
import dashboardsRegister from '../../fixtures/registers/dashboards.json' with { type: 'json' };
import widgetsRegister from '../../fixtures/registers/widgets.json' with { type: 'json' };
import reportsCsv from '../../fixtures/registers/reports.csv?raw';
import { adminRecords } from './admin-records.js';
import { copy } from './ui-copy.js';
import { formatMoney } from './format.js';

export const reports = reportsRegister.reports;
// Flat index (reports.csv) carries object/format/kpiId per report.
export const reportIndex = Object.fromEntries(
  reportsCsv.trim().split('\n').slice(1).map((line) => {
    const [reportId, nameKey, object, format, kpiId] = line.split(',');
    return [reportId, { nameKey, object, format, kpiId }];
  }));
export const dashboards = dashboardsRegister.dashboards;
export const widgets = widgetsRegister.widgets;

const AGG = {
  count: (rows) => rows.length,
  sum: (rows, field) => rows.reduce((a, r) => a + (Number(r[field]) || 0), 0),
  avg: (rows, field) => (rows.length ? AGG.sum(rows, field) / rows.length : 0),
  min: (rows, field) => Math.min(...rows.map((r) => Number(r[field]) || 0)),
  max: (rows, field) => Math.max(...rows.map((r) => Number(r[field]) || 0)),
};

// filterValues: { [reportField]: value } — empty value = no filter.
export function runReport(reportId, objectName, filterValues = {}, records = adminRecords) {
  const report = reports[reportId];
  if (!report) throw new Error(`unknown report: ${reportId}`);
  let rows = records[objectName] || [];
  for (const [field, value] of Object.entries(filterValues))
    if (value) rows = rows.filter((r) => String(r[field]) === String(value));
  const groupField = report.groupRows[0];
  const groups = new Map();
  for (const row of rows) {
    const key = String(row[groupField] ?? '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const out = [...groups.entries()].map(([key, group]) => {
    const result = { [groupField]: key };
    for (const s of report.summaryFields) result[s.as] = AGG[s.agg](group, s.field);
    return result;
  });
  const dir = report.sort?.dir === 'desc' ? -1 : 1;
  out.sort((a, b) => dir * String(a[report.sort.field]).localeCompare(String(b[report.sort.field])));
  return out;
}

// Build the HXL-style $attrs envelope for one dashboard component.
export function widgetData(component, filterValues = {}) {
  const report = reports[component.reportId];
  const rows = runReport(component.reportId, reportIndex[component.reportId].object, filterValues);
  const measureCol = report.columns.find((c) => c.field === component.measure);
  return {
    title: copy(component.titleKey),
    kpiLabel: copy('storybook.analytics.kpiLabel'),
    measureLabel: copy(measureCol.labelKey),
    series: rows.map((r) => ({
      label: r[component.grouping],
      value: r[component.measure],
      valueLabel: formatMoney(r[component.measure]),
      count: r.orderCount,
    })),
    columns: report.columns.map((c) => copy(c.labelKey)),
    rows: rows.map((r) => report.columns.map((c) =>
      c.type === 'currency' ? formatMoney(r[c.field]) : String(r[c.field]))),
  };
}
