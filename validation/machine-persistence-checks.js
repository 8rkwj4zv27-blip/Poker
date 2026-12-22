'use strict';
// Execute the real skin, backup and worker logic in a disposable VM.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const skin=fs.readFileSync('js/skins.js','utf8');
const support=fs.readFileSync('js/02-support-systems.js','utf8');
const storeSource=support.slice(support.indexOf('const Store = (function(){'),support.indexOf('\n})();',support.indexOf('const Store = (function(){'))+6)
const save=fs.readFileSync('js/save-data.js','utf8');
function boot(inputs={}, unavailable=false){
 const data=new Map(Object.entries(inputs));
 const localStorage={getItem:k=>{if(unavailable)throw Error('no storage');return data.get(k)??null},setItem:(k,v)=>{if(unavailable)throw Error('no storage');data.set(k,String(v))},removeItem:k=>{if(unavailable)throw Error('no storage');data.delete(k)}};
 const listeners=[], map=new Map();
 const newEl=()=>{
  const attrs = {};
  const el={ dataset:{}, style:{}, innerHTML:'', textContent:'', className:'', children:[], classList:{toggle(){},contains(){return false},add(){},remove(){}},
    setAttribute(k,v){attrs[k]=String(v)},getAttribute(k){return attrs[k]??null},
    appendChild(c){this.children.push(c);return c},replaceChildren(){this.children=[]},
    insertAdjacentHTML(){},insertBefore(c){this.children.push(c);return c}, remove(){}, querySelector(s){return node('el'+s)},querySelectorAll(s){return s==='button'?keys:s==='span'?[]:[]},
    addEventListener(e,cb){this.events ||= {}; this.events[e]=cb},click(){this.events?.click?.()}, animate(){return{}}
  };el.content={querySelectorAll(){return[]},textContent:''};return el;
 };
 const node=k=>{if(!map.has(k))map.set(k,newEl());return map.get(k)};
 const keys=['a','b','c','d'].map(x=>{const n=newEl();n.dataset.machine=x;return n});
 const document={ documentElement:node('root'),body:node('body'),createElement:newEl,getElementById:node,querySelector:node,querySelectorAll:()=>[],addEventListener(e,cb){listeners.push(cb)} };
 const context={document,localStorage,window:{localStorage},console,settings:{},BUILD_VERSION:'test',MutationObserver:class{observe(){}},matchMedia:()=>({matches:false}),location:{reload(){}},navigator:{},requestAnimationFrame(){},saveSettings(){throw new Error('must be replaced')},CAREER_START_BANKROLL:500,
 btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),escape,unescape,encodeURIComponent,decodeURIComponent};
 vm.createContext(context);
 vm.runInContext(skin,context);
 vm.runInContext(storeSource+';globalThis.Store=Store; globalThis.settings=Object.assign({machineSkin:"a"},Store.get("felt.settings",{})); globalThis.saveSettings=()=>Store.set("felt.settings",settings);',context);
 listeners.forEach(cb=>cb());
 vm.runInContext(save+';globalThis.SaveData=SaveData;',context);
 return {data,keys,root:document.documentElement,context};
}
const J=JSON.stringify;
for(const [name,seed,want] of [['missing',{},'a'],['new saved',{'felt.settings':J({machineSkin:'b',sound:true})},'b'],['legacy',{'pf.machine.v1':'c','felt.settings':J({sound:true})},'c'],['new overrides legacy',{'pf.machine.v1':'c','felt.settings':J({machineSkin:'d',sound:true})},'d'],['invalid',{'felt.settings':J({machineSkin:'q'})},'a'],['corrupted stored',{'felt.settings':'{'},'a']]){
 const b=boot(seed);assert.equal(b.root.dataset.case,want);if(seed['pf.machine.v1']){assert.equal(JSON.parse(b.data.get('felt.settings')).machineSkin,want);assert.equal(b.data.has('pf.machine.v1'),false);assert.equal(JSON.parse(b.data.get('felt.settings')).sound,true)}
 b.keys[2].click();assert.equal(b.root.dataset.case,'c');assert.equal(JSON.parse(b.data.get('felt.settings')).machineSkin,'c');
 const snap=b.context.SaveData.snapshot();assert.equal(snap.data['felt.settings'].machineSkin,'c');const next=boot(Object.fromEntries(b.data));assert.equal(next.root.dataset.case,'c');
 b.context.SaveData.write({data:{'felt.settings':{machineSkin:'d',sound:true}}});const restored=boot(Object.fromEntries(b.data));assert.equal(restored.root.dataset.case,'d');
 console.log('PASS',name,'change → save → reload → restore');
}
const denied=boot({},true);denied.keys[3].click();assert.equal(denied.root.dataset.case,'d');console.log('PASS storage blocked still applies in memory');
// Verify service worker app-shell references and stale cache cleanup + offline fallback.
const handlers={},requests=[],deleted=[],copies=[];
const swSource=fs.readFileSync('sw.js','utf8');
const cacheName=/const CACHE_NAME = '([^']+)'/.exec(swSource)[1];
const oldNames=['poker-v0-0','poker-v0-1'];
const html=fs.readFileSync('index.html','utf8');
const skinTag=/js\/skins\.js\?v=([^"]+)/.exec(html)[1];
const cache={addAll:files=>{requests.push(...files);return Promise.resolve()},put:(k,v)=>copies.push(k)};
const swContext={self:{location:{origin:'https://example.test'},clients:{claim(){}},skipWaiting(){},addEventListener:(k,h)=>handlers[k]=h},caches:{open:name=>{assert.equal(name,cacheName);return Promise.resolve(cache)},keys:()=>Promise.resolve([...oldNames,cacheName]),delete:k=>{deleted.push(k);return Promise.resolve()},match:req=>Promise.resolve('offline:'+ (typeof req==='string'?req:req.url))},URL,fetch:req=>Promise.reject(new Error('offline'))};
vm.runInNewContext(swSource,swContext);
(async()=>{
 let p;const waitUntil=x=>p=x;handlers.install({waitUntil});await p;
 for(const f of requests)assert.ok(fs.existsSync(f.split('?')[0]),f);
 for(const file of ['js/skins.js','js/skin-keys.js','js/skin-rotor.js','js/skin-collection.js','css/skins.css','css/skin-overlays.css','css/skin-rotor.css','css/skin-collection.css'])assert.ok(requests.includes('./'+file+'?v='+skinTag),file);
 handlers.activate({waitUntil});await p;assert.deepEqual(deleted,oldNames);
 let result;const respondWith=x=>result=x;handlers.fetch({request:{url:'https://example.test/Poker/',mode:'navigate'},respondWith});assert.equal(await result,'offline:./index.html');
 handlers.fetch({request:{url:'https://example.test/Poker/js/skins.js?v='+skinTag,mode:'cors'},respondWith});assert.equal(await result,'offline:https://example.test/Poker/js/skins.js?v='+skinTag);
 console.log('8 machine persistence and offline checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
