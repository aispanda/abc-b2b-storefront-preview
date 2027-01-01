import uiCopy from '../generated/ui-copy.json' with { type: 'json' };

// All mock labels come from fixtures/registers/ui-copy.csv (generated
// JSON, never hand-edited). Templates use {name} placeholders.
export function copy(key, vars = {}) {
  const text = uiCopy.copy[key];
  if (text == null) throw new Error(`missing ui-copy key: ${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}
