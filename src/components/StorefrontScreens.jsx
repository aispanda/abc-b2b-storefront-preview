import React from 'react';
import fixtures from '../../fixtures/storefront-screens.fixtures.json';

const ACTION_PATTERN = /(button|action|submit|remove|checkout|reorder|request quote|sign in|register|reset|save|apply|continue|update|delete)/i;

function isAction(component) {
  return ACTION_PATTERN.test(component.name) || ACTION_PATTERN.test(component.lwrSetting);
}

function visibleDataPoints(screen, componentId, stateId) {
  return Object.values(screen.dataPoints).filter(
    (point) => point.componentIds.includes(componentId) && point.shownInStateIds.includes(stateId),
  );
}

function FieldValue({ point }) {
  if (point.kind === 'image') {
    return (
      <span className="media-placeholder media-placeholder--ready screen-media" role="img" aria-label={point.value}>
        <span>{point.value}</span>
      </span>
    );
  }
  if (point.kind === 'placeholder') {
    return <span className="screen-control">{point.value}</span>;
  }
  if (point.kind === 'currency' || point.kind === 'number') {
    return <strong className="screen-value">{point.value}</strong>;
  }
  return <span className="screen-value">{point.value}</span>;
}

function ScreenNode({ screen, componentId, stateId, root = false }) {
  const component = screen.components[componentId];
  const state = screen.states.find((item) => item.stateId === stateId);
  if (!component || !state) throw new Error(`Unknown screen fixture ${screen.id}/${componentId}/${stateId}`);
  const visible = visibleDataPoints(screen, componentId, stateId);
  const messages = visible.filter((point) => point.kind === 'message');
  const fields = visible.filter((point) => point.kind !== 'message');
  const action = isAction(component);
  const disabled = state.disabledComponentIds.includes(component.id);
  const alertState = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'].includes(stateId);

  return (
    <section
      className={`screen-component${root ? ' screen-component--root' : ''}`}
      data-screen={screen.id}
      data-component={component.id}
      data-state={stateId}
      data-leaf={component.leaf ? 'true' : 'false'}
      aria-label={component.name}
      aria-busy={stateId === 'loading' ? 'true' : undefined}
    >
      <div className="screen-component-head">
        <span className="screen-component-kind">{component.lwrComponent}</span>
        <h2 className="screen-component-name">{component.name}</h2>
      </div>
      {messages.map((point) => (
        <p
          key={point.id}
          data-dp={point.id}
          data-owner={component.id}
          className={`state-notice state-notice--${state.noticeTone}`}
          role={alertState ? 'alert' : 'status'}
        >
          {point.value}
        </p>
      ))}
      {fields.length > 0 && (
        <dl className="screen-fields">
          {fields.map((point) => (
            <div key={point.id} data-dp={point.id} data-owner={component.id} className={`screen-field screen-field--${point.kind}`}>
              <dt>{point.name}</dt>
              <dd><FieldValue point={point} /></dd>
            </div>
          ))}
        </dl>
      )}
      {action && (
        <button type="button" className="btn btn-primary screen-action" disabled={disabled}>
          {component.name}
        </button>
      )}
      {component.childIds.length > 0 && (
        <div className="screen-children">
          {component.childIds.map((childId) => (
            <ScreenNode
              key={childId}
              screen={screen}
              componentId={childId}
              stateId={stateId}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function ScreenComponent({ screenId, componentId, stateId }) {
  const screen = fixtures.screens[screenId];
  if (!screen) throw new Error(`Unknown screen fixture ${screenId}`);
  if (!screen.components[componentId]) throw new Error(`Unknown component fixture ${screenId}/${componentId}`);
  if (!screen.states.some((state) => state.stateId === stateId)) throw new Error(`Unknown state fixture ${screenId}/${stateId}`);
  return (
    <div className="screen-preview">
      <ScreenNode screen={screen} componentId={componentId} stateId={stateId} root />
    </div>
  );
}

export default ScreenComponent;
