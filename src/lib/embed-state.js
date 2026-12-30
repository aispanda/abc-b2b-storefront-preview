import { QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES } from './quantity.js';

const normalize = (value) => String(value ?? '')
  .trim()
  .toLowerCase()
  .replace(/^#\/?/, '')
  .replace(/[^a-z0-9]+/g, '');

const matches = (candidate) => {
  if (!candidate) return null;
  for (const stateId of QUANTITY_STATE_ORDER) {
    if (candidate === normalize(stateId) || candidate === normalize(QUANTITY_STORY_NAMES[stateId])) return stateId;
  }
  return null;
};

export function resolveEmbedState(search = '', hash = '') {
  const queryValue = new URLSearchParams(String(search).replace(/^\?/, '')).get('state');
  const hashValue = String(hash).replace(/^#\/?/, '');
  let decodedQuery = '';
  let decodedHash = '';
  try {
    decodedQuery = decodeURIComponent(queryValue ?? '');
  } catch {
    decodedQuery = queryValue ?? '';
  }
  try {
    decodedHash = decodeURIComponent(hashValue);
  } catch {
    decodedHash = hashValue;
  }
  return matches(normalize(decodedQuery)) || matches(normalize(decodedHash)) || 'available';
}
