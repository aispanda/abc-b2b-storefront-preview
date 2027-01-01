// REG-OBJ checker: schema-driven view-only back-office explorer.
//  REG-OBJ-001 schema references resolve (fields/columns/sections/
//              related lists/lookup targets/icons/label keys)
//  REG-OBJ-002 generic record integrity: unique IDs, title/field
//              presence, every lookup resolves, related FK points to
//              parent, schema integrityRules (order/line totals)
//  REG-OBJ-003 zero object-specific view components (generic engine)
//  REG-OBJ-004 view-only: Resource list+show only, no mutation calls
//  REG-OBJ-005 keyboard-openable record links (title column links)
//  REG-OBJ-006 schema fields honored: apiName + idField + searchFields
//  REG-OBJ-007 order -> account/contact/address link integrity
//  REG-OBJ-008 admin contacts agree with populated storefront profiles
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';
import { adminRecords } from '../src/lib/admin-records.js';

const root = new URL('..', import.meta.url).pathname;
const TYPES = new Set(['text', 'number', 'percent', 'currency', 'boolean', 'picklist',
  'multipicklist', 'date', 'datetime', 'email', 'phone', 'url', 'address', 'textarea',
  'richtext', 'formula', 'rollup', 'lookup', 'badge']);
const API_NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const idFieldOf = (obj) => obj.idField || 'id';
const roundTo = (value, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export function checkObjects({ schema, records, uiCopyKeys, iconNames, componentFiles, adminSources, profileFixtures = [] }) {
  const f = [];
  const objects = schema?.objects || {};
  for (const [name, obj] of Object.entries(objects)) {
    const fields = obj.fields || {};
    const labelKeys = [obj.labelKey, obj.pluralLabelKey, obj.searchPlaceholderKey,
      ...Object.values(fields).map((x) => x.labelKey),
      ...(obj.sections || []).map((s) => s.titleKey),
      ...(obj.relatedLists || []).map((r) => r.titleKey)];
    for (const k of labelKeys)
      if (k && !uiCopyKeys.has(k)) f.push(`REG-OBJ-001 ${name} labelKey ${k} not in ui-copy.csv`);
    if (!iconNames.has(obj.iconName))
      f.push(`REG-OBJ-001 ${name} iconName ${obj.iconName} not in assets.csv`);
    if (!obj.apiName || !API_NAME.test(obj.apiName))
      f.push(`REG-OBJ-006 ${name} missing/invalid object apiName`);
    const refs = [...(obj.listColumns || []), ...(obj.searchFields || []),
      ...(obj.filterFields || []), ...(obj.highlightFields || []),
      ...(obj.sections || []).flatMap((s) => s.fields || [])];
    for (const r of refs)
      if (!fields[r]) f.push(`REG-OBJ-001 ${name} field ${r} not in fields{}`);
    for (const [fname, field] of Object.entries(fields)) {
      if (!TYPES.has(field.type))
        f.push(`REG-OBJ-001 ${name}.${fname} type ${field.type} not allowed`);
      if (!field.apiName || !API_NAME.test(field.apiName))
        f.push(`REG-OBJ-006 ${name}.${fname} missing/invalid apiName`);
      if (field.type === 'lookup' && !objects[field.lookupTarget])
        f.push(`REG-OBJ-001 ${name}.${fname} lookupTarget ${field.lookupTarget} unknown`);
    }
    if (!obj.titleField || !fields[obj.titleField])
      f.push(`REG-OBJ-005 ${name} titleField ${obj.titleField} missing from fields{}`);
    else if (!(obj.listColumns || []).includes(obj.titleField))
      f.push(`REG-OBJ-005 ${name} titleField ${obj.titleField} missing from listColumns (no keyboard link column)`);
    if (obj.titleField && fields[obj.titleField]?.type === 'lookup')
      f.push(`REG-OBJ-005 ${name} titleField ${obj.titleField} is a lookup (nested record links)`);
    if (!obj.idField) f.push(`REG-OBJ-006 ${name} missing idField`);
    if (!Array.isArray(obj.searchFields) || obj.searchFields.length === 0)
      f.push(`REG-OBJ-006 ${name} missing searchFields`);
    for (const rel of obj.relatedLists || []) {
      const child = objects[rel.childResource];
      if (!child) { f.push(`REG-OBJ-001 ${name} related childResource ${rel.childResource} unknown`); continue; }
      const fk = child.fields?.[rel.foreignKey];
      if (!fk)
        f.push(`REG-OBJ-001 ${name} related foreignKey ${rel.foreignKey} not a ${rel.childResource} field`);
      else if (fk.type !== 'lookup' || fk.lookupTarget !== name)
        f.push(`REG-OBJ-002 ${name} related foreignKey ${rel.childResource}.${rel.foreignKey} must be lookup -> ${name}`);
      for (const c of rel.columns || [])
        if (!child.fields?.[c])
          f.push(`REG-OBJ-001 ${name} related column ${c} not a ${rel.childResource} field`);
    }
    const rows = records[name];
    if (!Array.isArray(rows) || rows.length === 0) {
      f.push(`REG-OBJ-001 ${name} has no records in admin-records`);
      continue;
    }
    const idField = idFieldOf(obj);
    const seenIds = new Set();
    for (const record of rows) {
      const rawId = record?.[idField];
      if (rawId == null || rawId === '')
        f.push(`REG-OBJ-002 ${name} record missing idField ${idField}`);
      else if (seenIds.has(String(rawId)))
        f.push(`REG-OBJ-002 ${name} duplicate idField ${idField}=${rawId}`);
      else seenIds.add(String(rawId));
      if (obj.titleField && fields[obj.titleField]
          && String(record?.[obj.titleField] ?? '').trim() === '')
        f.push(`REG-OBJ-002 ${name} record ${rawId ?? '?'} missing title ${obj.titleField}`);
      for (const fname of Object.keys(fields)) {
        if (!Object.hasOwn(record || {}, fname))
          f.push(`REG-OBJ-002 ${name} record ${rawId ?? '?'} missing declared field ${fname}`);
      }
    }
  }

  for (const collection of Object.keys(records || {}))
    if (!objects[collection])
      f.push(`REG-OBJ-001 records collection ${collection} has no schema object (orphan)`);

  // Generic referential integrity: every non-null lookup on every object
  // must resolve in its target using the target's idField.
  for (const [name, obj] of Object.entries(objects)) {
    for (const [fname, field] of Object.entries(obj.fields || {})) {
      if (field.type !== 'lookup') continue;
      const target = objects[field.lookupTarget];
      if (!target) continue;
      const targetIdField = idFieldOf(target);
      const ids = new Set((records[field.lookupTarget] || []).map((r) => String(r?.[targetIdField] ?? r?.id)));
      for (const record of records[name] || []) {
        const value = record?.[fname];
        if (value == null || value === '') continue;
        if (!ids.has(String(value)))
          f.push(`REG-OBJ-002 ${name}.${fname} unresolved ${value} in ${field.lookupTarget}`);
      }
    }
  }

  // Data invariants declared in schema (order totals / line totals).
  for (const rule of schema?.integrityRules || []) {
    const rows = records[rule.object] || [];
    for (const record of rows) {
      let raw;
      if (rule.type === 'formula') {
        raw = (rule.terms || []).reduce((sum, term) =>
          sum + Number(term.sign ?? 1) * Number(record?.[term.field] ?? 0), 0);
      } else if (rule.type === 'product') {
        raw = Number(record?.[rule.left] ?? 0) * Number(record?.[rule.right] ?? 0);
      } else continue;
      const expected = roundTo(raw, rule.round ?? 2);
      const actual = roundTo(Number(record?.[rule.target] ?? NaN), rule.round ?? 2);
      if (!Number.isFinite(actual) || Math.abs(actual - expected) > 0.01)
        f.push(`REG-OBJ-002 integrity ${rule.id} ${record?.[idFieldOf(objects[rule.object])] ?? '?'} ${rule.target} expected ${expected} got ${record?.[rule.target]}`);
    }
  }

  // REG-OBJ-007: order -> account/contact/address links resolve and agree.
  const orderSchema = objects.orders;
  if (orderSchema) {
    for (const required of ['accountId', 'contactId', 'shippingAddressId', 'billingAddressId']) {
      if (!orderSchema.fields?.[required] || orderSchema.fields[required].type !== 'lookup')
        f.push(`REG-OBJ-007 orders.${required} must be a lookup field`);
    }
    const byId = (objectName, id) => (records[objectName] || [])
      .find((r) => String(r?.[idFieldOf(objects[objectName])]) === String(id));
    for (const order of records.orders || []) {
      const orderId = order?.[idFieldOf(orderSchema)] ?? order?.id;
      if (order.accountId == null || order.accountId === '') {
        f.push(`REG-OBJ-007 order ${orderId} accountId is null (every order needs a customer)`);
        continue;
      }
      const account = byId('accounts', order.accountId);
      if (!account) f.push(`REG-OBJ-007 order ${orderId} accountId ${order.accountId} unresolved`);
      for (const [fieldName, targetName] of [['contactId', 'contacts'], ['shippingAddressId', 'addresses'], ['billingAddressId', 'addresses']]) {
        if (order[fieldName] == null) continue;
        const target = byId(targetName, order[fieldName]);
        if (!target) {
          f.push(`REG-OBJ-007 order ${orderId} ${fieldName} ${order[fieldName]} unresolved`);
          continue;
        }
        if (String(target.accountId) !== String(order.accountId))
          f.push(`REG-OBJ-007 order ${orderId} ${fieldName} ${order[fieldName]} belongs to ${target.accountId}, not ${order.accountId}`);
        if (fieldName === 'shippingAddressId' && target.addressType && target.addressType !== 'Shipping')
          f.push(`REG-OBJ-007 order ${orderId} shippingAddressId ${order[fieldName]} is ${target.addressType}`);
        if (fieldName === 'billingAddressId' && target.addressType && target.addressType !== 'Billing')
          f.push(`REG-OBJ-007 order ${orderId} billingAddressId ${order[fieldName]} is ${target.addressType}`);
      }
    }
  }

  // REG-OBJ-008: copied admin contacts must not drift from the
  // populated storefront profile fixtures they were copied from.
  for (const profile of profileFixtures) {
    if (profile?.state !== 'populated' || !profile.email) continue;
    const fullName = `${profile.firstName} ${profile.lastName}`;
    const contact = (records.contacts || []).find((c) => c.name === fullName);
    if (!contact) {
      f.push(`REG-OBJ-008 profile ${profile.fixtureId} ${fullName} has no admin contact`);
      continue;
    }
    if (contact.email !== profile.email)
      f.push(`REG-OBJ-008 contact ${contact.id} email ${contact.email} != profile ${profile.fixtureId} ${profile.email}`);
    if (profile.phoneNumber && contact.phoneNumber !== profile.phoneNumber)
      f.push(`REG-OBJ-008 contact ${contact.id} phone ${contact.phoneNumber} != profile ${profile.fixtureId} ${profile.phoneNumber}`);
    const account = (records.accounts || []).find((a) => String(a.id) === String(contact.accountId));
    if (profile.accountName && account?.name !== profile.accountName)
      f.push(`REG-OBJ-008 contact ${contact.id} account ${account?.name ?? contact.accountId} != profile ${profile.fixtureId} ${profile.accountName}`);
  }

  // REG-OBJ-003: generic engine only; no object-specific view files.
  const objectNames = [...new Set(Object.values(objects).flatMap((obj) => {
    const names = [obj.apiName, obj.labelKey?.split('.').pop()];
    return names.filter(Boolean);
  }).concat(Object.keys(objects), Object.keys(objects).map((n) => n.replace(/s$/, ''))))]
    .filter((n) => /^[A-Za-z][A-Za-z0-9]*$/.test(n));
  const objectViewRe = new RegExp(`^(?:${objectNames.join('|')})(?:ListView|DetailPage|List|Show|Detail|Page)\\.(?:jsx|tsx)$`, 'i');
  const genericExplorerFiles = new Set(['BackOfficeExplorer.jsx', 'SchemaViews.jsx']);
  for (const file of componentFiles) {
    const base = file.split('/').pop();
    if (objectViewRe.test(base))
      f.push(`REG-OBJ-003 object-specific view component ${file} (use generic SchemaListView/SchemaRecordDetail)`);
    if (file.startsWith('src/components/admin-explorer/') && !genericExplorerFiles.has(base))
      f.push(`REG-OBJ-003 non-generic explorer component ${file} (zero object-specific JSX)`);
  }
  const engineSource = adminSources['src/components/admin-explorer/SchemaViews.jsx'] || '';
  if (!/RecordLink|LinkBase/.test(engineSource))
    f.push('REG-OBJ-005 SchemaViews lacks RecordLink/LinkBase keyboard record links');
  const providerSource = adminSources['src/lib/admin-data-provider.js'] || '';
  if (!/searchFields/.test(providerSource) || !/idField/.test(providerSource))
    f.push('REG-OBJ-006 admin-data-provider does not honor schema searchFields/idField');

  // REG-OBJ-004: view-only app/admin surface.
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
    .concat(existsSync(join(root, 'src/admin.jsx')) ? ['src/admin.jsx'] : [])
    .concat(existsSync(join(root, 'src/lib/admin-data-provider.js')) ? ['src/lib/admin-data-provider.js'] : []);
  return {
    schema: JSON.parse(read('fixtures/registers/objects-schema.json')),
    records: adminRecords,
    profileFixtures: JSON.parse(read('src/data/mock-bff/profile.json')).fixtures || [],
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
    delete schema.objects.products.titleField; // REG-OBJ-005
    schema.objects.accounts.fields.city.apiName = ''; // REG-OBJ-006
    schema.objects.contacts.titleField = 'accountId'; // REG-OBJ-005 lookup title (nested links)
    schema.objects.orders.highlightFields = ['ghostHighlight']; // REG-OBJ-001
    schema.objects.orders.fields.ghostField = { type: 'text', labelKey: 'storybook.admin.name', apiName: 'GhostField' };
    const badOrder = structuredClone(base.records.orders[0]);
    badOrder.id = 'seed-order-link';
    badOrder.accountId = 'ACC-lakeside-surgical-center'; // contact/address now disagree -> REG-OBJ-007
    const badTotal = structuredClone(base.records.orders[0]);
    badTotal.id = 'seed-order-total';
    badTotal.grandTotalAmount = Number(badTotal.grandTotalAmount) + 1;
    const nullAccount = structuredClone(base.records.orders[0]);
    nullAccount.id = 'seed-order-null-account';
    nullAccount.accountId = null; // REG-OBJ-007
    const driftedContacts = base.records.contacts.map((c) =>
      c.name === 'Jordan Ellis' ? { ...c, email: 'drifted at example.com' } : c); // REG-OBJ-008
    const seeded = checkObjects({ ...base, schema,
      records: { ...base.records,
        contacts: driftedContacts,
        ghostCollection: [{ id: 'seed-orphan' }], // REG-OBJ-001 orphan collection
        orders: [...base.records.orders, badOrder, badTotal, nullAccount],
        orderItems: [...base.records.orderItems,
          { ...base.records.orderItems[0], id: 'seed-1', orderId: 'ORD-GHOST', productId: 'SKU-GHOST' }] },
      componentFiles: [...base.componentFiles, 'src/components/admin-explorer/OrderListView.jsx'],
      adminSources: { ...base.adminSources,
        'src/admin.jsx': '<Resource name="orders" edit={X} /> dataProvider.delete() <ReferenceField source="x" />' } });
    const codes = ['REG-OBJ-001', 'REG-OBJ-002', 'REG-OBJ-003', 'REG-OBJ-004', 'REG-OBJ-005', 'REG-OBJ-006', 'REG-OBJ-007', 'REG-OBJ-008'];
    const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
    console.log(ok ? `PASS seeded REG-OBJ findings=${seeded.length}`
      : `FAIL seeded ${seeded.join('; ')}`);
    process.exit(ok && !findings.length ? 0 : 1);
  }
  console.log(findings.length ? `FAIL\n${findings.join('\n')}`
    : `PASS REG-OBJ findings=0 objects=${Object.keys(base.schema.objects).length} ${Object.keys(base.schema.objects).map((n) => `${n}=${base.records[n]?.length ?? 0}`).join(' ')}`);
  process.exit(findings.length ? 1 : 0);
}
