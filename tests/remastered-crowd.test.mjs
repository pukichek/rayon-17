import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const event=code=>({code,key:'ц',preventDefault:noop});
desktopDown(event('KeyW'));desktopDown(event('ArrowUp'));desktopUp(event('KeyW'));
if(!keys.go)throw Error('shared action');
desktopDown(event('ShiftRight'));if(!keys.sprint)throw Error('sprint');
clearKeys();if(keys.sprint||keys.go)throw Error('blur');
desktopDown(event('Tab'));desktopDown(event('KeyA'));if(!mapOpen||keys.left)throw Error('map');
desktopDown(event('Escape'));
let seen=0;
for(const seed of crowdSeeds){
 const {x,z}=seed;if(Math.hypot(player.x-x,player.z-z)<11)continue;
 player.x=x-15;player.z=z;
 const eye=[player.x,groundHeight(x,z)+1.4,z],P=perspective(1.7),V=view(eye,[x,eye[1],z]);
 if(cameraContains(V,P,x-30,z))throw Error('behind');
 elapsed+=.3;streamCrowd(eye,V,P,qualityProfiles[0]);
 for(const s of crowdSeeds)if(s.actor){
  if(!cameraContains(V,P,s.actor.x,s.actor.z)||!lineFree(eye[0],eye[2],s.actor.x,s.actor.z))throw Error('spawn');
  seen++
 }
 if(seen)break
}
if(!seen||seen>8)throw Error('crowd');
const npc=crowdSeeds.find(s=>s.actor).actor;npc.hp=20;elapsed+=4;player.x+=150;
streamCrowd([0,2,0],view([0,2,0],[0,2,1]),perspective(1),qualityProfiles[0]);
if(!peds.includes(npc))throw Error('patient');
return true;
`;
test('Crowd visibility, persistent injuries and desktop controls',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
