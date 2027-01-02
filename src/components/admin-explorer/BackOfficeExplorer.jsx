import React from 'react';
import { Resource } from 'ra-core';
import { Admin } from '@/components/admin';
import schema from '../../../fixtures/registers/objects-schema.json';
import { adminDataProvider } from '../../lib/admin-data-provider.js';
import { copy } from '../../lib/ui-copy.js';
import { IconSprite } from '../Icon.jsx';
import { SchemaListView, SchemaRecordDetail } from './SchemaViews.jsx';

// View-only: every Resource defines list + show only (REG-OBJ-004).
export function BackOfficeExplorer({ crmPage = false }) {
  return (
    <>
      <IconSprite />
      <Admin dataProvider={adminDataProvider} title={copy('storybook.admin.title')}
        disableTelemetry requireAuth={false}>
        {Object.keys(schema.objects).map((objectName) => (
          <Resource key={objectName} name={objectName}
            options={{ label: copy(schema.objects[objectName].pluralLabelKey) }}
            recordRepresentation={(record) =>
              String(record[schema.objects[objectName].titleField]
                ?? record[schema.objects[objectName].idField || 'id'])}
            list={() => <SchemaListView objectName={objectName} nativeFrame={crmPage} />}
            show={() => <SchemaRecordDetail objectName={objectName} nativeRecord={crmPage} />} />
        ))}
      </Admin>
    </>
  );
}
