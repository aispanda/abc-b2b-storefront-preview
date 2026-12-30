// Guard against the retired green preview palette returning to generated or built CSS.
export const LEGACY_GREEN_PALETTE = [
  '#266b56',
  '#193f36',
  '#3b4d61',
  '#2a3949',
  '#f6f5ed',
  '#fbfaf4',
  '#f1f5ec',
  '#f0f2e9',
  '#153532',
  '#536f69',
  '#cddad1',
  '#b3cfb4',
  '#e8eee4',
  '#f6f8eb',
  '#f4ecd7',
  '#7e5d16',
  '#d9c28e',
  '#8a641a',
  '#c7764d',
  '#e5f0e4',
  '#235c2a',
  '#a7caa1',
  '#edf5e8',
  '#e2efec',
  '#1f5a4e',
  '#a9cfc4',
  '#e6edf4',
  '#274e6e',
  '#a9c0d6',
  '#f8e7df',
  '#6a341e',
  '#d9a88e',
  '#fbefe9',
  '#f8e3e1',
  '#7c2a20',
  '#d9a79f',
  '#f6e4dc',
  '#7a341c',
  '#d5e9a7',
  'rgba(21, 53, 50',
  'rgba(38, 107, 86',
];

export function legacyPaletteHits(css) {
  const source = String(css ?? '').toLowerCase();
  const hits = [];
  for (const value of LEGACY_GREEN_PALETTE) {
    if (source.includes(value)) hits.push(value);
  }
  return hits;
}

export function assertNoLegacyPalette(css, label = 'generated CSS') {
  const hits = legacyPaletteHits(css);
  if (hits.length) {
    throw new Error(`legacy green palette remains in ${label}: ${hits.join(', ')}`);
  }
}
