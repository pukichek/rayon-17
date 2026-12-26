import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const press=code=>desktopDown({code,preventDefault:noop});
press('KeyM');check(mapOpen&&!panel&&atlas.places.length>=5,'M opens map');
const before=elapsed;update(.05);check(before===elapsed,'pause');
desktopDown({code:'KeyM',repeat:true,preventDefault:noop});check(mapOpen,'ignore repeat');
press('KeyM');check(!mapOpen,'M closes map');
press('Tab');check(mapOpen,'Tab retained');
const tapGarage=()=>{const q=atlas.pins.find(q=>q.items.some(p=>p.x===garage.x&&p.z===garage.z));check(q,'service pin');map.onclick({clientX:q.x,clientY:q.y});};
tapGarage();if(mapOpen){drawAtlas();tapGarage()}
check(!mapOpen&&waypoint?.label==='Автосервис'&&Math.hypot(garage.x-waypoint.x,garage.z-waypoint.z)<10,'service waypoint');
press('KeyM');press('Escape');check(!mapOpen&&map.width===328,'restore radar');
const c=driving;cars=[c];let result=[];
for(const speed of [1,5,10,20,30,-10]){
 Object.assign(c,{x:-48,z:-73,a:0,s:speed,travelAngle:0});
 const start=c.z+Math.sign(speed)*(carExt(c).l+.42);
 let p={x:c.x+.04,z:start,hp:100,active:true,walk:0,v:1.55};peds=[p];
 moveCar(c,1/60);
 let high=0;
 for(let i=0;i<60;i++){
  moveCar(c,1/60);stepRag(p,1/60);
  high=Math.max(high,p.rag.points[0].y-tyreHeight(p.x,p.z))
 }
 result.push([speed,p.hp,p.down,p.z-start,p.x-c.x,high])
}

check(result[0][2]>0&&result[0][1]>90,'slow touch');
check(result[3][3]>result[0][3]+2&&result[3][5]>result[0][5]+.4,'strong impact');
check(result.at(-1)[3]<-1,'backing up');
check(result.every(a=>Number.isFinite(a[3])&&a[5]<4.5),'stable ragdoll');
return true;
`;
test('District map controls, service navigation and speed dependent impacts',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
