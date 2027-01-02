import { test, expect } from '@playwright/test';
import {
  LOCKED_TOKENS, ORG_VIEWPORTS, TOKEN_VIEWPORT, measureSettled, parseProps, readRegister, replicaSelector, sameValue, tokenResolver,
} from '../../tools/org-extract/lib.mjs';

// Our Storybook against committed org FACTS. Needs no org access and no images.
// Only desktop facts can block; 390x844 differences are printed for review.
const parts = readRegister('selectors');
const facts = readRegister('org-measurements');
const resolve = tokenResolver();

for (const viewport of ORG_VIEWPORTS) for (const capture of readRegister('org-captures').filter((c) => c.storyId)) {
  const mine = parts.filter((p) => p.orgPageId === capture.orgPageId && p.stateId === capture.stateId
    && p.gate !== 'off' && facts.some((m) => m.partId === p.partId && m.viewport === viewport));
  if (!mine.length) continue;
  test(`org parity ${capture.orgPageId}/${capture.stateId} ${capture.storyId} ${viewport}`, async ({ page }) => {
    const [width, height] = viewport.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.goto(`/iframe.html?id=${capture.storyId}&viewMode=story`);
    const { rows, missing } = await measureSettled(page, page, mine, replicaSelector, 15000);
    const blocking = []; const reported = [];
    for (const part of mine) {
      const out = part.gate === 'block' && viewport === TOKEN_VIEWPORT ? blocking : reported;
      if (missing.includes(part.partId)) { out.push(`${part.partId}: not rendered`); continue; }
      for (const { prop, token } of parseProps(part.props)) {
        const fact = facts.find((m) => m.partId === part.partId && m.prop === prop && m.viewport === viewport);
        if (!fact) continue;
        const want = LOCKED_TOKENS.has(token) ? resolve(token) : fact.value;
        const got = rows.find((r) => r.partId === part.partId && r.prop === prop).value;
        if (!sameValue(prop, want, got)) out.push(`${part.partId} ${prop}: org ${want}, ours ${got}`);
      }
    }
    if (reported.length) console.log(`PARITY REPORT ${capture.storyId} ${viewport}\n  ${reported.join('\n  ')}`);
    expect(blocking).toEqual([]);
  });
}
