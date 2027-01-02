import React from 'react';
import { copy } from '../../lib/ui-copy.js';
import { pathStates } from '../../lib/path-state.js';
import { Icon } from '../Icon.jsx';

// Data-driven Path chevron bar. Steps and current value come from the
// paths register and the record field; the component keeps optional
// step selection so a later interactive mode can enable it without a
// rebuild. Display-only when onStepSelect is not supplied.
export function StatusPathBar({ path, value, onStepSelect = null }) {
  if (!path || !Array.isArray(path.steps) || !path.steps.length) return null;
  const states = pathStates(path, value);
  const lastIndex = path.steps.length - 1;
  const partByState = {
    complete: 'PathBar.complete',
    current: 'PathBar.current',
    incomplete: 'PathBar.incomplete',
  };
  return (
    <div data-part="PathBar" className="schema-path">
      <ol className="schema-path__list" aria-label={copy('storybook.admin.pathOptions')}>
        {states.map(({ step, state }, index) => {
          const label = copy(step.labelKey);
          return (
            <li key={step.value} data-part={partByState[state]}
              className={`schema-path__item schema-path__item--${state}${index === 0 ? ' schema-path__item--first' : ''}${index === lastIndex ? ' schema-path__item--last' : ''}`}>
              <button type="button" className="schema-path__link"
                title={label} aria-current={state === 'current' ? 'step' : undefined}
                disabled={!onStepSelect}
                onClick={onStepSelect ? () => onStepSelect(step) : undefined}>
                <span className="schema-path__stage" aria-hidden="true">
                  {state === 'complete' ? <Icon name="check" size={14} /> : null}
                </span>
                <span className="schema-path__label">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
