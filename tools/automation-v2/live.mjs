import {createRequire} from 'node:module';
import {base,check} from './gate.mjs';
const require=createRequire(process.cwd()+'/package.json');
const {chromium}=require('playwright');
const remote=process.argv[2]==='--public-smoke';
const localPort=process.env.AUTOMATION_V2_PORT||'47931';
const site=remote?'https://aispanda.github.io/abc-b2b-storefront-preview/':`http://127.0.0.1:${localPort}/`;
const ids=Object.keys(base.pages).filter(id=>!remote||/^pages-scr-(001-.*--page-empty|015-.*--page-available|020-.*--page-placeholder)$/.test(id));
const target=remote?6:272;
let blocked=false;
const browser=await chromium.launch(process.env.USE_CHROME==='1'?{channel:'chrome'}:{});
const results=[];
try{
 const api=await browser.newContext();
 api.on('response',r=>{if(r.status()===429)blocked=true});
 const inventory=async()=>{const r=await api.request.get(site+'index.json',{timeout:20000});if(!r.ok())throw Error('index HTTP '+r.status());if(check(await r.json()).length)throw Error('index drift')};
 await inventory();
 const queue=[1280,390].flatMap(width=>ids.map(id=>({id,width})));
 await Promise.all(Array.from({length:remote?1:4},async()=>{
 while(queue.length&&!blocked){
 const {id,width}=queue.shift(),[screen,state,message]=base.pages[id];
 const buyerSlice=state==='populated'&&['SCR-001','SCR-013'].includes(screen);
 const p=await api.newPage();
 await p.setViewportSize({width,height:width===390?844:900});
 p.setDefaultTimeout(8000);
 const errors=new Set(),test=(ok,k)=>{if(!ok)errors.add(k)};
 p.on('pageerror',()=>errors.add('uncaught'));
 let step='navigate';
 try{
 await p.goto(site+'iframe.html?id='+encodeURIComponent(id)+'&viewMode=story',{waitUntil:'domcontentloaded',timeout:25000});
 step='root';
 const r=p.locator('[data-page-screen="'+screen+'"][data-page-state="'+state+'"]');
 await r.waitFor();
 await p.evaluate(()=>document.fonts.ready);
 const meta=base.contract.pages.find(x=>x.id===screen);
 const snapshot=async()=>r.evaluate(root=>{
 const visible=n=>n&&n.getClientRects().length>0&&getComputedStyle(n).visibility==='visible';
 const nodes=[...root.querySelectorAll('[data-component][data-screen]')];
 return {overflow:document.documentElement.scrollWidth>innerWidth+1,
 gaps:nodes.filter(n=>visible(n.querySelector(':scope > .screen-component-head .screen-gap-badge'))&&visible(n.querySelector(':scope > .screen-gap-note'))).map(n=>n.dataset.component).sort(),
 ids:nodes.map(n=>n.dataset.component).sort(),
 active:root.querySelectorAll('.storefront-nav a,.storefront-header a,.screen-component button:enabled,.screen-component [role="button"]').length,
 hiddenPoint:root.querySelectorAll('[data-dp="DP-129"]').length};
 });
 step='body';
 const s=await snapshot();
 test(!s.overflow,'overflow.closed');test(buyerSlice?s.active>=1:!s.active,buyerSlice?'buyer.controls':'static.controls');test(!s.hiddenPoint,'deferred');
 const msg=r.locator('[data-testid="page-state-message"]');
 const msgCount=await msg.count();
 test(msgCount===1,'message.count');
 if(msgCount===1)test(await msg.isVisible()&&(await msg.innerText()).trim()===message,'message');
 if(meta.layout==='standard'){
 const expected=[...meta.visibleComponentIdsByState[state]].filter(id=>!(buyerSlice&&screen==='SCR-001'&&id==='CMP-126')).sort();
 test(JSON.stringify(s.ids)===JSON.stringify(expected),'components');
 test(JSON.stringify(s.gaps)===JSON.stringify(expected.filter(i=>meta.gapComponentIds.includes(i))),'gap.labels');
 }else{
 const rule=base.contract.pdpRestrictions.find(x=>x.stateId===state);
 for(const [name,disabled] of [['Add to cart',rule.addToCartDisabled],['Request quote',rule.requestQuoteDisabled]]){
 const btn=r.getByRole('button',{name,exact:true});
 test(rule.hasBuyActions?await btn.isVisible()&&await btn.isDisabled()===disabled:await btn.count()===0,'restriction.'+name);
 }}
 step='disclosure';
 const d=r.locator('[data-testid="page-review-disclosure"]'),summary=d.locator('summary');
 test(await d.getAttribute('open')===null,'initial');
 await summary.focus();await summary.press('Enter');
 const scenario=d.locator('[data-testid="review-scenario-state"]');
 test(await scenario.isVisible()&&(await scenario.innerText()).trim()===state,'scenario');
 test(!(await snapshot()).overflow,'overflow.open');
 if(screen==='SCR-001'&&state==='populated')test(await d.locator('[data-testid="deferred-source-note"]').isVisible(),'deferred.note');
 await summary.press('Space');
 test(await d.getAttribute('open')===null && await summary.evaluate(n=>document.activeElement===n),'close.focus');
 }catch{errors.add('exception.'+step)}finally{await p.close()}
 results.push({id,width,errors:[...errors]});
 } }));
 if(!blocked)await inventory();
 const failures=results.filter(x=>x.errors.length);
 const pass=!blocked&&!failures.length&&results.length===target;
 console.log(JSON.stringify({site,blocked,target,checkedAt:new Date().toISOString(),baseline:base.sha,browser:browser.version(),result:pass?'PASS':'REVIEW',observations:results.length,failures,results:results.sort((a,b)=>a.id.localeCompare(b.id)||a.width-b.width)},null,2));
 process.exitCode=pass?0:1;
}finally{await browser.close()}
