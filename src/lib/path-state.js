// Pure Path state mapping: steps and current value come from the data
// register, never from a component-local list. A later interactive mode
// can reuse this unchanged when a step is clicked.
export function pathStepState(index, currentIndex) {
  if (currentIndex < 0) return 'incomplete';
  if (index < currentIndex) return 'complete';
  if (index === currentIndex) return 'current';
  return 'incomplete';
}

export function pathStates(path, value) {
  const steps = Array.isArray(path?.steps) ? path.steps : [];
  const currentIndex = steps.findIndex((step) => step.value === value);
  return steps.map((step, index) => ({
    step,
    state: pathStepState(index, currentIndex),
  }));
}
