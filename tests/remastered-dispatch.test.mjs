import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const patrols=cars.filter(c=>c.cop);
check(patrols.length>=2,'patrols');
raiseWanted(1);
check(dispatchPatrol(patrols,5).length===0,'early');
raiseWanted(1);
check(dispatchPatrol(patrols,4.9).length===0,'reported');
const first=dispatchPatrol(patrols,.2);
check(first.length===1,'first');first[0].pursuit=true;
check(dispatchPatrol(patrols,7).length===1,'backup early');
check(dispatchPatrol(patrols,1.1).length===2,'backup');
wanted=0;check(!dispatchPatrol(patrols,1).length,'cancel');
canvas.requestPointerLock=()=>{document.pointerLockElement=canvas;lockChanged()};
document.exitPointerLock=()=>{document.pointerLockElement=null;lockChanged()};
desktopDown({code:'KeyL',preventDefault:noop});
check(mouseLocked(),'lock');
mouseLook({movementX:32,movementY:-22});
check(cameraOrbit<0&&lookPitch>0,'drive look');
driving=null;walkYaw=0;selectWeapon(1);
mouseLook({movementX:20,movementY:-30});
computeView(player);check(walkYaw<0&&aimPitch===lookPitch,'foot');
followMouse({clientX:160,clientY:120});check(!cursorAim,'centered');
const n=ammo;mouseShot({button:0,preventDefault:noop});check(ammo===n-1,'fire');
showAtlas(true);check(!mouseLocked()&&firePointer===null,'release');
return true;
`;
test('Staggered patrol dispatch and locked camera controls',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
