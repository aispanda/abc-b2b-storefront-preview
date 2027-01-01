import React from 'react';
import { LinkBase, useCreatePath, useListContext, useRecordContext } from 'ra-core';
import {
  BadgeField, DataTable, DateField, List, RecordField, ReferenceField,
  ReferenceManyField, SearchInput, Show, TextField, ToggleFilterButton,
} from '@/components/admin';
import schema from '../../../fixtures/registers/objects-schema.json';
import { adminRecords } from '../../lib/admin-records.js';
import { copy } from '../../lib/ui-copy.js';
import { formatMoney } from '../../lib/format.js';
import { Icon } from '../Icon.jsx';

// ONE generic engine driven by fixtures/registers/objects-schema.json.
// Adding an object = schema + generic records register, zero new JSX
// (REG-OBJ-003). Record title cells are real links so every table is
// keyboard-openable (REG-OBJ-005).
const objectOf = (name) => schema.objects[name];
const idFieldOf = (obj) => obj.idField || 'id';

function RecordLink({ objectName, record, children }) {
  const obj = objectOf(objectName);
  const createPath = useCreatePath();
  const id = record?.[idFieldOf(obj)] ?? record?.id;
  const to = createPath({ resource: objectName, type: 'show', id });
  return (
    <LinkBase to={to} onClick={(event) => event.stopPropagation()}>
      {children}
    </LinkBase>
  );
}

function FieldCell({ objectName, fieldName, link = false }) {
  const field = objectOf(objectName).fields[fieldName];
  const record = useRecordContext();
  if (field.type === 'lookup')
    return (
      <span data-api-name={field.apiName}>
        <ReferenceField source={fieldName} reference={field.lookupTarget} link="show" empty="—" />
      </span>
    );
  const value = field.type === 'badge' ? <BadgeField source={fieldName} />
    : field.type === 'date' ? <DateField source={fieldName} />
      : field.type === 'currency' ? <CurrencyCell fieldName={fieldName} />
        : <TextField source={fieldName} emptyText="—" />;
  return (
    <span data-api-name={field.apiName}>
      {link ? <RecordLink objectName={objectName} record={record}>{value}</RecordLink> : value}
    </span>
  );
}

function CurrencyCell({ fieldName }) {
  const record = useRecordContext();
  return <span>{formatMoney(record?.[fieldName])}</span>;
}

function Column({ objectName, fieldName }) {
  const obj = objectOf(objectName);
  const field = obj.fields[fieldName];
  return (
    <DataTable.Col source={fieldName} label={copy(field.labelKey)}>
      {/* data-label lets the <=640px stacked-card layout (admin-theme.css,
          REG-MOB-001) name every value once the header row is hidden, so
          no column is clipped or loses its meaning on a phone. */}
      <span className="schema-cell" data-label={copy(field.labelKey)}>
        <FieldCell objectName={objectName} fieldName={fieldName}
          link={fieldName === obj.titleField} />
      </span>
    </DataTable.Col>
  );
}

function columnsFor(objectName, configuredColumns) {
  const obj = objectOf(objectName);
  const columns = configuredColumns || obj.listColumns;
  return columns.includes(obj.titleField) ? columns : [obj.titleField, ...columns];
}

function FilterPills({ objectName }) {
  const obj = objectOf(objectName);
  const values = obj.filterFields.flatMap((fieldName) =>
    [...new Set(adminRecords[objectName].map((r) => r[fieldName]).filter(Boolean))]
      .sort().map((value) => ({ fieldName, value })));
  if (!values.length) return null;
  return (
    <div className="flex flex-row flex-wrap gap-2 my-2">
      {values.map(({ fieldName, value }) => (
        <ToggleFilterButton key={`${fieldName}-${value}`} label={String(value)}
          value={{ [fieldName]: value }} className="w-auto" />
      ))}
    </div>
  );
}

function RecordCount() {
  const { total } = useListContext();
  return <p className="text-sm text-muted-foreground">{copy('storybook.admin.recordsCount', { count: total ?? 0 })}</p>;
}

