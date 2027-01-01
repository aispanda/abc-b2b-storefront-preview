import React from 'react';
import { useListContext, useRecordContext } from 'ra-core';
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
// Adding an object = schema JSON only, zero new JSX (REG-OBJ-003).
const objectOf = (name) => schema.objects[name];

function FieldCell({ objectName, fieldName }) {
  const field = objectOf(objectName).fields[fieldName];
  if (field.type === 'lookup')
    return <ReferenceField source={fieldName} reference={field.lookupTarget} link="show" />;
  if (field.type === 'badge') return <BadgeField source={fieldName} />;
  if (field.type === 'date') return <DateField source={fieldName} />;
  if (field.type === 'currency') return <CurrencyCell fieldName={fieldName} />;
  return <TextField source={fieldName} emptyText="—" />;
}

function CurrencyCell({ fieldName }) {
  const record = useRecordContext();
  return <span>{formatMoney(record?.[fieldName])}</span>;
}

function Column({ objectName, fieldName }) {
  const field = objectOf(objectName).fields[fieldName];
  return (
    <DataTable.Col source={fieldName} label={copy(field.labelKey)}>
      <FieldCell objectName={objectName} fieldName={fieldName} />
    </DataTable.Col>
  );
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
  return (
    <List resource={objectName} title={copy(obj.pluralLabelKey)}
      filters={[<SearchInput key="q" source="q" alwaysOn />]}
      actions={<span className="text-sm text-muted-foreground">{copy('storybook.admin.viewOnly')}</span>}>
      <FilterPills objectName={objectName} />
      <RecordCount />
      <DataTable rowClick="show" bulkActionButtons={false}>
        {obj.listColumns.map((fieldName) => (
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
    <div className="flex flex-row flex-wrap items-center gap-4 rounded-lg border bg-card p-4 my-2">
      <Icon name={obj.iconName} size={32} />
      <div>
        <p className="text-sm text-muted-foreground">{copy(obj.labelKey)}</p>
        <p className="text-xl font-bold">{String(record[obj.titleField] ?? record.id)}</p>
      </div>
      {obj.listColumns.slice(1, 4).map((fieldName) => (
        <div key={fieldName}>
          <p className="text-sm text-muted-foreground">{copy(obj.fields[fieldName].labelKey)}</p>
          <FieldCell objectName={objectName} fieldName={fieldName} />
        </div>
      ))}
    </div>
  );
}

function Section({ objectName, section }) {
  return (
    <details open={section.defaultOpen} className="rounded-lg border bg-card p-4 my-2">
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
        <DataTable rowClick="show" bulkActionButtons={false}>
          {related.columns.map((fieldName) => (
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
          <RelatedList key={related.titleKey} objectName={objectName} related={related} />
        ))}
      </div>
    </Show>
  );
}
