import React from 'react';

// SLDS sprite reuse: one <symbol> sprite (IconSprite, mounted once per
// app/screen root), every icon is <svg><use href="#ico-name"/></svg>.
// 24 viewBox, currentColor, 16px, decorative (text label accompanies).
// Register: fixtures/registers/assets.csv type=icon (single asset
// register; icons are assets). Checker: scripts/check-registers.mjs
// (REG-AST + VQA-ICO + VQA-IMG). Brand blue stays #0176d3 (owner lock), not #066AFE.
const PATHS = {
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z',
  trash: 'M3 6h18M8 6V4h8v2m1 0-1 14H8L7 6m4 4v6m4-6v6',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L21 21',
  cart: 'M3 4h2l2.4 12.2A2 2 0 0 0 9.4 18h8.9a2 2 0 0 0 2-1.6L22 8H6m3 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-7 9a7 7 0 0 1 14 0',
  filter: 'M4 5h16l-6.2 7.2V19l-3.6 2v-8.8z',
  sort: 'M7 4v13m0 0-3.5-3.5M7 17l3.5-3.5M17 20V7m0 0 3.5 3.5M17 7l-3.5 3.5',
  check: 'M4.5 12.5l5 5L19.5 6.5',
  alert: 'M12 4L2.8 20h18.4zM12 10v4.5m0 2.8v.2',
  chevron: 'M9 5l7 7-7 7',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  close: 'M6 6l12 12M18 6L6 18',
};

export function IconSprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(PATHS).map(([name, d]) => (
          <symbol key={name} id={`ico-${name}`} viewBox="0 0 24 24"><path d={d} /></symbol>
        ))}
      </defs>
    </svg>
  );
}

export function Icon({ name, size = 16 }) {
  if (!PATHS[name]) return null;
  const filled = name === 'star';
  return (
    <svg data-icon={name} width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      style={{ flex: '0 0 auto', verticalAlign: '-3px' }}>
      <use href={`#ico-${name}`} />
    </svg>
  );
}

export default Icon;
