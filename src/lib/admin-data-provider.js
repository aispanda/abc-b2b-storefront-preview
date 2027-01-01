// Read-only ra-core DataProvider over the single admin records register.
// Wraps ra-data-fakerest, but owns q search so schema.searchFields are
// honored (including lookup labels) instead of fakerest searching every
// field. Every write method throws READ_ONLY_MODE (REG-OBJ-004).
import fakeRestProvider from 'ra-data-fakerest';
import schema from '../../fixtures/registers/objects-schema.json' with { type: 'json' };
import { adminRecords } from './admin-records.js';

const base = fakeRestProvider(adminRecords, false);
const readOnly = () => { throw new Error('READ_ONLY_MODE'); };

const objectOf = (resource) => schema.objects[resource];
const idFieldOf = (obj) => obj.idField || 'id';
const idOf = (obj, record) => record?.[idFieldOf(obj)] ?? record?.id;

function lookupLabel(field, value) {
  if (value == null || !field.lookupTarget) return '';
  const target = objectOf(field.lookupTarget);
  if (!target) return '';
  const related = (adminRecords[field.lookupTarget] || []).find(
    (record) => String(idOf(target, record)) === String(value),
  );
  return related ? String(related[target.titleField] ?? idOf(target, related)) : '';
}

function matchesQuery(obj, record, query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  return (obj.searchFields || []).some((fieldName) => {
    const field = obj.fields[fieldName];
    if (!field) return false;
    const value = field.type === 'lookup'
      ? lookupLabel(field, record[fieldName])
      : record[fieldName];
    return value != null && String(value).toLowerCase().includes(needle);
  });
}

async function getList(resource, params) {
  const obj = objectOf(resource);
  const filter = params?.filter || {};
  const q = filter.q;
  if (!obj || q == null || q === '') return base.getList(resource, params);

  const { q: _ignored, ...restFilter } = filter;
  const all = await base.getList(resource, {
    ...params,
    filter: restFilter,
    pagination: { page: 1, perPage: 1_000_000 },
  });
  const matched = all.data.filter((record) => matchesQuery(obj, record, q));
  const page = params.pagination?.page ?? 1;
  const perPage = params.pagination?.perPage ?? 25;
  const start = (page - 1) * perPage;
  return {
    data: matched.slice(start, start + perPage),
    total: matched.length,
  };
}

export const adminDataProvider = {
  getList,
  getOne: base.getOne,
  getMany: base.getMany,
  getManyReference: base.getManyReference,
  create: readOnly,
  update: readOnly,
  updateMany: readOnly,
  delete: readOnly,
  deleteMany: readOnly,
};
