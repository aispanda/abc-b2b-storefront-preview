import {base,check} from './gate.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const index={entries:Object.fromEntries(base.stories.map(([id,importPath,title,type])=>[id,{id,importPath,title,type}]))};
const v1=process.argv[2]?(await import(pathToFileURL(resolve(process.argv[2])))).checkPageContract:null;
assert.deepEqual(check(index,base.contract),[]);
if(v1)assert.deepEqual(v1(base.contract),[]);
const cases=[
 ['derived.counts',c=>c.pages[3].states.pop()],
 ['page.membership',c=>c.pages[3].id=c.pages[4].id],
 ['SCR-004.states',c=>c.pages[3].states[0]=c.pages[3].states[1]],
 ['SCR-004.gapComponentIds',c=>c.pages[3].gapComponentIds[0]='CMP-999'],
 ['SCR-001.visibleComponentIdsByState',c=>c.pages[0].visibleComponentIdsByState.empty.push('CMP-115')],
 ['SCR-001.visibleDataPointIdsByState',c=>c.pages[0].visibleDataPointIdsByState.populated.push('DP-129')],
 ['SCR-001.deferredNotes',c=>c.pages[0].deferredNotes=[]],
 ['SCR-004.actionPresentation',c=>c.pages[3].actionPresentation='button'],
 ['SCR-004.gapPresentation',c=>c.pages[3].gapPresentation='none'],
 ['SCR-004.reviewMetadata',c=>c.pages[3].reviewMetadata=[]],
 ['SCR-020.placeholderTreatment',c=>c.pages.find(p=>p.id==='SCR-020').placeholderTreatment=null],
 ['pdpFeedback.available/7.unique',c=>c.pdpFeedback.push({...c.pdpFeedback[1],ariaInvalid:false})],
 ['pdpFeedback.available/7.ariaInvalid',c=>c.pdpFeedback[1].ariaInvalid=false],
 ['synthetic',c=>c.synthetic=false],
 ['index.membership',(_,i)=>{const id=Object.keys(i.entries)[0];i.entries[id].importPath='wrong'}],
 ['index.membership',(_,i)=>{const id=Object.keys(i.entries).find(x=>x.startsWith('pages-'));i.entries.changed={...i.entries[id],id:'changed'};delete i.entries[id]}],
 ['index.missing.phase-1-journey-components--quote-request',(_,i)=>{delete i.entries['phase-1-journey-components--quote-request']}],
 ['index.extra.phase-1-journey-components--seeded-extra',(_,i)=>{i.entries['phase-1-journey-components--seeded-extra']={id:'phase-1-journey-components--seeded-extra',importPath:'./src/stories/StorefrontJourney.stories.jsx',title:'Phase 1/Journey Components',type:'story'}}],
 ['index.mutated.phase-1-interactions-stress--stress-card-and-chips',(_,i)=>{i.entries['phase-1-interactions-stress--stress-card-and-chips'].title='Phase 1/Mutated'}]
];
for(const r of base.contract.pdpRestrictions)for(const k of ['addToCartDisabled','requestQuoteDisabled','hasBuyActions'])
 cases.push(['pdpRestrictions.'+r.stateId+'.'+k,c=>{const row=c.pdpRestrictions.find(x=>x.stateId===r.stateId);row[k]=!row[k]}]);
const results=cases.map(([expected,change])=>{
 const c=structuredClone(base.contract),i=structuredClone(index);
 change(c,i);
 const errors=check(i,c);
 assert(errors.includes(expected),expected);
 return {expected,errors,v1:expected.startsWith('index.')?'outside contract':v1?(v1(c).length?'caught':'missed'):'not run'};
});
console.log(JSON.stringify({result:'PASS',caught:results.length,missedByV1Contract:v1?results.filter(r=>r.v1==='missed').length:null,results},null,2));
