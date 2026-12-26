import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const c=driving;cars=[c];peds=[];
c.spin=6.2;snapshotMotion();c.spin=.1;c.x+=.6;const x=c.x;
blendMotion(c,.5,false);
check(Math.abs(c.x-x+.3)<.0001&&Math.cos(c.spin)>.99,'interpolation');
blendMotion(c,1,true);check(c.x===x&&c.spin===.1,'restore');c.x-=.6;
const w1=[],w2=[];wheel(w1,c,1.23,1.57);c.spin=2.1;wheel(w2,c,1.23,1.57);
check(w1.length&&w1.slice(0,720).every((v,i)=>v===w2[i])&&w1.some((v,i)=>v!==w2[i]),'fixed tyre, moving spokes');
const q={car:c,x:c.x+.98,y:.75,z:c.z};
breakImpact(q,{damage:15});check(c.scars.length===1,'scar');
const buf=[];drawCar(buf,c);check(buf.every(Number.isFinite)&&c.scars[0].rings.length===2,'body');
const point=contactPoint(c,{type:'wall',target:{x:c.x+12,z:c.z+4.4,w:36,d:4}},[0,1]);
check(point.x===c.x&&point.z>c.z+2,'wall');
crush(c,40,c.x,c.z+2.5);
sparks(c,{x:c.x,z:c.z+3},17);
check(c.glass.front&&debris.length&&debris.every(d=>['spark','flake'].includes(d.type)),'impact');
for(const d of debris)drawShard(buf,d);
check(buf.every(Number.isFinite),'fragments');
clearCabinDamage(c);check(!c.scars.length&&!c.glass.front,'repair');
driving=null;c.hasDriver=true;c.owned=false;player.x=c.x-1.8;player.z=c.z;
enter();const e=transition?.evict;
check(transition?.side===-1&&e?.entrySide===1&&peds.includes(e),'passenger approach');
for(let i=0;i<180;i++){
 updateTransition(1/60);
 if(i===74)check(doorAngle(c,1)>.8&&doorAngle(c,-1)>.8&&e.x>c.x,'two doors');
}
check(driving===c&&!transition&&e.x>c.x+1&&peds.includes(e)&&!c.driverDoor&&!c.hasDriver,'handover');
return true;
`;
test('Wheel centres, interpolation, damage, repair and passenger-side takeover',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
