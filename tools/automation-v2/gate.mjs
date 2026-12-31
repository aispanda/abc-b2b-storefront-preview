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
 test(equal(rows,[...base.stories].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)),'index.membership');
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
  console.log(JSON.stringify({baseline:base.sha,result:errors.length?'REVIEW':'PASS',errors}));
  process.exitCode=errors.length?1:0;
 }catch{console.error('BLOCKED: expected a readable Storybook index and v1 contract JSON');process.exitCode=2}
}
