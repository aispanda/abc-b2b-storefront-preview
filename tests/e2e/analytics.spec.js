import fs from 'node:fs';
import { test, expect } from '@playwright/test';

// Deterministic analytics verification: every one of the 16 KPI reports
// is recomputed independently from the same admin-records register data,
// then compared with the rendered table cells AND the rendered chart
// series values on its dashboard.
const readJson = (rel) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));
const reports = readJson('../../fixtures/registers/reports.json').reports;
const reportCsv = fs.readFileSync(new URL('../../fixtures/registers/reports.csv', import.meta.url), 'utf8')
  .trim().split('\n').slice(1).map((line) => line.split(','));
const reportMeta = Object.fromEntries(reportCsv.map(([reportId, nameKey, object, format, kpiId]) => [reportId, { reportId, nameKey, object, format, kpiId }]));
const dashboards = readJson('../../fixtures/registers/dashboards.json').dashboards;
const records = readJson('../../fixtures/registers/admin-records.json');
const dashboardsCsv = fs.readFileSync(new URL('../../fixtures/registers/dashboards.csv', import.meta.url), 'utf8')
  .trim().split('\n').slice(1).map((line) => line.split(',')[0]);

const money = (v) => `$${Number(v).toFixed(2)}`;
const fmt = (value, type) => type === 'currency' ? money(value)
  : type === 'percent' ? `${Math.round(Number(value) * 100) / 100}%`
    : typeof value === 'number' ? String(Math.round(value * 100) / 100) : String(value ?? '');

