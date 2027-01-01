// Read-only ra-core DataProvider: wraps ra-data-fakerest over the
// existing JSON fixtures (Duet review: reuse, don't hand-roll).
// Swap fakerest for Supabase/Salesforce later; screens unchanged.
// Every write method throws READ_ONLY_MODE (REG-OBJ-004).
import fakeRestProvider from 'ra-data-fakerest';
import { adminRecords } from './admin-records.js';

const base = fakeRestProvider(adminRecords, false);
const readOnly = () => { throw new Error('READ_ONLY_MODE'); };

export const adminDataProvider = {
  getList: base.getList,
  getOne: base.getOne,
  getMany: base.getMany,
  getManyReference: base.getManyReference,
  create: readOnly,
  update: readOnly,
  updateMany: readOnly,
  delete: readOnly,
  deleteMany: readOnly,
};