export function SchemaListView({ objectName }) {
  const obj = objectOf(objectName);
  const fields = (obj.searchFields || []).slice(0, 2)
    .map((fieldName) => copy(obj.fields[fieldName].labelKey));
  const searchPlaceholder = obj.searchPlaceholderKey
    ? copy(obj.searchPlaceholderKey)
    : copy('storybook.admin.searchPlaceholder', { fields: fields.join(', ') });
  return (
    <List resource={objectName} title={copy(obj.pluralLabelKey)}
      filters={[<SearchInput key="q" source="q" alwaysOn className="schema-search" placeholder={searchPlaceholder} />]}
      actions={<span className="text-sm text-muted-foreground">{copy('storybook.admin.viewOnly')}</span>}>
      <FilterPills objectName={objectName} />
      <RecordCount />
      <DataTable rowClick="show" bulkActionButtons={false} className="schema-datatable">
        {columnsFor(objectName).map((fieldName) => (
          <Column key={fieldName} objectName={objectName} fieldName={fieldName} />
        ))}
      </DataTable>
    </List>
  );
}

function HighlightsPanel({ objectName }) {
  const obj = objectOf(objectName);
  const record = useRecordContext();
  if (!record) return null;
  return (
    <div data-part="PageHeader" className="flex flex-row flex-wrap items-center gap-4 rounded-lg border bg-card p-4 my-2">
      <span data-part="PageHeader.icon"><Icon name={obj.iconName} size={32} /></span>
      <div>
        <p className="text-sm text-muted-foreground">{copy(obj.labelKey)}</p>
        <p data-part="PageHeader.title" className="text-xl font-bold">{String(record[obj.titleField] ?? record.id)}</p>
      </div>
      {(obj.highlightFields?.length ? obj.highlightFields : obj.listColumns.slice(1, 4)).map((fieldName) => (
        <div key={fieldName}>
          <p data-part="PageHeader.label" className="text-sm text-muted-foreground">{copy(obj.fields[fieldName].labelKey)}</p>
          <FieldCell objectName={objectName} fieldName={fieldName} />
        </div>
      ))}
    </div>
  );
}

function Section({ objectName, section }) {
  return (
    <details data-part="SchemaRecordDetail.card" open={section.defaultOpen} className="rounded-lg border bg-card p-4 my-2">
      <summary className="cursor-pointer font-semibold">{copy(section.titleKey)}</summary>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        {section.fields.map((fieldName) => (
          <RecordField key={fieldName} source={fieldName}
            label={copy(objectOf(objectName).fields[fieldName].labelKey)}>
            <FieldCell objectName={objectName} fieldName={fieldName} />
          </RecordField>
        ))}
      </div>
    </details>
  );
}

function RelatedList({ objectName, related }) {
  return (
    <div className="rounded-lg border bg-card p-4 my-2">
      <h3 className="font-semibold mb-2">{copy(related.titleKey)}</h3>
      <ReferenceManyField reference={related.childResource} target={related.foreignKey}
        label={copy(related.titleKey)} pagination={false}>
        <DataTable rowClick="show" bulkActionButtons={false} className="schema-datatable">
          {columnsFor(related.childResource, related.columns).map((fieldName) => (
            <Column key={fieldName} objectName={related.childResource} fieldName={fieldName} />
          ))}
        </DataTable>
      </ReferenceManyField>
    </div>
  );
}

export function SchemaRecordDetail({ objectName }) {
  const obj = objectOf(objectName);
  return (
    <Show resource={objectName}
      actions={<span className="text-sm text-muted-foreground">{copy('storybook.admin.viewOnly')}</span>}>
      <div className="flex flex-col gap-2">
        <HighlightsPanel objectName={objectName} />
        {obj.sections.map((section) => (
          <Section key={section.titleKey} objectName={objectName} section={section} />
        ))}
        {obj.relatedLists.map((related) => (
          <RelatedList key={`${related.childResource}-${related.foreignKey}`} objectName={objectName} related={related} />
        ))}
      </div>
    </Show>
  );
}
