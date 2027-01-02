// REG-RPT checker: reports/dashboards/widgets registers (analytics POC).
//  001 report object/fields resolve vs objects-schema; csv<->json agree
//  002 format/grouping consistency (summary >=1 row group, tabular 0)
//  003 limits: filters <=20, calculated <=5, dashboard filters <=5,
//      components <=20
//  004 component report/chartType resolve; chart needs grouping+measure
//  005 dashboard filter mapping fields exist on mapped report object
//  006 layout 12-col grid, no overlap, mobileOrder present
//  007 labels in ui-copy; widget tile definitions in renderer subset;
//      component kpiId matches report kpiId (value-driver link)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const TILE_SUBSET = new Set(['tile/widget','tile/container','tile/column','tile/row',
  'tile/text','tile/badge','tile/chart','tile/table','tile/progress','tile/icon']);

export function checkReports({ reportsCsv, reports, dashboardsCsv, dashboards,
  chartTypes, widgets, schema, uiCopyKeys }) {
  const f = [];
  const index = Object.fromEntries(reportsCsv.map((r) => [r.reportId, r]));
  for (const [id, row] of Object.entries(index)) {
    if (!reports[id]) f.push(`REG-RPT-001 ${id} in reports.csv missing reports.json`);
    if (!schema.objects[row.object]) f.push(`REG-RPT-001 ${id} object ${row.object} not in objects-schema`);
    if (!uiCopyKeys.has(row.nameKey)) f.push(`REG-RPT-007 ${id} nameKey ${row.nameKey} not in ui-copy.csv`);
  }
  for (const [id, report] of Object.entries(reports)) {
    const row = index[id];
    if (!row) { f.push(`REG-RPT-001 ${id} in reports.json missing reports.csv`); continue; }
    const fields = schema.objects[row.object]?.fields || {};
    const summaryAs = new Set((report.summaryFields || []).map((s) => s.as));
    for (const c of report.columns || []) {
      if (!fields[c.field] && !summaryAs.has(c.field))
        f.push(`REG-RPT-001 ${id} column ${c.field} not a schema/summary field`);
      if (!uiCopyKeys.has(c.labelKey)) f.push(`REG-RPT-007 ${id} labelKey ${c.labelKey} not in ui-copy.csv`);
    }
    for (const g of [...(report.groupRows || []), ...(report.groupColumns || [])])
      if (!fields[g]) f.push(`REG-RPT-001 ${id} grouping ${g} not in schema fields`);
    if (row.format === 'summary' && !(report.groupRows || []).length)
      f.push(`REG-RPT-002 ${id} summary format needs >=1 row grouping`);
    if (row.format === 'tabular' && (report.groupRows || []).length)
      f.push(`REG-RPT-002 ${id} tabular format must have 0 groupings`);
    if ((report.filters || []).length > 20) f.push(`REG-RPT-003 ${id} filters >20`);
    if ((report.calculatedFields || []).length > 5) f.push(`REG-RPT-003 ${id} calculatedFields >5`);
  }
  const chartByType = Object.fromEntries(chartTypes.map((c) => [c.chartType, c]));
  for (const row of dashboardsCsv)
    if (!dashboards[row.dashboardId]) f.push(`REG-RPT-001 ${row.dashboardId} missing dashboards.json`);
  for (const [id, dash] of Object.entries(dashboards)) {
    if ((dash.components || []).length > 20) f.push(`REG-RPT-003 ${id} components >20`);
    if ((dash.filters || []).length > 5) f.push(`REG-RPT-003 ${id} filters >5`);
    const occupied = [];
    for (const c of dash.components || []) {
      if (!reports[c.reportId]) f.push(`REG-RPT-004 ${id} component report ${c.reportId} unresolved`);
      const chart = chartByType[c.chartType];
      if (!chart) f.push(`REG-RPT-004 ${id} chartType ${c.chartType} not in chart-types.csv`);
      else if (chart.needsGrouping === 'true' && !c.grouping)
        f.push(`REG-RPT-004 ${id} ${c.chartType} needs grouping`);
      else if (chart.needsMeasure === 'true' && !c.measure)
        f.push(`REG-RPT-004 ${id} ${c.chartType} needs measure`);
      if (!uiCopyKeys.has(c.titleKey)) f.push(`REG-RPT-007 ${id} titleKey ${c.titleKey} not in ui-copy.csv`);
      if (c.kpiTitleKey && !uiCopyKeys.has(c.kpiTitleKey)) f.push(`REG-RPT-007 ${id} kpiTitleKey ${c.kpiTitleKey} not in ui-copy.csv`);
      if (index[c.reportId] && c.kpiId !== index[c.reportId].kpiId)
        f.push(`REG-RPT-007 ${id} component kpiId ${c.kpiId} != report kpiId ${index[c.reportId].kpiId}`);
      const l = c.layout || {};
      if (!(l.col >= 1 && l.col + l.w - 1 <= 12 && l.row >= 1 && l.h >= 1))
        f.push(`REG-RPT-006 ${id} component ${c.componentId} layout outside 12-col grid`);
      if (!c.mobileOrder) f.push(`REG-RPT-006 ${id} component ${c.componentId} missing mobileOrder`);
      for (const o of occupied)
        if (l.col < o.col + o.w && o.col < l.col + l.w && l.row < o.row + o.h && o.row < l.row + l.h)
          f.push(`REG-RPT-006 ${id} component ${c.componentId} overlaps another`);
      occupied.push(l);
      const widget = widgets[c.widgetId];
      if (!widget) f.push(`REG-RPT-007 ${id} widget ${c.widgetId} unresolved`);
      else {
        const walk = (n) => {
          if (!TILE_SUBSET.has(n.definition))
            f.push(`REG-RPT-007 widget ${c.widgetId} definition ${n.definition} outside renderer subset`);
          (n.children || []).forEach(walk);
        };
        walk(widget.structure);
        if (!widget.data?.$attrs || !widget.data?.$meta)
          f.push(`REG-RPT-007 widget ${c.widgetId} data envelope missing $meta/$attrs`);
      }
    }
    for (const filter of dash.filters || [])
      for (const [reportId, field] of Object.entries(filter.mapping || {})) {
        const object = index[reportId]?.object;
        if (!object || !schema.objects[object]?.fields[field])
          f.push(`REG-RPT-005 ${id} filter mapping ${reportId}.${field} unresolved`);
      }
  }
  return f;
}

