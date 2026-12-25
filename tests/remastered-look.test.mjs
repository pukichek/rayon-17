import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const motion={pointerType:'mouse',movementX:60,movementY:0,buttons:0};
const car=driving;
computeView(player);pointerLook(motion);computeView(player);
check(cameraOrbit<0&&lastView.yaw<0&&!mouseLocked(),'free driving view');
const orbit=cameraOrbit;pointerLook({...motion,pointerType:'touch'});
check(cameraOrbit===orbit,'ignore touch hover');
driving=null;walkYaw=0;cameraState=null;
pointerLook(motion);computeView(player);
check(walkYaw<0&&lastView.yaw===walkYaw,'free walking view');
const yaw=walkYaw;
showAtlas(true);pointerLook(motion);check(walkYaw===yaw,'map');
showAtlas(false);pointerLook(motion);selectWeapon(1);
pointerLook({...motion,movementY:-22});computeView(player);
check(!cursorAim&&aimPitch>0&&lastView.aim,'center aim');
desktopClick({button:2});check(precision,'zoom');
desktopRelease({button:2});check(!precision,'release');
hurtPlayer(150);processRespawn();
const result=root.querySelector('.outcome');
check(result.textContent==='ПАТРАЧИНО'&&playerHP===100,'clinic');
const o={x:player.x+1,z:player.z,a:0,exitAge:1,police:true,walk:0,shoot:3,hp:100,car};
wanted=1;arrestLock=0;beginArrest(car,o);
for(let i=0;i<150&&arrestScene;i++)advanceArrest(.02);
check(!wanted&&result.textContent==='ПОВЯЗАЛИ','custody');
return true;
`;
test('Free mouse camera, touch isolation, clinic and custody banners',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
