// Shared by the org extractor, the parity spec, the token reconciler and the
// parity checker. The SAME measure() runs on the org and on our Storybook, so
// a difference is a real difference and not a tooling difference.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../../scripts/lib/seo-register.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const HEADERS = {
  selectors: 'partId,shell,orgPageId,stateId,orgSelector,replicaSelector,action,props,tier,gate,status,notes',
  'org-captures': 'orgPageId,stateId,storyId,orgPath,frame,activate,density,notes',
  'org-measurements': 'partId,viewport,prop,value,capturedAt',
  'visual-ratchet': 'partId,viewport,diffPercent,capturedAt',
};
// Owner lock (runbook rule 5): the org value is recorded, the register value wins.
export const LOCKED_TOKENS = new Set(['--color-accent', '--spec-accent-hover']);
export const ORG_VIEWPORTS = ['1280x800', '390x844']; // DESKTOP-ONLY: if the owner approves, this line becomes ['1280x800']
// Tokens and blocking gates use the desktop facts; 390x844 is always report only,
// because our own REG-MOB rules decide the phone layout.
export const TOKEN_VIEWPORT = '1280x800';
export const SETTLE_MS = 300;
const BUSY = '.slds-spinner, .slds-spinner_container, [class*="stencil"]';
// Hides text, icons and images on both sides: no record data leaves the org in
// a diff image, and fonts, icons and relative times cannot cause a diff.
export const NEUTRAL_CSS = `*,*::before,*::after{color:transparent!important;caret-color:transparent!important;
text-shadow:none!important;animation:none!important;transition:none!important}svg,img{visibility:hidden!important}`;

export const registerPath = (name) => path.join(ROOT, 'fixtures/registers', `${name}.csv`);
export const readRegister = (name) => parseCsv(fs.readFileSync(registerPath(name), 'utf8'));
const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v ?? ''));
export const toCsv = (header, rows) =>
  `${[header, ...rows.map((r) => header.split(',').map((k) => cell(r[k])).join(','))].join('\n')}\n`;

// "height:--token;color" -> [{prop:'height',token:'--token'},{prop:'color',token:''}]
export const parseProps = (text) => String(text || '').split(';').filter(Boolean).map((item) => {
  const at = item.indexOf(':');
  return at < 0 ? { prop: item, token: '' } : { prop: item.slice(0, at), token: item.slice(at + 1) };
});
export const splitPseudo = (selector) => {
  const m = /^(.*?)(::(?:before|after))$/.exec(selector);
  return m ? { selector: m[1], pseudo: m[2] } : { selector, pseudo: null };
};
export const replicaSelector = (part) => part.replicaSelector || `[data-part="${part.partId}"]`;
export const isLandmark = (part) => !part.partId.includes('.');

// Computed-style text in one canonical form: colours as #rrggbb[aa], rem as px.
export function normalise(value) {
  return String(value ?? '').trim().toLowerCase()
    .replace(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)/g, (_, r, g, b, a) => {
      const hex = (n) => Number(n).toString(16).padStart(2, '0');
      const alpha = a === undefined || Number(a) === 1 ? '' : hex(Math.round(Number(a) * 255));
      return `#${hex(r)}${hex(g)}${hex(b)}${alpha}`;
    })
    .replace(/(-?[\d.]+)rem\b/g, (_, n) => `${Number(n) * 16}px`)
    .replace(/,\s+/g, ',').replace(/\s+/g, ' ');
}
// Chromium prints box-shadow colour first; registers write it last.
const shadowKey = (v) => normalise(v).replace(/(?<![\w.#])0(?![\w.])/g, '0px').split(' ').sort().join(' ');
export function sameValue(prop, a, b) {
  const x = normalise(a); const y = normalise(b);
  if (x === y) return true;
  if (prop === 'box-shadow') return shadowKey(a) === shadowKey(b);
  const px = /^-?[\d.]+px$/;
  return px.test(x) && px.test(y) && Math.abs(parseFloat(x) - parseFloat(y)) <= 1;
}

export function tokenResolver(css = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.generated.css'), 'utf8')) {
  const map = new Map([...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
  return function resolve(name, depth = 0) {
    const value = map.get(name);
    if (value === undefined || depth > 8) return undefined;
    const alias = /^var\((--[\w-]+)\)$/.exec(value);
    return alias ? resolve(alias[1], depth + 1) : value;
  };
}

// Ready = no visible spinner and two identical measurements taken SETTLE_MS apart.
export async function measureSettled(page, root, parts, selectorOf, timeout = 30000) {
  const end = Date.now() + timeout;
  let previous = null;
  while (Date.now() < end) {
    const busy = await root.locator(BUSY).filter({ visible: true }).count();
    const now = busy ? null : await measure(page, root, parts, selectorOf);
    if (now && now.missing.length === 0 && JSON.stringify(now) === previous) return now;
    previous = now && JSON.stringify(now);
    await page.waitForTimeout(SETTLE_MS);
  }
  return measure(page, root, parts, selectorOf);
}

export async function measure(page, root, parts, selectorOf) {
  const rows = []; const missing = [];
  for (const part of parts) {
    const { selector, pseudo } = splitPseudo(selectorOf(part));
    const target = root.locator(selector).filter({ visible: true }).first();
    if (!(await target.count())) { missing.push(part.partId); continue; }
    if (part.action) await target[part.action]({ timeout: 5000 });
    const names = parseProps(part.props).map((p) => p.prop);
    const values = await target.evaluate((el, [props, pseudoName]) => {
      const style = getComputedStyle(el, pseudoName);
      const box = el.getBoundingClientRect();
      return props.map((p) => {
        if (!pseudoName && (p === 'height' || p === 'width')) return `${Math.round(box[p] * 100) / 100}px`;
        // A border with no width has no visible colour; the browser still reports one.
        const edge = /^(border-\w+)-color$/.exec(p);
        if (edge && parseFloat(style.getPropertyValue(`${edge[1]}-width`)) === 0) return 'none';
        return style.getPropertyValue(p);
      });
    }, [names, pseudo]);
    if (part.action === 'hover') await page.mouse.move(0, 0);
    names.forEach((prop, i) => rows.push({ partId: part.partId, prop, value: normalise(values[i]) }));
  }
  return { rows, missing };
}
