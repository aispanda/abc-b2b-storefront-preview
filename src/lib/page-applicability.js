export const ACTION_LWR_COMPONENTS = new Set(['Button', 'Checkout Button', 'Request Quote', 'Reorder Button']);

export const DEFERRED_POINT_IDS = new Set(['DP-129']);

export function isActionComponent(component) {
  if (ACTION_LWR_COMPONENTS.has(component.lwrComponent)) return true;
  return component.lwrComponent === 'Cart Items' && component.name === 'Remove cart line';
}
