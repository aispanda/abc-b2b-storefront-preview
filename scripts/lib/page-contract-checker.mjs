const EMPTY_CART_HIDDEN = [
  'CMP-115', 'CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-120', 'CMP-121', 'CMP-122', 'CMP-123',
];
const POPULATED_CART_VISIBLE = [
  'CMP-115', 'CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-120', 'CMP-121', 'CMP-122', 'CMP-123',
];
const REQUIRED_FEEDBACK = [
  { scenario: 'available', quantity: 2, resolved: 'available', message: 'Product is available', addToCartDisabled: false, requestQuoteDisabled: false, role: 'status', ariaInvalid: false, describedByIncludesMessage: false },
  { scenario: 'available', quantity: 7, resolved: 'invalid-quantity', message: 'Enter a quantity that matches the purchase rule', addToCartDisabled: true, requestQuoteDisabled: false, role: 'alert', ariaInvalid: true, describedByIncludesMessage: true },
  { scenario: 'available', quantity: 10, resolved: 'available', message: 'Product is available', addToCartDisabled: false, requestQuoteDisabled: false, role: 'status', ariaInvalid: false, describedByIncludesMessage: false },
  { scenario: 'invalid-quantity', quantity: 5, resolved: 'invalid-quantity', message: 'Enter a quantity that matches the purchase rule', addToCartDisabled: true, requestQuoteDisabled: false, role: 'alert', ariaInvalid: true, describedByIncludesMessage: true },
  { scenario: 'invalid-quantity', quantity: 10, resolved: 'available', message: 'Product is available', addToCartDisabled: false, requestQuoteDisabled: false, role: 'status', ariaInvalid: false, describedByIncludesMessage: false },
];
const PDP_STATES = ['loading', 'available', 'out-of-stock', 'invalid-quantity', 'error', 'unavailable', 'price-missing'];

export function checkPageContract(contract) {
  const errors = [];
  const err = (code, detail) => errors.push(`ERROR ${code}: ${detail}`);

  if (contract?.pageCount !== 30) err('contract_page_count', `pageCount=${contract?.pageCount ?? 'missing'}`);
  if (contract?.pageStateCount !== 136) err('contract_page_state_count', `pageStateCount=${contract?.pageStateCount ?? 'missing'}`);
  if (contract?.componentStateStoryCount !== 530) err('contract_component_story_count', `componentStateStoryCount=${contract?.componentStateStoryCount ?? 'missing'}`);
  if (contract?.totalStoryCount !== 666) err('contract_total_story_count', `totalStoryCount=${contract?.totalStoryCount ?? 'missing'}`);
  if (contract?.gapCount !== 73) err('contract_gap_count', `gapCount=${contract?.gapCount ?? 'missing'}`);

  const pages = Array.isArray(contract?.pages) ? contract.pages : [];
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const cart = pageById.get('SCR-001');
  if (!cart?.visibleComponentIdsByState) err('contract_empty_cart_visible', 'SCR-001 visibility data missing');
  else {
    const empty = cart.visibleComponentIdsByState.empty || [];
    for (const id of EMPTY_CART_HIDDEN) {
      if (empty.includes(id)) err('contract_empty_cart_visible', `${id} visible in empty cart`);
    }
    if (!empty.includes('CMP-126')) err('contract_empty_cart_visible', 'CMP-126 missing in empty cart');
    const populated = cart.visibleComponentIdsByState.populated || [];
    for (const id of POPULATED_CART_VISIBLE) {
      if (!populated.includes(id)) err('contract_populated_cart_missing', `${id} missing in populated cart`);
    }
  }
  const visiblePoints = cart?.visibleDataPointIdsByState?.populated;
  if (!Array.isArray(visiblePoints) || visiblePoints.includes('DP-129')) err('contract_dp129_not_deferred', 'DP-129 must be hidden from populated cart');
  if (!Array.isArray(cart?.deferredNotes) || !cart.deferredNotes.includes('DP-129')) err('contract_dp129_note_missing', 'DP-129 deferral note missing');

  let gapSum = 0;
  for (const page of pages) {
    const gapIds = Array.isArray(page.gapComponentIds) ? page.gapComponentIds : [];
    gapSum += gapIds.length;
    if (gapIds.length > 0 && page.gapPresentation !== 'visible-badge-and-note') {
      err('contract_gap_not_labeled', `${page.id} gapPresentation=${page.gapPresentation ?? 'missing'}`);
    }
    if (page.layout === 'standard' && page.actionPresentation !== 'static-annotated') {
      err('contract_dead_action_button', `${page.id} actionPresentation=${page.actionPresentation ?? 'missing'}`);
    }
    const requiredMeta = ['route', 'trigger', 'nextAction', 'componentIds'];
    const meta = Array.isArray(page.reviewMetadata) ? page.reviewMetadata : [];
    if (page.technicalDisclosure !== 'compact-details' || !requiredMeta.every((item) => meta.includes(item))) {
      err('contract_review_metadata_missing', `${page.id} disclosure=${page.technicalDisclosure ?? 'missing'} meta=${meta.join('|')}`);
    }
  }
  if (gapSum !== contract?.gapCount) err('contract_gap_count', `page gap sum ${gapSum} != ${contract?.gapCount}`);

  const placeholder = pageById.get('SCR-020');
  const hasPlaceholder = Array.isArray(placeholder?.states) && placeholder.states.some((state) => state.stateId === 'placeholder');
  if (!hasPlaceholder || placeholder?.placeholderTreatment !== 'distinct-badge') {
    err('contract_placeholder_not_distinct', `SCR-020 placeholderTreatment=${placeholder?.placeholderTreatment ?? 'missing'}`);
  }

  const feedback = Array.isArray(contract?.pdpFeedback) ? contract.pdpFeedback : [];
  for (const expected of REQUIRED_FEEDBACK) {
    const found = feedback.find((item) => item.scenario === expected.scenario && item.quantity === expected.quantity);
    if (!found) {
      err('contract_pdp_feedback', `missing feedback ${expected.scenario}/${expected.quantity}`);
      continue;
    }
    for (const key of ['resolved', 'message', 'addToCartDisabled', 'requestQuoteDisabled', 'role', 'ariaInvalid', 'describedByIncludesMessage']) {
      if (found[key] !== expected[key]) {
        err('contract_pdp_feedback', `${expected.scenario}/${expected.quantity} ${key}=${found[key]} expected ${expected[key]}`);
      }
    }
  }
  const restrictions = Array.isArray(contract?.pdpRestrictions) ? contract.pdpRestrictions : [];
  const restrictionIds = restrictions.map((item) => item.stateId).sort();
  if (JSON.stringify(restrictionIds) !== JSON.stringify([...PDP_STATES].sort())) {
    err('contract_pdp_restrictions', `pdpRestrictions=${restrictionIds.join('|')}`);
  }
  for (const item of restrictions) {
    const expectedBuyActions = item.stateId !== 'unavailable';
    if (item.hasBuyActions !== expectedBuyActions) {
      err('contract_pdp_restrictions', `${item.stateId} hasBuyActions=${item.hasBuyActions} expected ${expectedBuyActions}`);
    }
  }
  return errors;
}

export { REQUIRED_FEEDBACK, PDP_STATES, EMPTY_CART_HIDDEN, POPULATED_CART_VISIBLE };
