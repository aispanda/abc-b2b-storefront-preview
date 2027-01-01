import fs from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
import {fileURLToPath} from 'node:url';
export const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
export const base=read(new URL('./baseline.json',import.meta.url));
export function check(index,c){
 const errors=[];
 const test=(ok,k)=>{if(!ok)errors.push(k)};
 const entries=Object.entries(index.entries);
 test(entries.every(([key,x])=>key===x.id),'index.key');
 const rows=entries.map(([,x])=>[x.id,x.importPath,x.title,x.type]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 const expected=[...base.stories].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 test(equal(rows,expected),'index.membership');
 // Specific inventory diagnostics: a count-only bump must never hide which
 // story is missing, extra or mutated (id present, path/title/type changed).
 test(rows.length===expected.length,'index.count');
 const expectedById=new Map(expected.map(r=>[r[0],r]));
 const actualById=new Map(rows.map(r=>[r[0],r]));
 for(const id of expectedById.keys())if(!actualById.has(id))errors.push('index.missing.'+id);
 for(const [id,row] of actualById){
  if(!expectedById.has(id))errors.push('index.extra.'+id);
  else if(!equal(row,expectedById.get(id)))errors.push('index.mutated.'+id);
 }
 // Baseline self-consistency: full index inventory vs the narrower page
 // contract count (contract previews exclude journey/interaction stories).
 const inv=base.inventory;
 test(inv?.storyCount===base.stories.length,'baseline.inventory.storyCount');
 test(inv?.contractStoryCount===base.contract.totalStoryCount,'baseline.inventory.contractStoryCount');
 test(inv?.additionalStoryCount===inv?.storyCount-inv?.contractStoryCount,'baseline.inventory.additionalStoryCount');
 test(Object.values(inv?.additionalStoriesByImportPath??{}).reduce((n,x)=>n+x,0)===inv?.additionalStoryCount,'baseline.inventory.additionalStoriesByImportPath');
 if(!c) return errors;
 const b=base.contract;
 for(const k of ['schemaVersion','synthetic','pageCount','pageStateCount','componentStateStoryCount','totalStoryCount','gapCount'])test(c[k]===b[k],k);
 test(c.pages.length===c.pageCount && c.pages.reduce((n,p)=>n+p.states.length,0)===c.pageStateCount,'derived.counts');
 test(c.pages.reduce((n,p)=>n+p.gapComponentIds.length,0)===c.gapCount,'derived.gaps');
 test(equal(c.pages.map(p=>p.id).sort(),b.pages.map(p=>p.id).sort()),'page.membership');
 for(const p of b.pages){
  const actual=c.pages.find(x=>x.id===p.id);
  if(actual)for(const k of Object.keys(p))test(equal(actual[k],p[k]),p.id+'.'+k);
 }
 for(const k of ['pdpRestrictions','pdpFeedback']){
  test(c[k].length===b[k].length,k+'.length');
  for(const item of b[k]){
   const key=x=>x.stateId??x.scenario+'/'+x.quantity;
   const matches=c[k].filter(x=>key(x)===key(item));
   test(matches.length===1,k+'.'+key(item)+'.unique');
   for(const field of Object.keys(item))test(matches[0]?.[field]===item[field],k+'.'+key(item)+'.'+field);
  }
 }
 return errors;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const [idx,contract]=process.argv.slice(2);
  if(!idx||!contract)throw Error();
  const candidate=read(contract); if(!candidate || typeof candidate!=="object")throw Error();
  const errors=check(read(idx),candidate);
  console.log(JSON.stringify({baseline:base.sha,storyCount:base.inventory.storyCount,contractStoryCount:base.inventory.contractStoryCount,additionalStoryCount:base.inventory.additionalStoryCount,result:errors.length?'REVIEW':'PASS',errors}));
  process.exitCode=errors.length?1:0;
 }catch{console.error('BLOCKED: expected a readable Storybook index and v1 contract JSON');process.exitCode=2}
}
