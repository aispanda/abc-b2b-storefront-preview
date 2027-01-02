// Small renderer for the HXL-style tile/* subset in widgets.json.
// Semantic token enums (gap, variant, weight, align, justify) map to
// our CSS variables in analytics.css — Salesforce's renderer is not
// distributable, so this hand-drawn SVG shell is ours; definitions stay
// portable. Every chart is paired with a table fallback.
import React from 'react';
import { copy } from '../../lib/ui-copy.js';

function resolve(value, attrs) {
  if (typeof value !== 'string') return value;
  const m = value.match(/^\{!\$attrs\.(\w+)\}$/);
  return m ? attrs[m[1]] : value;
}

const seriesAttrs = (s) => ({ 'data-series-label': s.label, 'data-series-value': s.value });

function NoData() {
  return <p className="analytics-empty">{copy('storybook.analytics.noData')}</p>;
}

function ColumnChart({ series, measureLabel }) {
  if (!series?.length) return <NoData />;
  const max = Math.max(...series.map((s) => Number(s.value) || 0), 1);
  const slot = 130, height = 280, base = 215;
  return (
    <svg className="analytics-chart" viewBox={`0 0 ${Math.max(360, series.length * slot)} ${height}`}
      role="img" aria-label={measureLabel}>
      {series.map((s, i) => {
        const h = Math.round(((Number(s.value) || 0) / max) * (base - 45));
        const x = i * slot + 20, w = slot - 40;
        return (
          <g key={s.label} className="chart-series" {...seriesAttrs(s)}>
            <rect className={`chart-bar chart-bar-${(i % 8) + 1}`} x={x} y={base - h} width={w} height={Math.max(h, 1)} rx="4" />
            <text className="chart-value" x={x + w / 2} y={Math.max(14, base - h - 8)} textAnchor="middle">{s.valueLabel}</text>
            <text className="chart-label" x={x + w / 2} y={base + 20} textAnchor="middle">{s.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function BarChart({ series, measureLabel }) {
  if (!series?.length) return <NoData />;
  const max = Math.max(...series.map((s) => Number(s.value) || 0), 1);
  const rowH = 40, W = 560, H = series.length * rowH + 20;
  return (
    <svg className="analytics-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={measureLabel}>
      {series.map((s, i) => {
        const y = i * rowH + 8;
        const w = Math.max(2, Math.round(((Number(s.value) || 0) / max) * 300));
        return (
          <g key={s.label} className="chart-series" {...seriesAttrs(s)}>
            <text className="chart-label" x="4" y={y + 18}>{String(s.label).slice(0, 22)}</text>
            <rect className={`chart-bar chart-bar-${(i % 8) + 1}`} x="150" y={y} width={w} height="24" rx="4" />
            <text className="chart-value" x={150 + w + 8} y={y + 17}>{s.valueLabel}</text>
          </g>
        );
      })}
    </svg>
  );
}

function LineChart({ series, measureLabel }) {
  if (!series?.length) return <NoData />;
  const W = Math.max(360, series.length * 90), H = 280, left = 36, right = 55, top = 24, base = 215;
  const max = Math.max(...series.map((s) => Number(s.value) || 0), 1);
  const plotW = W - left - right;
  const pts = series.map((s, i) => ({
    x: left + (series.length === 1 ? plotW / 2 : (i * plotW) / (series.length - 1)),
    y: base - Math.round(((Number(s.value) || 0) / max) * (base - top)),
    s,
  }));
  return (
    <svg className="analytics-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={measureLabel}>
      <polyline className="chart-line" fill="none" points={pts.map((p) => `${p.x},${p.y}`).join(' ')} />
      {pts.map((p, i) => (
        <g key={p.s.label} className="chart-series" {...seriesAttrs(p.s)}>
          <circle className={`chart-dot chart-dot-${(i % 8) + 1}`} cx={p.x} cy={p.y} r="5" />
          <text className="chart-value" x={p.x} y={Math.max(14, p.y - 12)} textAnchor="middle">{p.s.valueLabel}</text>
          <text className="chart-label" x={p.x} y={base + 22} textAnchor="middle">{String(p.s.label).slice(0, 10)}</text>
        </g>
      ))}
    </svg>
  );
}

function arcPath(cx, cy, r, start, end) {
  const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function PieDonutChart({ series, measureLabel, donut=false }) {
  if (!series?.length) return <NoData />;
  const total = series.reduce((sum, s) => sum + Math.max(0, Number(s.value) || 0), 0) || 1;
  const cx = 120, cy = 120, r = 92;
  const C = 2 * Math.PI * (donut ? 72 : r);
  let angle = -Math.PI / 2;
  return (
    <svg className="analytics-chart analytics-pie" viewBox="0 0 520 260" role="img" aria-label={measureLabel}>
      {series.map((s, i) => {
        const value = Math.max(0, Number(s.value) || 0);
        const frac = value / total;
        const start = angle; const end = angle + frac * Math.PI * 2; angle = end;
        const cls = `chart-slice-${(i % 8) + 1}`;
        let shape = null;
        if (frac > 0) {
          if (donut) {
            shape = (
              <circle className={cls} cx={cx} cy={cy} r="72" fill="none" strokeWidth="34"
                strokeDasharray={`${frac * C} ${C}`} strokeDashoffset={-((start + Math.PI / 2) / (Math.PI * 2)) * C}
                transform="rotate(-90 120 120)" />
            );
          } else {
            shape = frac >= 0.9999
              ? <circle className={cls} cx={cx} cy={cy} r={r} />
              : <path className={cls} d={arcPath(cx, cy, r, start, end)} />;
          }
        }
        return (
          <g key={s.label} className="chart-series" {...seriesAttrs(s)}>
            {shape}
            <rect className={cls} x="260" y={24 + i * 26} width="12" height="12" rx="2" />
            <text className="chart-label" x="280" y={35 + i * 26}>{String(s.label).slice(0, 18)}</text>
            <text className="chart-value" x="510" y={35 + i * 26} textAnchor="end">{s.valueLabel}</text>
          </g>
        );
      })}
    </svg>
  );
}

function FunnelChart({ series, measureLabel }) {
  if (!series?.length) return <NoData />;
  const max = Math.max(...series.map((s) => Number(s.value) || 0), 1);
  const rowH = 44, W = 560, H = series.length * rowH + 20;
  return (
    <svg className="analytics-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={measureLabel}>
      {series.map((s, i) => {
        const w = Math.max(30, Math.round(((Number(s.value) || 0) / max) * 300));
        const x = 280 - w / 2, y = i * rowH + 8;
        return (
          <g key={s.label} className="chart-series" {...seriesAttrs(s)}>
            <rect className={`chart-bar chart-bar-${(i % 8) + 1}`} x={x} y={y} width={w} height="30" rx="4" />
            <text className="chart-label" x="4" y={y + 20}>{String(s.label).slice(0, 16)}</text>
            <text className="chart-value" x={x + w + 8} y={y + 20}>{s.valueLabel}</text>
          </g>
        );
      })}
    </svg>
  );
}

function MetricChart({ series, measureLabel }) {
  if (!series?.length) return <NoData />;
  const s = series[0];
  return (
    <div className="analytics-metric chart-series" {...seriesAttrs(s)} role="img" aria-label={measureLabel}>
      <span className="analytics-metric-label">{measureLabel}</span>
      <strong className="analytics-metric-value">{s.valueLabel}</strong>
    </div>
  );
}

function ChartTile({ chartType, series, measureLabel }) {
  switch (chartType) {
    case 'column': return <ColumnChart series={series} measureLabel={measureLabel} />;
    case 'bar': return <BarChart series={series} measureLabel={measureLabel} />;
    case 'line': return <LineChart series={series} measureLabel={measureLabel} />;
    case 'pie': return <PieDonutChart series={series} measureLabel={measureLabel} />;
    case 'donut': return <PieDonutChart series={series} measureLabel={measureLabel} donut />;
    case 'funnel': return <FunnelChart series={series} measureLabel={measureLabel} />;
    case 'metric': return <MetricChart series={series} measureLabel={measureLabel} />;
    case 'table': return null;
    default: return <NoData />;
  }
}

function TileTable({ columns, rows }) {
  if (!rows?.length) return null;
  return (
    <div className="analytics-table-wrap">
      <table className="analytics-table">
        <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j} data-label={columns[j]}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WidgetRenderer({ node, attrs }) {
  const a = Object.fromEntries(Object.entries(node.attributes || {})
    .map(([k, v]) => [k, resolve(v, attrs)]));
  const kids = (node.children || []).map((c, i) => <WidgetRenderer key={i} node={c} attrs={attrs} />);
  switch (node.definition) {
    case 'tile/widget':
      return <div className="analytics-card">{kids}</div>;
    case 'tile/container':
      return <div>{kids}</div>;
    case 'tile/column':
      return <div className={`analytics-column gap-${a.gap || 'md'}`}>{kids}</div>;
    case 'tile/row':
      return <div className={`analytics-row gap-${a.gap || 'md'} justify-${a.justify || 'start'}`}>{kids}</div>;
    case 'tile/text': {
      const Tag = a.variant === 'h2' ? 'h2' : 'p';
      return <Tag className="analytics-title">{a.text}</Tag>;
    }
    case 'tile/badge':
      return <span className={`analytics-badge badge-${a.variant || 'success'}`}>{a.label}</span>;
    case 'tile/chart':
      return <ChartTile chartType={a.chartType} series={a.series} measureLabel={a.measureLabel} />;
    case 'tile/table':
      return <TileTable columns={a.columns} rows={a.rows} />;
    default:
      return <>{kids}</>;
  }
}
