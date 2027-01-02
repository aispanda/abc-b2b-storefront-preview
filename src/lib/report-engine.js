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
  min: (rows) => Math.min(...rows.map((r) => Number(r[0]) || 0)),
  max: (rows) => Math.max(...rows.map((r) => Number(r[0]) || 0)),
};
// min/max are defined below with field argument for generic use.
AGG.min = (rows, field) => Math.min(...rows.map((r) => Number(r[field]) || 0));
AGG.max = (rows, field) => Math.max(...rows.map((r) => Number(r[field]) || 0));

function compareValues(a, b) {
  const na = Number(a); const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb) && a !== '' && b !== '') return na - nb;
  return String(a ?? '').localeCompare(String(b ?? ''));
}

// filterValues: { [reportField]: value } — empty value = no filter.
export function runReport(reportId, objectName, filterValues = {}, records = adminRecords) {
  const report = reports[reportId];
  if (!report) throw new Error(`unknown report: ${reportId}`);
  let rows = records[objectName] || [];
  for (const [field, value] of Object.entries(filterValues))
    if (value) rows = rows.filter((r) => String(r[field]) === String(value));
  const groupField = report.groupRows?.[0];
  const groups = new Map();
  for (const row of rows) {
    const key = groupField ? String(row[groupField] ?? '') : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const out = [...groups.entries()].map(([key, group]) => {
    const result = groupField ? { [groupField]: key } : {};
    for (const s of report.summaryFields || []) result[s.as] = AGG[s.agg](group, s.field);
    return result;
  });
  if (report.sort?.field) {
    const dir = report.sort.dir === 'desc' ? -1 : 1;
    out.sort((a, b) => dir * compareValues(a[report.sort.field], b[report.sort.field]));
  } else if (report.format === 'tabular' && !groupField) {
    // Single aggregate row for a tabular metric report.
    if (!out.length) {
      const empty = {};
      for (const s of report.summaryFields || []) empty[s.as] = AGG[s.agg]([], s.field);
      out.push(empty);
    }
  }
  return out;
}

function formatValue(value, type) {
  if (type === 'currency') return formatMoney(value);
  if (type === 'percent') return `${Math.round(Number(value) * 100) / 100}%`;
  if (typeof value === 'number') return String(Math.round(value * 100) / 100);
  return String(value ?? '');
}

// Build the HXL-style $attrs envelope for one dashboard component.
export function widgetData(component, filterValues = {}) {
  const report = reports[component.reportId];
  const object = reportIndex[component.reportId].object;
  const rows = runReport(component.reportId, object, filterValues);
  const measureCol = report.columns.find((c) => c.field === component.measure) || report.columns[0];
  const measureType = measureCol?.type || 'number';
  const series = rows.map((r) => ({
    label: component.chartType === 'metric' ? copy(component.titleKey) : String(r[component.grouping] ?? ''),
    value: r[component.measure],
    valueLabel: formatValue(r[component.measure], measureType),
  }));
  return {
    title: copy(component.titleKey),
    kpiLabel: copy(component.kpiTitleKey || 'storybook.analytics.kpiLabel'),
    measureLabel: copy(measureCol.labelKey),
    chartType: component.chartType,
    series,
    columns: report.columns.map((c) => copy(c.labelKey)),
    rows: rows.map((r) => report.columns.map((c) => formatValue(r[c.field], c.type))),
  };
}
