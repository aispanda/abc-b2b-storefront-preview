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
  building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3',
  contact: 'M4 6h16v12H4zM8 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M14 10h3M14 14h3',
  pin: 'M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  catalog: 'M4 4h16v16H4zM4 9h16M9 9v11',
  folder: 'M3 6h7l2 2h9v11H3z',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  tag: 'M3 12l9-9h6v6l-9 9zM15 7h.01',
  heart: 'M12 21s-7-4.6-9.3-9A5.3 5.3 0 0 1 12 5.6 5.3 5.3 0 0 1 21.3 12C19 16.4 12 21 12 21z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  quote: 'M5 7h6v6H8a5 5 0 0 1-3 4M13 7h6v6h-3a5 5 0 0 1-3 4',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  repeat: 'M4 12a8 8 0 0 1 13.5-5.5L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.5 5.5L4 15M4 20v-5h5',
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
