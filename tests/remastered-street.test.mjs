import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(x,name)=>{if(!x)throw Error(name)};
let c=carAt(-48,-65,0,true);c.model='sedan';c.temper=.12;c.route=routes[0];cars=[c];peds=[];driving=null;
Object.assign(player,{x:c.x+.36,z:c.z+7,a:Math.PI});walkYaw=Math.PI;selectWeapon(1);aimPitch=-.02;computeView(player);
const ray=sightLine(Math.PI),q=traceStreet(ray,24);
check(q?.driver&&q.pane==='front','aim through windshield');
const obstacle=carAt(c.x,c.z+4,0);cars.push(obstacle);
check(traceStreet(ray,24)?.car===obstacle,'nearest vehicle');
cars.pop();
buildings.push({x:c.x,z:c.z+4,w:5,d:1});check(!traceStreet(ray,24),'wall cover');buildings.pop();
observeStreet(.1);check(!c.nerves,'fleeting aim');
observeStreet(.17);tickIncident(c,.32);check(c.nerves?.started&&dangerSpeed(c,8,false)===0,'yield');
const frame=chassis(c);
const sideRay=(y,z)=>({x:c.x+4,y:frame.y+y,z:c.z+z,u:-1,v:0,k:0});
check(traceVehicle(sideRay(1.16,0),c,20)?.driver,'side glass');
check(!traceVehicle(sideRay(.77,0),c,20)?.driver,'metal door');
const tire=traceVehicle(sideRay(.36,1.43),c,20);check(tire?.tyre==='LF','wheel');
breakImpact(tire,weaponSpec());check(c.flats.LF,'puncture');
fireWeapon();check(c.driverHP===24&&c.glass.front&&!c.driverOut&&c.hp>80,'separate health');
elapsed+=.51;fireWeapon();tickIncident(c,.5);check(c.driverOut&&!c.ai&&c.slump===1,'slump');
player.z=c.z;player.x=c.x+2;enter();
for(let i=0;i<60;i++)updateTransition(.04);
check(driving===c&&!c.hasDriver&&peds[0].rag&&peds[0].fallen,'extraction');
clearCabinDamage(c);check(!c.flats.LF&&!c.glass.front,'repair');
driving=null;peds=[];c.ai=true;c.hasDriver=true;c.temper=.35;player.z=c.z+7;
frighten(c,true);tickIncident(c,.8);check(c.bail&&peds.length===1,'abandon');
for(let i=0;i<30;i++)updatePedestrian(peds[0],.04);
check(!c.bail&&!c.hasDriver&&c.door===0&&peds[0].fear>0,'run away');
c.ai=true;c.hasDriver=true;c.temper=.98;c.s=8;c.a=getRoute(c.route,9).a;frighten(c,true);tickIncident(c,.45);
check(dangerSpeed(c,0,false)>0,'rush');
c.a+=1;check(dangerSpeed(c,0,false)===0,'bend');c.a-=1;
const witness=peds[0];witness.fear=0;scarePed(witness,true);check(witness.cower>0&&witness.fear>0,'flinch');
const parked={...c,hasDriver:false,ai:false,glass:{},flats:{}};
breakImpact({...q,car:parked,driver:false},weaponSpec());check(parked.alarm>0&&parked.glass.front,'alarm');
player.x=c.x+Math.sin(c.a)*2.6;player.z=c.z+Math.cos(c.a)*2.6;hurtCool=0;
check(streetContact(c,c)&&playerHP<100&&player.stagger>0,'impact');
return true
`;
test('Street reactions, cover, vehicle hits, extraction, panic and escape',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
