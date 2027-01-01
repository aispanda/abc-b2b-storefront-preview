# CRM Replication Contracts (W0-00, frozen 2027-01-01)

Locks: brand `#0176d3` hover `#0168bd`, never `#066AFE`; view-only; evidence private demo-org only; CSV flat + JSON nested, YAML generated only; nothing hard-coded.

## 1 Evidence JSON schema
Required: evidenceId `EVD-###`, pageId `ORG-001..008`, object, viewport `1280x800|390x844`, density `comfy|compact`, capturedAt ISO8601, sourceUrlType `org-reference|storybook|mock-site`, screenshot{path,sha256,widthPx,heightPx,bytes}, semanticTree[], nodes[{tag,cls,rect[x,y,w,h],style{bg,color,font,radius,border,pad,gap,shadow}}], tokensObserved{}, topClasses[[cls,count]], metadataRefs[], gapStatus `captured|partial|blocked`, storyId. Optional: gaps[], estimates[] labelled estimate. Canonical JSON sorted keys 2-space trailing newline. Computed styles only DevTools extractor/SLDS doc source-tagged; cloud semantic-only => tokensObserved {} + gap named.

## 2 Screenshots register
Header exact: `shotId,screenId,stateId,viewport,density,sourceType,sourceUrl,filePath,sha256,widthPx,heightPx,bytes,domDumpPath,capturedAt,notes`
Enums sourceType org-reference|storybook|mock-site; viewport 1280x800|390x844; density comfy|compact; screenId screens csv or ORG-001..008; shotId SHOT-### unique; budget <=358400 bytes; hash/dims verified; no orphans.

## 3 Evidence register
Header: `evidenceId,pageId,object,viewport,density,sourceType,filePath,sha256,screenshotId,storyId,gapStatus,capturedAt,notes`

## 4 Register additions
Objects: iconColor, listViews[{id,nameKey,filter,sort,columns,pinned}], highlightFields[] all objects, tabs[{id,labelKey,countSource}], statusPath{field,steps[{value,labelKey,keyFields[],guidanceKey}]}, actions[{id,labelKey,placement,confirmKey,mutation:false}], relatedLists+{sort,limit,viewAll,actions,emptyLabelKey}, recordTypes[], compactLayout[], searchLayout[].
Fields: types text,number,percent,currency,boolean,picklist,multipicklist,date,datetime,email,phone,url,address,textarea,richtext,formula,rollup,lookup,badge; attrs required,readonly,unique,externalId,default,helpKey,length,precision,scale,picklistValues[{value,labelKey,colorToken}],relationship{type,target,reverseLabelKey,cascade}.
field-types.csv: `type,renderer,formatter,editor,validation,alignment`
actions.csv: `actionId,labelKey,placement,confirmKey,mutation,checkerRule`
page-layouts.json regions header/subheader/main/sidebar + 390 stacking. paths.json mirror Path setup object/recordType/picklist/keyFields/guidance/celebrations. navigation.json apps/items/search. forms.json layout sections fields required.
Token row existing `name,value,role,source,notes`; source verified-org|verified-slds-doc|candidate|slice spec; evidenceId in notes.
Mapping slds-to-token.csv: `sldsToken,ourToken,value,source,evidenceId,notes`

## 5 Checker rules (each seeded failure required)
REG-SHOT-001..006 header/enums, hash/dims, screen resolve, orphans, budget, domDump+#066afe flag.
REG-EVID-001 shell/pattern evidenceId+storyId; 002 screenshot hash; 003 gapStatus honest.
REG-TOK-001 no raw hex/px shells; 002 token source tagged; 003 chart colours 1-8; 004 accent lock.
REG-OBJ-001..004 existing schema/label/icon/lookup, integrity, no object views, view-only. REG-OBJ-005 iconColor/highlights/listViews/tabs; 006 statusPath where status; 007 duplicate related lists fail; 008 related sort/limit/actions resolve.
REG-FIELD-001 type registered; 002 picklist label/colour; 003 reverse label; 004 required/readonly.
REG-LAYOUT-001 regions valid; 002 mobile stacking/no clip 390 extends REG-MOB; 003 density.
REG-PATH-001 steps=picklist; 002 key fields exist; 003 guidance resolves.
REG-ACTION-001 actions resolve; 002 confirm copy; 003 view-only mutations blocked.
REG-RPT-001..010 schema, format/group, limits components<=20 filters<=5, chart implemented, filter mapping, layout, labels/tokens, KPI link/gap, unsupported fields fail, drill-down resolves.
REG-WIDGET-001 node types renderer/gap; 002 bindings resolve; 003 actions view-only.
Existing no-hardcode/duplicate/mobile mandatory unchanged.

## 6 Primitives -> plan shells
AppShell=launcher/search/nav/profile/density; PageHeader=header/highlights; PathBar=path; SchemaListView=list/data table; SchemaRecordDetail=detail/tabs/related/activity; SchemaRecordModal=form modal; AnalyticsCanvas=report/dashboard/chart/metric. No per-object components.

## 7 ID allocations
EVD-001 Account Burlington, SHOT-001/002; ORG-001..008 W1 pages; EVD-002..009 reserved W1-01..08, EVD-010 metadata; SHOT-003..018 W1 1280/390 pairs; PAT additions W0-E PAT-HDR/PATH/TAB/REL/ACT/LCH/SRCH/TOAST/MODAL/POP/ACC/PROG/MET/DASH/CHART/RPT/EMPTY/SKEL/EDIT/BULK-001. Integrator allocates beyond.

## 8 Return envelope
{"agent":"W0-00","status":"done|blocked|partial","filesWritten":[],"hashes":{},"counts":{"unit":"","n":0},"gaps":[],"exceptions":[],"gate":"none|rajeev|integrator"}
