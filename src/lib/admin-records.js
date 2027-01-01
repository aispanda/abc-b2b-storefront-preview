// Generic loader for the single admin records register.
// Schema-only expansion: add an object to objects-schema.json and its
// records to admin-records.json; no object-specific JS/JSX is needed.
// Records are derived from the existing storefront/order/CRM fixtures
// (see fixtures/registers/admin-records.json provenance in the handover).
import schema from '../../fixtures/registers/objects-schema.json' with { type: 'json' };
import recordRegister from '../../fixtures/registers/admin-records.json' with { type: 'json' };
import { copy } from './ui-copy.js';

// Registered badge tokens used by derived record values (also keeps the
// ui-copy register usage check aware of the admin-only keys).
export const adminRecordLabels = {
  yes: copy('storybook.admin.yes'),
  no: copy('storybook.admin.no'),
  buyer: copy('storybook.admin.buyer'),
  guest: copy('storybook.admin.guest'),
};

function normalizeRecord(objectSchema, record) {
  const idField = objectSchema.idField || 'id';
  const id = record?.[idField] ?? record?.id;
  return { ...record, id: id == null ? id : String(id) };
}

export const adminRecords = Object.fromEntries(
  Object.entries(schema.objects).map(([name, objectSchema]) => [
    name,
    (recordRegister[name] || []).map((record) => normalizeRecord(objectSchema, record)),
  ]),
);
