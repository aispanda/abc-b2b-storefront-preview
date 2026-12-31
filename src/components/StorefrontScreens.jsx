import React from 'react';
import fixtures from '../../fixtures/storefront-screens.fixtures.json';
import { DEFERRED_POINT_IDS, isActionComponent } from '../lib/page-applicability.js';

function visibleDataPoints(screen, componentId, stateId) {
  return Object.values(screen.dataPoints).filter(
    (point) => point.componentIds.includes(componentId)
      && point.shownInStateIds.includes(stateId)
      && !DEFERRED_POINT_IDS.has(point.id),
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

function ScreenNode({
  screen,
  componentId,
  stateId,
  root = false,
  pageMode = false,
  componentOrder = null,
  visibleComponentIds = null,
  actionHandlers = null,
  componentHandlers = null,
  valueOverrides = null,
  labelOverrides = null,
}) {
  const component = screen.components[componentId];
  const state = screen.states.find((item) => item.stateId === stateId);
  if (!component || !state) throw new Error(`Unknown screen fixture ${screen.id}/${componentId}/${stateId}`);
  if (pageMode && visibleComponentIds && !visibleComponentIds.has(componentId)) return null;
  const visible = visibleDataPoints(screen, componentId, stateId);
  const messages = visible.filter((point) => point.kind === 'message' && (!pageMode || point.value !== state.message));
  const fields = visible.filter((point) => point.kind !== 'message');
  const action = isActionComponent(component);
  const disabled = state.disabledComponentIds.includes(component.id);
  const alertState = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'].includes(stateId);
  const isGap = component.disposition === 'gap';
  const candidateHandler = action && !isGap ? actionHandlers?.[component.id] : null;
  const actionHandler = typeof candidateHandler?.onClick === 'function' ? candidateHandler : null;
  const candidateComponentHandler = componentHandlers?.[component.id];
  const componentHandler = typeof candidateComponentHandler?.onClick === 'function' ? candidateComponentHandler : null;
  const orderIndex = componentOrder ? new Map(componentOrder.map((id, index) => [id, index])) : null;
  const orderedChildIds = pageMode && orderIndex
    ? [...component.childIds].sort((a, b) => (orderIndex.get(a) ?? 999) - (orderIndex.get(b) ?? 999))
    : component.childIds;
  const renderedChildIds = pageMode && visibleComponentIds
    ? orderedChildIds.filter((childId) => visibleComponentIds.has(childId))
    : orderedChildIds;

  return (
    <section
      className={`screen-component${root ? ' screen-component--root' : ''}${isGap ? ' screen-component--gap' : ''}${disabled ? ' screen-component--disabled' : ''}`}
      data-screen={screen.id}
      data-component={component.id}
      data-state={stateId}
      data-leaf={component.leaf ? 'true' : 'false'}
      data-disposition={component.disposition}
      data-disabled={disabled ? 'true' : 'false'}
      aria-label={component.name}
      aria-busy={stateId === 'loading' ? 'true' : undefined}
    >
      <div className="screen-component-head">
        {!pageMode ? <span className="screen-component-kind">{component.lwrComponent}</span> : null}
        <h2 className="screen-component-name">{component.name}</h2>
        {isGap ? <span className="screen-gap-badge">GAP placeholder</span> : null}
        {disabled && !action ? <span className="screen-disabled-badge">Disabled in this state</span> : null}
      </div>
      {isGap && component.notes ? <p className="screen-gap-note">{component.notes}</p> : null}
      {messages.map((point) => (
        <p
          key={point.id}
          data-dp={point.id}
          data-owner={component.id}
          className={`state-notice state-notice--${point.value === state.message ? state.noticeTone : 'neutral'}`}
          role={alertState ? 'alert' : 'status'}
        >
          {point.value}
        </p>
      ))}
      {fields.length > 0 && (
        <dl className="screen-fields">
          {fields.map((point) => (
            <div key={point.id} data-dp={point.id} data-owner={component.id} className={`screen-field screen-field--${point.kind}`}>
              <dt>{labelOverrides?.[point.id] ?? point.name}</dt>
              <dd><FieldValue point={{ ...point, value: valueOverrides?.[point.id] ?? point.value }} /></dd>
            </div>
          ))}
        </dl>
      )}
      {action && (actionHandler ? (
        <button
          type="button"
          className="btn btn-primary screen-action"
          disabled={disabled}
          onClick={actionHandler.onClick}
        >
          {component.name}
        </button>
      ) : isGap ? (
        <div
          className="screen-action-placeholder"
          data-action-placeholder="true"
          data-fixture-disabled={disabled ? 'true' : 'false'}
        >
          <span className="screen-action-label">{component.name}</span>
          <span className="screen-action-note">
            GAP placeholder — static example; no action connected; fixture state: {disabled ? 'disabled' : 'enabled'}.
          </span>
        </div>
      ) : (
        <div
          className="screen-action-example"
          data-action-example="true"
          data-fixture-disabled={disabled ? 'true' : 'false'}
        >
          <span className="screen-action-label">{component.name}</span>
          <span className="screen-action-note">
            Preview example — static only; no action connected; fixture state: {disabled ? 'disabled' : 'enabled'}.
          </span>
        </div>
      ))}
      {componentHandler ? (
        <button
          type="button"
          className="btn btn-primary screen-action"
          data-component-handler="true"
          onClick={componentHandler.onClick}
        >
          {componentHandler.label || component.name}
        </button>
      ) : null}
      {renderedChildIds.length > 0 && (
        <div className="screen-children">
          {renderedChildIds.map((childId) => (
            <ScreenNode
              key={childId}
              screen={screen}
              componentId={childId}
              stateId={stateId}
              pageMode={pageMode}
              componentOrder={componentOrder}
              visibleComponentIds={visibleComponentIds}
              actionHandlers={actionHandlers}
              componentHandlers={componentHandlers}
              valueOverrides={valueOverrides}
              labelOverrides={labelOverrides}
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

export function ScreenPageBody({
  screenId,
  stateId,
  topLevelComponentIds = null,
  componentOrder = null,
  visibleComponentIds = null,
  actionHandlers = null,
  componentHandlers = null,
  valueOverrides = null,
  labelOverrides = null,
}) {
  const screen = fixtures.screens[screenId];
  if (!screen) throw new Error(`Unknown screen fixture ${screenId}`);
  if (!screen.states.some((state) => state.stateId === stateId)) throw new Error(`Unknown state fixture ${screenId}/${stateId}`);
  const visibleSet = visibleComponentIds ? new Set(visibleComponentIds) : null;
  const orderedIds = (topLevelComponentIds
    || Object.values(screen.components)
      .filter((component) => component.parentIds.includes(screenId))
      .map((component) => component.id)
      .sort())
    .filter((componentId) => !visibleSet || visibleSet.has(componentId));
  return (
    <div className="screen-page-body" data-page-body>
      {orderedIds.map((componentId) => (
        <ScreenNode
          key={componentId}
          screen={screen}
          componentId={componentId}
          stateId={stateId}
          root
          pageMode
          componentOrder={componentOrder}
          visibleComponentIds={visibleSet}
          actionHandlers={actionHandlers}
          componentHandlers={componentHandlers}
          valueOverrides={valueOverrides}
          labelOverrides={labelOverrides}
        />
      ))}
    </div>
  );
}

export default ScreenComponent;