function expectedReport(reportId) {
  const report = reports[reportId];
  const meta = reportMeta[reportId];
  const rows = records[meta.object] || [];
  const groupField = report.groupRows[0];
  const groups = new Map();
  for (const row of rows) {
    const key = groupField ? String(row[groupField] ?? '') : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const out = [...groups.entries()].map(([key, group]) => {
    const result = groupField ? { [groupField]: key } : {};
    for (const s of report.summaryFields) {
      result[s.as] = s.agg === 'count' ? group.length
        : s.agg === 'sum' ? group.reduce((a, r) => a + (Number(r[s.field]) || 0), 0) : 0;
    }
    return result;
  });
  if (!out.length && report.format === 'tabular' && !groupField) {
    const empty = {};
    for (const s of report.summaryFields) empty[s.as] = 0;
    out.push(empty);
  }
  if (report.sort?.field) {
    const dir = report.sort.dir === 'desc' ? -1 : 1;
    out.sort((a, b) => {
      const x = a[report.sort.field], y = b[report.sort.field];
      const nx = Number(x), ny = Number(y);
      return dir * (x !== '' && y !== '' && Number.isFinite(nx) && Number.isFinite(ny)
        ? nx - ny : String(x).localeCompare(String(y)));
    });
  }
  return {
    meta,
    rows: out,
    table: out.map((r) => report.columns.map((c) => fmt(r[c.field], c.type))),
    series: out.map((r) => ({ value: r[reports[reportId].columns[0].field] && report.columns.find((c) => c.field === report.columns[0].field)?.type === 'currency' ? r[report.columns[0].field] : r[report.columns[0].field] })),
  };
}

const expectedForComponent = (component) => {
  const exp = expectedReport(component.reportId);
  const report = reports[component.reportId];
  const measureCol = report.columns.find((c) => c.field === component.measure) || report.columns[0];
  const series = exp.rows.map((r) => ({
    label: component.chartType === 'metric' ? null : String(r[component.grouping] ?? ''),
    value: r[component.measure],
    valueLabel: fmt(r[component.measure], measureCol.type),
  }));
  return { table: exp.table, series };
};

test('KPI mapping covers all 16 KPIs and 5 dashboards', async () => {
  expect(dashboardsCsv).toEqual(['DB-BUYER', 'DB-COMMERCIAL', 'DB-OPS', 'DB-FINANCE', 'DB-TRUST']);
  const kpis = Object.values(dashboards).flatMap((d) => d.components.map((c) => c.kpiId)).sort();
  expect(kpis).toEqual(Array.from({ length: 16 }, (_, i) => `KPI-${String(i + 1).padStart(3, '0')}`));
  expect(Object.keys(reports).length).toBe(16);
});

for (const dashboardId of dashboardsCsv) {
  test(`dashboard ${dashboardId} numbers prove out from registers`, async ({ page }) => {
    await page.goto(`/iframe.html?id=analytics-dashboard--operations-db-ops&viewMode=story&args=dashboardId:${dashboardId}`);
    await expect(page.locator(`main.analytics-shell[data-dashboard-id="${dashboardId}"]`)).toBeVisible();
    const dash = dashboards[dashboardId];
    await expect(page.locator('.analytics-component')).toHaveCount(dash.components.length);
    for (const component of dash.components) {
      const expected = expectedForComponent(component);
      const card = page.locator(`.analytics-component[data-report-id="${component.reportId}"]`);
      await expect(card).toBeVisible();
      await expect(card).toHaveAttribute('data-kpi-id', component.kpiId);
      await expect(card).toHaveAttribute('data-chart-type', component.chartType);
      // Rendered table rows recomputed independently from registers.
      const renderedRows = await card.locator('.analytics-table tbody tr').evaluateAll((trs) =>
        trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.trim())));
      expect(renderedRows, `${component.reportId} table`).toEqual(expected.table);
      // Rendered chart series values/labels compared with the same recomputation.
      if (component.chartType !== 'table') {
        const renderedSeries = await card.locator('.chart-series').evaluateAll((els) => els.map((e) => ({
          label: e.getAttribute('data-series-label'),
          value: Number(e.getAttribute('data-series-value')),
        })));
        expect(renderedSeries.length, `${component.reportId} series count`).toBe(expected.series.length);
        expected.series.forEach((s, i) => {
          expect(renderedSeries[i].value, `${component.reportId} series value ${i}`).toBeCloseTo(s.value, 5);
          if (s.label !== null) expect(renderedSeries[i].label).toBe(s.label);
        });
      }
      if (component.chartType === 'column') await expect(card.locator('rect.chart-bar')).toHaveCount(expected.series.length);
      if (component.chartType === 'bar') await expect(card.locator('rect.chart-bar')).toHaveCount(expected.series.length);
      if (component.chartType === 'line') await expect(card.locator('polyline.chart-line')).toHaveCount(1);
      if (component.chartType === 'funnel') await expect(card.locator('rect.chart-bar')).toHaveCount(expected.series.length);
      if (component.chartType === 'pie') await expect(card.locator('.chart-series rect').first()).toBeVisible();
      if (component.chartType === 'metric') await expect(card.locator('.analytics-metric-value')).toHaveText(expected.series[0].valueLabel);
    }
  });
}

test('DB-OPS KPI-011 Account filter recomputes live (wired VIEW control)', async ({ page }) => {
  await page.goto('/iframe.html?id=analytics-dashboard--operations-db-ops&viewMode=story');
  const card = page.locator('.analytics-component[data-report-id="RPT-ORDERS-BY-STATUS"]');
  await expect(card.locator('.analytics-table')).toContainText('$731.75');
  await expect(card.locator('.chart-series')).toHaveCount(4);
  await page.getByLabel('Account', { exact: true }).selectOption({ label: 'Northgate Medical Center' });
  await expect(card.locator('.analytics-table')).toContainText('$397.97');
  await expect(card.locator('.analytics-table')).not.toContainText('$731.75');
  // Unmapped diagnostics on the same dashboard stay intact.
  await expect(page.locator('.analytics-component[data-report-id="RPT-SHIPMENTS-BY-STATUS"] .analytics-table tbody tr')).toHaveCount(4);
  await page.getByLabel('Account', { exact: true }).selectOption('');
  await expect(card.locator('.analytics-table')).toContainText('$731.75');
});

test('all dashboards mobile 390 no clipping', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const dashboardId of dashboardsCsv) {
    await page.goto(`/iframe.html?id=analytics-dashboard--operations-db-ops&viewMode=story&args=dashboardId:${dashboardId}`);
    await expect(page.locator('.analytics-component').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, dashboardId).toBeLessThanOrEqual(1);
  }
});
