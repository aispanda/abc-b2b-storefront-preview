// REG-OBJ checker: schema-driven view-only back-office explorer.
//  REG-OBJ-001 schema references resolve (fields/columns/sections/
//              related lists/lookup targets/icons/label keys)
//  REG-OBJ-002 referential integrity orderItems -> orders/products
//  REG-OBJ-003 zero object-specific view components (generic engine)
//  REG-OBJ-004 view-only: Resource list+show only, no mutation calls
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';
import { adminRecords } from '../src/lib/admin-records.js';

const root = new URL('..', import.meta.url).pathname;
const TYPES = new Set(['text', 'currency', 'date', 'badge', 'lookup']);

export function checkObjects({ schema, records, uiCopyKeys, iconNames, componentFiles, adminSources }) {
  const f = [];
  const objects = schema?.objects || {};
  for (const [name, obj] of Object.entries(objects)) {
    const fields = obj.fields || {};
    const labelKeys = [obj.labelKey, obj.pluralLabelKey,
      ...Object.values(fields).map((x) => x.labelKey),
      ...(obj.sections || []).map((s) => s.titleKey),
      ...(obj.relatedLists || []).map((r) => r.titleKey)];
    for (const k of labelKeys)
      if (!uiCopyKeys.has(k)) f.push(`REG-OBJ-001 ${name} labelKey ${k} not in ui-copy.csv`);
    if (!iconNames.has(obj.iconName))
      f.push(`REG-OBJ-001 ${name} iconName ${obj.iconName} not in assets.csv`);
    const refs = [...(obj.listColumns || []), ...(obj.searchFields || []),
      ...(obj.filterFields || []),
      ...(obj.sections || []).flatMap((s) => s.fields || [])];
    for (const r of refs)
      if (!fields[r]) f.push(`REG-OBJ-001 ${name} field ${r} not in fields{}`);
    for (const [fname, field] of Object.entries(fields)) {
      if (!TYPES.has(field.type))
        f.push(`REG-OBJ-001 ${name}.${fname} type ${field.type} not allowed`);
      if (field.type === 'lookup' && !objects[field.lookupTarget])
        f.push(`REG-OBJ-001 ${name}.${fname} lookupTarget ${field.lookupTarget} unknown`);
    }
    for (const rel of obj.relatedLists || []) {
      const child = objects[rel.childResource];
      if (!child) { f.push(`REG-OBJ-001 ${name} related childResource ${rel.childResource} unknown`); continue; }
      if (!child.fields[rel.foreignKey])
        f.push(`REG-OBJ-001 ${name} related foreignKey ${rel.foreignKey} not a ${rel.childResource} field`);
      for (const c of rel.columns || [])
        if (!child.fields[c])
          f.push(`REG-OBJ-001 ${name} related column ${c} not a ${rel.childResource} field`);
    }
    if (!records[name]) f.push(`REG-OBJ-001 ${name} has no records in admin-records`);
  }
  const orderIds = new Set((records.orders || []).map((r) => String(r.id)));
  const productIds = new Set((records.products || []).map((r) => String(r.id)));
  for (const item of records.orderItems || []) {
    if (!orderIds.has(String(item.orderId)))
      f.push(`REG-OBJ-002 orderItem ${item.id} orderId ${item.orderId} unresolved`);
    if (!productIds.has(String(item.productId)))
      f.push(`REG-OBJ-002 orderItem ${item.id} productId ${item.productId} unresolved`);
  }
  for (const file of componentFiles)
    if (/(Order|Product|OrderItem)(ListView|DetailPage|List|Show|Detail)\.(jsx|tsx)$/.test(file.split('/').pop()))
      f.push(`REG-OBJ-003 object-specific view component ${file} (use generic SchemaListView/SchemaRecordDetail)`);
  for (const [file, raw] of Object.entries(adminSources)) {
    const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    if (/<Resource\b(?:[^>]|=>)*?\b(edit|create)\s*=/.test(src))
      f.push(`REG-OBJ-004 ${file} Resource declares edit/create (view-only)`);
    if (/\b(dataProvider|adminDataProvider)\.(create|update|updateMany|delete|deleteMany)\s*\(/.test(src)
        || /use(Create|Update|Delete)\b/.test(src))
      f.push(`REG-OBJ-004 ${file} calls a write mutation (view-only)`);
    if (/<ReferenceField(?![^>]*link="show")/.test(src))
      f.push(`REG-OBJ-004 ${file} ReferenceField without link="show"`);
  }
  return f;
}

const read = (p) => readFileSync(join(root, p), 'utf8');
const walk = (dir) => existsSync(join(root, dir))
  ? readdirSync(join(root, dir), { recursive: true })
    .map((x) => `${dir}/${String(x).replaceAll('\\', '/')}`)
    .filter((x) => /\.(jsx|tsx|js|ts)$/.test(x))
  : [];
function files() {
  const componentFiles = walk('src/components');
  const adminFiles = componentFiles.filter((x) => x.includes('admin-explorer'))
    .concat(existsSync(join(root, 'src/admin.jsx')) ? ['src/admin.jsx'] : []);
  return {
    schema: JSON.parse(read('fixtures/registers/objects-schema.json')),
    records: adminRecords,
    uiCopyKeys: new Set(parseCsv(read('fixtures/registers/ui-copy.csv')).map((r) => r.key)),
    iconNames: new Set(parseCsv(read('fixtures/registers/assets.csv'))
      .filter((r) => r.type === 'icon').map((r) => r.name)),
    componentFiles,
    adminSources: Object.fromEntries(adminFiles.map((p) => [p, read(p)])),
  };
}
const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const base = files();
  const findings = checkObjects(base);
  if (process.argv.includes('--seeded')) {
    const schema = structuredClone(base.schema);
    schema.objects.orders.listColumns.push('ghostField');
    schema.objects.orders.iconName = 'ghost-icon';
    schema.objects.orderItems.fields.productId.lookupTarget = 'ghosts';
    const seeded = checkObjects({ ...base, schema,
      records: { ...base.records,
        orderItems: [...base.records.orderItems,
          { id: 'seed-1', orderId: 'ORD-GHOST', productId: 'SKU-GHOST' }] },
      componentFiles: [...base.componentFiles, 'src/components/admin-explorer/OrderListView.jsx'],
      adminSources: { 'src/admin.jsx':
        '<Resource name="orders" edit={X} /> dataProvider.delete() <ReferenceField source="x" />' } });
    const codes = ['REG-OBJ-001', 'REG-OBJ-002', 'REG-OBJ-003', 'REG-OBJ-004'];
    const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
    console.log(ok ? `PASS seeded REG-OBJ findings=${seeded.length}`
      : `FAIL seeded ${seeded.join('; ')}`);
    process.exit(ok && !findings.length ? 0 : 1);
  }
  console.log(findings.length ? `FAIL\n${findings.join('\n')}`
    : `PASS REG-OBJ findings=0 objects=${Object.keys(base.schema.objects).length} orders=${base.records.orders.length} products=${base.records.products.length} orderItems=${base.records.orderItems.length}`);
  process.exit(findings.length ? 1 : 0);
}
