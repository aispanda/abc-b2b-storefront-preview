// VQA-SB-001..006: persona switcher, locked QA viewports, play()
// interactions, stress story. Seeded mode proves failure detection.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkPatterns(preview, stories) {
  const f = [];
  if (!preview.includes("persona:") || !preview.includes('PER-GUEST') || !preview.includes('PER-BUYER'))
    f.push('VQA-SB-001 persona global PER-GUEST/PER-BUYER missing');
  if (!preview.includes('1280px') || !preview.includes('800px')) f.push('VQA-SB-002 QA desktop viewport 1280x800 missing');
  if (!preview.includes('390px') || !preview.includes('844px')) f.push('VQA-SB-003 QA mobile viewport 390x844 missing');
  if ((stories.match(/play:/g) || []).length < 4) f.push('VQA-SB-004 fewer than 4 play() interaction stories');
  if (!stories.includes('Stress') || !stories.includes('$12,450.00') || !stories.includes('length: 12'))
    f.push('VQA-SB-005 stress story (price/chips) missing');
  if (!stories.includes('broken-image.png')) f.push('VQA-SB-006 stress broken-image fallback missing');
  return f;
}
const preview = readFileSync(join(root, '.storybook/preview.js'), 'utf8');
const stories = readFileSync(join(root, 'src/stories/Phase1Interactions.stories.jsx'), 'utf8');
const findings = checkPatterns(preview, stories);
if (process.argv.includes('--seeded')) {
  const seeded = checkPatterns('', '');
  const ok = seeded.length === 6 && !findings.length;
  console.log(ok ? `PASS seeded VQA-SB findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-SB persona/viewports/play/stress findings=0');
process.exit(findings.length ? 1 : 0);
