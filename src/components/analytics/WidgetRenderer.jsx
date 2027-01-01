// Small renderer for the HXL-style tile/* subset in widgets.json.
// Semantic token enums (gap, variant, weight, align, justify) map to
// our CSS variables in analytics.css — Salesforce's renderer is not
// distributable, so this shell is ours; definitions stay portable.
import React from 'react';
import { copy } from '../../lib/ui-copy.js';

function resolve(value, attrs) {
  if (typeof value !== 'string') return value;
  const m = value.match(/^\{!\$attrs\.(\w+)\}$/);
  return m ? attrs[m[1]] : value;
}

function ColumnChart({ series, measureLabel }) {
  if (!series?.length) return <p className="analytics-empty">{copy('storybook.analytics.noData')}</p>;
  const max = Math.max(...series.map((s) => s.value), 1);
  const slot = 120, height = 260, base = 215;
  return (
    <svg className="analytics-chart" viewBox={`0 0 ${series.length * slot} ${height}`}
      role="img" aria-label={measureLabel}>
      {series.map((s, i) => {
        const h = Math.round((s.value / max) * (base - 45));
        const x = i * slot + 20, w = slot - 40;
        return (
          <g key={s.label}>
            <rect className={`chart-bar chart-bar-${(i % 4) + 1}`} x={x} y={base - h} width={w} height={h} rx="4" />
            <text className="chart-value" x={x + w / 2} y={base - h - 8} textAnchor="middle">{s.valueLabel}</text>
            <text className="chart-label" x={x + w / 2} y={base + 20} textAnchor="middle">{s.label}</text>
            <text className="chart-count" x={x + w / 2} y={base + 36} textAnchor="middle">
              {`${s.count} ${copy(s.count === 1 ? 'storybook.admin.order' : 'mock.nav.orders')}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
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
      return <ColumnChart series={a.series} measureLabel={a.measureLabel} />;
    case 'tile/table':
      return <TileTable columns={a.columns} rows={a.rows} />;
    default:
      return <>{kids}</>;
  }
}