function load() {
  return {
    reportsCsv: parseCsv(read('fixtures/registers/reports.csv')),
    reports: JSON.parse(read('fixtures/registers/reports.json')).reports,
    dashboardsCsv: parseCsv(read('fixtures/registers/dashboards.csv')),
    dashboards: JSON.parse(read('fixtures/registers/dashboards.json')).dashboards,
    chartTypes: parseCsv(read('fixtures/registers/chart-types.csv')),
    widgets: JSON.parse(read('fixtures/registers/widgets.json')).widgets,
    schema: JSON.parse(read('fixtures/registers/objects-schema.json')),
    uiCopyKeys: new Set(parseCsv(read('fixtures/registers/ui-copy.csv')).map((r) => r.key)),
  };
}

if (process.argv[1]?.endsWith('check-reports.mjs')) {
  const seeded = process.argv.includes('--seeded');
  const input = load();
  if (seeded) {
    input.reportsCsv = [...input.reportsCsv,
      { reportId: 'RPT-BAD', nameKey: 'missing.key', object: 'nope', format: 'summary', kpiId: 'KPI-011' }];
    input.dashboards = structuredClone(input.dashboards);
    input.dashboards['DB-OPS'].components[0].chartType = 'nope';
    input.dashboards['DB-OPS'].components[0].layout = { col: 10, row: 1, w: 9, h: 4 };
    input.dashboards['DB-OPS'].filters[0].mapping = { 'RPT-ORDERS-BY-STATUS': 'nopeField' };
  }
  const findings = checkReports(input);
  if (seeded) {
    const want = ['REG-RPT-001', 'REG-RPT-004', 'REG-RPT-005', 'REG-RPT-006', 'REG-RPT-007'];
    const missing = want.filter((w) => !findings.some((x) => x.startsWith(w)));
    if (missing.length) { console.error('check-reports seeded FAIL missing', missing, findings); process.exit(1); }
    console.log(`check-reports seeded PASS (${findings.length} seeded findings caught)`);
  } else if (findings.length) {
    console.error('check-reports FAIL\n' + findings.join('\n')); process.exit(1);
  } else console.log('check-reports PASS (REG-RPT-001..007)');
}
