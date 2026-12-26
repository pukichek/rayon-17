import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const car=driving;
function visit(name,vehicle=false){
 const s=worldSigns.find(o=>o.label===name);
 driving=vehicle?car:null;
 player.x=s.x;player.z=s.z+s.nz*(vehicle?6:2);
 if(driving)Object.assign(car,{x:player.x,z:player.z,s:0});
 check(shopAtPlayer()?.label===name,'sign '+name);
 interact();check(panel==='counter','counter '+name)
}
money=100;playerHP=50;
visit('ХЛЕБ');menuAction('purchase:0');check(playerHP===65&&money===90,'bread');
visit('АПТЕКА');menuAction('purchase:1');check(playerHP===100&&money===35,'clinic');
visit('КОФЕ');menuAction('purchase:0');check(coffeeUntil>elapsed&&money===20,'coffee');
visit('АТЕЛЬЕ');menuAction('fit:'+jackets[2][1]);check(player.col===jackets[2][1],'tailor');closePanel();
visit('ПРОДУКТЫ');menuAction('purchase:0');check(money===20,'full health');closePanel();
visit('НОЧНОЕ КАФЕ');closePanel();
car.flats={LF:true};car.glass={front:true};
visit('МАСТЕРСКАЯ',true);check(needsRepair(car),'tyre at full hp');
menuAction('fixHere');check(!needsRepair(car)&&car.ignition,'repair');
car.hp=0;car.front=60;car.missingDoors={1:true};
visit('МАСТЕРСКАЯ',true);menuAction('fixHere');check(car.hp===100&&!needsRepair(car),'wreck');
foundationHeight=0;car.steer=.35;
const a=[],b=[];car.spin=0;wheel(a,car,1.23,1.57);const size=wheelCache.size;
car.spin=1.5;wheel(b,car,1.23,1.57);
check(size===wheelCache.size&&a.length===b.length&&a.every(Number.isFinite),'cache');
const split=[...wheelCache.values()][0].split;
check(a.slice(0,split).every((v,i)=>v===b[i])&&a.some((v,i)=>v!==b[i]),'stable tyre, moving spokes');
return true;
`;
test('Shop actions, workshop repair and cached wheels',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
