
(()=>{
try{
const root=document.getElementById('r17'),map=root.querySelector('.map'),m=map.getContext('2d');
const canvas=root.querySelector('.world'),notice=root.querySelector('.notice'),fallback=null,forceSoftware=false,requestedMode='webgl';
const bootStage=stage=>window.__r17Boot?.stage(stage);
const bootFail=(stage,error)=>window.__r17Boot?.fail(stage,error);
function switchRenderer(){location.href='./play-v14.html?mode=compat';return true}
const renderStats={frameMs:0,fps:0};
const qualityLabels={auto:'Авто',eco:'Низкая',balanced:'Средняя',high:'Высокая'};
const qualityModes=['auto','eco','balanced','high'];
let photoQuality=false;
const qualityProfiles=[
 {mode:'eco',pixels:195000,ratio:.78,carDetail:22,carRange:82,pedDetail:17,pedRange:60,propRange:76,rain:32,fps:30},
 {mode:'balanced',pixels:490000,ratio:1.16,carDetail:38,carRange:105,pedDetail:26,pedRange:80,propRange:95,rain:62,fps:60},
 {mode:'high',pixels:850000,ratio:1.5,carDetail:68,carRange:115,pedDetail:34,pedRange:95,propRange:110,rain:100,fps:60}
];
const entryTier=typeof navigator!=='undefined'&&((navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=3))?0:1;
let autoTier=entryTier,qualityScale=1,qualityWindow=0,qualityFrames=0,qualityCost=0,fastWindows=0,slowWindows=0;
function graphics(){return qualityProfiles[photoQuality?2:qualityMode==='auto'?autoTier:qualityMode==='eco'?0:qualityMode==='balanced'?1:2]}
function resetGraphics(){autoTier=entryTier;qualityScale=1;qualityWindow=qualityFrames=qualityCost=fastWindows=slowWindows=0}
function sampleGraphics(dt,cost){
 if(qualityMode!=='auto')return;
 qualityWindow+=dt;qualityFrames++;qualityCost+=cost;
 if(qualityWindow<1200)return;
 const interval=qualityWindow/qualityFrames,cpu=qualityCost/qualityFrames;
 const slow=interval>(autoTier===0?36:23)||cpu>(autoTier===0?27:18);
 const fast=interval<(autoTier===0?19:18)&&cpu<(autoTier===0?12:9);
 slowWindows=slow?slowWindows+1:0;fastWindows=fast?fastWindows+1:0;
 if(interval>44&&autoTier>0){autoTier--;qualityScale=.88;slowWindows=fastWindows=0}
 else if(slowWindows>=2){
  if(qualityScale>.76)qualityScale=Math.max(.72,qualityScale-.12);
  else if(autoTier>0){autoTier--;qualityScale=1}
  slowWindows=fastWindows=0
 }else if(fastWindows>=6){
  if(qualityScale<.99)qualityScale=Math.min(1,qualityScale+.08);
  else if(autoTier<2){autoTier++;qualityScale=.88}
  slowWindows=fastWindows=0
 }
 qualityWindow=qualityFrames=qualityCost=0
}
function frameSize(cw,ch,pr,config,scale=1){
 const ratio=Math.min(pr,config.ratio,Math.sqrt(config.pixels/Math.max(1,cw*ch)))*scale;
 return [Math.max(1,Math.round(cw*ratio/8)*8),Math.max(1,Math.round(ch*ratio/8)*8)]
}
bootStage('Three.js');
const engine=window.createDistrict(canvas);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();bootFail('WebGL 2',new Error('Потерян контекст. Перезапустите страницу.'))});
let seed=7123;
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const colors={};
function rgb(s){if(!colors[s]){let n=parseInt(s.slice(1),16);colors[s]=[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}return colors[s]}
const corner=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const faces=[[0,1,2,3,.72],[4,7,6,5,.9],[0,3,7,4,.65],[1,5,6,2,.82],[3,2,6,7,1.08],[0,4,5,1,.48]];
function matFor(col,y,w,h,d){
 if(col==='#79614b')return 15;
 if(col==='#151a21')return 7; if(['#444c52','#353f46','#343c42','#3c4248','#495057','#4b5358','#5a6062','#333b42'].includes(col))return 1;
 if(['#71845e','#6d8262','#799263','#487447','#6c9353','#3d6747','#53784c','#477744','#709552','#7d945f','#516f41','#5b7947','#4f793d','#658e4a','#527f47','#7c9457','#65924b','#426e40'].includes(col))return 3;
 if(['#314b60','#253746','#48677a','#375263','#476577','#456476','#354d60','#4a7793','#1f3548'].includes(col))return 4;
 if(y>.2&&h>.8&&Math.max(w,d)>5)return 2;
 if(y<=.3&&Math.max(w,d)>4)return 2;
 if(['#191f24','#303b48','#272e37','#433c35','#384850'].includes(col))return 6;
 return 5
}
function box(out,x,y,z,w,h,d,col,a=0,matOverride=null){
 const relY=y;if(!surfaceBuild)y+=foundationHeight??groundHeight(x,z);
const material=matOverride??matFor(col,y,w,h,d);if(fallback){(out.shapes??=[]).push({x,y,z,w,h,d,col,a,material,...(relY<.3&&h<.25?{ground:true,layer:material===7?4:relY+3.1}:{})});return}
let cs=Math.cos(a),sn=Math.sin(a),c=rgb(col);
let v=corner.map(q=>[x+q[0]*w*.5*cs+q[2]*d*.5*sn,y+q[1]*h*.5,z-q[0]*w*.5*sn+q[2]*d*.5*cs]);
const normals=[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]];
const tile=material===12?Math.floor(cityHash(x,z+y,7)*4):0;
for(let i=0;i<faces.length;i++){let f=faces[i],n=normals[i],normal=[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs];for(let k of [0,1,2,0,2,3]){let p=v[f[k]],u=0,t=0;
 if(material===12){
  const cornerUV=corner[f[k]];
  u=(tile+.5+.483*(i<2?cornerUV[0]:cornerUV[2]))/4;t=.75+.24*cornerUV[1]
 }
 if((material===11||material===19)&&h>2&&i<4){
  // Bake contact shading into the existing wall vertices.
  const tone=corner[f[k]][1]<0?.72:.99;
  out.push(...p,c[0]*tone,c[1]*tone,c[2]*tone,material,...normal,u,t)
 }else out.push(...p,...c,material,...normal,u,t)}}

}
function mesh(out,x,y,z,w,h,d,col,a,verts,meshFaces,matOverride=null,smooth=false){
 const relY=y;if(!surfaceBuild)y+=foundationHeight??groundHeight(x,z);
 const cs=Math.cos(a),sn=Math.sin(a),base=rgb(col),material=matOverride??matFor(col,y,w,h,d);
 const world=verts.map(q=>[x+q[0]*w*.5*cs+q[2]*d*.5*sn,y+q[1]*h*.5,z-q[0]*w*.5*sn+q[2]*d*.5*cs]);
 let data=[],sums=smooth?world.map(()=>[0,0,0]):null;
 const light=[-.447,.813,.37];
 for(const face of meshFaces){
  const A=world[face[0]],B=world[face[1]],C=world[face[2]],f=face.map(i=>world[i]),mid=f.reduce((a,v)=>a.map((n,k)=>n+v[k]/f.length),[0,0,0]);
  let n=norm(cross(B.map((v,k)=>v-A[k]),C.map((v,k)=>v-A[k])));
  if((meshFaces.length>1||material!==18)&&dot(n,mid.map((v,k)=>v-[x,y,z][k]))<0)n=n.map(v=>-v);
  const shade=.72+Math.max(0,dot(n,light))*.33;
  data.push({face,normal:n,mid,shade});if(smooth)for(let idx of face)for(let k=0;k<3;k++)sums[idx][k]+=n[k];
 }
 const ns=smooth?sums.map(norm):null;if(smooth)for(let item of data){const avg=norm(item.face.reduce((a,i)=>a.map((v,k)=>v+ns[i][k]),[0,0,0]));item.shade=.80+Math.max(0,dot(avg,light))*.23}
 if(!fallback)for(let {face,normal,shade} of data)for(let i=1;i<face.length-1;i++)for(let idx of [face[0],face[i],face[i+1]]){
 let n=ns?ns[idx]:normal,sh=ns ? .74+Math.max(0,dot(n,light))*.32 : shade;
 const v=verts[idx],ax=Math.abs(normal[0]*cs-normal[2]*sn),az=Math.abs(normal[0]*sn+normal[2]*cs),top=Math.abs(normal[1])>Math.max(ax,az);
 const u=top||az>=ax?v[0]*w:v[2]*d,vt=top?v[2]*d:v[1]*h;
 const freq=material===14?1.8:material===9?.42:material===15?.68:.55;
 out.push(...world[idx],...base,material,...n,u*freq,vt*freq)}
 if(fallback)(out.shapes??=[]).push({x,y,z,w,h,d,col,a,world,data,material,smooth,...(relY<.3&&h<.25?{ground:true,layer:material===7?4:relY+3.1}:{})});
}

function ringsMesh(out,x,y,z,w,h,d,col,a,sections,n=8,axis='y'){
 const verts=[],f=[];
 for(const [height,r] of sections)for(let i=0;i<n;i++){let t=i*2*Math.PI/n;verts.push(axis==='x'?[height,Math.cos(t)*r,Math.sin(t)*r]:[Math.cos(t)*r,height,Math.sin(t)*r])}
 f.push([...Array(n)].map((_,i)=>i),[...Array(n)].map((_,i)=>(sections.length-1)*n+i));
 for(let k=0;k<sections.length-1;k++)for(let i=0;i<n;i++){let j=(i+1)%n;f.push([k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i])}
 mesh(out,x,y,z,w,h,d,col,a,verts,f,null,true);
}
function beveled(out,c,x,y,z,w,h,d,col,topWidth=.82,topLength=.76){
 if(c.model){const m=profile(c);x*=m.w;w*=m.w;z*=m.l;d*=m.l;y=.18+(y-.18)*m.h;h*=m.h}
 let cs=Math.cos(c.a),sn=Math.sin(c.a);
 const verts=corner.map(q=>[q[0]*(q[1]>0?topWidth:1),q[1],q[2]*(q[1]>0?topLength:1)]);
 mesh(out,c.x+x*cs+z*sn,y,c.z-x*sn+z*cs,w,h,d,col,c.a,verts,faces.map(f=>f.slice(0,4)));
}
let arrestScene=null,arrestLock=0;
let stat=[],buildings=[],obstacles=[],worldSigns=[],signals=[],props=[],debris=[],cars=[],peds=[],player,driving,elapsed=0,msgTime=0,broken=0,keys={},money=0,deliveries=0,missionIndex=0,shake=0;
const destinations=[{x:-34,z:40},{x:40,z:112},{x:112,z:-40},{x:-120,z:-112},{x:40,z:-40}];
const garage={x:-120,z:40}, station={x:139,z:62}, clinic={x:-139,z:-58}, precinct={x:137,z:-90}, raceCourse=[{x:-34,z:40},{x:40,z:112},{x:112,z:40},{x:40,z:-40}], contacts=[{x:-18,z:-23.3,a:0,name:'Миша · кафе',role:'night',col:'#c48f4d',text:'Забери горячий заказ и отвези его на заправку. У двери заказчик.'},{x:-128,z:47,a:Math.PI*.5,name:'Дима · механик',role:'recovery',col:'#4a8086',text:'В районе оставили побитую машину. Привези её в сервис и получишь премию.'},{x:134,z:62,a:-Math.PI*.5,name:'Лера · гонщица',role:'duel',col:'#9c6077',text:'Хочешь проверить себя? Три точки по району, честная гонка с соперником.'}],nightStops=[{x:-34,z:-25},{x:-18,z:-23.3},{x:124,z:62},{x:134,z:62}],parkingSpots=[{x:-47,z:-54,a:0},{x:47,z:75,a:0},{x:127,z:-72,a:0},{x:-127,z:58,a:0}], skins=['#b88d68','#d6ae88','#9e7059','#e4bc9b'];
const clothes=['#a46b37','#405872','#83413c','#416557','#aca389','#50485d','#714d3a','#333c46','#7e8874','#663849','#577781','#665e4e'];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const models={
 ambulance:{name:'Скорая помощь',acc:10,max:30,turn:1.75,w:.79,l:1.03,h:.85,col:'#e0e5df',steerLock:.59,grip:.86,brakes:9.8,redline:5400,idleRPM:820},
 sedan:{name:'Классика',price:0,acc:12,max:30,turn:2.05,w:.68,l:.91,h:.77,col:'#a44b43',steerLock:.59,grip:.91,brakes:9.6,redline:6100,idleRPM:860},
 compact:{name:'Хэтчбек',price:300,acc:14,max:32,turn:2.5,w:.65,l:.79,h:.80,col:'#bba05e',steerLock:.63,grip:.95,brakes:10,redline:6450,idleRPM:900},
 wagon:{name:'Универсал',price:500,acc:10.5,max:29,turn:1.87,w:.71,l:.98,h:.81,col:'#5b8375',steerLock:.54,grip:.83,brakes:8.7,redline:5400,idleRPM:810},
 sport:{name:'Купе GT',price:850,acc:18,max:43,turn:2.35,w:.72,l:.92,h:.69,col:'#467da9',steerLock:.56,grip:1.07,brakes:11.5,redline:6900,idleRPM:980},
 police:{name:'Патруль',price:9999,acc:16,max:37,turn:2.3,w:.81,l:.95,h:.86,col:'#d6dbd8',steerLock:.60,grip:1.00,brakes:10.6,redline:6500,idleRPM:880}
};
const profile=c=>models[c?.model]||models.sedan;
let respawnPending=false,playerHP=100,stamina=100,hurtCool=0,sprintLock=false,searching=false,lastSeen=null,lostSight=0,interactContact=null,recoveryCar=null,rival=null,rivalStage=0,rivalDone=false,rivalNav=[],rivalNavIndex=0,duelTime=0,duelFinished=false,paintPrefs={},joy={x:0,y:0,id:null,heading:0},parkingHold=0,lowFuelWarn=0,cameraMode=0,cameraOrbit=0,cameraState=null,walkYaw=null,lastView=null,qualityMode='auto',skidMarks=[],skidTicker=0,staticIndex=null,patterns=null;
let courier=null,speedLimit=false;
let career={air:0,shift:0,delivery:0,taxi:0,race:0,parking:0,night:0,recovery:0,duel:0,district:0},owned=['sedan'],selected='sedan',upgrades={motor:0,steer:0,armor:0},savedMoney=0,transition=null,wanted=0,heat=0,escape=0,arrest=0,policeSpawn=0,clock=16.35,rain=false,wetness=.18,weatherTimer=40,muted=false,panel='',job='free',jobStage=0,raceTime=0,jobCount=0,stepTick=0,daylight=1;
function loadSave(){try{const d=JSON.parse(localStorage.getItem('r17-v3')||'null');if(!d)return;savedMoney=clamp(Number(d.money)||0,0,999999);owned=['sedan',...(Array.isArray(d.owned)?d.owned.filter(k=>models[k]&&k!=='police'&&k!=='sedan'):[])];selected=owned.includes(d.selected)?d.selected:'sedan';for(let k of Object.keys(upgrades))upgrades[k]=clamp(Math.floor(Number(d.upgrades?.[k])||0),0,3);if(d.paintPrefs&&typeof d.paintPrefs==='object')for(let k of Object.keys(models))if(/^#[0-9a-f]{6}$/i.test(d.paintPrefs[k]||''))paintPrefs[k]=d.paintPrefs[k];for(let k of Object.keys(career))career[k]=clamp(Math.floor(Number(d.career?.[k])||0),0,999999);muted=!!d.muted;qualityMode=qualityModes.includes(d.qualityMode)?d.qualityMode:'auto';cameraMode=[0,1,2,3,4].includes(d.cameraMode)?d.cameraMode:0}catch{}}
function save(){try{savedMoney=money;localStorage.setItem('r17-v3',JSON.stringify({money,owned,selected,upgrades,muted,qualityMode,cameraMode,career,paintPrefs}))}catch{}}
loadSave();const requestedQuality=new URLSearchParams(location.search).get('quality');if(qualityModes.includes(requestedQuality))qualityMode=requestedQuality;if(forceSoftware)qualityMode='eco';
const controls=()=>{root.querySelector('.audio').textContent=muted?'🔇':'🔊';root.querySelector('.audio').setAttribute?.('aria-label',muted?'Включить звук':'Выключить звук')};
function setMoney(value){money=Math.max(0,Math.round(value));save()}
function completeCareer(k,reward){if(Object.prototype.hasOwnProperty.call(career,k))career[k]++;setMoney(money+reward)}
function reputation(){return 1+Math.floor(Object.values(career).reduce((a,b)=>a+b,0)/5)}
function profileStats(c){const m=profile(c),ownedCar=c.owned,tune=ownedCar?upgrades.steer:0;return {acc:m.acc+(ownedCar?upgrades.motor*1.6:0),max:m.max+(ownedCar?upgrades.motor*3:0),turn:m.turn+tune*.16,wheelbase:3.14*m.l,steerLock:m.steerLock+tune*.025,grip:m.grip*(1+tune*.035),brakes:m.brakes,idleRPM:m.idleRPM,redline:m.redline}}
function carExt(c){let m=profile(c);return {w:1.43*m.w,l:2.6*m.l}}
const night=()=>clamp(.34+.84*Math.cos((clock-12)*Math.PI/12),.15,1);
function fmtClock(){const t=Math.floor(clock*60)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function stopDuel(){
 if(rival){rival.racer=false;rival.s=0;rival.ai=false;rival=null}rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;duelTime=0;duelFinished=false
}
function pickRecovery(){
 const options=cars.filter(c=>c!==driving&&!c.cop&&!c.ambulance&&!c.owned&&!c.ai&&!c.racer&&!c.bail&&!c.driverOut&&Math.hypot(c.x-player.x,c.z-player.z)>32).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
 recoveryCar=options[0]||null;if(recoveryCar){recoveryCar.hp=Math.min(recoveryCar.hp,42);recoveryCar.front=40;recoveryCar.side=22;recoveryCar.hasDriver=false;recoveryCar.recovery=true}
 return !!recoveryCar
}
function startShift(index){
 return {stops:[0,2,4].map(n=>destinations[(index+n)%destinations.length]),bonus:200,hold:0};
}
function runShift(dt,target){
 const near=Math.hypot(player.x-target.x,player.z-target.z)<6;
 if(!driving||transition||driving.hp<=0||!near||Math.abs(driving.s)>.55){
  courier.hold=0;
  if(near&&msgTime<=0)message(driving?'Остановись на метке':'Подъедь на машине',1.2);
  return
 }
 courier.hold+=dt;if(courier.hold<1.2)return;
 courier.hold=0;jobStage++;deliveries++;missionIndex++;sfx('reward');
 if(jobStage<3){setMoney(money+150);message('Доставлено · +150 ₽ · ещё '+(3-jobStage),2);return}
 const bonus=courier.bonus;completeCareer('shift',150+bonus);jobCount++;job='free';jobStage=0;courier=null;
 message('Смена завершена · 450 ₽ + премия '+bonus+' ₽',4)
}
const lapGates=[[-45,-13],[-45,20],[-24,44],[44,23],[44,-22],[23,-44],[-24,-44],[-45,-13]].map(([x,z])=>({x,z}));
let lapCar=null,cleanLap=true,bestLap=0;
try{bestLap=Number(localStorage.getItem('r17-clean-lap'))||0}catch{}
function runLap(dt){
 if(jobStage){
  if(driving!==lapCar||lapCar.hp<=0){job='free';jobStage=0;message('Заезд прерван');return}
  raceTime+=dt
 }
 const gate=lapGates[jobStage];if(!driving||driving.hp<=0||Math.hypot(driving.x-gate.x,driving.z-gate.z)>5.6)return;
 if(!jobStage){lapCar=driving;cleanLap=true;raceTime=0}
 if(++jobStage<lapGates.length){sfx('select');return}
 const record=cleanLap&&(!bestLap||raceTime<bestLap);
 if(record){bestLap=raceTime;try{localStorage.setItem('r17-clean-lap',String(bestLap))}catch{}}
 const reward=cleanLap?450:200;
 job='free';jobStage=0;lapCar=null;setMoney(money+reward);sfx('reward');
 message((record?'Новый рекорд':'Финиш')+' · '+raceTime.toFixed(1)+' с · +'+reward+' ₽',4)
}
// Episode 01. The game loop owns mission time, including the receiver puzzle.
const broadcast=root.querySelector('.broadcast'),strip=root.querySelector('.episode-strip');
const pickup={x:-45,z:-53};
const jammer=root.querySelector('.jammer');
function jamScan(){
 const e=episode;
 if(!e?.beam||e.jams<=0||!driving||panel||shot||mapOpen||arrestScene||transition)return;
 e.beam=null;e.scan=0;e.jams--;jammer.hidden=true;message('Помеха · луч потерял цель',1.25);sfx('select')
}
jammer.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();jamScan()};
jammer.onclick=jamScan;
function airGuide(p,d){
 const side=Math.sign(d.x);
 if(Math.abs(d.x)>155&&Math.abs(d.x)<215){
  if(Math.abs(p.x)<149)return [...gridGuidancePath(p,{x:side*150,z:side*40},false),[d.x,d.z]];
  if(Math.sign(p.x)===side&&Math.abs(p.x)<230)return [[p.x,p.z],[d.x,d.z]]
 }
 if(Math.abs(p.x)>149&&Math.abs(p.x)<217&&Math.abs(d.x)>=217&&Math.sign(p.x)===side){
  const entry=outerLoops[side<0?0:1][0];
  return [[p.x,p.z],...guidancePath({x:entry[0],z:entry[1]},d,false)]
 }
 return guidancePath(p,d,!driving)
}
function airArrows(out,p,d){
 if(!driving||inMarket())return;
 const path=airGuide(p,d);
 let travel=0,emit=6;
 for(let j=1;j<path.length&&emit<40;j++){
  const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z,len=Math.hypot(dx,dz);
  if(len<.01)continue;
  const a=Math.atan2(dx,dz);
  while(emit<=travel+len&&emit<40){
   const f=(emit-travel)/len,X=x+dx*f,Z=z+dz*f;
   if(isRoad(X,Z)&&Math.hypot(X-d.x,Z-d.z)>6&&!blocked(X,Z,1)){
    for(const side of [-1,1])box(out,X+side*.355*Math.cos(a),.21,Z-side*.355*Math.sin(a),.17,.045,1.04,'#53dccd',a-side*.87,5)
   }
   emit+=7.5
  }
  travel+=len
 }
}
const channels=[
 {name:'Запад · Радио депо',short:'Запад',freq:927,fee:650,limit:90,stars:2,paint:'#e17832',finish:'Янтарь',points:[[-115,-40],[-180,-38],[-224,-35],[-265,-12],[-310,2]]},
 {name:'Восток · ТВ-центр',short:'Восток',freq:1034,fee:950,limit:110,stars:3,paint:'#20a999',finish:'Лагуна',points:[[40,-40],[40,40],[120,40],[182,39],[225,38],[265,22],[324,24]]}
];
const records=channels.map((_,i)=>{try{return clamp(Number(localStorage.getItem('r17-fm-'+i))||0,0,9999)}catch{return 0}});
let episode=null,screenMode='',report=null;
const fm=n=>(n/10).toFixed(1).replace('.',',');
function epTarget(){
 if(!episode?.route)return pickup;
 const [x,z]=episode.route.points[episode.gate];return {x,z}
}
const choice=(act,caption)=>'<button type="button" data-fm="'+act+'">'+caption+'</button>';
function hideRadio(){
 broadcast.hidden=true;broadcast.innerHTML='';screenMode='';
 if(panel==='broadcast')panel='';
 clearKeys()
}
function radioScreen(page){
 unlockLook(); closePanel();clearKeys();panel='broadcast';screenMode=page;broadcast.hidden=false;
 let content='',tag='РАЙОН 17　 /　 ГЛАВА 01';
 if(page==='brief'){
  content='<h2>Частота 17</h2><p>«Это Ника. Вчера сгорело последнее трамвайное депо. Мне прислали запись диспетчера. За минуту до пожара кто-то велел отключить сигнализацию».</p><p>Приедь на машине к метке и остановись. Ника передаст тебе кассету.</p>'+
    choice('start',job==='free'?'Принять вызов':'Заменить текущее задание')+choice('back','Позже')
 }else if(page==='fork'){
  tag='НИКА　 /　 КАССЕТА У ТЕБЯ';
  content='<h2>Кому веришь?</h2><p>«На западе водитель трамвая пустит запись целиком. На востоке редактор купит эксклюзив. Только он сам решает, что вырезать».</p><p>Уходи от луча вертолёта. Попадёшь в луч — потеряешь 5 секунд. Дважды можно нажать «Помеха».</p>'+
   channels.map((r,i)=>choice('path'+i,r.name+'　'+r.fee+' ₽<small>'+'★'.repeat(r.stars)+'　'+r.limit+' с'+(records[i]?'　·　лучшее '+records[i].toFixed(1)+' с':'')+'</small>')).join('')+choice('abort','Отказаться')
 }else if(page==='dial'){
  const r=episode.route;tag='ПЕРЕДАТЧИК　 /　 '+r.short.toUpperCase();
  content='<h2>'+fm(r.freq)+' МГц</h2><p>Сдвинь шкалу на частоту станции и удержи сигнал одну секунду.</p><div class="receiver"><output></output><input aria-label="Частота в мегагерцах" type="range" min="880" max="1080" step="1" value="980"><div class="fm-meter"><i></i></div><b></b></div>'+choice('abort','Прервать эфир')
 }else if(page==='win'){
  tag='ВЕСТНИК РАЙОНА　 /　 СПЕЦВЫПУСК';
  content='<h2>'+(report.id?'Сюжет без имени':'Голос диспетчера')+'</h2><p>'+(report.id?'ТВ-центр показал пожар на весь город. Фразу про сигнализацию вырезали. Ника оставила короткое сообщение. «Спасибо за дорогу. Копия осталась у меня».':'Водители вывели трамваи на площадь и включили запись через громкую связь. Диспетчер узнал голос начальника смены. Утром комиссия открыла дело.')+'</p><p class="payout">+'+report.cash+' ₽　·　'+report.time.toFixed(1)+' с'+(report.best?'　·　Рекорд':'')+'</p><p>В гараже доступен бесплатный цвет «'+channels[report.id].finish+'».</p>'+choice('back','В город')+choice('again','Другой финал · новый заезд')
 }else{
  tag='СВЯЗЬ ПОТЕРЯНА';content='<h2>Эфир сорван</h2><p>'+report.reason+'</p>'+choice('again','Заново с места встречи')+choice('back','Свободная езда')
 }
 broadcast.dataset.page=page;
 broadcast.innerHTML='<section><div class="air-art" aria-hidden="true"><strong>17</strong><em>FM</em></div><article><header>'+tag+'</header>'+content+'</article></section>';
 broadcast.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>radioAction(b.dataset.fm));
 if(page==='dial'){
  const slider=broadcast.querySelector('input');slider.oninput=()=>{episode.dial=Number(slider.value);showDial()};showDial()
 }
}
function radioAction(act){
 if(panel!=='broadcast')return;
 if(act==='abort'){hideRadio();pickJob('free');return}
 if(act==='back'&&['brief','win','fail'].includes(screenMode)){hideRadio();return}
 if(act==='start'&&screenMode==='brief'){hideRadio();pickJob('air');return}
 if(act==='again'&&['win','fail'].includes(screenMode)){
  hideRadio();reset();pickJob('air');driving.z=player.z=pickup.z;driving.x=player.x=pickup.x;episode.ready=true;radioScreen('fork');return
 }
 if(screenMode==='fork'&&episode&&/^path[01]$/.test(act)){
  const id=Number(act.at(-1)),route=channels[id];
  Object.assign(episode,{id,route,gate:0,left:route.limit,spent:0,loss:0,scan:0,jams:2,beam:null,lock:0});
  hideRadio();raiseWanted(Math.max(0,route.stars-wanted));message('К мосту · держись бирюзовых меток',2.6)
 }
}
function startRadio(){
 waypoint=null;episode={route:null,ready:false};clock=21.25;daylight=night();rain=true;wetness=.79;weatherTimer=46;
 closePanel();message('Остановись на метке у Ники',3)
}
function endRadio(reason){
 if(job!=='air'||!episode)return;
 report={reason};job='free';jobStage=0;episode=null;
 if(transition||arrestScene){message(reason,4);return}
 radioScreen('fail')
}
function publishTape(){
 const e=episode;if(!e||!e.route||job!=='air'||screenMode!=='dial')return;
 const time=e.spent+e.loss,cash=e.route.fee,best=!records[e.id]||time<records[e.id];
 if(best){records[e.id]=time;try{localStorage.setItem('r17-fm-'+e.id,String(time))}catch{}}
 report={id:e.id,best,time,cash};episode=null;job='free';jobStage=0;
 wanted=0;heat=0;searching=false;escape=0;arrest=0;lastSeen=null;
 completeCareer('air',cash);sfx('reward');radioScreen('win')
}
function showDial(){
 const e=episode;broadcast.querySelector('output').textContent=fm(e.dial)+' FM';
 broadcast.querySelector('b').textContent=Math.ceil(e.left)+' с　·　'+(Math.abs(e.dial-e.route.freq)<=3?'Сигнал найден':'Идёт поиск');
 broadcast.querySelector('.fm-meter i').style.width=Math.min(100,e.lock*100)+'%'
}
function receiverStep(dt){
 const e=episode;e.left-=dt;e.spent+=dt;
 if(e.left<=0){endRadio('Окно вещания закрылось.');return}
 e.lock=clamp(e.lock+(Math.abs(e.dial-e.route.freq)<=3?dt:-dt*2),0,1);
 if(e.lock>=1)publishTape();else showDial()
}
function radioStep(dt){
 const e=episode;if(!e||arrestScene)return;
 const target=epTarget(),dist=Math.hypot(player.x-target.x,player.z-target.z);
 if(!e.route){
  if(driving&&driving.hp>0&&!transition&&dist<6&&Math.abs(driving.s)<1.9){driving.s=0;e.ready=true;radioScreen('fork')}
  return
 }
 e.left-=dt;e.spent+=dt;
 if(e.left<=0){endRadio('Передатчик отключился раньше, чем ты успел выйти в эфир.');return}
 if(!driving||transition||driving.hp<=0){e.beam=null;return}
 // The light commits to a predicted position before the sweep, leaving time to evade.
 e.scan+=dt;
 if(e.scan>=6&&!e.beam){
  const v=driving.s*1.35;
  e.beam={x:player.x+Math.sin(driving.a)*v,z:player.z+Math.cos(driving.a)*v,age:0}
 }
 if(e.beam){
  const b=e.beam;b.age+=dt;
  if(b.age>1.5){
   if(Math.hypot(player.x-b.x,player.z-b.z)<4.4){e.loss+=5;e.left-=5;message('Засветился · −5 с',1.45);raiseWanted(wanted<e.route.stars?1:0)}
   e.beam=null;e.scan=0
  }
 }
 if(e.left<=0){endRadio('Патруль заглушил сигнал.');return}
 const final=e.gate===e.route.points.length-1;
 if(dist<(final?9:13)){
  if(final){
   if(Math.abs(driving.s)>2.5)return;
   driving.s=0;e.beam=null;e.dial=980;radioScreen('dial');return
  }
  e.gate++;sfx('select');
  if(e.gate===e.route.points.length-1)message('У мачты остановись на метке',2.6)
 }
}
function radioHUD(){
 const e=episode;
 jammer.hidden=!(e?.beam&&e.jams>0&&driving&&!panel&&!mapOpen&&!shot&&!arrestScene&&!transition);
 if(!jammer.hidden)jammer.textContent='Помеха ×'+e.jams;
 strip.hidden=!e||job!=='air'||!!panel||mapOpen||!!shot;
 if(strip.hidden)return;
 const d=epTarget(),dist=Math.round(Math.hypot(player.x-d.x,player.z-d.z));
 const last=e.route&&e.gate===e.route.points.length-1;
 const warning=!!e.beam;
 const label=!driving?'Найди машину':!e.route?'Встреча с Никой':driving.hp<=0?'Смени машину':warning?'Уйди из луча':last?'Остановись у мачты':e.route.short+' · '+(e.gate+1)+'/'+e.route.points.length;
 const step=airGuide(player,d).find(([x,z])=>Math.hypot(x-player.x,z-player.z)>9)||[d.x,d.z];
 const delta=turn(cameraState?.a??player.a,Math.atan2(step[0]-player.x,step[1]-player.z));
 const arrow=Math.abs(delta)>2.38?'↶':delta>.43?'←':delta<-.43?'→':'↑';
 strip.textContent=arrow+'　'+(e.route?Math.ceil(e.left)+' с　':'')+label+'　'+dist+' м';
 strip.classList.toggle('alert',!!warning||e.left<15)
}

function pickJob(k){
 if(k!=='air')episode=null;
 courier=k==='shift'?startShift(missionIndex):null;
 if(job==='duel')stopDuel();if(recoveryCar){recoveryCar.recovery=false;recoveryCar=null}
 job=k;jobStage=0;raceTime=0;jobCount=0;parkingHold=0;
 if(k==='air'){startRadio();return}
 if(k==='clean'){closePanel();message('Пройди круг на одной машине · без повреждений +250 ₽',4);return}
 if(k==='recovery'&&!pickRecovery()){job='free';closePanel();message('Свободных машин для эвакуации пока нет');return}if(k==='night'&&night()>.56){clock=20.25;daylight=night()}closePanel();message(k==='shift'?'Три адреса · остановись на каждой метке на 1,2 с':k==='free'?'Свободный режим':k==='district'?'Маршрут по трём островам':k==='duel'?'Дуэль · доедь до старта':k==='recovery'?'Найди неисправную машину · эвакуируй в сервис':k==='night'?'Ночная доставка · припаркуйся рядом с кафе':k==='taxi'?'Такси · подъедь к пассажиру':k==='race'?'Гонка · доедь до старта':k==='parking'?'Парковка · поставь машину в разметку':'Доставка · жёлтая метка',3);sfx('select')}
function jobTarget(){
 if(job==='air')return epTarget();
 if(job==='clean')return lapGates[jobStage];
 if(job==='parcel')return {x:-18,z:-22.4};
 if(job==='shift')return courier.stops[jobStage];
 if(job==='free')return player;
 if(job==='district')return [{x:-315,z:5},{x:120,z:40},{x:332,z:24}][jobStage%3];
 if(job==='duel')return raceCourse[Math.min(jobStage,3)];
 if(job==='recovery')return jobStage?garage:recoveryCar||garage;
 if(job==='night')return nightStops[jobStage%4];
 if(job==='parking')return parkingSpots[missionIndex%parkingSpots.length];
 if(job==='taxi')return jobStage?destinations[(missionIndex+2)%destinations.length]:destinations[missionIndex%destinations.length];
 if(job==='race')return destinations[(missionIndex+jobStage)%destinations.length];
 return destinations[missionIndex%destinations.length]
}
function jobLabel(){
 if(job==='clean')return jobStage?jobStage+'/7 · '+raceTime.toFixed(1)+' с · '+(cleanLap?'450':'200')+' ₽':'Чистый круг · старт';
 if(job==='parcel')return 'К кафе пешком'+(parcelTime>0?' · +60 ₽ за '+Math.ceil(parcelTime)+' с':' · 120 ₽');
 if(job==='shift')return courier.hold>0?'Передача '+Math.min(100,Math.round(courier.hold/1.2*100))+'%':'Посылка '+(jobStage+1)+'/3 · премия '+courier.bonus+' ₽';
 return job==='free'?'':job==='district'?'Три острова · '+(jobStage+1)+'/3':job==='duel'?(jobStage?'Дуэль · '+jobStage+'/3 · соперник '+rivalStage+'/3':'Дуэль · старт'):job==='recovery'?(jobStage?'2/2 · Привези в сервис':'1/2 · Найди разбитую машину'):job==='night'?['1/4 · Подъедь к кафе','2/4 · Выйди и забери заказ','3/4 · Отвези на АЗС','4/4 · Выйди и передай заказ'][jobStage%4]:job==='parking'?'Парковка '+(parkingHold>0?Math.round(parkingHold/1.5*100)+'%':'· встань ровно'):job==='taxi'?(jobStage?'Такси · высадка':'Такси · пассажир'):job==='race'?(jobStage?'Гонка '+jobStage+'/3':'Гонка · старт'):'Доставка '+(deliveries+1)}
let parcelTime=0;
function completeJob(dt){
 if(job==='air'){radioStep(dt);return}
 if(job==='clean'){runLap(dt);return}
 if(job==='parcel'){
  parcelTime=Math.max(0,parcelTime-dt);
  const target=jobTarget();
  if(!driving&&!transition&&!arrestScene&&playerHP>0&&Math.hypot(player.x-target.x,player.z-target.z)<1.65){
   const reward=parcelTime>0?180:120;
   job='free';jobStage=0;setMoney(money+reward);message('Заказ принят в кафе · +'+reward+' ₽',4);sfx('reward')
  }
  return
 }
 if(job==='free')return;
 const target=jobTarget();
 if(job==='shift'){runShift(dt,target);return}
 if(job==='district'){if(driving&&Math.hypot(player.x-target.x,player.z-target.z)<9){if(++jobStage>=3){completeCareer('district',600);job='free';jobStage=0;message('Три острова · +600 ₽');sfx('reward')}else message('Следующий остров')}return}
 if(job==='recovery'){
  if(!recoveryCar||recoveryCar.hp<=0){message('Машина окончательно разбита. Возьми новый заказ.',3);pickJob('free');return}
  if(!jobStage&&driving===recoveryCar&&!transition){jobStage=1;message('Машина найдена! Аккуратно довези её до сервиса',4);sfx('select')}
  else if(jobStage===1&&driving===recoveryCar&&!transition&&Math.hypot(player.x-garage.x,player.z-garage.z)<8&&Math.abs(driving.s)<2){completeCareer('recovery',320);clearCabinDamage(driving);driving.hp=100;driving.front=driving.rear=driving.side=0;recoveryCar.recovery=false;recoveryCar=null;jobStage=0;jobCount++;message('Механик принял машину! +320 ₽',4);sfx('reward');job='free'}
  return
 }
 if(job==='duel'){
  if(jobStage){duelTime-=dt;if(duelTime<=0){message('Время дуэли вышло',3);stopDuel();jobStage=0;return}}
  if(!driving||transition||driving.hp<=0||Math.hypot(player.x-target.x,player.z-target.z)>7)return;
  if(!jobStage){if(!startRival()){message('Нет соперника поблизости. Подожди трафик.',3);return}jobStage=1;duelTime=95;message('Гонка началась! Три контрольные точки.',4);sfx('reward')}
  else if(jobStage<3){jobStage++;sfx('select');message('Контрольная точка · '+jobStage+'/3')}
  else{let win=!rivalDone,reward=win?520:160;completeCareer('duel',reward);message(win?'Ты выиграл дуэль! +520 ₽':'Соперник оказался быстрее. +160 ₽',5);sfx(win?'reward':'fail');stopDuel();jobStage=0;jobCount++}
  return
 }
 if(job==='night'){
  if(transition)return;
  const d=Math.hypot(player.x-target.x,player.z-target.z);
  if(jobStage===0&&driving&&driving.hp>0&&d<5.4&&Math.abs(driving.s)<1.9){jobStage=1;message('Машина у кафе! Выйди, дойди до стойки',4);sfx('select')}
  else if(jobStage===1&&!driving&&d<1.6){jobStage=2;message('Заказ получен! Вернись к машине и отвези его на АЗС',4);sfx('reward')}
  else if(jobStage===2&&driving&&driving.hp>0&&d<6&&Math.abs(driving.s)<1.9){jobStage=3;message('АЗС рядом! Выйди и передай заказ пешком',4);sfx('select')}
  else if(jobStage===3&&!driving&&d<1.6){completeCareer('night',420);jobStage=0;jobCount++;message('Ночная доставка выполнена! +420 ₽',5);sfx('reward')}
  return
 }
 if(job==='race'&&jobStage){raceTime-=dt;if(raceTime<=0){jobStage=0;message('Время гонки вышло. Попробуй снова!',3);sfx('fail');return}}
 if(job==='parking'){
 if(!driving||transition||driving.hp<=0||Math.hypot(player.x-target.x,player.z-target.z)>2.0||Math.abs(driving.s)>1.05||Math.abs(Math.sin(driving.a-target.a))>.30){parkingHold=0;return}
 parkingHold+=dt;if(parkingHold>=1.5){completeCareer('parking',180);jobCount++;missionIndex++;parkingHold=0;sfx('reward');message('Парковка выполнена! +180 ₽',3)}return
 }
 if(!driving||transition||driving.hp<=0||Math.hypot(player.x-target.x,player.z-target.z)>=6)return;
 if(job==='delivery'){completeCareer('delivery',150);deliveries++;missionIndex++;message('Доставка выполнена! +150 ₽',3.5);sfx('reward')}
 else if(job==='taxi'){if(Math.abs(driving.s)>2.4){if(msgTime<=0)message('Остановись на метке');return}if(!jobStage){jobStage=1;message('Пассажир в машине · отвези к цели',3);sfx('door')}else{completeCareer('taxi',220);jobStage=0;missionIndex++;jobCount++;message('Поездка завершена! +220 ₽',3);sfx('reward')}}
 else if(!jobStage){jobStage=1;raceTime=55;message('Гонка началась! 55 секунд, три метки',3);sfx('reward')}
 else if(jobStage<3){jobStage++;sfx('select');message('Контрольная точка '+(jobStage-1)+'/3')}
 else{completeCareer('race',350);missionIndex+=4;jobStage=0;raceTime=0;jobCount++;sfx('reward');message('Финиш! +350 ₽',3)}
}
function closePanel(){panel='';root.querySelector('.sheet').hidden=true;clearKeys()}
function buttonHTML(label,act,on=false,disabled=false){return '<button data-action="'+act+'"'+(on?' class="choice-on"':'')+(disabled?' disabled':'')+'>'+label+'</button>'}
function getContact(){
 const p=player;if(!p)return null;
 return contacts.find(n=>!n.down&&!n.hospital&&!n.loaded&&Math.hypot(n.x-p.x,n.z-p.z)<3.15)||null
}
const weaponList=[
 {id:'fist',label:'Кулак',cap:0,reserve:0,cool:.46,radius:1.9,damage:12,mark:'M4 8V5a3 3 0 0 1 6 0V3a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v2a3 3 0 0 1 6 0v11l-5 8H12L4 18 2 13l2-5z M8 8l-1 6 6 5 4-3-6-5V8z'},
 {id:'pistol',label:'Пистолет',cap:18,reserve:36,cool:.42,reload:1.15,radius:24,damage:26,mark:'M1 4h34v3h3v6H21l-2 4h-4l-3 11H3l6-15H1V4zm16 9-2 5h6l2-5h-6z'},
 {id:'automatic',label:'Автомат',cap:22,reserve:66,cool:.16,reload:1.55,radius:30,damage:14,mark:'M0 10h10l6-4h28l2 2h13v3h4v4H43l-4 2-2 12H27l4-13h-6l-4 4h-5l2-7-8 3H0z'},
 {id:'shotgun',label:'Дробовик',cap:6,reserve:12,cool:.82,reload:1.8,radius:16,damage:44,mark:'M0 11h10l9-5h17l2 2h25v4H37l-7 4h-8l-5 6H5l5-9H0z'}
];
let equipped=false,aiming=false,aimPitch=0,ammo=18,shotAt=0,weaponIndex=0,weaponStocks=[],reloadAt=0,reloadIndex=-1,lastShotAt=-1,firePointer=null,lastWeaponIcon='';
function initWeaponInventory(){weaponStocks=weaponList.map(w=>({ammo:w.cap,reserve:w.reserve}));weaponIndex=0;equipped=false;aiming=false;ammo=18;shotAt=reloadAt=0;reloadIndex=-1;lastShotAt=-1;firePointer=null;lastWeaponIcon=''}
function weaponSpec(){return weaponList[ equipped ? weaponIndex : 0]||weaponList[0]}
function weaponLocked(){return !!(driving||transition||panel||(typeof arrestScene!=='undefined'&&arrestScene))}
function selectWeapon(i){if(weaponLocked())return false;if(equipped&&weaponIndex>0&&weaponStocks[weaponIndex])weaponStocks[weaponIndex].ammo=ammo;weaponIndex=(i+weaponList.length)%weaponList.length;equipped=weaponIndex!==0;aiming=equipped;aimPitch=pcView()?lookPitch:0;reloadAt=0;reloadIndex=-1;cameraState=null;if(equipped){ammo=weaponStocks[weaponIndex].ammo;walkYaw=walkYaw??player.a}else ammo=0;sfx('select');return true}
function toggleWeapon(){return selectWeapon(weaponIndex+1)}
function reloadWeapon(){if(weaponLocked()||!equipped||reloadAt>elapsed)return false;const w=weaponSpec(),stock=weaponStocks[weaponIndex];if(!stock||!stock.reserve||ammo>=w.cap)return false;reloadIndex=weaponIndex;reloadAt=elapsed+w.reload;firePointer=null;sfx('reload');return true}
function restockWeapons(){for(let i=1;i<weaponList.length;i++){weaponStocks[i].ammo=weaponList[i].cap;weaponStocks[i].reserve=weaponList[i].reserve}if(equipped)ammo=weaponStocks[weaponIndex].ammo;reloadAt=0;reloadIndex=-1}
function updateWeapon(){if(!equipped&&weaponIndex!==0){if(weaponStocks[weaponIndex])weaponStocks[weaponIndex].ammo=ammo;weaponIndex=0;reloadAt=0;reloadIndex=-1;firePointer=null}
 if(reloadIndex>0&&reloadAt<=elapsed){const w=weaponSpec(),stock=weaponStocks[weaponIndex];if(equipped&&reloadIndex===weaponIndex&&stock){const n=Math.min(w.cap-ammo,stock.reserve);ammo+=n;stock.reserve-=n;stock.ammo=ammo}reloadIndex=-1;reloadAt=0}
 if(firePointer!==null&&!weaponLocked()&&weaponSpec().id==='automatic'&&reloadIndex<0)fireWeapon()
}
// A shared sight line for the reticle, witnesses and shots. Distances are horizontal metres.
let sight=null,hitUntil=0,alarmAt=0;
let cursorAim=null;
function placeCursor(point){
 cursorAim=point;
 const el=root.querySelector('.reticle');
 if(el){el.style.left=(point?point.x*100:50)+'%';el.style.top=(point?point.y*100:50)+'%'}
 canvas.style.cursor=point?'none':''
}
function followMouse(e){
 if(pcView()){if(cursorAim)placeCursor(null);return}
 if(!equipped||!aiming||weaponLocked()||shot||mapOpen){if(cursorAim)placeCursor(null);return}
 const r=canvas.getBoundingClientRect();
 if(r.width&&r.height)placeCursor({x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)})
}
function mouseShot(e){
 if(e.button!==0||(!equipped&&!pcView())||weaponLocked()||shot||mapOpen||firePointer!==null)return;
 e.preventDefault();initAudio();
 if(equipped&&!aiming)toggleAim();
 followMouse(e);firePointer='mouse';fireWeapon()
}
function releaseMouse(){if(firePointer==='mouse')firePointer=null}
function sightLine(yaw){
 const h=groundHeight(player.x,player.z)+1.2;
 if(aiming&&lastView?.foot&&(lastView.aim||cursorAim)){
  const [x,y,z]=lastView.eye;
  const V=view(lastView.eye,lastView.target),P=perspective(canvas.width/canvas.height||1);
  const sx=cursorAim?(2*cursorAim.x-1)/P[0]:0,sy=cursorAim?(1-2*cursorAim.y)/P[5]:0;
  // Transform screen coordinates through camera right, up and forward.
  const X=sx*V[0]+sy*V[1]-V[2],Y=sx*V[4]+sy*V[5]-V[6],Z=sx*V[8]+sy*V[9]-V[10],d=Math.hypot(X,Z)||1;
  const u=X/d,v=Z/d,k=Y/d,t=Math.max(0,(player.x-x)*u+(player.z-z)*v);
  return {x:x+t*u,y:y+t*k,z:z+t*v,u,v,k}
 }
 return {x:player.x,y:h,z:player.z,u:Math.sin(yaw),v:Math.cos(yaw),k:aiming?Math.tan(aimPitch):0}
}
function lineFree(x,z,X,Z){
 const d=Math.hypot(X-x,Z-z);
 for(let t=.24;t<d;t+=.42)if(cameraWall(x+(X-x)*t/d,z+(Z-z)*t/d,.06))return false;
 return true
}
function unobstructed(ray,d){
 if(!lineFree(player.x,player.z,ray.x,ray.z))return false;
 for(let t=.08;t<d;t+=.4){
  const x=ray.x+t*ray.u,z=ray.z+t*ray.v;
  if(cameraWall(x,z,.08)||groundHeight(x,z)>ray.y+t*ray.k)return false
 }
 return true
}
function intersectBox(x,y,z,u,k,v,w,h,l){
 let lo=0,hi=Infinity;
 for(const [a,b,r] of [[x,u,w],[y,k,h],[z,v,l]]){
  if(Math.abs(b)<1e-7){if(Math.abs(a)>r)return null;continue}
  const p=(-r-a)/b,q=(r-a)/b;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(hi<lo)return null
 }
 return lo
}
function traceVehicle(ray,c,range){
 const sn=Math.sin(c.a),cs=Math.cos(c.a),dx=ray.x-c.x,dz=ray.z-c.z;
 const x=dx*cs-dz*sn,z=dx*sn+dz*cs,u=ray.u*cs-ray.v*sn,v=ray.u*sn+ray.v*cs;
 const ext=carExt(c),m=profile(c);
 if(Math.abs(x*v-z*u)>ext.l+.5||x*u+z*v>ext.l+.5)return null;
 const frame=chassis(c),y=ray.y-frame.y+z*frame.pitch-x*frame.roll,k=ray.k+v*frame.pitch-u*frame.roll;
 const tall=['compact','wagon'].includes(c.model),center=engine.centralSeat?.(c);
 const roof=center?1.40:.18+((tall?2.10:1.99)-.18)*m.h,belt=center?1.01:.18+1.05*m.h;
 const nose=(c.model==='sport'?1.32:1.13)*m.l,tail=(tall?2.14:1.73)*m.l;
 const body=intersectBox(x,y-(belt+.18)/2,z,u,k,v,ext.w,(belt-.18)/2,ext.l);
 const cab=intersectBox(x,y-(roof+belt)/2,z+(tail-nose)/2,u,k,v,1.14*m.w,(roof-belt)/2,(tail+nose)/2);
 const d=Math.min(body??Infinity,cab??Infinity);
 if(d>=range)return null;
 const X=x+d*u,Y=y+d*k,Z=z+d*v;
 let pane='',tyre='',driver=false;
 if(cab!==null&&cab<(body??Infinity)&&Y<roof-.066){
  pane=Math.abs(X)>1.14*m.w-.01?(X>0?'left':'right'):Z>0?'front':'rear';
  if(Math.abs(Z+.39*m.l)<.045&&Math.abs(X)>m.w)pane='';
  const sx=center?0:.53*m.w,sz=center?.31:0,t=(sx-x)*u+(sz-z)*v;
  const head=roof-.31-(c.nerves?.duck||0)*.20;
  driver=!!(pane&&c.hasDriver&&!c.driverOut&&!c.officer&&t>=d&&t<range&&t<(body??Infinity)&&Math.abs((sx-x)*v-(sz-z)*u)<.26&&y+k*t>=belt-.02&&y+k*t<head+.17)
 }else if(Y<wheelRadius(c)*1.95&&Math.abs(X)>ext.w*.81&&Math.abs(Math.abs(Z)-1.57*m.l)<.39)tyre=(X>0?'L':'R')+(Z>0?'F':'B');
 const partner=c.ambulance&&c.hasDriver&&rescue?.car===c&&pane&&X<0&&Y>=belt-.02&&Math.abs(Z)<.49;
 return {car:c,d,pane,tyre,driver:driver&&!partner,partner,x:c.x+cs*X+sn*Z,y:Y,z:c.z-sn*X+cs*Z}
}
function traceStreet(ray,range,melee=false){
 let best=range,result=null;
 for(const c of cars){
  if(Math.hypot(c.x-ray.x,c.z-ray.z)>best+3)continue;
  const q=traceVehicle(ray,c,best);if(q){best=q.d;result=q}
 }
 for(const o of [...peds,...combatOfficers()]){
  if(o.state==='dead'||o.loaded||o.onCot||o.eviction||o.pose==='seatExit')continue;
  const dx=o.x-ray.x,dz=o.z-ray.z,t=dx*ray.u+dz*ray.v;
  if(t<=0||t>=best||Math.abs(dx*ray.v-dz*ray.u)>(melee?.78:.36))continue;
  const h=ray.y+t*ray.k-groundHeight(o.x,o.z);
  if(!melee&&(h<.02||h>(o.down?.72:o.cower>0?1.32:1.86)))continue;
  best=t;result={person:o,d:t}
 }
 for(const o of props){
  if(!o.alive||Math.abs(o.x-ray.x)>range+2||Math.abs(o.z-ray.z)>range+2)continue;
  const fence=o.type==='fence',h=o.type==='lamp'?5:fence?1.32:1.07;
  const d=intersectBox(ray.x-o.x,melee?0:ray.y-groundHeight(o.x,o.z)-h*.5,ray.z-o.z,ray.u,melee?0:ray.k,ray.v,fence?1.91:o.type==='lamp'?.15:o.r,h*.5,fence?.1:o.type==='lamp'?.15:o.r);
  if(d!==null&&d<best){best=d;result={prop:o,d}}
 }
 return result&&unobstructed(ray,best)?result:null
}
function breakImpact(q,w){
 const c=q.car;
 c.glass??={};c.flats??={};
 const broken=q.pane&&!c.glass[q.pane];
 if(q.pane)c.glass[q.pane]=true;
 if(q.tyre)c.flats[q.tyre]=true;
 if(!q.pane&&!q.tyre)scar(c,q.x,q.z,q.y,.048,true);
 if(!q.pane||broken)shards(q.x,q.y,q.z,broken?9:4,broken?'glass':q.tyre?'rubber':'steel',c.col);
 damage(c,q.pane?1:Math.max(1,Math.round(w.damage*.18)),zoneAt(c,q.x,q.z));
 if(!c.hasDriver&&!c.officer&&c.hp>0){c.alarm=5;c.beep=0}
 if(q.partner)c.partnerHP=Math.max(0,(c.partnerHP??100)-w.damage*2);
 if(q.driver){
  driverDamage(c,w.damage*2);
  c.flinch=.35;
  if(c.driverOut){
   c.driverOut=true;c.ai=false;c.pursuit=false;c.nerves=null;c.alarm=4;c.beep=0;
   c.coast=Math.abs(c.s)>.1;c.slump=0;
   if(c.racer)c.racer=false;
   raiseWanted(c.cop?2:1);return
  }
 }
 if(c.cop)raiseWanted(1);
 if(c.ai)frighten(c,true)
}
// Close combat uses the same timing for the rendered pose and the contact check.
let guardId=null;
function nearbyTarget(p){
 return !p.down&&!p.eviction&&!p.bail&&p.pose!=='seatExit'&&Math.hypot(p.x-player.x,p.z-player.z)<2.65
}
function propDistance(o,x,z){
 return o.type==='fence'?Math.hypot(Math.max(0,Math.abs(o.x-x)-1.9),Math.max(0,Math.abs(o.z-z)-.09)):Math.hypot(o.x-x,o.z-z)-o.r
}
function closeFightTarget(){
 let best=Infinity,chosen=null;
 function consider(o,prop){
  const x=prop&&o.type==='fence'?clamp(player.x,o.x-1.9,o.x+1.9):o.x;
  const dx=x-player.x,dz=o.z-player.z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
  const reach=prop?propDistance(o,player.x,player.z):d;
  const angle=Math.abs(turn(player.a,a));
  if(reach>2.16||angle>1.46||!lineFree(player.x,player.z,x,o.z))return;
  const score=reach+.53*angle;
  if(score<best){best=score;chosen={a,o,prop}}
 }
 for(const p of [...peds,...combatOfficers()])if(nearbyTarget(p))consider(p,false);
 for(const o of props)if(o.alive&&propDistance(o,player.x,player.z)<2.1)consider(o,true);
 return chosen
}
function punch(){
 if(player.guard||player.stagger>0||player.fist)return false;
 const target=closeFightTarget(),chain=elapsed<(player.comboUntil||0)?((player.combo||0)%3)+1:1;
 player.combo=chain;player.comboUntil=elapsed+.89;
 const duration=chain===3?.56:.35;
 player.fist={time:0,duration,chain,angle:target?.a??player.a,side:chain===2?1:-1};
 shotAt=elapsed+duration;return true
}
function contactPunch(f){
 const ray={x:player.x,z:player.z,y:groundHeight(player.x,player.z)+1.08,u:Math.sin(f.angle),v:Math.cos(f.angle),k:0};
 const q=traceStreet(ray,1.66,true),heavy=f.chain===3;
 sfx('punch',.65,player);
 if(q?.prop){strikeProp(q.prop,heavy?42:19,f.angle);return}
 const p=q?.person;if(!p)return;
 if(p.police){officerHit(p,heavy?37:16);return}
 if(!wanted||heat<16)raiseWanted(1);
 wound(p,heavy?26:14,player,heavy?6:3);if(p.hp<=32)return;
 p.balance=elapsed<(p.balanceUntil||0)?p.balance:0;p.balance+=heavy?2:1;p.balanceUntil=elapsed+1.64;
 p.talk=0;p.cower=0;p.listen=null;p.counter=null;p.fist=null;
 p.fearX=player.x;p.fearZ=player.z;
 p.a=f.angle+Math.PI;p.active=false;p.guard=false;p.pose=null;
 if(p.balance>=3){
  p.down=2.65;p.balance=0;p.recoil=0;p.fear=3.5;knockDown(p,player,heavy?6:3)
 }else{
  p.recoil=.27;p.pushAngle=f.angle;p.push=heavy?3.5:1.75;
  p.counter=p.brave??(p.brave=rnd()<.48);
  p.fear=p.counter?0:3.2;
 }
 for(const o of peds)if(o!==p&&!o.down&&!o.eviction&&!o.bail&&Math.hypot(p.x-o.x,p.z-o.z)<6)scarePed(o,false);
 shake=Math.max(shake,heavy?.16:.07)
}
function fightStep(dt){
 if(weaponLocked()||equipped||mapOpen){player.fist=null;player.guard=false;guardId=null;return}
 const f=player.fist;if(!f)return;
 f.time+=dt;
 player.a+=turn(player.a,f.angle)*(1-Math.exp(-dt*23));
 if(!f.done&&f.time<f.duration*.46){
  const aim=closeFightTarget();
  if(aim&&!aim.prop&&Math.hypot(player.x-aim.o.x,player.z-aim.o.z)>1.18){
   const x=player.x+Math.sin(f.angle)*dt*2.15,z=player.z+Math.cos(f.angle)*dt*2.15;
   if(!solid(x,z,null,.45)){player.x=x;player.z=z}
  }
 }
 if(!f.done&&f.time>=f.duration*.46){f.done=true;contactPunch(f)}
 if(f.time>=f.duration){player.fist=null;if(f.next&&f.chain<3)punch()}
}
function fightBack(p,dt){
 if(p.down||p.eviction||p.bail){p.fist=null;p.counter=false;p.recoil=0;return false}
 if(p.recoil>0){
  p.recoil=Math.max(0,p.recoil-dt);
  const step=p.push*dt;p.push*=Math.exp(-dt*6);
  const x=p.x+Math.sin(p.pushAngle)*step,z=p.z+Math.cos(p.pushAngle)*step;
  if(pedDynamicFree(p,x,z)){p.x=x;p.z=z}
  return true
 }
 if(!p.counter&&!p.fist)return false;
 const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);
 if(equipped||weaponLocked()||d>2.38||p.fear>0||approachingCar(p)){
  p.fist=null;p.counter=false;scarePed(p,false);return false
 }
 p.a=Math.atan2(dx,dz);p.active=false;
 if(!p.fist)p.fist={time:0,duration:.85,chain:1,side:1};
 const f=p.fist;f.time+=dt;
 if(!f.done&&f.time>=.43){
  f.done=true;
  const blockedBlow=player.guard&&Math.abs(turn(player.a,p.a+Math.PI))<1.38;
  if(d<1.66&&lineFree(p.x,p.z,player.x,player.z)&&!cars.some(c=>nearCar(p.x+dx*.5,p.z+dz*.5,c,.1))){
   sfx('punch',.5,p);
   if(!blockedBlow){hurtPlayer(7);player.stagger=.18;player.shove=p.a}
   else shake=Math.max(shake,.055)
  }
 }
 if(f.time>=f.duration){p.counter=false;p.fist=null;p.fear=3;p.fearX=player.x;p.fearZ=player.z}
 return true
}
function inertia(p,heading,speed,dt,playerControl=false){
 const prevX=p.velX||0,prevZ=p.velZ||0,tx=Math.sin(heading)*speed,tz=Math.cos(heading)*speed;
 const tau=speed<.01?.082:playerControl?.116:.14;
 const factor=1-Math.exp(-dt/tau);
 p.velX=prevX+(tx-prevX)*factor;p.velZ=prevZ+(tz-prevZ)*factor;
 const v=Math.hypot(p.velX,p.velZ);
 p.lean=clamp(((p.velX-prevX)*Math.cos(p.a)-(p.velZ-prevZ)*Math.sin(p.a))/Math.max(.001,dt)*.006,-.17,.17);
 return {speed:v<.055?0:v,heading:v<.055?heading:Math.atan2(p.velX,p.velZ)}
}
function fireWeapon(){
 if(!equipped&&player.fist&&player.fist.time>player.fist.duration*.52&&!weaponLocked()){
  player.fist.next=true;return true
 }
 if(weaponLocked()||shotAt>elapsed||reloadIndex>=0)return false;const w=weaponSpec(),isFist=w.id==='fist',yaw=(!isFist&&aiming)?(walkYaw??player.a):player.a;
 if(isFist)return punch();
 if(ammo<=0){if(!reloadWeapon())message('Нет патронов');return false}
 ammo--;weaponStocks[weaponIndex].ammo=ammo;sfx(w.id==='pistol'?'shot':w.id,1,player);if(wanted===0||heat<16)raiseWanted(1);
 lastShotAt=elapsed;shotAt=elapsed+w.cool;
 const q=traceStreet(sightLine(yaw),w.radius);
  for(const p of peds)if(!p.down&&!p.eviction&&Math.hypot(p.x-player.x,p.z-player.z)<34)scarePed(p,true);
  for(const c of cars)if(c.ai&&Math.hypot(c.x-player.x,c.z-player.z)<14&&lineFree(c.x,c.z,player.x,player.z))frighten(c,false);
  if(q?.car)breakImpact(q,w);
  if(q?.prop)strikeProp(q.prop,w.damage,yaw);
  if(q)hitUntil=elapsed+.14;
 const hit=q?.person;
 if(hit){
  if(hit.police)officerHit(hit,w.damage);
  else{
   wound(hit,w.damage,{x:player.x,z:player.z,a:yaw},5);if(hit.hp<=32)return true;hit.down=4.5;hit.hitFlash=.28;hit.vx=hit.vz=0;
   knockDown(hit,{x:player.x,z:player.z,a:yaw},w.id==='shotgun'?9:5)
  }
 }
 return true
}
// Civilian response is latched once per incident, independent of render rate.
function scarePed(p,gunshot){
 if(p.down||p.eviction||p.bail)return;
 if(!(p.fear>0))p.cower=gunshot?.23+rnd()*.23:.55+rnd()*.45;
 p.fear=Math.max(p.fear||0,gunshot?5.4:3.2);
 p.fearX=player.x;p.fearZ=player.z;p.talk=0;p.navGoal=null
}
function frighten(c,direct){
 if(!c.ai||!c.hasDriver||c.driverOut||c.hp<=0||c.bail||c.crash&&!direct)return;
 if(!c.nerves){
  c.temper??=rnd();
  const mode='swerve';
  c.nerves={age:0,left:3.8,delay:.18+.38*rnd(),mode,direct:false,duck:0,look:0};
 }
 const n=c.nerves;
 n.left=Math.max(n.left,direct?5.2:3);
 if(direct&&!n.direct){n.direct=true;n.delay=Math.min(n.delay,.23);n.mode=c.temper<.23?'yield':c.temper<.48?'bail':c.temper<.84?'swerve':'rush'}
}
function observeStreet(dt){
 if(!aiming||!equipped||weaponLocked()){sight=null;return}
 const q=traceStreet(sightLine(walkYaw??player.a),weaponSpec().radius);
 if(!q||q.prop){sight=null;return}
 const who=q.car||q.person;
 if(sight?.who!==who)sight={who,time:0};
 sight.time+=dt;
 if(sight.time<.21)return;
 if(q.car?.ai)frighten(q.car,true);
 if(q.person&&!q.person.police)scarePed(q.person,false);
 if(sight.time>.62&&!wanted&&(q.person||q.car?.hasDriver)&&cars.some(c=>c.cop&&!c.control&&!c.driverOut&&c.hp>0&&Math.hypot(c.x-player.x,c.z-player.z)<25&&canSeePlayer(c.officer||c)))raiseWanted(1)
}
// Secondary impacts refresh the reaction only if they are stronger.
function collisionReaction(c,source,force){
 if(!c||!c.ai||!c.hasDriver||c.driverOut||c.bail||c===driving||force<1.6)return;
 if(c.crash&&c.crash.force>=force&&c.crash.age<1.5)return;
 const side=(source.x-c.x)*Math.cos(c.a)-(source.z-c.z)*Math.sin(c.a);
 const personality=c.temper??(c.temper=rnd());
 const mode=force>=8||c.hp<32||c.driverHP<24?'flee':force>=4?'inspect':'protest';
 const kind=personality<.24?'report':personality<.48?'fight':personality<.69?'argue':null;
 c.crash={mode,kind,culprit:source===driving,force,age:0,side:side<0?-1:1,source,look:0,duck:0,attempt:0};
 c.flinch=.48;c.brake=1;c.nerves=null;c.giveWay=0;c.wait=0;
 c.hornAt=elapsed+4;c.hazards=mode==='protest'?2.4:10;
 if(force>5)for(const p of peds){
  if(!p.down&&!p.bail&&!p.eviction&&Math.hypot(p.x-c.x,p.z-c.z)<7){
   p.fearX=c.x;p.fearZ=c.z;p.fear=2.7;p.talk=0;p.cower=.25
  }
 }
}
function afterCollision(c,dt){
 const event=c.crash;
 if(!event)return;
 if(!c.ai||!c.hasDriver||c.driverOut||c.nerves?.direct){c.crash=null;return}
 event.age+=dt;
 event.duck=mixStep(event.duck,event.age<.45?.86:0,dt,.12);
 event.look=mixStep(event.look,event.age>.36?event.side*.98:0,dt,.16);
 if(!event.horn&&event.age>.27){
  event.horn=true;if(Math.hypot(c.x-player.x,c.z-player.z)<32)sfx('horn',.72,c)
 }
 if(c.recover>0)return;
 c.brake=1;
 if(Math.abs(c.s)>.12){
  c.s=Math.sign(c.s)*Math.max(0,Math.abs(c.s)-8*dt);
  if(c.s)moveCar(c,dt);
  return
 }
 c.s=0;c.accel=0;
 if(event.mode==='protest'){
  if(event.age>1.85){c.crash=null;c.brake=0;c.displaced=true}
  return
 }
 if(event.age<1.25||event.attempt>elapsed||Math.hypot(c.kx||0,c.kz||0)>.18)return;
 event.attempt=elapsed+.4;
 if(bailOut(c,event)){
  c.crash=null;c.hazards=14
 }else if(event.age>6&&c.hp>0){
  c.crash=null;c.brake=0;c.displaced=true
 }
}
function checkWreck(p,dt){
 const event=p.inspect;
 if(!event)return false;
 const c=event.car;
 if(p.down||p.fear>0||p.recoil>0||p.counter||c===driving||Math.abs(c.s)>.45||approachingCar(p)||equipped&&Math.hypot(player.x-p.x,player.z-p.z)<8){
  p.inspect=null;p.gesture=0;
  if(!p.down&&!p.counter&&!p.recoil){p.fear=3;p.fearX=c.x;p.fearZ=c.z}
  return false
 }
 event.age+=dt;
 const point=event.age<1.2?c:event.source;
 p.a+=turn(p.a,Math.atan2(point.x-p.x,point.z-p.z))*Math.min(1,dt*7);
 p.active=false;p.gesture=event.age<1.2?0:Math.sin(Math.PI*clamp((event.age-1.2)/2.4,0,1));
 if(event.age>=8){p.inspect=null;p.gesture=0;attachSidewalk(p)}
 return true
}
function bailOut(c,incident=null){
 const spot=[exitSpot(c,1),exitSpot(c,-1)].find(o=>o&&Math.hypot(o.x-player.x,o.z-player.z)>.87&&pedDynamicFree(null,o.x,o.z));
 if(!spot)return false;
 const seat=driverSeat(c),sill=personAt(c,spot.side,.18,1.55);
 const p={...driverLook(c),...seat,pose:'seatExit',poseBlend:1,a:c.a,walk:0,v:1.55,active:false,bail:{c,seat,sill,spot,t:0,incident},car:c};
 inheritDriver(c,p);c.bail=true;c.hasDriver=false;c.ai=false;c.s=0;c.nerves=null;c.doorSide=spot.side;
 peds.push(p);sfx('dooropen',.38,c);return true
}
function stepExit(p,dt){
 const b=p.bail,{c,seat,sill,spot}=b,t=b.t=Math.min(1,b.t+dt/1.14);
 c.door=1.09*smooth01(t/.27)*(1-smooth01((t-.75)/.25));
 if(t<.56)lerpPerson(p,seat,sill,smooth01((t-.17)/.39));else lerpPerson(p,sill,spot,smooth01((t-.56)/.24));
 p.poseBlend=1-smooth01((t-.38)/.4);
 if(t>=1){
  c.bail=false;c.door=0;c.alarm=3;c.beep=0;p.car=null;p.bail=null;p.pose=null;
  if(b.incident?.mode==='inspect'){p.inspect={car:c,age:0,source:b.incident.source,kind:b.incident.kind,culprit:b.incident.culprit};p.active=false}
  else{p.fear=6;p.fearX=b.incident?c.x:player.x;p.fearZ=b.incident?c.z:player.z;p.active=true}
  sfx('door',.42,c)
 }
}
function tickIncident(c,dt){
 c.hazards=Math.max(0,(c.hazards||0)-dt);afterCollision(c,dt);
 c.flinch=Math.max(0,(c.flinch||0)-dt);
 if(c.alarm>0){
  c.alarm=Math.max(0,c.alarm-dt);c.beep-=dt;
  if(c.beep<=0&&elapsed>=alarmAt&&Math.hypot(player.x-c.x,player.z-c.z)<29){sfx('horn',.32,c);alarmAt=elapsed+.42;c.beep=.83}
 }
 if(c.driverOut){
  c.slump=Math.min(1,c.slump+dt*2.35);
  if(c.coast&&c.recover<=0){
   c.s*=Math.exp(-dt*1.35);c.brake=.28;
   if(Math.abs(c.s)<.32){c.coast=false;c.s=0}else moveCar(c,dt)
  }
  return
 }
 const n=c.nerves;if(!n)return;
 if(!c.ai||c.hp<=0){c.nerves=null;return}
 n.age+=dt;n.left-=dt;
 const angle=turn(c.a,Math.atan2(player.x-c.x,player.z-c.z));
 n.look=mixStep(n.look,n.age<1.6?clamp(angle,-.95,.95):0,dt,.13);
 n.duck=mixStep(n.duck,n.age<.61||c.flinch>0?1:0,dt,.11);
 if(n.left<=0){c.nerves=null;c.brake=0;return}
 if(n.age<n.delay)return;
 if(!n.started){n.started=true;if(n.direct&&elapsed>=alarmAt){sfx('horn',.47,c);alarmAt=elapsed+.7}}
 if(n.mode==='bail'&&Math.abs(c.s)<.35&&n.age>.64){
  if(!bailOut(c))n.mode='yield';return
 }
 if(n.mode==='yield'&&n.age>2.4)n.mode='swerve';
 if(n.mode==='swerve'&&!n.tried&&!c.laneOffset){
  n.tried=requestLane(c)||n.age>1.3
 }
}
function dangerSpeed(c,speed,following){
 const n=c.nerves;
 if(!n?.started)return speed;
 if(n.mode==='yield'||n.mode==='bail'||n.age<n.delay+.17)return 0;
 if(following)return speed;
 if(n.mode==='rush'||n.mode==='swerve'){
  const bend=Math.abs(turn(c.a,getRoute(c.route,c.progress+9).a));
  if(bend<.26)return (n.mode==='rush'?12.8:10.4)*(1-.26*wetness)
 }
 return speed
}
function streetContact(c,next){
 if(driving||!nearCar(player.x,player.z,next,c.nerves?.mode==='rush'?.39:.7))return false;
 if(!transition&&!arrestScene&&c.nerves?.mode==='rush'&&c.nerves.started&&c.s>4.5){
  hurtPlayer(Math.round(Math.min(38,c.s*2.6)));
  const side=Math.sign((player.x-c.x)*Math.cos(c.a)-(player.z-c.z)*Math.sin(c.a))||1;
  player.stagger=.44;player.shove=c.a+side*1.05;c.s*=.22;c.nerves.mode='yield';c.nerves.age=.6
 }
 return true
}
function clearCabinDamage(c){
 c.scars=[];c.brokenLights={}; c.flats={};c.glass={};c.alarm=0;c.flinch=0;c.nerves=null;c.driverOut=false;c.slump=0;c.coast=false;c.driverHP=50
}
function signalLamps(out,c){
 const danger=c.hazards>0||c.alarm>0||c.driverOut||c.nerves?.started&&['yield','bail'].includes(c.nerves.mode);
 const side=danger?0:c.laneOffset&&Math.abs(c.laneGoal-c.laneOffset)>.10?Math.sign(c.laneGoal-c.laneOffset):0;
 const reverse=c.s<-.15;
 if(!reverse&&(!(danger||side)||elapsed%.78>.38))return;
 const start=out.length,prev=foundationHeight;foundationHeight=0;
 try{
  for(const s of [-1,1]){
   if(reverse)local(out,c,s*.59,.93,-2.62+Math.min(.45,c.rear*.007),.19,.108,.056,'#f8f6df');
   if(!(danger||side)||elapsed%.78>.38||side&&side!==s)continue;
   local(out,c,s*1.02,.92,2.52-Math.min(.48,c.front*.007),.21,.12,.095,'#ffb02d');
   local(out,c,s*1.02,.9,-2.57+Math.min(.45,c.rear*.007),.25,.12,.095,'#ffb02d')
  }
 }finally{foundationHeight=prev}
 alignCar(out,start,c,chassis(c),[])
}
// A vehicle has one controller. The chassis flags remain intact after a theft.
let calls=new Map(),rescue=null,nextUnit=0,medicalLog=[],contactHomes=contacts.map(n=>({...n}));
function condition(hp){return hp<=0?'dead':hp<=14?'unconscious':hp<=32?'critical':hp<100?'wounded':'healthy'}
function callAid(p){
 if(!p||p.loaded||p.hospital||p.stable||p.leaveVan)return;
 if(!calls.has(p)){
  calls.set(p,{p,since:elapsed,retry:0});
  let witness=peds.find(o=>o!==p&&!o.down&&!o.bail&&!o.medic&&!o.eviction&&Math.hypot(o.x-p.x,o.z-p.z)<15);
  for(const o of peds){
   if(o===p||o===witness||o.down||o.bail||o.medic||o.eviction||Math.hypot(o.x-p.x,o.z-p.z)>9)continue;
   if(rnd()<.48){o.fearX=p.x;o.fearZ=p.z;o.fear=3.6;o.cower=.45}
   else o.witness={p,until:elapsed+1.6+rnd()*3}
  }
  if(witness){witness.witness={p,until:elapsed+2.8};witness.gesture=.87}
 }
}
function wound(p,d,source,force=2){
 if(!p||p.hospital||p.loaded||p.state==='dead'||d<=0)return;
 p.hp=Math.max(0,(p.hp??100)-Math.max(0,d));p.state=condition(p.hp);p.hitFlash=.32;
 p.stable=false;p.hurtAt=elapsed;p.limp=p.hp<65;
 if(p.hp<=32){
  p.kneel=false;p.down=Infinity;p.active=false;p.fist=null;p.counter=false;p.fallen=p.hp===0;
  if(!p.seatedIn&&!p.rag&&!p.onCot)knockDown(p,source||{x:p.x,z:p.z,a:p.a},force);
  callAid(p)
 }
}
function occupant(c){
 if(!c.occupant)c.occupant={...driverLook(c),hp:(c.driverHP??50)*2,walk:0,v:1.55,active:false};
 const o=c.occupant;Object.assign(o,driverSeat(c),{a:c.a,seatedIn:c});o.state=condition(o.hp);return o
}
function driverDamage(c,d){
 if(!c.hasDriver||c===driving||c.control||c.officer||c.driverOut)return;
 const o=occupant(c);wound(o,d,c);c.driverHP=o.hp/2;c.flinch=.4;
 if(o.hp<=32){
  Object.assign(c,{driverOut:true,ai:false,pursuit:false,nerves:null,crash:null,alarm:4,beep:0,coast:Math.abs(c.s)>.1,slump:0,racer:false,hazards:25})
 }
}
function inheritDriver(c,p){
 const old=c.occupant;
 p.hp=old?.hp??(c.driverHP??50)*2;p.state=condition(p.hp);p.limp=p.hp<65;p.fallen=p.hp===0;
 if(old&&calls.has(old)){
  const entry=calls.get(old);calls.delete(old);entry.p=p;calls.set(p,entry)
 }
 p.seatedIn=null;c.occupant=null;return p
}
function incapacitated(p,dt){
 if(!p.down||p.hp>32)return false;
 p.downAge=(p.downAge||0)+dt;
 if(p.rag&&p.downAge<4&&!p.onCot)stepRag(p,dt);
 if(!p.stable&&!p.loaded&&!p.onCot)callAid(p);
 return true
}
function bystander(p,dt){
 const w=p.witness;
 if(!w)return false;
 if(elapsed>w.until||p.down||p.recoil||p.bail||approachingCar(p)){
  p.witness=null;p.gesture=0;return false
 }
 p.active=false;p.a+=turn(p.a,Math.atan2(w.p.x-p.x,w.p.z-p.z))*Math.min(1,dt*6);
 if(w.p.hp<=32)callAid(w.p);
 return true
}
function dispute(p,dt){
 const e=p.inspect;if(!e||!e.kind)return false;
 const d=Math.hypot(player.x-p.x,player.z-p.z);
 if(p.down||p.recoil>0||p.fear>0||equipped||approachingCar(p)){p.inspect=null;p.gesture=0;return false}
 e.age+=dt;p.active=false;
 const target=e.culprit?player:e.source;
 p.a+=turn(p.a,Math.atan2(target.x-p.x,target.z-p.z))*Math.min(1,dt*7);
 p.gesture=.55+.4*Math.sin(e.age*6);
 if(!e.spoke&&d<16){
  message(e.kind==='report'?'Водитель: «Алло, тут авария!»':e.culprit?'Водитель: «Ты куда смотришь?!»':'Водитель: «Да что ж такое!»',2);
  e.spoke=true
 }
 if(e.kind==='report'&&e.age>1.8&&!e.reported){
  e.reported=true;if(e.culprit)raiseWanted(1);
  for(const person of peds)if(person.down&&person.hp<=32&&Math.hypot(p.x-person.x,p.z-person.z)<25)callAid(person)
 }
 if(e.kind==='fight'&&e.culprit&&!driving&&!transition&&d<9){
  if(d<1.53){p.inspect=null;p.counter=true;p.gesture=0;return false}
  walkPed(p,player,dt,2.4,true)
 }
 if(e.age>9){p.inspect=null;p.gesture=0;attachSidewalk(p)}
 return true
}
// Road and pavement searches use the same surface and colliders as the simulation.
// Grid edges are checked at their midpoints too. No direct fallback through buildings.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hospitalBay={x:-130,z:-58};
function rescuePath(start,end,van=null,stop=1,strict=false){
 const step=van?3:1,open=[],seen=new Map(),cache=new Map();
 const id=(x,z)=>x*4096+z,dist=(x,z)=>Math.hypot(x-end.x,z-end.z);
 const nearCars=cars.filter(c=>c!==van&&(strict||!van||Math.abs(c.s)<.4));
 // Bucket the static map once per search instead of scanning the city per edge.
 const cells=new Map(),cell=(x,z)=>Math.floor(x/12)*4096+Math.floor(z/12);
 function index(o,w,d,type){
  for(let i=Math.floor((o.x-w)/12);i<=Math.floor((o.x+w)/12);i++)
   for(let j=Math.floor((o.z-d)/12);j<=Math.floor((o.z+d)/12);j++){
    const k=i*4096+j;
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push({o,w,d,type})
   }
 }
 for(const b of buildings)index(b,b.w*.5+(van?1.6:.31),b.d*.5+(van?1.6:.31),0);
 for(const b of obstacles)index(b,b.r+(van?1.4:.31),b.r+(van?1.4:.31),1);
 for(const o of props)if(o.alive)index(o,4,4,2);
 for(const o of nearCars)index(o,6,6,3);
 function cost(x,z){
  const k=id(Math.round((x-start.x)*2),Math.round((z-start.z)*2));if(cache.has(k))return cache.get(k);
  let cost=1;
  if(van&&!isRoad(x,z)||!isLand(x,z))cost=Infinity;
  else for(const {o,w,d,type} of cells.get(cell(x,z))||[]){
   if(Math.abs(x-o.x)>=w||Math.abs(z-o.z)>=d)continue;
   if(type===3){if(nearCar(x,z,o,van?2.36:.35))cost=van&&!strict?10:Infinity}
   else if(!type||type===1&&Math.hypot(x-o.x,z-o.z)<w||type===2&&propDistance(o,x,z)<(van?1.55:.31)){cost=Infinity;break}
  }
  cache.set(k,cost);return cost
 }
 function push(n){
  let i=open.length;open.push(n);
  while(i>0){const j=(i-1)>>1;if(open[j].f<=n.f)break;open[i]=open[j];i=j}
  open[i]=n
 }
 function pop(){
  const n=open[0],last=open.pop();if(!open.length)return n;
  let i=0;while(i*2+1<open.length){let j=i*2+1;if(j+1<open.length&&open[j+1].f<open[j].f)j++;
   if(last.f<=open[j].f)break;open[i]=open[j];i=j}
  open[i]=last;return n
 }
 const root={x:start.x,z:start.z,g:0,f:0};push(root);
 let best=root,bd=gap(root,end);
 for(let i=0;open.length&&i<(van?4600:1450);i++){
  const a=pop(),d=gap(a,end);
  const key=id(Math.round((a.x-root.x)/step),Math.round((a.z-root.z)/step));if(a.g>(seen.get(key)??Infinity)+1e-6)continue;
  if(d<bd){bd=d;best=a}
  if(d<=stop&&(!van||!carHit(a.x,a.z,a.a??van.a,van)&&!solid(a.x-3.5*Math.sin(a.a??van.a),a.z-3.5*Math.cos(a.a??van.a),van,.49))){best=a;break}
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   if(!dx&&!dz)continue;
   const x=a.x+dx*step,z=a.z+dz*step,key=id(Math.round((x-root.x)/step),Math.round((z-root.z)/step));
   const base=a.g+step*(dx&&dz?1.414:1);
   if(base>=(seen.get(key)??Infinity))continue;
   const weight=Math.max(cost(x,z),cost((x+a.x)/2,(z+a.z)/2));
   if(!Number.isFinite(weight))continue;
   const heading=Math.atan2(dx,dz),g=base+(weight-1)*step+(a.a===undefined?0:Math.abs(turn(a.a,heading))*(van?1.4:.15));
   if(g>=(seen.get(key)??Infinity))continue;
   seen.set(key,g);push({x,z,g,a:heading,f:g+dist(x,z)*1.12,parent:a})
  }
 }
 const path=[];for(let n=best;n.parent;n=n.parent)path.push({x:n.x,z:n.z});
 return path.reverse()
}
function yieldToRescue(c,dt){
 for(const o of cars){
  if(!o.ai||o.crash||o.nerves||gap(c,o)>19)continue;
  const x=o.x-c.x,z=o.z-c.z,cs=Math.cos(c.a),sn=Math.sin(c.a);
  if(x*sn+z*cs<0)continue;
  if(Math.abs(x*cs-z*sn)<3.2&&Math.cos(o.a-c.a)>.72){
   if(!o.laneOffset&&elapsed>(o.emsTry||0)){o.emsTry=elapsed+.8;requestLane(o)}
   if(!o.laneOffset)o.yieldUntil=elapsed+.7
  }else if(Math.abs(Math.cos(o.a-c.a))<.45&&gap(c,o)>6)o.yieldUntil=elapsed+.7
 }
}
function ambulanceDrive(u,end,stop,dt){
 const c=u.car;c.siren=true;
 if(elapsed>(u.warn||0)){u.warn=elapsed+.28;yieldToRescue(c,dt)}
 if(!u.path){
  if(elapsed<(u.retry||0))return false;
  u.path=rescuePath(c,end,c,stop,u.reroute%2===1);u.retry=elapsed+.8
 }
 while(u.path.length&&gap(c,u.path[0])<.88)u.path.shift();
 if(!u.path.length){
  c.s=0;c.steer=0;
  if(gap(c,end)<(u.phase==='return'?9:40))return true;
  u.path=null;u.reroute++;return false
 }
 const q=u.path[0],angle=Math.atan2(q.x-c.x,q.z-c.z),delta=turn(c.a,angle);
 const limit=Math.min(u.path.length===1?4:14,Math.max(3,(gap(c,end)-stop)*.95));
 const speed=mixStep(Math.max(c.s,0),limit,dt,.4);
 const distance=Math.min(speed*dt,gap(c,q)),a=c.a+clamp(delta,-3.3*dt,3.3*dt);
 let moved=false;
 for(const offset of [0,.48,-.48,.93,-.93]){
  const dir=angle+offset,x=c.x+Math.sin(dir)*distance,z=c.z+Math.cos(dir)*distance;
  if(!isRoad(x,z)||carHit(x,z,a,c)||occupiedByWalker(c,{x,z,a},.32))continue;
  c.x=x;c.z=z;c.a=a;c.s=speed;c.steer=clamp(delta,-.5,.5);moved=true;break
 }
 u.stuck=(u.stuck||0)+dt;
 if(!moved)c.s=0;
 if(u.path.length!==u.lastLength){u.stuck=0;u.lastLength=u.path.length}
 if(u.stuck>1.8){
  u.path=null;u.stuck=0;u.reroute++;c.s=0;
  if(gap(c,end)<(u.phase==='return'?10:29))return true
 }
 return false
}
function medicWalk(p,end,dt,speed=3.7,stop=1){
 const d=gap(p,end);if(d<=stop){p.active=false;return true}
 if(!p.routeFoot||!p.destination||gap(p.destination,end)>1.4||p.stuck>.7){
  p.destination={x:end.x,z:end.z};p.routeFoot=rescuePath(p,end,null,Math.max(.7,stop));p.stuck=0
 }
 const path=p.routeFoot;
 while(path.length&&gap(p,path[0])<.22)path.shift();
 const q=path[0]||end,h=Math.atan2(q.x-p.x,q.z-p.z),step=Math.min(gap(p,q),speed*dt);
 for(const offset of [0,.52,-.52,1.08,-1.08]){
  const a=h+offset,x=p.x+Math.sin(a)*step,z=p.z+Math.cos(a)*step;
  if(solid(x,z,null,.27))continue;
  p.x=x;p.z=z;p.a+=turn(p.a,a)*Math.min(1,dt*12);p.active=true;p.walk+=step*3.4;p.stuck=offset?p.stuck+dt:0;return false
 }
 p.stuck+=dt;p.active=false;return false
}

function medicAt(c,i){
 return {...personAt(c,i?-1:1,0,.42),a:c.a,car:c,hp:i?(c.partnerHP??100):c.driverHP*2,state:condition(i?(c.partnerHP??100):c.driverHP*2),medic:true,responder:true,v:1.75,walk:0,col:'#137a7c',skin:i?'#b58161':'#e3ae82'}
}
function stageAid(u,phase){
 u.phase=phase;u.age=0;u.path=null;u.retry=0;u.stuck=0;u.lastLength=-1;
 for(const m of u.team){m.routeFoot=null;m.active=false;m.kneel=false;m.compress=false}
}
function freeCrew(u){
 const c=u.car;
 c.siren=false;c.rearOpen=0;c.crewDoor=false;c.door=0;
 for(const m of u.team){
  if(!peds.includes(m))continue;
  m.responder=false;m.kneel=false;m.pose=null;m.car=null;m.fear=3;m.fearX=c.x;m.fearZ=c.z;attachSidewalk(m)
 }
 const p=u.job?.p;
 if(p){
  if(p.extracted){
   const v=p.seatedIn;v.door=0;v.extraction=false;v.hasDriver=false;v.driverOut=false;v.control='parked';v.occupant=null;
   p.seatedIn=null;p.extracted=false
  }
  if(p.loaded){
   c.unload={p,age:0}
  }else if(p.onCot){
   const q=u.cot;
   Object.assign(p,{x:q.x,z:q.z,loaded:false,onCot:false,downAge:0});knockDown(p,c,0)
  }
  u.job.retry=elapsed+3
 }
}
function interruptRescue(c){
 if(rescue?.car!==c)return;
 if(c.hasDriver&&!rescue.team.length){
  const m=medicAt(c,1);
  if(m.hp<=32){m.down=Infinity;m.state=condition(m.hp);m.fallen=!m.hp}
  m.responder=false;m.leaveVan={c,from:{x:m.x,z:m.z},to:personAt(c,-1,0,1.97),age:0};peds.push(m)
 }
 freeCrew(rescue);rescue=null;nextUnit=elapsed+6
}
function dispatchAid(){
 const list=[...calls.values()].filter(e=>e.retry<=elapsed&&!e.p.eviction&&!e.p.bail&&!e.p.hospital&&!e.p.loaded);
 const rank=e=>e.p.hp===0?2:e.p.hp<=14?0:1;
 list.sort((a,b)=>rank(a)-rank(b)||a.since-b.since);
 if(!list.length||elapsed<nextUnit)return;
 if(!rescue){
  const c=Object.assign(carAt(hospitalBay.x,hospitalBay.z,0),{ambulance:true,model:'ambulance',col:'#eff1ed',hasDriver:true,ignition:true});
  for(const z of [-58,-51,-65,-44,-72]){
   c.z=z;if(isRoad(c.x,z)&&!carHit(c.x,z,0,c)&&!occupiedByWalker(c,c,.4))break;
   c.z=null
  }
  if(c.z===null){nextUnit=elapsed+2;return}
  cars.push(c);rescue={car:c,team:[],reroute:0}
 }
 const u=rescue;u.job=list[0];u.car.ignition=true;u.car.brake=0;u.car.hazards=0;stageAid(u,'respond')
}
function releasePatient(u,outcome){
 const p=u.job.p;
 calls.delete(p);medicalLog.push({outcome,time:elapsed,state:p.state});
 if(medicalLog.length>40)medicalLog.shift();
 u.job=null;u.cot=null
}
function reviveChance(e){
 if(!e.p.hp)return 0;
 return clamp(.53+e.p.hp*.013-(elapsed-e.since)*.004,.08,.91)
}
function updateRescue(dt){
 for(const van of cars)if(van.unload){
  const v=van.unload,t=Math.min(1,(v.age+=dt)/1.52);
  van.rearOpen=Math.sin(t*Math.PI);
  const a=personAt(van,1,-1.34,0),b=personAt(van,1,-3.79,0);
  lerpPerson(v.p,a,b,smooth01(t));
  if(t===1){van.unload=null;v.p.loaded=false;v.p.downAge=0;knockDown(v.p,van,0)}
 }
 if(!rescue||rescue.phase==='idle')dispatchAid();
 const u=rescue;if(!u)return;
 const c=u.car,p=u.job?.p;
 if(c.hp<=0||c.driverOut||c.partnerHP<=32||u.team.some(m=>m.hp<=32)){
  interruptRescue(c);c.brake=1;c.s=0;return
 }
 if(u.phase==='idle')return;
 if(u.team.some(m=>m.down||m.recoverPose>0))return;
 if(p?.loaded)Object.assign(p,personAt(c,1,-1.34,0));
 u.age+=dt;
 if(p?.seatedIn&&!p.extracted)Object.assign(p,driverSeat(p.seatedIn));
 if(u.phase==='respond'||u.phase==='return'){
  const home=u.phase==='return',goal=home?hospitalBay:p;
  if(c.recover>0)return;
  if(!home&&u.target&&gap(goal,u.target)>6)u.path=null;
  if(!u.path)u.target={x:goal.x,z:goal.z};
  if(!ambulanceDrive(u,goal,home?4:8,dt)){
   if(home&&u.age>110){interruptRescue(c);return}
   if(u.age>100&&!home){u.job.retry=elapsed+25;u.job=null;stageAid(u,'return')}
   return
  }
  c.s=0;c.brake=1;c.siren=false;c.hazards=50;
  if(home){
   if(p){p.hospital=true;p.loaded=false;releasePatient(u,'hospital')}
   c.hazards=0;c.ignition=false;stageAid(u,'idle');return
  }
  if(p.eviction||p.bail||p.seatedIn&&Math.abs(p.seatedIn.s)>.25)return;
  u.team=[medicAt(c,0),medicAt(c,1)];c.hasDriver=false;c.occupant=null;
  for(const [i,m] of u.team.entries()){
   m.seat={x:m.x,z:m.z};m.stepOut=personAt(c,i?-1:1,0,1.93);peds.push(m)
  }
  stageAid(u,'exit')
 }
 if(u.phase==='exit'||u.phase==='board'){
  const out=u.phase==='exit',v=smooth01(clamp(u.age/1.1,0,1)),t=out?v:1-v;
  c.crewDoor=true;c.door=Math.sin(v*Math.PI);
  for(const m of u.team){
   lerpPerson(m,m.seat,m.stepOut,t);m.pose='seatExit';m.poseBlend=1-t;m.a=c.a
  }
  if(v>=1){
   c.crewDoor=false;c.door=0;
   for(const m of u.team){m.pose=null;if(!out)peds.splice(peds.indexOf(m),1)}
   if(out)stageAid(u,'approach');
   else{
    c.hasDriver=true;c.partnerHP=u.team[1].hp;c.driverHP=u.team[0].hp/2;c.hazards=0;u.team=[];stageAid(u,'return')
   }
  }
  return
 }
 const rear=personAt(c,1,-3.95,0);
 if(u.phase==='approach'){
  if(p.eviction||p.bail)return;
  const v=p.seatedIn,goal=v?(exitSpot(v,1)||personAt(v,1,0,2)):p;
  const ready=u.team.map((m,i)=>{
   const q={x:goal.x+(i?-.72:.72),z:goal.z};
   const ok=medicWalk(m,solid(q.x,q.z,null,.32)?goal:q,dt,3.8,.34);
   m.a+=turn(m.a,Math.atan2(goal.x-m.x,goal.z-m.z))*Math.min(1,dt*6);
   return ok||gap(m,goal)<(u.age>5?1.95:1.04)
  });
  if(ready.every(Boolean)){
   if(v){
    v.doorSide=goal.side||1;v.extraction=true;p.extracted=true;u.from=driverSeat(v);u.to=goal;
    peds.push(p);v.hasDriver=false;stageAid(u,'extract')
   }else{
    if(p.car?.officer===p){
     Object.assign(p.car,{officer:null,hasDriver:false,control:'parked',pursuit:false});p.car=null;p.police=false;peds.push(p)
    }
    stageAid(u,'examine')
   }
  }else if(u.age>35){u.job.retry=elapsed+18;u.job=null;stageAid(u,'back')}
  return
 }
 if(u.phase==='extract'){
  const v=p.seatedIn,t=clamp(u.age/1.55,0,1);v.door=Math.sin(Math.PI*t);lerpPerson(p,u.from,u.to,smooth01(t));
  if(t===1){
   Object.assign(v,{door:0,extraction:false,driverOut:false,control:'parked',occupant:null});
   p.seatedIn=null;p.extracted=false;p.downAge=0;knockDown(p,v,0);stageAid(u,'examine')
  }
  return
 }
 if(u.phase==='examine'||u.phase==='cpr'){
  for(const [i,m] of u.team.entries()){
   m.a=Math.atan2(p.x-m.x,p.z-m.z);m.kneel=true;m.compress=!i&&u.phase==='cpr'
  }
  if(u.phase==='examine'){if(u.age>1.75)stageAid(u,p.hp?'cpr':'lift');return}
  if(u.age<5)return;
  if(Math.random()<reviveChance(u.job)){
   Object.assign(p,{hp:46,state:'wounded',down:0,downAge:0,rag:null,fallen:false,stable:true,pose:'recover',recoverPose:1.1,recoil:0});
   p.v??=1.6;if(!p.role)attachSidewalk(p);releasePatient(u,'revived');stageAid(u,'back')
  }else{
   if(p.hp<=14)wound(p,p.hp,p,0);
   stageAid(u,'lift')
  }
  return
 }
 if(u.phase==='lift'){
  if(!u.cot){
   u.cot={x:p.x,z:p.z,a:Math.atan2(rear.x-p.x,rear.z-p.z),walk:0,lift:0};
   p.onCot=true;p.rag=null
  }
  u.cot.lift=smooth01(Math.min(1,u.age/1.5));
  for(const m of u.team)m.kneel=u.age<.95;
  if(u.age>=1.5)stageAid(u,'carry');return
 }
 if(u.phase==='carry'||u.phase==='load'){
  const k=u.cot,loading=u.phase==='load';
  if(!loading){
   if(medicWalk(k,rear,dt,1.68,.46))stageAid(u,'load');
   if(u.age>50){
    p.onCot=false;p.downAge=0;knockDown(p,c,0);u.job.retry=elapsed+12;u.cot=null;u.job=null;stageAid(u,'back');return
   }
  }else{
   c.rearOpen=clamp(Math.min(u.age*1.6,(3-u.age)*1.6),0,1);
   k.a+=turn(k.a,c.a)*Math.min(1,dt*5);
   lerpPerson(k,rear,personAt(c,1,-1.34,0),smooth01(clamp((u.age-.68)/1.62,0,1)));
   if(u.age>=3){p.loaded=true;p.onCot=false;u.cot=null;stageAid(u,'back');return}
  }
  p.x=k.x;p.z=k.z;
  u.team.forEach((m,i)=>{
   const q=personAt(loading?{...rear,a:c.a}:k,i?-1:1,0,loading?.76:.5);
   lerpPerson(m,m,q,Math.min(1,dt*8));m.a=k.a;m.active=!loading;m.walk=k.walk
  });return
 }
 if(u.phase==='back'){
  for(const [i,m] of u.team.entries()){
   m.seat=personAt(c,i?-1:1,0,.42);m.stepOut=personAt(c,i?-1:1,0,1.93)
  }
  const ready=u.team.map(m=>medicWalk(m,m.stepOut,dt,3.25,.27)||u.age>6&&gap(m,m.stepOut)<1.25);
  if(ready.every(Boolean)){
   for(const m of u.team)m.stepOut={x:m.x,z:m.z};
   stageAid(u,'board')
  }else if(u.age>32){interruptRescue(c)}
 }
}

function ambulanceBody(out,c){
 const red='#c53536',white='#e5ebe8',trim='#273943';
 local(out,c,0,1.81,-1.45,2.77,2.43,2.21,white);
 local(out,c,0,3.04,-1.45,2.81,.1,2.27,'#c7d2d3');
 local(out,c,0,3.13,-.51,2.39,.12,.32,trim);
 for(const s of [-1,1]){
  const lamp=c.siren&&Math.sin(elapsed*19)*s>0?'#abfaff':'#1862a6';
  local(out,c,s*.84,3.23,-.51,.71,.18,.32,lamp);
  local(out,c,s*1.39,1.49,-1.45,.025,.31,2.22,red);
  local(out,c,s*1.395,2.3,-1.47,.03,.77,.21,red);
  local(out,c,s*1.395,2.3,-1.47,.03,.25,.64,red);
  local(out,c,s*1.23,2.85,-2.57,.26,.17,.1,lamp);
  const a=c.a+s*(c.rearOpen||0)*1.76;
  const door={...personAt(c,s,-2.68,1.04),a};
  local(out,door,-s*.51,1.48,0,1,1.93,.074,white);
  local(out,door,-s*.51,1.96,-.05,.78,.62,.045,'#28424e');
  local(out,door,-s*.51,1.28,-.05,1,.26,.042,red);
  local(out,door,-s*.86,1.09,-.08,.085,.23,.055,trim)
 }
 if(c.rearOpen)local(out,c,0,1.6,-2.57,2.49,2.23,.035,'#263039')
}
function drawMedic(out,p){
 const y=p.compress?.065*Math.sin(elapsed*11.4):.02*Math.sin(elapsed*3),col=p.col;
 for(const s of [-1,1]){
  limb(out,p,[s*.14,.12,-.38],[s*.14,.12,.08],.105,'#203c49');
  limb(out,p,[s*.14,.12,.08],[s*.12,.52,-.09],.115,'#254351');
  limb(out,p,[s*.21,.92+y,.15],[s*.055,.34+y,.59],.092,col);
  beveled(out,p,s*.06,.32+y,.6,.13,.09,.16,'#b3e3ed')
 }
 limb(out,p,[0,.47,-.09],[0,.98+y,.21],.255,col);
 local(out,p,0,.78+y,-.14,.28,.085,.04,'#f8f2de');
 local(out,p,0,.78+y,-.14,.085,.28,.04,'#f8f2de');
 beveled(out,p,0,1.12+y,.34,.31,.34,.31,p.skin);
 beveled(out,p,0,1.27+y,.31,.33,.13,.34,'#382f2a')
}
function drawRescue(out){
 const k=rescue?.cot;if(!k||gap(k,player)>95)return;
 const h=.14+.61*k.lift,p=rescue.job.p;
 local(out,k,0,h,0,.65,.1,1.95,'#ed9335');
 local(out,k,0,h+.075,0,.59,.08,1.89,'#d7e7e4');
 for(const s of [-1,1]){
  local(out,k,s*.31,h+.12,0,.049,.05,2.13,'#abb8ba');
  limb(out,k,[s*.26,.08,-.65],[s*.26,h,.65],.033,'#6b777a');
  limb(out,k,[s*.26,.08,.65],[s*.26,h,-.65],.033,'#6b777a')
 }
 beveled(out,k,0,h+.26,-.13,.53,.31,1.49,p.hp?'#64829a':'#414d54');
 beveled(out,k,0,h+.26,.74,.31,.31,.35,p.hp?p.skin||'#ca9876':'#46545d')
}
function reserveCar(c){
 if(c===rival){rival=null;rivalStage=0;rivalNav=[];if(job==='duel')jobStage=0}
 if(c.ambulance)interruptRescue(c);
 if(c.officer){
  const o=c.officer;
  if(!peds.includes(o)){o.car=null;o.police=false;o.formerOfficer=true;o.fear=1;o.fearX=c.x;o.fearZ=c.z;o.pose=null;o.v=1.8;peds.push(o)}
  c.hasDriver=false;c.officer=null
 }
 Object.assign(c,{control:'boarding',ai:false,patrol:false,pursuit:false,racer:false,displaced:false,laneOffset:0,laneGoal:0,laneReturning:false,indicate:0,backing:0,accel:0,wait:0,stall:0,steer:0,yawRate:0,nav:null,brake:1,throttle:0,gear:0,shiftTimer:0,reverseHold:0,driveDir:0,clutch:0,clutchRate:0});
}
function takeWheel(c){
 c.control='player';c.hasDriver=false;c.occupant=null;c.ignition=c.hp>0&&c.fuel>0;
 c.rpm=c.ignition?profile(c).idleRPM:0;c.gear=0;c.steer=0;c.reverseHold=0;c.travelAngle=c.a;
 if(c.cop||c.ambulance)raiseWanted(1)
}
function inPath(o,c,next){
 if(o.down||o.hospital||o.extracted||o.seatedIn||o.pose==='seatExit'||o.eviction||o.bail||o.leaveVan||o.loaded||o.onCot||!nearCar(o.x,o.z,next,.43))return false;
 const dx=o.x-c.x,dz=o.z-c.z,along=(dx*Math.sin(c.a)+dz*Math.cos(c.a))*Math.sign(c.s);
 // A disembarking actor beside or behind the car cannot pin it to the kerb.
 const across=Math.abs(dx*Math.cos(c.a)-dz*Math.sin(c.a));
 return along>carExt(c).l-.2||along>0&&across<carExt(c).w+.46&&Math.hypot(next.x-o.x,next.z-o.z)<Math.hypot(dx,dz)
}
function nearVehicle(){let best=null,d=3.65;for(const c of cars){if(c.hp<=0||c.bail||c.extraction||c.officer&&(c.officer.exitAge<1||c.officer.seatAge!==undefined)||c.crewDoor||Math.abs(c.s)>=1.2)continue;const q=Math.hypot(c.x-player.x,c.z-player.z);if(q<d){best=c;d=q}}return best}
function contextualActions(){const context={enter:false,repair:'',fuel:false};if(transition||panel||(typeof arrestScene!=='undefined'&&arrestScene))return context;
 if(driving){context.enter=Math.abs(driving.s)<=2.8;context.repair=Math.abs(driving.s)<2&&Math.hypot(player.x-garage.x,player.z-garage.z)<12?'service':'';context.fuel=Math.abs(driving.s)<2&&driving.fuel<99.9&&Math.hypot(player.x-station.x,player.z-station.z)<11}
 else if(atTill()){context.repair='market'}
 else{context.enter=!!nearVehicle();context.repair=Math.hypot(player.x-clinic.x,player.z-clinic.z)<6?'heal':getContact()||peds.some(o=>!o.down&&!o.eviction&&!o.police&&Math.hypot(o.x-player.x,o.z-player.z)<2.7)?'talk':''}
 const shop=shopAtPlayer();
 if(shop){context.repair='market';context.shop=shop}
 return context
}
function updateContextHUD(){
 const c=contextualActions(),group=root.querySelector('.actions'),enterButton=root.querySelector('.enter'),repairButton=root.querySelector('.repair');
 group?.setAttribute?.('data-driving',String(!!driving));enterButton.hidden=!c.enter;enterButton.disabled=!!driving&&Math.abs(driving.s)>2.8;enterButton.setAttribute?.('data-mode',driving?'exit':'enter');enterButton.setAttribute?.('aria-label',driving?'Выйти из автомобиля':'Сесть в автомобиль');
 repairButton.hidden=!c.repair;repairButton.setAttribute?.('data-mode',c.repair);repairButton.setAttribute?.('aria-label',c.shop?c.shop.label:c.repair==='market'?'Касса':c.repair==='talk'?'Поговорить':c.repair==='heal'?'Посетить медпункт':'Гараж');
 repairButton.textContent=c.shop?(driving?'Ремонт':'Купить'):c.repair==='market'?'Касса':'Действие';
 const prompt=root.querySelector('.store-prompt');
 if(prompt){
  const label=c.shop?.label||(c.repair==='service'?'АВТОСЕРВИС':c.repair==='market'?'КАССА':'');
  prompt.hidden=!label||!!panel||mapOpen||!!shot;
  if(label&&prompt.textContent!==label)prompt.textContent=label
 }
 fuelButton.hidden=!c.fuel;fuelButton.setAttribute?.('aria-label','Заправить автомобиль');
 const ws=weaponSpec(),icon=root.querySelector('.weapon-selector'),count=root.querySelector('.weapon-ammo');
 if(icon){icon.disabled=weaponLocked();if(lastWeaponIcon!==ws.id){lastWeaponIcon=ws.id;icon.innerHTML='<svg viewBox="0 0 '+(ws.id==='fist'?'30 30':ws.id==='pistol'?'40 32':'64 32')+'" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+ws.mark+'"/></svg>';icon.setAttribute('aria-label','В руках: '+ws.label+'. Сменить оружие')}}
 if(count){count.hidden=!equipped;count.textContent=equipped?(reloadIndex>=0?'↻ '+ammo+'/'+weaponStocks[weaponIndex].reserve:ammo+' / '+weaponStocks[weaponIndex].reserve):''}
 resist.hidden=!arrestScene||arrestScene.age>=1.6;
 const locked=weaponLocked();
 const opponent=peds.some(nearbyTarget)||combatOfficers().some(nearbyTarget);
 
 root.querySelector('.hand').hidden=!driving||!!transition||!!arrestScene||(Math.abs(driving.s)<1&&!keys.hand);
 root.querySelector('.weapon-row').hidden=locked;
 root.querySelector('.honk').hidden=!driving;root.querySelector('.quick').hidden=!!transition||!!arrestScene||!!panel||mapOpen;
 if(fireButton){fireButton.hidden=locked||mapOpen||!!shot;fireButton.dataset.mode=equipped?'fire':'melee';fireButton.setAttribute?.('aria-label',equipped?'Выстрел':'Удар')}
 const rb=root.querySelector('.reload-weapon');if(rb){rb.hidden=weaponLocked()||!equipped||ammo>=ws.cap||!weaponStocks[weaponIndex]?.reserve;rb.disabled=reloadIndex>=0}
 if(aimButton){
  aimButton.hidden=locked||mapOpen||!!shot||!equipped&&!opponent&&!player.guard;
  aimButton.dataset.mode=equipped?'aim':'guard';
  aimButton.setAttribute?.('aria-label',equipped?'Прицел':'Удерживать блок');
  aimButton.setAttribute?.('aria-pressed',String(equipped?aiming:!!player.guard))
 }
 if(cursorAim&&(!aiming||!equipped||weaponLocked()||mapOpen||shot))placeCursor(null);
 const cross=root.querySelector('.reticle');if(cross){cross.hidden=weaponLocked()||!equipped||!aiming;cross.setAttribute?.('data-impact',elapsed<hitUntil?'hit':'')}
}

function interact(){
 if(atTill()){openPanel('market');return}
 const venue=shopAtPlayer();
 if(venue){openPanel('counter');return}
 if(driving){garagePanel();return}
 if(transition)return;
 const d=Math.hypot(player.x-clinic.x,player.z-clinic.z);
 if(d<6){healAtClinic();return}
 interactContact=getContact();
 if(interactContact){openPanel('contact');return}
 const near=peds.find(o=>!o.down&&!o.eviction&&Math.hypot(o.x-player.x,o.z-player.z)<2.7);
 if(near){
  if(near.fear>0){message('Житель напуган и не хочет говорить');return}
  near.a=Math.atan2(player.x-near.x,player.z-near.z);near.talk=2.1;near.active=false;
  const lines=['«В кафе сегодня ищут курьера.»','«На красный лучше не соваться, тут патрули.»','«На заправке Лера гонку затеяла.»','«Механик у сервиса подработку предлагает.»','«Привет! Неплохая тачка.»'];
  message(lines[Math.floor(rnd()*lines.length)],4);sfx('select')
 }else message('Подойди к жителю или отмеченному контакту',3)
}
function openPanel(type){
 unlockLook(); if(transition)return;clearKeys();panel=type;root.querySelector('.sheet').hidden=false;drawPanel();
}
function drawPanel(){
 if(!panel)return;const title=root.querySelector('.sheet-title'),body=root.querySelector('.sheet-body');let html='';
 if(panel==='graphics'){
  title.textContent='НАСТРОЙКИ ГРАФИКИ';
  const hints={auto:'Подстраивается под нагрузку',eco:'До 30 FPS · меньше деталей',balanced:'До 60 FPS · средняя дальность',high:'До 60 FPS · максимум деталей'};
  html='<p>Текущее качество · '+qualityLabels[graphics().mode]+'</p>'+qualityModes.map(k=>buttonHTML((qualityMode===k?'✓ ':'')+qualityLabels[k]+' — '+hints[k],'quality:'+k,k===qualityMode)).join('')+buttonHTML('Вернуться в меню','backJobs')
 }
 else if(panel==='wardrobe'){
  title.textContent='ГАРДЕРОБ';
  html=wardrobeButtons('wear:')+buttonHTML('Вернуться в меню','backJobs')
 }
 else if(panel==='counter'){const s=shopAtPlayer();title.textContent=(s?.label||'Лавка')+' · '+money+' ₽';html=counterPanel(s)+(s?.label==='НОЧНОЕ КАФЕ'&&getContact()?buttonHTML('Поговорить с Мишей','cafeTalk'):'')+buttonHTML('Закрыть','close')}
 else  if(panel==='market'){title.textContent='24 ЧАСА · '+money+' ₽';html=counter()}
 else if(panel==='contact'&&interactContact){title.textContent='КОНТАКТ';html+='<div class="npc-card"><strong>'+interactContact.name+'</strong>'+interactContact.text+'</div>'+buttonHTML('Взять задание','job:'+interactContact.role)+buttonHTML('Пока нет','close');}
 else if(panel==='garage'){
 title.textContent='ГАРАЖ · ₽ '+money;
 html+='<p>'+serviceReport(driving)+'</p>'+buttonHTML('Полный ремонт · бесплатно','repair',false,!needsRepair(driving));
 html+='<h3>Автомобили</h3>';
 for(let k of Object.keys(models).filter(k=>k!=='police'&&k!=='ambulance')){
 const m=models[k],is=owned.includes(k);html+=buttonHTML(m.name+' · '+Math.round(m.max*3.6)+' км/ч'+(is?(selected===k?' · выбрана':' · в гараже'):' · '+m.price+' ₽'),'car:'+k,selected===k,is?false:money<m.price)
 }
 html+='<h3>Покраска · 60 ₽</h3>'+buttonHTML('Графитовый металлик','paint:#46535e',false,money<60)+buttonHTML('Сине-зелёный','paint:#347a81',false,money<60)+buttonHTML('Вишнёвый','paint:#a34159',false,money<60)+buttonHTML('Жемчужный','paint:#d7d9d2',false,money<60);
 channels.forEach((r,i)=>{if(records[i])html+=buttonHTML('FM 17 · '+r.finish+' · бесплатно','radioPaint'+i)});
 html+='<h3>Тюнинг · влияет на свои машины</h3>';for(let [k,label] of [['motor','Мотор'],['steer','Управление'],['armor','Защита кузова']]){let l=upgrades[k],cost=180+l*120;html+=buttonHTML(label+' · '+l+'/3'+(l<3?' · '+cost+' ₽':' · максимум'),'upgrade:'+k,false,l>=3||money<cost)}
 }else{
 title.textContent='РАЙОН 17 · Remastered';
 html+='<p>У витрин нажми «Купить» или E. Для ремонта остановись у мастерской. Для такси нужно остановиться. Зелёная метка — гараж, голубая — АЗС. В парковке остановись ровно в разметке.</p><h3>Задания</h3>';
 html+='<div class="career"><strong>Репутация '+reputation()+'</strong><span>Заказов выполнено: '+Object.values(career).reduce((a,b)=>a+b,0)+'</span></div>';
 html+=buttonHTML('Свободный режим','job:free',job==='free')+buttonHTML('Курьерская смена · 3 адреса · 450 ₽ + до 200 ₽ без повреждений','job:shift',job==='shift')+buttonHTML('Ограничитель 50 км/ч · '+(speedLimit?'вкл':'выкл'),'limiter',speedLimit)+buttonHTML('Три острова · 600 ₽','job:district',job==='district')+buttonHTML('Ночной курьер · 420 ₽ (машина + пешком)','job:night',job==='night')+buttonHTML('Уличная дуэль с соперником · до 520 ₽','job:duel',job==='duel')+buttonHTML('Перегон разбитой машины · 320 ₽','job:recovery',job==='recovery')+buttonHTML('Курьер · 150 ₽ за заказ','job:delivery',job==='delivery')+buttonHTML('Такси · 220 ₽ за поездку','job:taxi',job==='taxi')+buttonHTML('Чистый круг · до 450 ₽'+(bestLap?' · рекорд '+bestLap.toFixed(1)+' с':''),'job:clean',job==='clean')+buttonHTML('Уличная гонка · 350 ₽','job:race',job==='race')+buttonHTML('Парковка на точность · 180 ₽','job:parking',job==='parking');
 html+='<h3>Город</h3>'+buttonHTML('Эвакуация в гараж · 50 ₽','tow')+buttonHTML('Пополнить игровые патроны · 40 ₽','ammo',false,money<40)+buttonHTML('Сменить день / ночь','time')+buttonHTML(rain?'Выключить дождь':'Включить дождь','rain',rain)+buttonHTML(muted?'Включить все звуки':'Выключить звук','audio',!muted)+buttonHTML('Подать звуковой сигнал','horn')+buttonHTML('Камера: '+['обзор сзади','низкая','высокая','капот','за рулём'][cameraMode],'camera')+buttonHTML('Открыть стабильную V14','compat',!!fallback);
 html+='<p>Деньги, машины, тюнинг и число выполненных заказов сохраняются в этом браузере. В розыске не останавливайся около патруля, иначе будет штраф.</p>';
 }
 if(panel==='jobs')html=buttonHTML('Настройки графики · '+qualityLabels[qualityMode],'graphics')+buttonHTML('Гардероб · '+jackets.length+' комплектов','wardrobe')+buttonHTML(job==='air'?'Частота 17 · продолжить':'01　Частота 17 · сюжет','episode')+buttonHTML('Фоторежим · пауза','photo')+buttonHTML(job==='free'?'24 ЧАСА · отметить магазин':'Магазин · доступен в свободном режиме','marketRoute',false,job!=='free')+'<p class="pc-help">WASD / стрелки — движение · Shift — бег · F — сесть / выйти · E — действие · G — заправка<br>Пробел — ручник или атака · L — захват мыши · ЛКМ / Q — атака · ПКМ — точный прицел / блок · X — блок / прицел · 1–4 или колесо — оружие · R / T — перезарядить<br>H — сигнал · B — смотреть назад · C — камера · M / Tab — карта · Esc — отпустить мышь / меню</p><p class="asset-state"></p>'+html+'<p><a style="color:#c6ddd9" href="./remastered/credits.html" target="_blank" rel="noopener">Модели и лицензии</a></p>';body.innerHTML=html;body.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>menuAction(b.dataset.action))
}
function menuAction(act){
 if(act==='wardrobe'){openPanel('wardrobe');root.querySelector('.sheet-body').scrollTop=0;return}
 if(panel==='wardrobe'&&act.startsWith('wear:')){
  if(dress(act.slice(5))){closePanel();sfx('select')}
  return
 }
 if(act==='graphics'||act==='backJobs'){openPanel(act==='graphics'?'graphics':'jobs');root.querySelector('.sheet-body').scrollTop=0;return}
 if(act.startsWith('quality:')){
  const mode=act.slice(8);if(!qualityModes.includes(mode))return;
  qualityMode=mode;resetGraphics();save();sfx('select');drawPanel();return
 }
 if(act==='episode'){if(job==='air')closePanel();else radioScreen('brief');return}
 if(/^radioPaint[01]$/.test(act)){
  const id=Number(act.at(-1));if(!records[id]||panel!=='garage'||!driving?.owned)return;
  driving.col=paintPrefs[driving.model]=channels[id].paint;save();closePanel();message('Кузов · '+channels[id].finish);return
 }
 if(job==='air'&&['tow','time','rain'].includes(act)){closePanel();message('Недоступно во время эфира');return}

 if(act==='marketRoute'&&job==='free'){
  waypoint={x:18,z:14.25,market:true};closePanel();message('24 ЧАСА · войди пешком под зелёную вывеску',4);return
 }
 if(panel==='counter'&&act==='cafeTalk'&&shopAtPlayer()?.label==='НОЧНОЕ КАФЕ'&&getContact()){interactContact=getContact();openPanel('contact');return}
 if(panel==='counter'&&act!=='close'){useCounter(act);return}
 if(panel==='market'&&act!=='close'){
  if(!atTill()){closePanel();return}
  if(act==='parcel'&&job==='free'){job='parcel';waypoint=null;jobStage=0;parcelTime=25;closePanel();message('Доставь пакет к стойке ночного кафе · бонус за 25 с',4);return}
  if(act==='sandwich'&&money>=30&&playerHP<100){setMoney(money-30);playerHP=Math.min(100,playerHP+35)}
  if(act==='water'){stamina=100;sprintLock=false}
  if(act.startsWith('coat:'))dress(act.slice(5));



  drawPanel();return
 }
 if(act==='photo'){photoMode(true);return}
 initAudio();
 if(act==='limiter'){speedLimit=!speedLimit;drawPanel();return}if(act.startsWith('job:'))return pickJob(act.slice(4));if(act==='close')return closePanel();if(act.startsWith('paint:')){let col=act.slice(6);if(driving&&driving.owned&&money>=60&&/^#[0-9a-f]{6}$/i.test(col)){paintPrefs[driving.model]=col;driving.col=col;setMoney(money-60);sfx('reward');message('Кузов перекрашен!')}}
 if(act==='ammo'&&money>=40){restockWeapons();setMoney(money-40);message('Боезапас восстановлен');drawPanel();return}
 if(act==='tow'){if(driving&&Math.abs(driving.s)>2){message('Сначала остановись');return}if(money<50){message('Нужно 50 ₽');return}const loc={x:garage.x,z:garage.z};if(driving&&!carHit(loc.x,loc.z,0,driving)){Object.assign(driving,loc,{a:0,s:0,fuel:Math.max(20,driving.fuel)});Object.assign(player,loc)}else if(!driving){Object.assign(player,{x:garage.x-8,z:garage.z});cameraState=null}else{message('Гараж занят');return}setMoney(money-50);closePanel();return}
 if(act==='time'){clock=clock>=18||clock<6?12:22;daylight=night();sfx('select')}
 if(act==='rain'){rain=!rain;weatherTimer=90;sfx('select')}
 if(act==='audio')toggleAudio();
 if(act==='compat'){if(!switchRenderer(fallback?'webgl':'compat'))bootFail('Рендер',new Error('Не удалось переключить режим'));return}if(act==='horn')sfx('horn');if(act==='camera')cycleCamera();
 if(act==='repair')repair();if(act==='refuel')refuel();
 if(act.startsWith('car:'))buyCar(act.slice(4));
 if(act.startsWith('upgrade:')){let k=act.slice(8),l=upgrades[k],cost=180+l*120;if(l<3&&money>=cost){upgrades[k]++;setMoney(money-cost);sfx('reward');message('Тюнинг установлен')}}
 drawPanel()
}
function buyCar(k){
 if(!models[k]||k==='ambulance'||k==='police'||!driving||transition||Math.abs(driving.s)>2||Math.hypot(player.x-garage.x,player.z-garage.z)>12)return false;
 const m=models[k];if(!owned.includes(k)&&money<m.price)return false;
 const prior=driving.model;driving.model=k;
 if(carHit(driving.x,driving.z,driving.a,driving)){driving.model=prior;message('Освободи место в гараже');return false}
 if(!owned.includes(k)){owned.push(k);setMoney(money-m.price)}
 selected=k;driving.col=paintPrefs[k]||m.col;driving.owned=true;clearCabinDamage(driving);driving.hp=100;driving.front=driving.rear=driving.side=0;driving.doors={'-1':0,'1':0};driving.missingDoors={};save();sfx('reward');message('Выбрана машина: '+m.name);return true
}
function refuel(){
 if(!driving&&!transition)return toggleWeapon();if(!driving||transition){message('Сначала сядь в машину');return false}
 if(Math.hypot(player.x-station.x,player.z-station.z)>11){message('АЗС — голубая метка на карте');return false}
 if(Math.abs(driving.s)>1.7){message('Остановись у колонки');return false}
 if(driving.fuel>=99.5){message('Бак уже полный');return false}
 const amount=Math.min(100-driving.fuel,Math.floor(money/1.2));
 if(amount<1){message('Для топлива нужна наличность. Доставка — 150 ₽.');return false}
 const cost=Math.min(money,Math.ceil(amount*1.2));driving.fuel=clamp(driving.fuel+amount,0,100);setMoney(money-cost);message('Заправка +'+Math.round(amount)+'% · −'+cost+' ₽',3);sfx('repair');return true
}
function garagePanel(){if(!driving||Math.hypot(player.x-garage.x,player.z-garage.z)>12){message('Гараж — зелёная метка на карте');return}if(Math.abs(driving.s)>2){message('Остановись в гараже');return}openPanel('garage')}


const roads=[-120,-40,40,120],blocks=[-80,0,80];
const central=[[-165,-125],[-132,-164],[112,-166],[163,-136],[169,85],[152,151],[99,167],[-127,165],[-167,127]];
const west=[[-425,-89],[-405,-150],[-346,-190],[-262,-172],[-212,-130],[-197,-63],[-205,3],[-237,67],[-305,94],[-380,57],[-420,9]];
const east=[[199,3],[213,-63],[268,-106],[340,-97],[393,-55],[420,28],[406,110],[372,166],[295,183],[234,145],[199,93]];
const islandPolys=[central,west,east];
const westBase=[[-212,-40],[-245,-26],[-275,-5],[-315,5],[-357,-24],[-379,-69],[-350,-117],[-300,-138],[-253,-115],[-223,-82]];
const eastBase=[[215,40],[245,33],[276,16],[332,24],[365,58],[357,108],[312,137],[265,118],[232,88]];
function roundedPath(pts){let a=pts;for(let i=0;i<2;i++){let b=[];for(let j=0;j<a.length;j++){let p=a[j],q=a[(j+1)%a.length];b.push([p[0]*.78+q[0]*.22,p[1]*.78+q[1]*.22],[p[0]*.22+q[0]*.78,p[1]*.22+q[1]*.78])}a=b}return a}
const outerLoops=[roundedPath(westBase),roundedPath(eastBase)];
function smoothOpen(p){let a=p;for(let i=0;i<2;i++){let b=[a[0]];for(let j=0;j<a.length-1;j++){let v=a[j],q=a[j+1];b.push([v[0]*.78+q[0]*.22,v[1]*.78+q[1]*.22],[v[0]*.22+q[0]*.78,v[1]*.22+q[1]*.78])}b.push(a.at(-1));a=b}return a}
const cityCurves=[
 smoothOpen([[-120,-40],[-99,-48],[-85,-67],[-67,-94],[-40,-120]]),
 smoothOpen([[-40,-40],[-22,-49],[-3,-69],[20,-105],[40,-120]]),
 smoothOpen([[40,40],[59,52],[72,75],[101,102],[120,120]]),
 smoothOpen([[-120,40],[-104,50],[-90,66],[-64,100],[-40,120]])
];
const changedBlocks=new Set(['-80,-80','0,-80','80,80','-80,80']);
const curveSegments=cityCurves.flatMap(pts=>pts.slice(1).map((q,i)=>({p:pts[i],q,minX:Math.min(pts[i][0],q[0])-25,maxX:Math.max(pts[i][0],q[0])+25,minZ:Math.min(pts[i][1],q[1])-25,maxZ:Math.max(pts[i][1],q[1])+25})));function curveDist(x,z){if(Math.abs(x)>152||Math.abs(z)>152)return 1e5;let d=1e5;for(const p of curveSegments)if(x>=p.minX&&x<=p.maxX&&z>=p.minZ&&z<=p.maxZ)d=Math.min(d,segDist(x,z,p.p,p.q));return d}

const links=[[[ -150,-40],[-213,-40],outerLoops[0][0]],[[150,40],[215,40],outerLoops[1][0]], [[-344,-123],[-314,-87],[-299,-55],[-275,-5]],[[268,19],[285,65],[312,137]],[[-355,-113],[-331,-60],[-315,5]],[[245,33],[296,50],[365,58]],[[332,24],[326,76],[313,102],[265,118]]];
function inPoly(x,z,poly){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v}
// A single terrain grid is shared by rendering, tyres, pedestrian footing and camera.
// Each cell uses the same fixed diagonal; every surface is clipped to those triangles.
const terrainStep=8,terrainSamples=new Map(),bridgePolys=[
 [[-221,-50],[-145,-50],[-145,-30],[-221,-30]],
 [[145,30],[223,30],[223,50],[145,50]]
];
function bridgeAt(x,z){return bridgePolys.some(p=>x>=p[0][0]&&x<=p[1][0]&&z>=p[0][1]&&z<=p[2][1])}
function isLand(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(Math.abs(x)<145&&Math.abs(z)<145)return true;
 if(bridgeAt(x,z))return true;
 return x<-190?inPoly(x,z,west):x>190?inPoly(x,z,east):inPoly(x,z,central)
}
function cityHeight(x,z){
 const fade=clamp((155-Math.max(Math.abs(x),Math.abs(z)))/22,0,1);
 const rise=(cx,cz,rx,rz,h)=>h*Math.pow(Math.max(0,1-((x-cx)/rx)**2-((z-cz)/rz)**2),2);
 return fade*(rise(-68,-54,104,97,9.3)+rise(62,54,93,105,6.6)+rise(48,-94,65,58,3.8))
}
function rawTerrainHeight(x,z){
 let h=0;
 if(x<-190){const d=Math.hypot((x+321)/104,(z+86)/100);h=Math.max(0,1-d*d)*13*clamp((-x-215)/52,0,1)}
 else if(x>195)h=Math.max(0,1-Math.hypot((x-347)/86,(z-95)/93))*1.6;
 else if(Math.abs(x)<155&&Math.abs(z)<155)h=cityHeight(x,z);
 // Extend the continuous arch past the edge of the deck while sampling to avoid a dip on the edges.
 const t=clamp((Math.abs(x)-150)/65,0,1),dz=Math.abs(z-(x<0?-40:40));
 const arch=Math.sin(t*Math.PI)*2.5*clamp((24-dz)/12,0,1);
 return Math.max(h,arch)
}
function terrainSample(i,j){
 if((i===2||i===3)&&(j===2||j===3))return 2.92;
 const key=i+','+j;if(!terrainSamples.has(key))terrainSamples.set(key,rawTerrainHeight(i*terrainStep,j*terrainStep));return terrainSamples.get(key)
}
function groundHeight(x,z){
 const i=Math.floor(x/terrainStep),j=Math.floor(z/terrainStep),u=x/terrainStep-i,v=z/terrainStep-j;
 const a=terrainSample(i,j),b=terrainSample(i+1,j+1);
 if(u>=v)return a+(terrainSample(i+1,j)-a)*(u-v)+(b-a)*v;
 return a+(terrainSample(i,j+1)-a)*(v-u)+(b-a)*u
}
let surfaceBuild=false,foundationHeight=null;
const navCells=new Map(),navCrossings=[],navStep=20;
const navKey=(i,j)=>i+','+j;
function polygonArea(poly){let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1]}return area*.5}
function clipHalf(poly,a,b,c){
 const result=[],eps=1e-8;if(poly.length<3)return result;
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],u=a*p[0]+b*p[1]-c,v=a*q[0]+b*q[1]-c,inside=u<=eps,next=v<=eps;
  if(inside)result.push(p);if(inside!==next){const t=u/(u-v);result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
 }
 return result
}
function clipConvex(subject,clip){
 const orient=polygonArea(clip)>=0?1:-1;let p=subject;
 for(let i=0;i<clip.length&&p.length>=3;i++){const a=clip[i],b=clip[(i+1)%clip.length],dx=b[0]-a[0],dz=b[1]-a[1];p=clipHalf(p,dz*orient,-dx*orient,(dz*a[0]-dx*a[1])*orient)}
 return p
}
function cleanPolygon(poly){
 let q=poly.filter((v,i)=>{const a=poly[(i+poly.length-1)%poly.length];return Math.hypot(v[0]-a[0],v[1]-a[1])>1e-6});
 let done=false;while(!done&&q.length>3){done=true;for(let i=0;i<q.length;i++){const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length];if(Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<1e-7){q.splice(i,1);done=false;break}}}
 return q
}
function eachTile(poly,emit){
 if(poly.length<3)return;
 const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),minX=Math.floor(Math.min(...xs)/terrainStep),maxX=Math.floor((Math.max(...xs)-1e-8)/terrainStep),minZ=Math.floor(Math.min(...zs)/terrainStep),maxZ=Math.floor((Math.max(...zs)-1e-8)/terrainStep);
 for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
  const x=i*terrainStep,z=j*terrainStep,T=terrainStep;
  let p=clipHalf(clipHalf(clipHalf(clipHalf(poly,-1,0,-x),1,0,x+T),0,-1,-z),0,1,z+T);
  if(p.length<3)continue;
  // Same diagonal as groundHeight (u >= v and u <= v).
  for(let sign of [-1,1]){const q=cleanPolygon(clipHalf(p,sign,-sign,sign*(x-z)));if(q.length>=3&&Math.abs(polygonArea(q))>1e-6)emit(q,i,j)}
 }
}
function groundOffset(layer,col,y){
 if(layer===0)return -.05;
 if(layer===.5)return -.027;
 if(layer===.6)return col==='#799263'?-.016:.010;
 if(layer===.7)return .020;
 if(layer===1)return .035;
 if(layer===2)return .064;
 if(layer>=3.3&&layer<3.5)return .124;
 if(layer===3)return .101;
 if(layer===3.1)return .08;
 if(layer===3.2)return .111;
 if(layer===4)return .128;
 return y
}
function surfaceMaterial(layer,col){
 if(layer===1||layer===.7)return 17;
 if(layer===-2)return 4;if(layer===2)return 1;if(layer===4)return 7;
 if(layer===0||layer===.5||(layer===.6&&col==='#799263'))return 3;
 // Concrete, paint, manhole covers and lane markings never use grass grain.
 return layer===3||layer===3.2?5:layer===3.1?1:2
}
function emitSurface(world,col,layer,i=null,j=null){
 const x=world.reduce((a,b)=>a+b[0],0)/world.length,z=world.reduce((a,b)=>a+b[2],0)/world.length,y=world.reduce((a,b)=>a+b[1],0)/world.length;
 let w=Math.max(...world.map(q=>Math.abs(q[0]-x)))*2+.02,d=Math.max(...world.map(q=>Math.abs(q[2]-z)))*2+.02,h=Math.max(...world.map(q=>Math.abs(q[1]-y)))*2+.02,material=surfaceMaterial(layer,col);
 // A surface's centre is below its face for normal orientation, but render bounds use real world y range.
 surfaceBuild=true;mesh(stat,x,y-1,z,w,1,d,col,0,world.map(q=>[(q[0]-x)*2/w,(q[1]-y+1)*2,(q[2]-z)*2/d]),[[...world.keys()]],material);surfaceBuild=false;
 if(fallback){const o=stat.shapes.at(-1);o.ground=true;o.layer=layer;o.h=h;o.y=y;o.tileX=i;o.tileZ=j}
}
function surface(v,col,layer=0){
 if(layer===-2){emitSurface(v,col,layer);return}
 const poly=v.map(q=>[q[0],q[2]]),offset=groundOffset(layer,col,v.reduce((sum,q)=>sum+q[1]-groundHeight(q[0],q[2]),0)/v.length);
 eachTile(poly,(q,i,j)=>emitSurface(q.map(([x,z])=>[x,groundHeight(x,z)+offset,z]),col,layer,i,j))
}
function rectangularPoly(x,z,w,d,a=0){const cs=Math.cos(a),sn=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w*.5*cs+v*d*.5*sn,z-u*w*.5*sn+v*d*.5*cs])}
function terrainRect(x,z,w,d,col,layer=3,a=0){surface(rectangularPoly(x,z,w,d,a).map(([xx,zz])=>[xx,groundHeight(xx,zz)+.1,zz]),col,layer)}
function addNavPoly(poly,type){
 const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),item={poly,type,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
 for(let i=Math.floor(item.minX/navStep);i<=Math.floor(item.maxX/navStep);i++)for(let j=Math.floor(item.minZ/navStep);j<=Math.floor(item.maxZ/navStep);j++){const key=navKey(i,j);if(!navCells.has(key))navCells.set(key,[]);navCells.get(key).push(item)}
}
function roadKind(x,z){
 if(!isLand(x,z))return 'water';const cell=navCells.get(navKey(Math.floor(x/navStep),Math.floor(z/navStep)))||[];
 let type='land';
 for(const item of cell)if(x>=item.minX&&x<=item.maxX&&z>=item.minZ&&z<=item.maxZ&&inPoly(x,z,item.poly)){if(item.type==='road')return 'road';type='sidewalk'}
 return type
}
function isSidewalk(x,z){return roadKind(x,z)==='sidewalk'}
function crosswalkInfo(x,z){for(const c of navCrossings){
 const u=(x-c.x)*Math.cos(c.a)-(z-c.z)*Math.sin(c.a),v=(x-c.x)*Math.sin(c.a)+(z-c.z)*Math.cos(c.a);
 if(Math.abs(u)<=c.width/2+.1&&Math.abs(v)<=c.length/2+.1)return c
}return null}
function paintCrosswalk(x,z,width,a,axis=null,ix=null,iz=null){
 const length=2.8,c={x,z,width,length,a,axis,ix,iz};navCrossings.push(c);
 for(let u=-width/2+1;u<=width/2-1;u+=2.2){
  const xx=x+u*Math.cos(a),zz=z-u*Math.sin(a);
  terrainRect(xx,zz,.92,2.4,'#dcdac6',3.2,a)
 }
}
surface([[-600,-2.5,-450],[600,-2.5,-450],[600,-2.5,450],[-600,-2.5,450]],'#426b84',-2);
function landMesh(poly,colors){
 const color=colors[0];surface(poly.map(([x,z])=>[x,groundHeight(x,z)-.05,z]),color,0);
 // Coast faces close the land volume down to the sea plane; no floating island edge.
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/terrainStep));
  for(let k=0;k<n;k++){
   const t=k/n,u=(k+1)/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
   const h1=groundHeight(...p)-.05,h2=groundHeight(...q)-.05,y=(h1+h2-5)/4,w=Math.abs(p[0]-q[0])+.02,d=Math.abs(p[1]-q[1])+.02,h=Math.max(h1,h2)+2.5;
   surfaceBuild=true;mesh(stat,x,y,z,w,h,d,'#626e66',0,[[p[0],h1,p[1]],[q[0],h2,q[1]],[q[0],-2.5,q[1]],[p[0],-2.5,p[1]]].map(v=>[(v[0]-x)*2/w,(v[1]-y)*2/h,(v[2]-z)*2/d]),[[0,1,2,3]],2);surfaceBuild=false
  }
 }
}
landMesh(central,['#71845e']);landMesh(west,['#71865e']);landMesh(east,['#727c69']);
function groundPatch(x,z,w,d,y,col,step=9,layer=.4){
 surface(rectangularPoly(x,z,w,d).map(([xx,zz])=>[xx,groundHeight(xx,zz)+y,zz]),col,layer)
}
function segDist(x,z,p,q){let dx=q[0]-p[0],dz=q[1]-p[1],t=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-p[0]-t*dx,z-p[1]-t*dz)}
const outerSegments=[];for(const [pts,loop] of [...outerLoops.map(p=>[p,true]),...links.map(p=>[p,false])])for(let i=0;i<pts.length-(loop?0:1);i++){let p=pts[i],q=pts[(i+1)%pts.length];outerSegments.push({p,q,minX:Math.min(p[0],q[0])-25,maxX:Math.max(p[0],q[0])+25,minZ:Math.min(p[1],q[1])-25,maxZ:Math.max(p[1],q[1])+25})}
function outerDist(x,z){if(Math.abs(x)<130)return 1e5;let d=1e5;for(let a of outerSegments)if(x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ)d=Math.min(d,segDist(x,z,a.p,a.q));return d}
function ribbon(pts,loop,wide=false,city=false,plain=false){
 const len=pts.length,sampled=[];
 for(let i=0;i<len-(loop?0:1);i++){
  let a=pts[i],b=pts[(i+1)%len],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(plain?8:4)));
  for(let j=0;j<n;j++)sampled.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])
 }
 if(!loop)sampled.push(pts.at(-1));let N=sampled.length;
 function side(i,w){let p=sampled[i],a=sampled[(i-1+N)%N],b=sampled[(i+1)%N];if(!loop){if(i===0)a=p;if(i===N-1)b=p}
  let dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;return[p[0]+dz/d*w,p[1]-dx/d*w]}
 function strip(i,j,lo,hi,col,layer,nav=null){
  const shape=[side(i,lo),side(i,hi),side(j,hi),side(j,lo)];
  // Roads are exact to the island/bridge footprint, not floating over the sea.
  const allowed=[...islandPolys,...bridgePolys];
  const parts=allowed.some(p=>shape.every(v=>inPoly(v[0],v[1],p)))?[shape]:allowed.map(p=>clipConvex(shape,p)).filter(q=>q.length>=3&&Math.abs(polygonArea(q))>1e-6);
  for(const part of parts){surface(part.map(([x,z])=>[x,groundHeight(x,z)+.1,z]),col,layer);if(nav)addNavPoly(part,nav)}
 }
 for(let i=0;i<N-(loop?0:1);i++){
  let j=(i+1)%N;
  strip(i,j,-(wide?13:10),wide?13:10,'#b3b0a7',1,'sidewalk');
  strip(i,j,-(wide?11:8),wide?11:8,'#444c52',2,'road');
  const mark=!plain&&(!city||i>2&&i<N-4);
  if(mark)for(let line of [-.22,.22])strip(i,j,line-.065,line+.065,'#e4dfc8',3);
  if(mark&&i%3===0)for(let line of [wide?-5.5:-4,wide?5.5:4])strip(i,j,line-.075,line+.075,'#d6d5c6',3)
 }
}
outerLoops.forEach(p=>ribbon(p,true));links.forEach(p=>ribbon(p,false));cityCurves.forEach(p=>ribbon(p,false,true,true));
for(const [sx,z] of [[-1,-40],[1,40]]){for(let x=158;x<212;x+=7){for(const side of [-1,1]){box(stat,x*sx,.62,z+side*9.5,6.8,.18,.23,'#949c9d');box(stat,x*sx,.55,z+side*9.5,.20,1.1,.20,'#777e80');obstacles.push({x:x*sx,z:z+side*9.5,r:.2,type:'rail'})}if(x%2===0){surfaceBuild=true;box(stat,x*sx,-2.1,z,2.4,2.4,15,'#8a9498');surfaceBuild=false}}}

for(let r of roads){
ribbon([[r,-152],[r,152]],false,true,false,true);
ribbon([[-152,r],[152,r]],false,true,false,true);
// Solid double centre line; inside each carriageway the two lanes are divided by a dashed stripe.
const intervals=[[-151,-134],[-106,-54],[-26,26],[54,106],[134,151]];
for(const [lo,hi] of intervals)for(const off of [-.22,.22]){
 const mid=(lo+hi)/2,len=hi-lo;
 groundPatch(r+off,mid,.13,len,.192,'#e1ddc8',5,3);
 groundPatch(mid,r+off,len,.13,.195,'#e1ddc8',5,3);
}
for(let j=-150;j<=150;j+=7.5)if(!roads.some(n=>Math.abs(n-j)<15))for(const off of [-5.5,5.5]){
 groundPatch(r+off,j,.15,3.6,.194,'#ded9b8',3,3);
 groundPatch(j,r+off,3.6,.15,.196,'#ded9b8',3,3);
}
}
for(let r of roads){
 for(let j of roads){
  paintCrosswalk(r,j-12.5,26,0,'z',r,j);paintCrosswalk(r,j+12.5,26,0,'z',r,j);
  paintCrosswalk(r-12.5,j,26,Math.PI/2,'x',r,j);paintCrosswalk(r+12.5,j,26,Math.PI/2,'x',r,j)
 }
 for(let t=-148;t<148;t+=7)if(!roads.some(n=>Math.abs(n-t)<15)){
  for(let sign of [-1,1]){
   if(curveDist(r+sign*10.4,t)>13)terrainRect(r+sign*10.4,t,.12,6.6,'#a8a79a',3);
   if(curveDist(t,r+sign*10.4)>13)terrainRect(t,r+sign*10.4,6.6,.12,'#a8a79a',3);
  }
 }
}
// Mark a real unsignalized crossing in the middle of each widened diagonal boulevard.
for(const pts of cityCurves){
 const i=Math.floor(pts.length/2),p=pts[i],a=pts[i-1],b=pts[i+1],heading=Math.atan2(b[0]-a[0],b[1]-a[1]);
 paintCrosswalk(p[0],p[1],26,heading)
}
for(const pts of outerLoops)for(let i=7;i<pts.length;i+=13){
 const p=pts[i],a=pts[i-1],b=pts[(i+1)%pts.length],heading=Math.atan2(b[0]-a[0],b[1]-a[1]),cs=Math.cos(heading),sn=Math.sin(heading);
 if([-1,1].every(sign=>isLand(p[0]+cs*10*sign,p[1]-sn*10*sign)))paintCrosswalk(p[0],p[1],20,heading)
}
for(let r of roads){
 for(let side of [-1,1]){
  for(let i=0;i<roads.length-1;i++){let mid=(roads[i]+roads[i+1])/2,len=roads[i+1]-roads[i]-26;for(let j=mid-len/2;j<mid+len/2;j+=5){if(curveDist(r+side*11.4,j)>12)groundPatch(r+side*11.4,j,.62,5,.27,'#aaa59a',5,3.3);if(curveDist(j,r+side*11.4)>12)groundPatch(j,r+side*11.4,5,.62,.27,'#aaa59a',5,3.3)}}
  for(let j=-146;j<=146;j+=5){if(!roads.some(n=>Math.abs(n-j)<15)){
   if(curveDist(r+side*12.3,j)>13)terrainRect(r+side*12.3,j,1.1,.045,'#777a70',3.3);if(curveDist(j,r+side*12.3)>13)terrainRect(j,r+side*12.3,.045,1.1,'#777a70',3.3);
   if(j%3===0&&curveDist(r+side*10.1,j)>13){terrainRect(r+side*10.1,j,.55,.85,'#343c42',3.1);for(let k=-2;k<=2;k++)terrainRect(r+side*10.1,j+k*.13,.43,.025,'#6e7778',3.2)}
  }}
 }
}
for(let r of roads)for(let j of [-134,-92,-64,-13,15,62,97,135]){
 terrainRect(r+2,j,2.1,2.6,'#495057',3.1,.08);terrainRect(j,r-3,2.1,2.8,'#4b5358',3.1,-.07)
}
// Deterministic architectural variation is independent of the traffic/gameplay RNG.
function cityHash(x,z,salt=0){
 let n=Math.imul(Math.round(x*11)+salt*17,0x45d9f3b)^Math.imul(Math.round(z*13)-salt*31,0x119de1f3);
 n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;
}
// Recessed glass has only one visible side. Reuse the window atlas and
// the existing frame, sill and mullion geometry.
function pane(x,y,z,nx,nz,w,h,col,lit){
 if(fallback){box(stat,x,y,z,nx?.04:w,h,nx?w:.04,col,0,lit?12:4);return}
 const tile=Math.floor(cityHash(x+y,z,107)*4);
 const base=rgb(col),level=y+(foundationHeight??groundHeight(x,z));
 for(const i of [0,1,2,0,2,3]){
  const u=i===1||i===2?1:-1,v=i>=2?1:-1;
  const shade=v<0?.66:1;
  stat.push(x+u*nz*w*.5,level+v*h*.5,z-u*nx*w*.5,
   base[0]*shade,base[1]*shade,base[2]*shade,12,nx,0,nz,
   (tile+.5+u*.48)/4,(lit?.75:.25)+v*.235)
 }
}
function building(x,z,w,d,h,col){
 foundationHeight=groundHeight(x,z);
 const low=h<=12,roll=cityHash(x,z,1),style=low?(roll<.65?'brick':'plaster'):(roll<.29?'brick':roll<.76?'panel':'plaster');
 const brick=style==='brick',panel=style==='panel',paint=cityHash(x,z,2),idx=Math.min(3,Math.floor(paint*4));
 const palette=brick?['#a17a65','#876556','#a18b71','#8f7764']:panel?['#b1aea3','#9da8a0','#b9b5a9','#a3acb0']:['#b9ae98','#b4a893','#9eada7','#c1bba8'];
 const color=palette[idx],trim=brick?'#8a6e5e':panel?'#939891':'#aaa18e',frame=brick?'#c6c2b5':'#e0dbce';
 const nearest=roads.reduce((a,v)=>Math.abs(z-v)<Math.abs(z-a)?v:a,roads[0]),front=z>=nearest?-1:1,back=-front;
 const commercial=w>18&&h>=9&&cityHash(x,z,3)>.56;
 buildings.push({x,z,w,d,h,col:color,style,commercial});
 const atZ=(side,offset)=>z+side*(d/2+offset),atX=(side,offset)=>x+side*(w/2+offset);
 box(stat,x,h/2,z,w,h,d,color,0,brick?11:19);
 box(stat,x,-.78,z,w,1.56,d,'#727a72');
 box(stat,x,.48,z,w+.14,.96,d+.14,brick?'#74665c':'#777e78',0,brick?11:19);
 // Panel joints and brick pilasters use different spacing, with corner quoins only on masonry.
 if(panel){
  for(let side of [-1,1]){
   for(let xx=-w/2+3.8;xx<w/2-2;xx+=3.8)box(stat,x+xx,h/2,atZ(side,.026),.07,h,.045,'#838b89');
   for(let zz=-d/2+3.8;zz<d/2-2;zz+=3.8)box(stat,atX(side,.026),h/2,z+zz,.045,h,.07,'#838b89');
  }
 }else if(!brick){
  for(let side of [-1,1])box(stat,atX(side,.04),h/2,z,.17,h,d+.09,trim);
 }
 for(let side of [-1,1]){
  // Gutters, corner drainpipes and the roof coping.
  box(stat,atX(side,-.32),h*.49,atZ(front,.12),.11,h*.97,.12,'#5e675f');
  box(stat,atX(side,-.32),.25,atZ(front,.22),.15,.42,.25,'#4c544e');
 }
 box(stat,x,h+.13,z,w+.36,.26,d+.36,brick?'#6e635b':'#6b7576');
 if(low&&style==='brick'){
  const roofVerts=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[0,1,-1],[0,1,1]];
  mesh(stat,x,h+.76,z,w+.76,1.48,d+.64,['#66564d','#786056','#5e6260','#706257'][idx],0,roofVerts,[[0,1,4],[3,5,2],[0,4,5,3],[1,2,5,4],[0,3,2,1]]);
  for(let offset of [-.24,.23])box(stat,x+w*offset,h+1.50,z+.8,.65,1.55,.65,'#827066',0,11);
 }else{
  for(let side of [-1,1]){
   box(stat,x,h+.38,atZ(side,.04),w+.36,.42,.25,'#a8a99e');
   box(stat,atX(side,.04),h+.38,z,.25,.42,d+.18,'#a8a99e');
  }
  box(stat,x-w*.20,h+.75,z+d*.16,Math.min(w*.32,5.1),1.25,Math.min(d*.34,3.8),'#818b86');
  box(stat,x-w*.20,h+1.43,z+d*.16,Math.min(w*.32,5.1)+.22,.14,Math.min(d*.34,3.8)+.22,'#546064');
  if(h>15&&w>12){
   box(stat,x+w*.22,h+1.52,z-d*.16,.10,2.7,.10,'#606b68');box(stat,x+w*.22,h+2.55,z-d*.16,1.25,.075,.075,'#828a83');
  }
 }
 const doors=w>25?[-w*.23,w*.23]:[0],entrySide=back,entryClear=xx=>doors.some(dx=>Math.abs(xx-dx)<2.05);
 const windowPal=['#405760','#4d6269','#5a696d','#3a5059'];
 for(let yy=2.1,floor=0;yy<h-1;yy+=2.9,floor++){
  if(panel||brick)box(stat,x,yy-1.10,z,w+.07,.11,d+.07,brick?'#876c5d':'#838c87');
  let column=0;
  for(let xx=-w/2+2;xx<w/2-1;xx+=3.8,column++)for(let side of [-1,1]){
   const lit=rnd()<.37,glazing=lit?'#c8af85':windowPal[(idx+column+floor)%4];
   if(floor===0&&(side===front&&commercial||side===entrySide&&entryClear(xx)))continue;
   const enclosed=panel&&floor>0&&side===back&&(column+idx)%3===1&&cityHash(x+xx,z+floor,11)>.43;
   const ww=panel?2.16:brick?1.70:1.9,wh=brick?1.56:1.40;
   box(stat,x+xx,yy,atZ(side,.035),ww+.16,wh+.16,.12,frame);
   pane(x+xx,yy,atZ(side,.147),0,side,ww,wh,glazing,lit);
   box(stat,x+xx,yy,atZ(side,.155),.07,wh,.05,frame);
   if(brick)box(stat,x+xx,yy+.31,atZ(side,.155),ww,.055,.05,frame);
   box(stat,x+xx,yy-wh*.5-.065,atZ(side,.16),ww+.25,.13,.28,'#a8a89b');
   if(floor>0&&floor<4&&(column+idx)%3!==1&&cityHash(x+xx,yy+z,61)>.75){
    const Y=yy-.99,Z=atZ(side,.34);
    box(stat,x+xx+.41,Y,Z,.82,.46,.39,'#b2b1a3');
    box(stat,x+xx+.27,Y,atZ(side,.546),.422,.358,.028,'#535b5c');
    for(let i=-1;i<=1;i++)box(stat,x+xx+.27,Y+i*.085,atZ(side,.574),.43,.021,.029,'#a6aba5')
   }
   // Recessed-looking balcony bays versus occasional open rail balconies.
   if(floor>0&&(column+idx)%3===1&&(side===back||side===front&&(panel||cityHash(x+xx,z,82)>.45))){
    const protrude=panel?.90:1.02,bw=ww+.54;
    box(stat,x+xx,yy-.87,atZ(side,protrude*.5),bw+.16,.16,protrude+.2,'#9b9e96');
    if(enclosed){
     box(stat,x+xx,yy-.24,atZ(side,protrude),bw,.86,.10,'#a7ac9f');
     box(stat,x+xx,yy+.39,atZ(side,protrude+.03),bw-.12,.58,.07,'#658087',0,4);
     for(let q of [-1,0,1])box(stat,x+xx+q*bw*.30,yy+.39,atZ(side,protrude+.075),.055,.58,.045,frame);
    }else{
     box(stat,x+xx,yy-.51,atZ(side,protrude),bw,.48,.12,brick?'#8a7770':'#87918d');
     box(stat,x+xx,yy-.22,atZ(side,protrude),bw,.055,.10,'#515d60');
     for(let q of [-1,1])box(stat,x+xx+q*bw*.46,yy-.33,atZ(side,protrude*.48),.07,.75,protrude*.94,'#68726c');
    }
   }else if(floor>0&&(column+floor+idx)%8===0)box(stat,x+xx+ww*.42,yy-.61,atZ(side,.30),.50,.43,.40,'#b5b8af');
  }
  for(let zz=-d/2+2;zz<d/2-1;zz+=3.8)for(let side of [-1,1]){
   const lit=rnd()<.25,glass=lit?'#d3b88a':windowPal[(floor+idx)%4];
   box(stat,atX(side,.04),yy,z+zz,.10,1.48,1.80,frame);
   pane(atX(side,.147),yy,z+zz,side,0,1.62,1.27,glass,lit);
   box(stat,atX(side,.155),yy,z+zz,.05,1.27,.065,frame);
  }
 }
 // Residential entrances face the court, not the retail frontage.
 for(let i=0;i<doors.length;i++){
  const xx=x+doors[i],side=entrySide;
  box(stat,xx,1.06,atZ(side,.05),1.85,2.12,.15,'#403f39');
  box(stat,xx,1.07,atZ(side,.14),1.53,1.98,.09,brick?'#58645f':'#465b58');
  box(stat,xx,1.58,atZ(side,.20),.77,.57,.07,'#526976',0,4);
  box(stat,xx+.49,1.03,atZ(side,.23),.08,.27,.11,'#b2b4a7');
  box(stat,xx,2.40,atZ(side,.59),2.72,.17,1.12,'#7c8079');
  box(stat,xx,.10,atZ(side,.47),2.10,.20,.89,'#a1a094');
  box(stat,xx,2.23,atZ(side,.15),.88,.21,.08,'#d7cdb5');
  worldSigns.push({x:xx,y:2.23+foundationHeight-groundHeight(xx,atZ(side,.21)),z:atZ(side,.21),label:'ПОДЪЕЗД '+(i+1),nx:0,nz:side,w:1.5,font:.20});
 }
 if(commercial){
  const names=['ХЛЕБ','ПРОДУКТЫ','АТЕЛЬЕ','АПТЕКА','МАСТЕРСКАЯ','КОФЕ'];
  let shop=0;
  for(let xx=-w/2+4;xx<w/2-3;xx+=7.8,shop++){
   const cx=x+xx,side=front,awning=['#657b70','#916c57','#546774','#8e805e'][(idx+shop)%4];
   const label=names[Math.floor(cityHash(cx,z,23)*names.length)];
   const trimShop=label==='АПТЕКА'?'#338875':label==='МАСТЕРСКАЯ'?'#426177':awning;
   box(stat,cx,1.47,atZ(side,.06),5.45,2.45,.16,'#77796c');
   box(stat,cx,1.46,atZ(side,.16),5.11,2.12,.08,label==='МАСТЕРСКАЯ'?'#46525a':'#967854',0,label==='МАСТЕРСКАЯ'?4:12);
   for(let q of [-1,0,1])box(stat,cx+q*1.72,1.46,atZ(side,.21),.09,2.12,.08,frame);
   box(stat,cx,1.09,atZ(side,.24),.83,2.03,.10,'#495f63',0,4);
   box(stat,cx,2.74,atZ(side,.40),5.65,.32,.72,trimShop);
   box(stat,cx,3.13,atZ(side,.16),5.12,.47,.20,'#263738');

   worldSigns.push({x:cx,y:3.13+foundationHeight-groundHeight(cx,atZ(side,.30)),z:atZ(side,.30),label,nx:0,nz:side,w:5.1,neon:true});
  }
 }
 foundationHeight=null;
}
const crowns=[];
function organicCrown(x,y,z,wx,hy,dz,col,seed){
 crowns.push({x,y:y+groundHeight(x,z),z,wx,hy,dz,col});
 const N=wx>=3.9?11:8,R=wx>=3.9?7:5,vs=[],fs=[];
 for(let j=0;j<=R;j++){const t=Math.PI*j/R;for(let i=0;i<N;i++){let ang=i*2*Math.PI/N,r=Math.max(.025,Math.sin(t)),lobe=1+.17*Math.sin(ang*3+seed+t*2)+.10*Math.sin(ang*5-seed+t*4)+.04*Math.sin(ang*11+t*9);vs.push([Math.cos(ang)*r*lobe,Math.cos(t),Math.sin(ang)*r*lobe])}}
 for(let j=0;j<R;j++)for(let i=0;i<N;i++){let k=(i+1)%N;fs.push([j*N+i,j*N+k,(j+1)*N+k,(j+1)*N+i])}
 mesh(stat,x,y,z,wx*.79,hy*.79,dz*.79,col,seed,vs,fs,9,true);
}
function tree(x,z){
 obstacles.push({x,z,r:.38,type:'tree'});
 const kind=Math.floor(cityHash(x,z,38)*4),h=[6.5,4.7,5.5,7.3][kind]*(.91+cityHash(x,z,39)*.18),leaf=['#486342','#65734c','#526c4b','#596e46'][kind];
 ringsMesh(stat,x,h*.25,z,.55,h*.50,.49,'#79614b',.12,[[-1,1],[-.25,.88],[.6,.62],[1,.48]],9);
 let fake={x,z,a:kind*.7};limb(stat,fake,[0,h*.38,0],[.85,h*.68,.18],.12,'#79614b');limb(stat,fake,[0,h*.44,0],[-.68,h*.71,.3],.105,'#79614b');
 if(kind===3){
  organicCrown(x,h*.72,z,2.52,h*.72,2.31,leaf,1.4);
  organicCrown(x+.28,h*.95,z-.22,1.65,h*.44,1.78,'#718356',2.4);
  organicCrown(x-.50,h*.58,z+.28,1.93,h*.45,2.1,'#405e40',3.3);return
 }
 organicCrown(x,h*.75,z,kind===1?3.9:4.7,h*.52,4.1,leaf,kind+.2);
 organicCrown(x+.94,h*.83,z-.38,3.2,3.1,2.85,kind%2?'#6c9353':'#65924b',kind+1.3);
 organicCrown(x-.81,h*.72,z+.58,2.7,2.65,2.6,'#426e40',kind+2.7);organicCrown(x+.32,h*.94,z+.85,2.30,2.0,2.35,'#719454',kind+4.4);organicCrown(x-1.11,h*.81,z-.48,2.55,2.20,2.30,'#597b45',kind+3.3);
}

for(let x of blocks)for(let z of blocks){
if(changedBlocks.has(x+','+z)){
 // Triangular plots on either side of curved streets, no square block footprint.
 for(let dx of [-17,17])for(let dz of [-17,17]){
   const bx=x+dx,bz=z+dz;
   if(curveDist(bx,bz)>23){building(bx,bz,10,9,7+(Math.abs(bx+bz)%3)*2,['#b1aa9c','#c2b49d','#83979c'][Math.abs(bx+bz)%3]);continue}
   if(curveDist(bx,bz)>15){tree(bx,bz);for(let k of [-1,1])if(curveDist(bx+k*3,bz)>15)tree(bx+k*3,bz)}
 }
 continue;
}
groundPatch(x,z,52,52,.09,'#90977b',9,.5);
groundPatch(x,z,47,9,.14,'#b0ac9b',7,.6);
const hue=['#b4aaa0','#9e9c91','#b3ad95','#a9b5b4','#b0a095'];
if(x===0&&z===0){
groundPatch(x,z,44,44,.15,'#799263',8,.6);groundPatch(x,z,7,44,.25,'#b7b1a2',7,.7);groundPatch(x,z,44,7,.25,'#b7b1a2',7,.7);
ringsMesh(stat,x,.45,z,10,.5,10,'#c9b8a0',.2,[[-1,1],[1,1]],12);
ringsMesh(stat,x,.77,z,8.4,.13,8.4,'#4289a3',.2,[[-1,1],[1,1]],12);
ringsMesh(stat,x,1.48,z,.69,1.7,.69,'#d5e0dc',0,[[-1,1],[1,.8]],8);
obstacles.push({x,z,r:5,type:'fountain'});
for(let i of [-13,13])for(let j of [-13,13])tree(x+i,z+j);
}else{
building(x,z-15,33+(rnd()*4),15,9+Math.floor(rnd()*5)*3,hue[Math.floor(rnd()*hue.length)]);
building(x,z+15,30+(rnd()*5),14,6+Math.floor(rnd()*5)*3,hue[Math.floor(rnd()*hue.length)]);
}
for(let side of [-1,1]){groundPatch(x+side*22,z,7,2,.02,'#b8b2a1',8,.7);
box(stat,x+side*21,.66,z+4,3.6,.25,.65,'#8a6544');
box(stat,x+side*21,1.02,z+4.4,3.6,.65,.14,'#8a6544');obstacles.push({x:x+side*21,z:z+4,r:1.75,type:'bench'});}

for(let i=0;i<4;i++){tree(x-24,z-21+i*14);tree(x+24,z-21+i*14)}
}
for(let i=-1;i<=1;i++)terrainRect(garage.x+i*2,garage.z+6,1.5,.5,'#6acb9a',3.2);
function kiosk(x,z,w,d,col,label){
 const h=3.45;buildings.push({x,z,w,d,h,col});box(stat,x,h/2,z,w,h,d,col);box(stat,x,-.78,z,w,1.56,d,'#727a72');
 box(stat,x,h+.13,z,w+.65,.28,d+.72,'#3d535a');
 box(stat,x,1.75,z-d/2-.06,w*.75,1.56,.12,'#324d60');
 box(stat,x,1.75,z-d/2-.15,.08,1.54,.07,'#cac9b6');
 box(stat,x,2.91,z-d/2-.21,w*.86,.35,.30,'#d2a75a');if(label)worldSigns.push({x,y:2.91,z:z-d/2-.39,label,nx:0,nz:-1,w:w*.8});
 box(stat,x,1.05,z-d/2-.6,w*.79,.12,1.0,'#aeaca1');
}
// Corner shop. The same wall segments drive collision and camera occlusion.
function market(){
 foundationHeight=groundHeight(18,18);
 const part=(x,y,z,w,h,d,c,m=5)=>box(stat,x,y,z,w,h,d,c,0,m);
 const wall=(x,z,w,d,h,col)=>{
  buildings.push({x,z,w,d,h,col});part(x,h*.5,z,w,h,d,col)
 };
 const cream='#ede1c5',teal='#1b544f',dark='#233236',copper='#cc6536';
 part(18,-.34,18,8,.88,4.8,'#565956');
 for(let j=0;j<6;j++)for(let i=0;i<10;i++)part(14.4+i*.8,.103,16+j*.8,.791,.028,.791,(i+j)%2?'#bdb9ac':'#cdcabb');
 wall(18,20.31,8,.18,3.38,cream);
 for(const side of [-1,1]){
  const X=18+side*3.91,F=18+side*2.52;
  wall(X,18,.18,4.8,3.38,cream);
  wall(F,15.7,2.96,.21,.76,teal);
  // Fixed glazing on both sides of the open entrance.
  part(F,1.63,15.7,2.95,1.74,.07,'#345659',4);
  part(F,2.78,15.7,2.96,.64,.19,teal);
  for(const off of [-1.4,0,1.4])part(F+off,1.62,15.7,.07,1.85,.21,cream);
  part(F,.8,15.65,3,.095,.34,cream);
  part(18+side*1.04,1.33,15.6,.1,2.68,.22,copper);
  part(18+side*3.78,2.52,18,.09,.22,4.58,teal);
  part(18+side*1.91,3.19,18,.26,.08,3.3,'#fff2ca',12);
  const sx=18+side*3.5;
  wall(sx,18.05,.55,3.56,.31,dark);
  for(let row=0;row<4;row++){
   const y=.32+row*.48;
   part(sx,y,18.05,.59,.056,3.56,cream);
   part(sx-side*.29,y,18.05,.034,.072,3.56,copper);
   for(let j=0;j<11;j++){
    const Z=16.48+j*.31,H=.21+.13*cityHash(row,j,4);
    const color=[teal,copper,'#dfa738','#b43831','#517b94',cream][(row*5+Math.floor(j/2))%6];
    part(sx-side*.09,y+.04+H*.5,Z,.27,H,.243,color);
    part(sx-side*.231,y+.045+H*.47,Z,.018,.064,.175,cream)
   }
  }
 }
 part(18,3.4,18,8.35,.31,5.25,dark);
 part(18,2.88,15.48,8.12,.73,.38,teal);
 part(18,2.48,15.32,8.24,.083,.73,copper);
 part(18,2.43,15.13,7.89,.045,.055,'#fff0ab',12);
 part(18,.128,16.16,1.94,.014,.85,'#443f38');
 part(18,1.43,20.18,7.74,.19,.04,teal);
 wall(18,18.69,3.51,.64,1.03,teal);
 part(18,1.057,18.69,3.66,.08,.78,'#ac704d');
 part(18,.81,18.35,3.5,.043,.039,copper);
 part(17.16,1.15,18.65,.42,.13,.35,dark);
 part(17.16,1.36,18.65,.51,.32,.11,dark);
 part(17.16,1.36,18.588,.45,.26,.02,'#79ac9d',12);
 for(let i=0;i<3;i++)part(19+i*.145,1.22,18.54,.12,.25,.13,[copper,cream,teal][i]);
 for(let j=0;j<3;j++){
  const X=15.23+j*2.74;
  part(X,2.54,20.17,2.35,.61,.09,teal)
 }
 foundationHeight=null
}
market();
const inMarket=()=>!!player&&!driving&&!transition&&Math.abs(player.x-18)<3.95&&player.z>15.46&&player.z<20.35;
const atTill=()=>inMarket()&&Math.abs(player.x-18)<1.9&&player.z>16.12&&player.z<18.48;
const jackets=[['Индиго · кепка','#496b92'],['Терракота · жилет','#b94d32'],['Хвоя · худи','#347266'],['Графит · шапка','#383947'],['Шафран · спорт','#d88d29'],['Слива · длинные волосы','#865168'],
 ['Пилот · кожанка и очки','#754936'],['Район 17 · бомбер','#932e43'],['Походный · рюкзак','#30504c'],
 ['Дорожник · светоотражатели','#de7834'],['Деним · карго','#557b9b'],['Гонщик · комбинезон','#e4dfd1']];
function wardrobeButtons(prefix){
 return '<div class="outfit-list">'+jackets.map(([label,col])=>buttonHTML('<span style="background:'+col+'"></span>'+label,prefix+col,player.col===col)).join('')+'</div>'
}
function dress(col){
 if(!jackets.some(j=>j[1]===col))return false;
 player.col=col;
 try{localStorage.setItem('r17-coat',col)}catch{}
 return true
}
function jacket(){
 try{const id=localStorage.getItem('r17-coat');return jackets.find(j=>j[1]===id)?.[1]||jackets[0][1]}catch{return jackets[0][1]}
}
// Reuse existing signs as points of sale. Build a small lookup once after world creation.
let counters=null,coffeeUntil=0;
function nearbyCounter(p,vehicle=false,range=3.45){
 counters??=worldSigns.filter(s=>['КОФЕ','НОЧНОЕ КАФЕ','ХЛЕБ','АПТЕКА','ПРОДУКТЫ','АТЕЛЬЕ','МАСТЕРСКАЯ'].includes(s.label));
 let found=null,best=range*range;
 for(const s of counters){
  const workshop=s.label==='МАСТЕРСКАЯ';
  if(vehicle&&!workshop)continue;
  const dx=p.x-s.x,dz=p.z-s.z;
  if(dz*s.nz<-.08||Math.abs(dx)>range)continue;
  const d=dx*dx+dz*dz;
  if(d<best){best=d;found=s}
 }
 return found
}
function shopAtPlayer(){
 if(transition||atTill())return null;
 return driving?Math.abs(driving.s)<1.2?nearbyCounter(driving,true,9):null:nearbyCounter(player)
}
function needsRepair(c){
 return !!c&&(c.hp<100||c.front>0||c.side>0||c.rear>0||Object.keys(c.glass||{}).length>0||
  Object.keys(c.flats||{}).length>0||Object.values(c.missingDoors||{}).some(Boolean)||Object.values(c.doors||{}).some(v=>v>0))
}
function serviceReport(c){
 if(!c)return 'Подгони машину к мастерской и остановись в пределах 9 м.';
 const tyres=Object.keys(c.flats||{}).length,panes=Object.keys(c.glass||{}).length;
 return 'Состояние '+Math.round(c.hp)+'% · Проколов '+tyres+' · Разбитых стёкол '+panes
}
function shopStock(label){
 switch(label){
  case 'ХЛЕБ':return [['Булочка',10,15],['Пирог',20,32]];
  case 'АПТЕКА':return [['Перевязка',20,30],['Аптечка',55,100]];
  case 'ПРОДУКТЫ':return [['Яблоко',5,8],['Сэндвич',25,38]];
  default:return [['Кофе · быстрый бег 45 сек',15,0],['Горячий обед',35,55]]
 }
}
function counterPanel(s){
 if(!s)return '';
 if(s.label==='МАСТЕРСКАЯ')return '<p>'+serviceReport(driving)+'</p>'+buttonHTML('Полный ремонт · бесплатно','fixHere',false,!needsRepair(driving));
 if(s.label==='АТЕЛЬЕ')return wardrobeButtons('fit:');
 return shopStock(s.label).map(([name,cost,heal],i)=>buttonHTML(name+(heal?' · +'+heal+' HP':'')+' · '+cost+' ₽','purchase:'+i,false,money<cost||(heal?playerHP>=100:elapsed<coffeeUntil))).join('')
}
function useCounter(act){
 const s=shopAtPlayer();if(!s){closePanel();return}
 if(s.label==='МАСТЕРСКАЯ'){
  if(act==='fixHere'&&needsRepair(driving)){closePanel();repair()}return
 }
 if(s.label==='АТЕЛЬЕ'){
  if(!act.startsWith('fit:')||!dress(act.slice(4)))return;

  drawPanel();return
 }
 const item=shopStock(s.label).find((_,i)=>act==='purchase:'+i);
 if(!item)return;
 const [name,cost,heal]=item;
 if(money<cost||(heal?playerHP>=100:elapsed<coffeeUntil))return;
 if(heal)playerHP=Math.min(100,playerHP+heal);
 else{coffeeUntil=elapsed+45;stamina=100;sprintLock=false}
 setMoney(money-cost);closePanel();sfx('select');message(name+' · −'+cost+' ₽',2)
}
function counter(){
 return (job==='free'?buttonHTML('Заказ в ночное кафе · 120 ₽ + 60 ₽ за 25 с','parcel'):'')+'<p>Перекус и смена одежды</p>'+buttonHTML('Сэндвич · +35 здоровья · 30 ₽','sandwich',false,money<30||playerHP>=100)
 +buttonHTML('Вода · восстановить силы бесплатно','water',false,stamina>=100)
 +'<h3>Примерочная · бесплатно</h3>'+wardrobeButtons('coat:')
 +buttonHTML('Отойти от кассы','close')
}

obstacles.push({x:18,z:19.5,r:.30,type:'cashier'});
kiosk(-18,-18,6.6,4.5,'#849b89','');
box(stat,-18,3.10,-20.47,6.2,.43,.20,'#d7b77d');
worldSigns.push({x:-18,y:3.10,z:-20.62,label:'НОЧНОЕ КАФЕ',nx:0,nz:-1,w:6.1,neon:true});
groundPatch(-18,-22.3,7,2.4,.02,'#aaa59a',8,.7);
for(let sign of [-1,1]){box(stat,-18+sign*2.35,2.54,-20.55,.21,.23,.23,'#f1d7a7')}

for(let x of [-80,0,80])for(let z of [-80,0,80]){
 for(let sign of [-1,1]){
  let xx=x+sign*20,zz=z+sign*25.8;if(curveDist(xx,zz)<15)continue;
  box(stat,xx,.25,zz,2.6,.40,1.7,'#8e8d75');
  ringsMesh(stat,xx,.72,zz,2.3,.72,1.35,'#516f41',.1,[[-1,.5],[-.3,1],[.7,.7],[1,.25]],7);
  obstacles.push({x:xx,z:zz,r:1.0,type:'planter'})
 }
}
// Distinct garage workshop on west perimeter, with canopy and service columns.
const shopX=-141,shopZ=47;
buildings.push({x:shopX,z:shopZ,w:14,d:12,h:4.6,col:'#768b88'});
box(stat,shopX,2.3,shopZ,14,4.6,12,'#768b88');box(stat,shopX,4.83,shopZ,14.4,.46,12.4,'#485a60');
box(stat,shopX+7.13,1.85,shopZ, .25,3.5,8.6,'#35424d');
for(let k=-3;k<=3;k++)box(stat,shopX+7.3,1.84,shopZ+k*1.12,.1,3.4,.055,'#7e9197');
box(stat,shopX+7.68,3.85,shopZ,.8,.42,8.25,'#78bb92');worldSigns.push({x:shopX+8.13,y:3.85,z:shopZ,label:'АВТОСЕРВИС',nx:1,nz:0,w:8});box(stat,shopX+8.8,3.45,shopZ,3.6,.22,10.6,'#506c6e');
for(let z of [shopZ-5,shopZ+5]){box(stat,shopX+10,1.73,z,.26,3.46,.26,'#778581');obstacles.push({x:shopX+10,z,r:.24,type:'column'})}

// Clinic sits at the western border, with a visible open entrance and first-aid marker.
const clinicX=-144,clinicZ=-58;
buildings.push({x:clinicX,z:clinicZ,w:8,d:14,h:5.2,col:'#c3c4b8'});
box(stat,clinicX,2.60,clinicZ,8,5.2,14,'#c3c4b8');box(stat,clinicX,5.40,clinicZ,8.35,.35,14.4,'#748487');
box(stat,clinicX+4.12,1.53,clinicZ,.17,2.9,3.8,'#41606d');box(stat,clinicX+4.43,3.44,clinicZ,.75,.30,4.7,'#ebd9ce');
box(stat,clinicX+4.42,4.13,clinicZ,.12,1.27,.39,'#c65754');box(stat,clinicX+4.43,4.13,clinicZ,.12,.39,1.27,'#c65754');
worldSigns.push({x:clinicX+4.47,y:4.83,z:clinicZ,label:'МЕДПУНКТ',nx:1,nz:0,w:8,neon:true});
groundPatch(-137.5,clinicZ,5.4,9,.02,'#a8aba5',8,.7);
const px=145,pz=-90;buildings.push({x:px,z:pz,w:9,d:16,h:7,col:'#82939d'});box(stat,px,3.5,pz,9,7,16,'#82939d');box(stat,px,7.2,pz,9.3,.4,16.3,'#49575e');for(let z of [pz-5,pz+5])box(stat,px-4.6,4.6,z,.13,2.1,3.4,'#405c73');box(stat,px-4.61,1.56,pz,.13,3.1,3.1,'#344e64');box(stat,px-4.7,3.9,pz,.36,.48,10,'#4c81ad');worldSigns.push({x:px-4.91,y:3.9,z:pz,label:'ПОЛИЦИЯ',nx:-1,nz:0,w:8,neon:true});
// Petrol station on the east edge, open approach from the road.
const sx=station.x,sz=station.z;
groundPatch(sx,sz,20,24,.02,'#7f8481',8,.7);
ringsMesh(stat,sx,4.14,sz,18.5,.65,20.2,'#326b85',0,[[-1,.91],[-.65,1],[.55,1],[1,.90]],16);
ringsMesh(stat,sx,4.54,sz,18.4,.15,20.2,'#c7d2ca',0,[[-1,1],[1,.94]],16);
worldSigns.push({x:sx-9.0,y:4.15,z:sz,label:'АЗС · 24',nx:-1,nz:0,w:8});
for(let dx of [-7.3,7.3])for(let dz of [-7.8,7.8]){
 const xx=sx+dx,zz=sz+dz;ringsMesh(stat,xx,2.0,zz,.42,4.0,.42,'#9babae',0,[[-1,1],[1,1]],10);obstacles.push({x:xx,z:zz,r:.25,type:'column'})
}
for(let dz of [-5.8,5.8]){
 let xx=sx+1.6,zz=sz+dz;
 ringsMesh(stat,xx,.22,zz,2.1,.18,2.7,'#adada4',0,[[-1,1],[1,.93]],10);
 ringsMesh(stat,xx,1.05,zz,1.26,1.58,.85,'#d7dcd4',0,[[-1,.94],[-.6,1],[.7,1],[1,.83]],12);
 box(stat,xx-.63,1.35,zz,.09,.38,.55,'#263c4a');box(stat,xx-.68,1.36,zz,.025,.17,.35,'#9bcdb9');
 box(stat,xx-.62,.76,zz,.18,.55,.09,'#2d434c');obstacles.push({x:xx,z:zz,r:1,type:'pump'});
}
for(let d of [-1,1]){ringsMesh(stat,sx-9.5,1.9,sz+d*10.4,.7,3.8,.7,'#3b5f73',0,[[-1,1],[1,.78]],9);obstacles.push({x:sx-9.5,z:sz+d*10.4,r:.37,type:'column'})}
for(let r of roads)for(let j of roads){
 for(let side of [-1,1]){
  const tx=r+side*14,tz=j+side*14;if(curveDist(tx,tz)<11)continue;
  ringsMesh(stat,tx,1.8,tz,.19,3.6,.19,'#424d51',0,[[-1,1],[1,.8]],7);
  for(let axis of ['z','x']){
    const a=axis==='z'?0:Math.PI/2,xx=tx+(axis==='z'?.0:side*.31),zz=tz+(axis==='z'?side*.31:0);
    box(stat,xx,3.23,zz,.50,1.18,.37,'#252e32',a);signals.push({x:xx,z:zz,axis,side,ix:r,iz:j,a});
  }

 }
}
for(let r of roads)for(let j=-145;j<=145;j+=17){
 if(!roads.some(n=>Math.abs(n-j)<14)){
  terrainRect(r+3.4,j,.13,1.8,'#353f46',3.1,.4);
  terrainRect(j,r-4.1,1.6,.13,'#353f46',3.1,.6);
 }
}
function makeProps(){
props=[];
for(let x of blocks)for(let z of blocks){
 for(const [dx,dz,type] of [[-21,27,'bin'],[19,25,'crate'],[20.3,25,'crate'],[-22,-27,'bin']]){
  const X=x+dx,Z=z+dz;
  if(!blocked(X,Z,.86)&&!isRoad(X,Z)&&curveDist(X,Z)>13&&Math.hypot(X+48,Z+73)>5)props.push({x:X,z:Z,type,r:type==='bin'?.4:.51,alive:true})
 }
for(let dx of [-28,28])for(let dz of [-28,28])if(curveDist(x+dx,z+dz)>13)props.push({x:x+dx,z:z+dz,r:.48,type:'lamp',alive:true});
for(let i=0;i<5;i++)if(curveDist(x-10+i*4,z+26)>13)props.push({x:x-10+i*4,z:z+26,r:1.35,type:'fence',alive:true});
}
}
for(let b of buildings){
 const length=Math.min(12,b.h*.82),dx=-length*.64,dz=-length*.72;
 const x0=b.x-b.w*.5,x1=b.x+b.w*.5,z0=b.z-b.d*.5,z1=b.z+b.d*.5;
 const shadow=[[x0+dx,z0+dz],[x1+dx,z0+dz],[x1,z0],[x1,z1],[x0,z1],[x0+dx,z1+dz]];
 surface(shadow.map(([x,z])=>[x,groundHeight(x,z)+.128,z]),'#151a21',4);
}
// Two distinctive districts: low villas among hills; port sheds, cranes and silos.
for(const [region,poly] of [[0,west],[1,east]])for(let x=Math.min(...poly.map(q=>q[0]))+15;x<Math.max(...poly.map(q=>q[0]))-10;x+=23)for(let z=Math.min(...poly.map(q=>q[1]))+15;z<Math.max(...poly.map(q=>q[1]))-10;z+=23){
 if(!inPoly(x,z,poly)||outerDist(x,z)<19||!inPoly(x+7,z+7,poly)||!inPoly(x-7,z-7,poly))continue;
 const style=Math.abs(Math.round(x*13+z*7))%4;
 if(region===0&&style>1){let h=3+style*.8;ringsMesh(stat,x,h*.45,z,.6,h,.6,'#7c6550',0,[[-1,.9],[1,.65]],7);ringsMesh(stat,x,h,z,4.7,5.4,4.7,'#527447',0,[[-1,.65],[-.65,1],[.2,.82],[1,.02]],9);obstacles.push({x,z,r:.65,type:'tree'});continue}
 const w=region?13:8,d=region?16:9,h=region?5.5:3.9;
 const previous=foundationHeight;foundationHeight=groundHeight(x,z);
 const variant=Math.floor(cityHash(x,z,76)*4),masonry=variant===1;
 const wall=region?['#a7ada9','#bc9885','#b3ac9c','#91a0a2'][variant]:['#d2c2a2','#c6a186','#9eb6ab','#b4bdc5'][variant];
 const roof=region?'#53626b':['#724c42','#4f5c5b','#725246','#555967'][variant];
 const trim=region?'#677174':'#e0d9c5';
 box(stat,x,h/2,z,w,h,d,wall,0,masonry?11:19);
 box(stat,x,-.54,z,w+.14,1.92,d+.14,'#686d68',0,19);
 box(stat,x,h-.08,z,w+.52,.2,d+.6,trim);
 box(stat,x,h+2.17,z,.22,.19,d+1.06,roof);
 if(!region){
  box(stat,x-1.42,h+1.39,z-1.6,.59,2.52,.68,'#936852',0,11);
  box(stat,x-1.42,h+2.68,z-1.6,.79,.14,.87,'#575753')
 }
 box(stat,x,h/2,z,w,h,d,region?'#a2a19a':'#d7c8ad');
 for(const side of [-1,1]){
  const X=x+side*w/2;
  for(const k of [-1,0,1]){
   const Z=z+k*d*.30,Y=region?4:2.08,W=region?3.42:1.55,H=region?1.02:1.53;
   const lit=cityHash(X,Z,5)<.29;
   box(stat,X+side*.04,Y,Z,.13,H+.19,W+.17,trim);
   pane(X+side*.165,Y,Z,side,0,W,H,lit?'#d3b88f':'#3e5863',lit);
   box(stat,X+side*.18,Y,Z,.06,H,.083,trim);
   box(stat,X+side*.12,Y-H/2-.07,Z,.35,.12,W+.25,trim)
  }
  box(stat,X-side*.18,h/2,z+d/2+.1,.12,h,.13,'#505856');
  const wx=x+side*w*.29,Z=z-d/2;
  box(stat,wx,h*.56,Z-.04,w*.2,h*.33,.12,trim);
  pane(wx,h*.56,Z-.165,0,-1,w*.18,h*.30,'#3f5561',false);
  box(stat,wx,h*.56,Z-.19,.09,h*.30,.07,trim)
 }
 box(stat,x,h*.56,z-d/2-.04,w*.18,h*.31,.1,'#476577',0,4);
 const face=z+d/2,D=region?4.7:1.24,H=region?3.76:2.32;
 box(stat,x,H/2,face+.08,D+.38,H+.23,.22,trim);
 box(stat,x,H/2,face+.22,D,H,.12,region?'#475962':'#50453b');
 box(stat,x,H+.22,face+.56,D+.87,.15,1.22,roof);
 if(region){
  for(let k=1;k<10;k++)box(stat,x,H*k/10,face+.3,D,.055,.05,'#768182');
  box(stat,x,h-.56,face+.05,w,.45,.16,'#805646')
 }else{
  box(stat,x,1.67,face+.3,.83,.76,.045,'#48677a',0,4);
  for(const s of [-1,1])box(stat,x+s*.89,1.29,face+.94,.11,2.31,.11,trim);
  box(stat,x,.08,face+.58,2.22,.19,1.2,'#827d72')
 }
 foundationHeight=previous;
 if(region)box(stat,x,h*.35,z+d/2+.03,w*.32,h*.65,.09,'#536370');else box(stat,x,h*.28,z+d/2+.03,1.15,h*.56,.08,'#746354');
}
for(let z of [62,121]){const x=390;if(!inPoly(x,z,east)||outerDist(x,z)<12)continue;ringsMesh(stat,x,3.8,z,8,7.6,8,'#929d9e',0,[[-1,.95],[.9,1],[1,.92]],16);ringsMesh(stat,x,8,z,8,1.5,8,'#6f787d',0,[[-1,1],[1,.25]],16);obstacles.push({x,z,r:4,type:'silo'})}
for(let z of [-38,-15]){const x=372;if(!inPoly(x,z,east)||outerDist(x,z)<12)continue;box(stat,x,6,z,.6,12,.6,'#977c4e');box(stat,x-4,12,z,9,.5,.5,'#c7a361');box(stat,x-8,9,z,.12,6,.12,'#58636b');obstacles.push({x,z,r:.5,type:'crane'})}
for(let o of obstacles)if(o.type==='tree')terrainRect(o.x+2.35,o.z+1.25,3.7,2.2,'#151a21',4,.48);
// Small, deliberately spaced street landmarks; physical objects get matching obstacles.
// The road and mission layout stays exactly the same as the previous build.
const districtFeatures=[];
function streetSpace(x,z,r){
 if(blocked(x,z,r)||roadKind(x,z)==='road')return false;
 for(let k=0;k<8;k++){const a=k*Math.PI/4;if(roadKind(x+Math.cos(a)*r,z+Math.sin(a)*r)==='road')return false}
 return true
}
function streetStop(x,z,facing){
 if(!streetSpace(x,z,3.05))return false;
 const a=facing*Math.PI/2,stand={x,z,a};
 groundPatch(x,z,2.7,5.75,.12,'#a4a59a',9,5.05);
 // Back panel and narrow end screens leave the pavement-facing edge open.
 local(stat,stand,0,2.64,0,5.25,.18,2.18,'#536560');
 local(stat,stand,0,2.81,0,5.48,.10,2.28,'#a9b5b0');
 local(stat,stand,0,1.48,-.93,4.92,1.63,.085,'#728e91');
 for(let u of [-2.46,0,2.46]){
  local(stat,stand,u,1.32,-.96,.11,2.64,.11,'#4e5e5e');
  const wx=x+Math.cos(a)*u-Math.sin(a)*.96,wz=z-Math.sin(a)*u-Math.cos(a)*.96;
  obstacles.push({x:wx,z:wz,r:.21,type:'stop-post'});
 }
 for(let u of [-2.46,2.46]){
  local(stat,stand,u,1.28,.88,.12,2.56,.12,'#4e5e5e');
  const wx=x+Math.cos(a)*u+Math.sin(a)*.88,wz=z-Math.sin(a)*u+Math.cos(a)*.88;
  obstacles.push({x:wx,z:wz,r:.20,type:'stop-post'});
 }
 local(stat,stand,0,.51,-.55,3.72,.13,.43,'#8b7055');
 local(stat,stand,0,.92,-.72,3.72,.41,.09,'#8b7055');
 for(let u of [-1.40,1.40]){local(stat,stand,u,.26,-.55,.12,.43,.39,'#68716e');obstacles.push({x:x+Math.cos(a)*u-Math.sin(a)*.55,z:z-Math.sin(a)*u-Math.cos(a)*.55,r:.26,type:'stop-bench'})}
 local(stat,stand,0,2.55,1.10,4.94,.37,.09,'#bcc6bb');
 worldSigns.push({x:x+Math.sin(a)*1.17,y:2.55,z:z+Math.cos(a)*1.17,label:'ОСТАНОВКА',nx:Math.sin(a),nz:Math.cos(a),w:4.9,font:.26});
 for(let u of [-1.95,-1.30,-.65,0,.65,1.30,1.95]){
  obstacles.push({x:x-Math.sin(a)*.87,z:z-Math.sin(a)*u,r:.36,type:'stop-back'});
  if(Math.abs(u)<1.9)obstacles.push({x:x-Math.sin(a)*.48,z:z-Math.sin(a)*u,r:.34,type:'stop-seat'});
 }
 districtFeatures.push({type:'stop',x,z,r:3.05});return true
}
function courtyardCourt(x,z){
 // No enclosure: residents and cars can still traverse the courtyard.
 if(!streetSpace(x,z,2)||![-1,1].every(s=>[-1,1].every(t=>streetSpace(x+s*8.7,z+t*4.8,.65))))return false;
 groundPatch(x,z,17.4,9.6,.048,'#737b76',9,5.15);
 const line='#c6c7ad',mark=(xx,zz,w,d)=>groundPatch(xx,zz,w,d,.058,line,9,5.18);
 for(let k of [-1,1]){
  mark(x,z+k*4.5,16.9,.13);mark(x+k*8.32,z,.13,9.05);
  mark(x+k*5.00,z+1.86,5.6,.13);mark(x+k*5.00,z-1.86,5.6,.13);
  mark(x+k*2.35,z,.12,3.7);
  const px=x+k*7.9;
  box(stat,px,1.66,z,.16,3.32,.16,'#56676b');
  box(stat,px-k*.45,3.2,z,.94,.13,.14,'#56676b');
  box(stat,px-k*.88,3.25,z,.13,.96,1.65,'#d3d4c6');
  // The hoop silhouette is a small rim, not a solid hovering cube.
  const cx=px-k*1.14;for(let n=0;n<10;n++){const angle=n*Math.PI/5;box(stat,cx+Math.cos(angle)*.23,2.91,z+Math.sin(angle)*.23,.16,.045,.04,'#ad674d',-angle)}
  obstacles.push({x:px,z,r:.24,type:'court-post'});
 }
 mark(x,z,.13,9.05);
 for(let n=0;n<12;n++){const t=n*Math.PI/6;const xx=x+Math.cos(t)*1.55,zz=z+Math.sin(t)*1.55;surface(rectangularPoly(xx,zz,.78,.13,-t-Math.PI/2).map(([X,Z])=>[X,groundHeight(X,Z)+.058,Z]),line,5.18)}
 districtFeatures.push({type:'court',x,z,r:8.7});return true
}
function utilityBin(x,z,a){
 if(!streetSpace(x,z,.82))return false;
 const stands={x,z,a};
 local(stat,stands,0,.52,0,1.04,.80,.80,'#56675b');
 local(stat,stands,0,.98,0,1.12,.15,.86,'#3f5149');
 local(stat,stands,0,1.09,-.17,.60,.075,.09,'#9b9c84');
 for(let u of [-.36,.36])local(stat,stands,u,.16,-.15,.18,.27,.25,'#363f3d');
 obstacles.push({x,z,r:.58,type:'bin'});districtFeatures.push({type:'bin',x,z,r:.58});return true
}
// Placed beyond sidewalk centres and screened by the same collision queries as the rest of the city.
let stopCount=0;
for(const r of [-120,-40,40,120])for(const z of [-80,0,80]){
 if(stopCount>=6)break;
 const side=cityHash(r,z,44)>.5?1:-1;
 if(streetStop(r+side*17.8,z+5.0,-side))stopCount++;
}
for(const [x,z] of [[-80,0],[80,0],[0,80],[80,-80]])if(districtFeatures.filter(o=>o.type==='court').length<2&&!changedBlocks.has(x+','+z))courtyardCourt(x,z);
for(const b of buildings.filter(b=>b.style)){
 if(districtFeatures.filter(o=>o.type==='bin').length>=12)break;
 const nearest=roads.reduce((a,v)=>Math.abs(b.z-v)<Math.abs(b.z-a)?v:a,roads[0]),court=b.z>=nearest?1:-1;
 utilityBin(b.x+b.w*.37,b.z+court*(b.d*.5+2.25),Math.PI*.125);
}
// The steel towers are landmarks in free roam as well as mission destinations.
const towers=[[-310,15],[319,36]];
for(const [x,z] of towers){
 const origin={x,z,a:0};foundationHeight=groundHeight(x,z);
 obstacles.push({x,z,r:2.1,type:'mast'});
 box(stat,x,.31,z,3.98,.8,3.98,'#555d62');
 for(let i=0;i<8;i++){
  const y=.7+i*3.1,r=1.62-i*.175,r2=r-.175,col=i%2?'#e1ddc6':'#b24132';
  for(let u of [-1,1])for(let v of [-1,1]){
   limb(stat,origin,[u*r,y,v*r],[u*r2,y+3.1,v*r2],.103,col);
   limb(stat,origin,[u*r,y,v*r],[(u===v?-u:u)*r2,y+3.1,(u===v?v:-v)*r2],.062,col);
   if(u===1)limb(stat,origin,[-r,y,v*r],[r,y,v*r],.065,col);
   if(v===1)limb(stat,origin,[u*r,y,-r],[u*r,y,r],.065,col)
  }
  if(i===4||i===6){
   box(stat,x,y,z,2.95,.16,2.95,'#323f46');
   for(const side of [-1,1])box(stat,x+side*1.24,y+1.12,z,.36,2.2,.36,'#eee7ce')
  }
 }
 box(stat,x,27,z,.115,4,.115,'#cb513d');
 box(stat,x,29,z,.37,.48,.37,'#ff5531',0,12);
 foundationHeight=null
}
function drawAircraft(out){
 const e=episode;if(!e?.route)return;
 const t=e.spent,angle=player.a+Math.sin(t*.47)*.76;
 const X=player.x+Math.sin(angle)*19,Z=player.z+Math.cos(angle)*19;
 const y=groundHeight(X,Z)+14+Math.sin(t*1.12);
 if(!e.air)e.air={x:X,y,z:Z,last:t};
 const a=e.air,k=1-Math.exp(-Math.max(0,t-a.last)*2.1);
 a.last=t;a.x+=(X-a.x)*k;a.y+=(y-a.y)*k;a.z+=(Z-a.z)*k;
 const yaw=Math.atan2(player.x-a.x,player.z-a.z),o={x:a.x,z:a.z,a:yaw};
 const prev=surfaceBuild;surfaceBuild=true;
 try{
  const c='#29353c',h=a.y;
  roundedLoft(out,o,[[-6,.09,h+.76,h+1.06],[-2,.29,h-.03,h+.65],[-1.28,.82,h-.76,h+.87],[.75,1.03,h-.87,h+1.04],[1.84,.77,h-.55,h+.68],[2.33,.16,h-.45,h+.09]],c,12,8);
  roundedLoft(out,o,[[.25,1.045,h-.18,h+.94],[1.25,1.012,h-.15,h+.92],[1.94,.76,h-.25,h+.6],[2.36,.16,h-.32,h+.12]],'#435e71',10,4);
  local(out,o,0,h+1.19,0,.24,.64,.24,c);
  local(out,o,0,h+1.27,-5.7,.14,1.61,.71,c);
  local(out,o,0,h+2.11,-5.7,.16,.17,.22,Math.sin(t*10)>0?'#ff3e24':'#6b2823');
  local(out,o,0,h-.68,1.45,.42,.29,.43,'#fff6d3');
  for(const s of [-1,1]){
   local(out,o,s*.94,h-1.19,.1,.086,.093,3.55,c);
   for(const f of [-1,1])limb(out,o,[s*.6,h-.52,f*.88],[s*.94,h-1.19,f*.88],.055,c);
   local(out,o,s*.93,h-.19,-.25,.078,.28,1.1,'#eee3b5')
  }
  for(let j=0;j<2;j++)box(out,a.x,h+1.56,a.z,10.4,.046,.16,'#202929',t*22+j*Math.PI/2)
 }finally{surfaceBuild=prev}
}

bootStage('Материалы района');
engine.city(stat);engine.signs(worldSigns,groundHeight);stat.length=0;engine.plant(crowns);crowns.length=0;
const palette=['#9c5046','#b7b2a1','#4b626f','#64776a','#a5916b','#343c42','#839096'];
function carAt(x,z,a,ai=false){return{driverHP:50,ignition:ai,x,z,a,s:0,hp:100,fuel:100,front:0,rear:0,side:0,doors:{'-1':0,'1':0},missingDoors:{},kx:0,kz:0,yaw:0,recover:0,hasDriver:ai,skid:0,steer:0,spin:0,throttle:0,brake:0,gear:0,rpm:850,shiftTimer:0,driveDir:0,reverseHold:0,door:0,doorSide:1,model:ai?['sedan','compact','wagon','sport'][Math.floor(rnd()*4)]:'sedan',col:palette[Math.floor(rnd()*palette.length)],ai,cool:0,stall:0,route:null,progress:0}}
function blocked(x,z,r){
if(!isLand(x,z))return true;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!isLand(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}
return buildings.some(b=>{let dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);return dx*dx+dz*dz<r*r})||obstacles.some(o=>{const d=r+o.r,dx=x-o.x,dz=z-o.z;return dx*dx+dz*dz<d*d})
}
function axes(a){return [[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]]}
function boxHit(x,z,a,w,l,bx,bz,ba,bw,bl){
  const A=axes(a),B=axes(ba),dx=bx-x,dz=bz-z;
  for(const [u,v] of [...A,...B]){
    const r=w*Math.abs(u*A[0][0]+v*A[0][1])+l*Math.abs(u*A[1][0]+v*A[1][1])+bw*Math.abs(u*B[0][0]+v*B[0][1])+bl*Math.abs(u*B[1][0]+v*B[1][1]);
    if(Math.abs(dx*u+dz*v)>=r-.015)return false;
  }return true
}
function nearCar(x,z,c,r=.56){
 const dx=x-c.x,dz=z-c.z,e=carExt(c),bound=e.w+e.l+.1+r;
 if(Math.abs(dx)>=bound||Math.abs(dz)>=bound)return false;
 const cs=Math.cos(c.a),sn=Math.sin(c.a),u=Math.max(0,Math.abs(dx*cs-dz*sn)-e.w-.05),v=Math.max(0,Math.abs(dx*sn+dz*cs)-e.l-.05);
 return u*u+v*v<r*r
}
function propAt(x,z,a,model,ignore=null){const e=carExt({model});return props.find(o=>o!==ignore&&o.alive&&Math.abs(o.x-x)<e.w+e.l+2.2+o.r&&Math.abs(o.z-z)<e.w+e.l+2.2+o.r&&(o.type==='fence'?boxHit(x,z,a,e.w,e.l,o.x,o.z,0,1.94,.18):nearCar(o.x,o.z,{x,z,a,model},o.r)))}
function carHit(x,z,a,self,includeProps=true){
 const e=carExt(self),w=e.w,l=e.l,cs=Math.cos(a),sn=Math.sin(a);
 if(!isLand(x,z))return {type:'wall',x,z};
 // Test the actual footprint and edge midpoints rather than a larger world-aligned box.
 for(const u of [-1,0,1])for(const v of [-1,0,1])if((u||v)&&!isLand(x+u*(w+.05)*cs+v*(l+.05)*sn,z-u*(w+.05)*sn+v*(l+.05)*cs))return {type:'wall',x,z};
 for(let b of buildings)if(Math.abs(x-b.x)<b.w/2+3.1&&Math.abs(z-b.z)<b.d/2+3.1&&boxHit(x,z,a,w,l,b.x,b.z,0,b.w/2,b.d/2))return {type:'wall',target:b,x:b.x,z:b.z};
 for(let c of cars)if(c!==self&&Math.abs(x-c.x)<7&&Math.abs(z-c.z)<7&&boxHit(x,z,a,w,l,c.x,c.z,c.a,carExt(c).w,carExt(c).l))return {type:'car',target:c,x:c.x,z:c.z};
 for(let o of obstacles)if(Math.hypot(x-o.x,z-o.z)<o.r+3.1&&nearCar(o.x,o.z,{x,z,a,model:self?.model},o.r))return {type:'wall',target:o,x:o.x,z:o.z};
 const o=includeProps&&propAt(x,z,a,self?.model);if(o)return {type:'prop',target:o,x:o.x,z:o.z};
 return null
}
function otherCar(x,z,self,r=.56){return cars.find(c=>c!==self&&nearCar(x,z,c,r))}
function solid(x,z,self,r=2.7){return blocked(x,z,r)||otherCar(x,z,self,r)||props.some(o=>o.alive&&propDistance(o,x,z)<r)}

function route(x1,z1,x2,z2,reverse=false){
let pts=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]];if(reverse)pts.reverse();
let len=pts.reduce((s,p,i)=>s+Math.hypot(p[0]-pts[(i+1)%4][0],p[1]-pts[(i+1)%4][1]),0);return{pts,len}
}
function polyRoute(pts){return {pts,len:pts.reduce((s,p,i)=>s+Math.hypot(p[0]-pts[(i+1)%pts.length][0],p[1]-pts[(i+1)%pts.length][1]),0)}}
// Coordinates use +z forward, screen-right is -x. Offset each directed road to
// its own right-hand carriageway, never infer direction from a rectangle size.
function laneRoute(center,lane,reverse=false,narrow=false){
 const pts=reverse?[...center].reverse():[...center],depth=narrow?(lane?6:2):(lane?8:3),gap=narrow?4:5;
 const path=pts.map((p,i)=>{
  const a=pts[(i-1+pts.length)%pts.length],b=pts[(i+1)%pts.length];
  const d1=Math.hypot(p[0]-a[0],p[1]-a[1])||1,d2=Math.hypot(b[0]-p[0],b[1]-p[1])||1;
  const n1=[-(p[1]-a[1])/d1,(p[0]-a[0])/d1],n2=[-(b[1]-p[1])/d2,(b[0]-p[0])/d2],den=Math.max(.35,1+n1[0]*n2[0]+n1[1]*n2[1]);
  return[p[0]+(n1[0]+n2[0])*depth/den,p[1]+(n1[1]+n2[1])*depth/den]
 });
 return {...polyRoute(path),center:pts,lane,depth,narrow,laneShift:lane?gap:-gap};
}
const streetLoops=[route(-120,-120,120,120).pts,route(-40,-40,40,40).pts,route(-120,-40,40,120).pts,route(-40,-120,120,40).pts];
const curvedLoops=cityCurves.map((p,i)=>{const a=p[0],b=p.at(-1),corner=[a[0],b[1]];return p.concat([corner])});
const routes=streetLoops.flatMap(pts=>[laneRoute(pts,0),laneRoute(pts,0,true),laneRoute(pts,1),laneRoute(pts,1,true)]).concat(outerLoops.flatMap(pts=>[laneRoute(pts,0,false,true),laneRoute(pts,0,true,true),laneRoute(pts,1,false,true),laneRoute(pts,1,true,true)])).concat(curvedLoops.flatMap(pts=>[false,true].flatMap(reverse=>[0,1].map(lane=>({...laneRoute(pts,lane,reverse),curved:true})))));
function lanePoint(r,s,off=0){const q=getRoute(r,s);return {...q,x:q.x+off*Math.cos(q.a),z:q.z-off*Math.sin(q.a)}}
// Require a usable gap behind the car, both when leaving a lane and when returning.
function rearGap(c,off){
 const q=lanePoint(c.route,c.progress,off),sn=Math.sin(q.a),cs=Math.cos(q.a);
 for(const other of cars){
  if(other===c)continue;
  const dx=other.x-q.x,dz=other.z-q.z,back=-dx*sn-dz*cs;
  if(back<0||back>42||Math.abs(dx*cs-dz*sn)>2.24)continue;
  const approach=Math.max(0,other.s*Math.cos(other.a-q.a)-Math.max(0,c.s));
  if(back<carExt(c).l+carExt(other).l+1.6+1.35*approach)return false
 }
 return true
}
function requestLane(c){
 const off=c.route.laneShift;
 if(c.laneOffset||!off||!canChangeLane(c,c.progress,off))return false;
 c.arcDist=0;c.arcStart=null;c.laneGoal=off;c.laneOffset=Math.sign(off)*.001;
 c.passDistance=0;c.laneReturning=false;c.wait=0;c.indicate=.36;c.readyToPass=false;c.backing=0;
 return true
}
function makeRoom(c,dt){
 if(c.readyToPass||!c.laneOffset||c.laneReturning||c.indicate>0||c.passDistance>4)return false;
 const sn=Math.sin(c.a),cs=Math.cos(c.a);
 const tight=cars.some(o=>{
  if(o===c)return false;
  const dx=o.x-c.x,dz=o.z-c.z,along=dx*sn+dz*cs;
  return along>0&&along<carExt(c).l+carExt(o).l+5.88&&Math.abs(dx*cs-dz*sn)<2.16
 });
 
 if(!tight||c.backing>=5.6){if(c.backing)c.s=0;c.backing=0;c.readyToPass=true;return false}
 c.brake=1;
 if(c.s>.01){
  c.s=Math.max(0,c.s-dt*7);const delta=c.s*dt;
  if(!rollStraight(c,delta,dt))c.s=0;
  return true
 }
 const step=Math.min(1.45,-c.s+dt*2.7)*dt;
 if(!rearGap(c,0)||!rollStraight(c,-step,dt)){c.s=0;return true}
 c.s=-step/dt;c.backing=(c.backing||0)+step;return true
}
function passSpeed(c,dt){
 const current=lanePoint(c.route,c.progress,c.laneOffset),turnSoon=Math.abs(turn(current.a,getRoute(c.route,c.progress+10).a))>.25;
 if(c.indicate>0&&!rearGap(c,c.laneGoal)){c.indicate=.25;return 0}
 c.indicate=Math.max(0,(c.indicate||0)-dt);
 if((c.passDistance>14||turnSoon)&&!c.laneReturning&&c.laneOffset===c.laneGoal){
  let ok=rearGap(c,0);
  for(const d of [0,3,6,9,12]){
   if(!ok)break;
   const q=getRoute(c.route,c.progress+d);
   if(carHit(q.x,q.z,q.a,c)||occupiedByWalker(c,q,.8))ok=false
  }
  if(ok){c.arcDist=0;c.arcStart=c.laneOffset;c.laneGoal=0;c.laneReturning=true;c.indicate=.33}
  else if(turnSoon)return 0
 }
 const next=lanePoint(c.route,c.progress+Math.max(4,c.s*1.1),c.laneGoal);
 if(cars.some(o=>o!==c&&nearCar(next.x,next.z,o,1.3))||occupiedByWalker(c,next,.74))return 0;
 return Math.min(aiSpeed(c),5.2)
}
function occupiedByWalker(c,q,r){
 const footprint={...q,model:c.model};
 return (!driving&&nearCar(player.x,player.z,footprint,r))||peds.some(o=>!o.down&&nearCar(o.x,o.z,footprint,r))
}
// The route supplies a steering target only. Integrate the car's own position,
// including while backing out. No travel means no change of heading.
function advanceTraffic(c,travel,desired,dt){
 const wheelbase=3.14*profile(c).l;
 const steer=clamp(desired,-.72,.72);
 const wheel=(c.steer||0)+clamp(steer-(c.steer||0),-dt*3.7,dt*3.7);
 const delta=travel*Math.tan(wheel)/wheelbase;
 const mid=c.a+delta*.5;
 return {x:c.x+travel*Math.sin(mid),z:c.z+travel*Math.cos(mid),nextA:c.a+delta,steer:wheel}
}
function trafficStep(c,travel,dt){
 const offset=c.laneOffset||0,goal=c.laneGoal||0,base=getRoute(c.route,c.progress);
 const from=c.arcStart??offset,length=c.laneReturning?11:8.6;
 const changing=offset&&c.indicate<=0&&goal!==offset;
 const origin=c.arcDist||0;
 function lateral(distance){
  if(!changing)return offset;
  if(origin+distance>=length)return goal;
  return from+(goal-from)*.5*(1-Math.cos(Math.PI*(origin+distance)/length))
 }
 const wheelbase=3.14*profile(c).l;
 const preview=changing?2.45:clamp(3.9+Math.abs(c.s)*.16,4,5.6);
 const q=lanePoint(c.route,c.progress+preview,lateral(preview));
 const dx=q.x-c.x,dz=q.z-c.z,across=dx*Math.cos(c.a)-dz*Math.sin(c.a);
 const steering=Math.atan2(2*wheelbase*across,Math.max(1,dx*dx+dz*dz));
 const motion=advanceTraffic(c,travel,steering,dt);
 const along=(motion.x-base.x)*Math.sin(base.a)+(motion.z-base.z)*Math.cos(base.a);
 // At a bend the centre cuts inside the polyline. Advance the guide past the vertex.
 const bend=Math.abs(turn(base.a,q.a))>.25;
 const step=clamp(along,bend?travel*.98:0,travel*1.35);
 return {...motion,step,off:lateral(step),dist:origin+(changing?step:0),from}
}
function rollStraight(c,delta,dt){
 const motion=advanceTraffic(c,delta,0,dt);
 const {x,z,nextA:a}=motion;
 const gap=delta<0?-.64:0;
 const spot={x:x+Math.sin(a)*gap,z:z+Math.cos(a)*gap,a};
 if(carHit(x,z,a,c)||carHit(spot.x,spot.z,a,c)||occupiedByWalker(c,spot,.62))return false;
 c.x=x;c.z=z;c.a=a;c.steer=motion.steer;c.progress=(c.progress+delta+c.route.len)%c.route.len;
 return true
}
function canChangeLane(c,progress,off){
 if(!rearGap(c,off))return false;
 if(!c.route.laneShift||Math.abs(off-c.route.laneShift)>.01)return false;
 const a=getRoute(c.route,progress).a;
 for(let d of [0,2,4,7,10,14,18,22]){const q=lanePoint(c.route,progress+d,off);if(Math.abs(turn(a,q.a))>.20)return false;if(!isRoad(q.x,q.z)||carHit(q.x,q.z,q.a,c)||(!driving&&nearCar(player.x,player.z,{x:q.x,z:q.z,a:q.a,model:c.model},.9))||peds.some(o=>!o.down&&nearCar(o.x,o.z,{x:q.x,z:q.z,a:q.a,model:c.model},.8)))return false}
 return true
}
function getRoute(r,s){
s=(s%r.len+r.len)%r.len;
if(!r.segments||r.segmentSource!==r.pts||r.segments.length!==r.pts.length){
 let end=0;r.segmentSource=r.pts;r.segments=r.pts.map((p,i)=>{
  const q=r.pts[(i+1)%r.pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),start=end;end+=l;
  return {x:p[0],z:p[1],dx,dz,l,start,end,a:Math.atan2(dx,dz)}
 })
}
let lo=0,hi=r.segments.length-1;
while(lo<hi){const mid=(lo+hi)>>1;if(s<=r.segments[mid].end)hi=mid;else lo=mid+1}
const q=r.segments[lo];if(q&&q.l>0&&s<=q.end+1e-8){const t=(s-q.start)/q.l;return{x:q.x+q.dx*t,z:q.z+q.dz*t,a:q.a}}
return{x:r.pts[0][0],z:r.pts[0][1],a:0}
}
function signalColor(ix,iz,axis,t=elapsed){
 const phase=((t+((ix+120)/80*2.7)+((iz+120)/80*3.1))%24+24)%24;
 if(axis==='z')return phase<9?'green':phase<11?'yellow':'red';
 return phase>=12&&phase<21?'green':phase>=21&&phase<23?'yellow':'red'
}
function signalApproach(c){
 if(Math.abs(c.x)>150||Math.abs(c.z)>150)return null;
 const sn=Math.sin(c.a),cs=Math.cos(c.a),axis=Math.abs(cs)>Math.abs(sn)?'z':'x',cross=axis==='z'?c.x:c.z,along=axis==='z'?c.z:c.x,direction=axis==='z'?Math.sign(cs):Math.sign(sn);
 let street=roads.reduce((a,b)=>Math.abs(b-cross)<Math.abs(a-cross)?b:a,roads[0]);
 if(Math.abs(street-cross)>11)return null;
 const matches=roads.map(r=>({r,d:(r-along)*direction})).filter(q=>q.d>12.32&&q.d<21).sort((a,b)=>a.d-b.d);
 if(!matches.length)return null;
 const q=matches[0],ix=axis==='z'?street:q.r,iz=axis==='z'?q.r:street;
 return {distance:q.d,color:signalColor(ix,iz,axis)}
}
function aiSpeed(c){const a=signalApproach(c);if(!a||a.color==='green')return 8.5;return clamp((a.distance-12.55)*1.8,0,8.5)}
function spawnTraffic(r,self=null,far=false){
for(let i=0;i<90;i++){
let s=rnd()*r.len,p=getRoute(r,s);
let c=self||carAt(p.x,p.z,p.a,true);
if(carHit(p.x,p.z,p.a,c)||far&&Math.hypot(p.x-player.x,p.z-player.z)<65)continue;
Object.assign(c,p,{route:r,progress:s,ai:true,hasDriver:true,hp:100,front:0,rear:0,side:0,doors:{'-1':0,'1':0},missingDoors:{},kx:0,kz:0,yaw:0,recover:0,stall:0,s:0,cool:0,patient:Math.floor(rnd()*3)===0,hornAt:0});
if(!self)cars.push(c);
return true
}return false
}
function smooth01(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function personAt(c,side,along=0,width=0){if(width>=1.5&&width<=1.56)width=carExt(c).w+.12;else if(width===.52)width*=profile(c).w;return {x:c.x+Math.cos(c.a)*side*width+Math.sin(c.a)*along,z:c.z-Math.sin(c.a)*side*width+Math.cos(c.a)*along}}
function lerpPerson(o,a,b,t){o.x=a.x+(b.x-a.x)*t;o.z=a.z+(b.z-a.z)*t}
function makeEvicted(c,spot){
 // The driver shares the actual opening door; the player waits to one side while the driver clears it.
 const seat=driverSeat(c),door=personAt(c,spot.side,.28,1.56),ext=carExt(c);
 let end=personAt(c,spot.side,-1.7,ext.w+1.25);
 if(solid(end.x,end.z,c,.38))end=personAt(c,spot.side,2.1,ext.w+1.25);
 if(solid(end.x,end.z,c,.38))end={x:spot.x,z:spot.z};
 const e={entrySide:spot.side,...seat,a:c.a,seat,door,exitX:end.x,exitZ:end.z,...driverLook(c),fallen:!!c.driverOut,active:false,walk:0,v:1.8,eviction:true,evicted:false,evictAge:0,runA:c.a+spot.side*Math.PI/2,pose:'seated',poseBlend:1};
 inheritDriver(c,e);peds.push(e);return e
}
function sidewalkPath(x,z,extend=0){
 const off=27.2;let nx=x,nz=z;
 if(extend===1)nx=x<80?x+80:x-80;
 if(extend===2)nz=z<80?z+80:z-80;
 return route(Math.min(x,nx)-off,Math.min(z,nz)-off,Math.max(x,nx)+off,Math.max(z,nz)+off)
}
function outerSidewalks(){let all=[];for(let pts of outerLoops){for(let i=0;i<pts.length;i+=4){let a=pts[i],b=pts[(i+4)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],ll=Math.hypot(dx,dz)||1;for(let sign of [-1,1]){let u=[a[0]+dz/ll*9.3*sign,a[1]-dx/ll*9.3*sign],v=[b[0]+dz/ll*9.3*sign,b[1]-dx/ll*9.3*sign];let valid=true;for(let j=0;j<=1;j+=.1){let x=u[0]+(v[0]-u[0])*j,z=u[1]+(v[1]-u[1])*j;if(blocked(x,z,.35)||isRoad(x,z)){valid=false;break}}if(valid){all.push(polyRoute([u,v]));break}}}}return all}
let outerWalkPaths=null,pedNavPaths=null;
function crossingInfo(x,z){
 if(typeof crosswalkInfo==='function'){const info=crosswalkInfo(x,z);if(!info)return null;return {...info,walkAxis:info.axis==='z'?'x':info.axis==='x'?'z':null}}
 if(Math.abs(x)>150||Math.abs(z)>150)return null;
 let ix=roads.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b),iz=roads.reduce((a,b)=>Math.abs(a-z)<Math.abs(b-z)?a:b);
 const dx=x-ix,dz=z-iz;
 // The painted stripes run across one road, just beyond the intersection.
 if(Math.abs(dx)<11.2&&Math.abs(Math.abs(dz)-12.0)<1.9)return {ix,iz,axis:'z',walkAxis:'x',a:0,x:ix,z:iz+Math.sign(dz)*12};
 if(Math.abs(dz)<11.2&&Math.abs(Math.abs(dx)-12.0)<1.9)return {ix,iz,axis:'x',walkAxis:'z',a:Math.PI/2,x:ix+Math.sign(dx)*12,z:iz};
 return null
}
function pedStaticSafe(x,z,r=.32){return !blocked(x,z,r)&&(!isRoad(x,z)||!!crossingInfo(x,z))}
function buildPedNav(){
 const paths=[];
 // Split the actual sidewalk centerlines where they meet buildings, curved roads or other unsafe ground.
 // Each surviving path retraces itself if it ends; no artificial diagonal straight-line connection.
 const add=(pts,loop=false)=>{
  if(pts.length<2)return;
  let points=[],total=loop?pts.length:pts.length-1;
  for(let i=0;i<total;i++){let a=pts[i],b=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.35));for(let j=0;j<n;j++){let t=j/n;points.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  if(!loop)points.push(pts.at(-1));
  let run=[];
  function flush(){
   while(run.length&&isRoad(...run[0]))run.shift();
   while(run.length&&isRoad(...run.at(-1)))run.pop();
   if(run.length>3){
    // Simplify samples into straight runs without changing their shape.
    const short=[run[0]];
    for(let i=1;i<run.length-1;i++){let a=short.at(-1),b=run[i],c=run[i+1];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];if(Math.abs(ux*vz-uz*vx)>.03||ux*vx+uz*vz<0)short.push(b)}
    short.push(run.at(-1));let path=polyRoute(short.concat(short.slice(1,-1).reverse()));
    if(path.len>8)paths.push(path)
   }run=[]
  }
  for(const v of points){if(pedStaticSafe(v[0],v[1])&&!props.some(o=>o.alive&&Math.hypot(o.x-v[0],o.z-v[1])<o.r+.34))run.push(v);else flush()}flush()
 };
 for(let x of blocks)for(let z of blocks){
  add(sidewalkPath(x,z).pts,true);
  // Crossings follow the marked curb-to-curb strip, not arbitrary asphalt.
  if(x<80){let z0=z-27.8,rx=x+40;add([[rx-15,z0],[rx+15,z0]])}
  if(z<80){let x0=x-27.8,rz=z+40;add([[x0,rz-15],[x0,rz+15]])}
 }
 // Curved avenues have their own offset walkway centerlines, derived from the same world road centerline.
 if(typeof navCrossings!=='undefined')for(const z of navCrossings)if(z.axis===null){let a=z.a,dx=Math.cos(a),dz=-Math.sin(a),w=z.width/2+.9;add([[z.x-dx*w,z.z-dz*w],[z.x+dx*w,z.z+dz*w]])}
 for(const pts of cityCurves)for(let side of [-1,1]){
  const shifted=pts.map((v,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;return[v[0]+dz/d*12.3*side,v[1]-dx/d*12.3*side]});
  add(shifted)
 }
 outerWalkPaths??=outerSidewalks();for(const path of outerWalkPaths)add(path.pts);
 // Cache route samples for fast reselection after avoidance or a collision; only sidewalk nodes may be targets.
 for(const path of paths){path.samples=[];for(let t=0;t<path.len;t+=2){const q=getRoute(path,t);if(!isRoad(q.x,q.z))path.samples.push({...q,s:t})}}
 return paths.filter(path=>path.samples.length)
}
function attachSidewalk(e,avoid=null){
 pedNavPaths??=buildPedNav();let best=null;
 for(const path of pedNavPaths){if(path===avoid)continue;for(const q of path.samples){const d=(q.x-e.x)**2+(q.z-e.z)**2;if(!best||d<best.d){best={path,q,d}}}}
 if(best){e.path=best.path;e.progress=best.q.s;e.evicted=false;e.stuck=0;e.navGoal={x:best.q.x,z:best.q.z};e.crossing=null;return true}return false
}
let crowdSeeds=[],nextCrowd=0;
function cameraContains(V,P,x,z,pad=0){
 const y=groundHeight(x,z)+.92,d=-(V[2]*x+V[6]*y+V[10]*z+V[14]);
 return d+pad>.17&&Math.abs(V[0]*x+V[4]*y+V[8]*z+V[12])<=d/P[0]+pad&&
 Math.abs(V[1]*x+V[5]*y+V[9]*z+V[13])<=d/P[5]+pad
}
function streamCrowd(eye,V,P,config){
 if(elapsed<nextCrowd||shot||panel||mapOpen||inMarket())return;
 nextCrowd=elapsed+.2;
 const limit=config.mode==='eco'?8:config.mode==='balanced'?14:18;
 let count=0;
 for(const seed of crowdSeeds){
  const o=seed.actor;if(!o)continue;
  const i=peds.indexOf(o);
  if(i<0){seed.actor=null;seed.wait=elapsed+12;continue}
  const dist=Math.hypot(o.x-player.x,o.z-player.z);
  if(dist<14||dist<config.pedRange+8&&cameraContains(V,P,o.x,o.z,2))seed.last=elapsed;
  if(elapsed-seed.last>2&&o.hp===100&&!o.down&&!o.rag&&!o.witness&&!o.fear&&!o.counter&&!o.pose&&!o.crossing&&!o.inspect&&!o.talk&&!calls.has(o)&&!isRoad(o.x,o.z)){
   peds.splice(i,1);seed.actor=null;seed.sleep=o;continue
  }
  count++
 }
 let added=0;
 for(const seed of crowdSeeds){
  if(count>=limit||added>=4)break;
  if(seed.actor||seed.wait>elapsed)continue;
  const samples=seed.path.samples,n=samples.length;
  for(let j=0;j<(seed.sleep?1:Math.min(16,n));j++){
   const v=seed.sleep||(j?samples[(seed.start+Math.floor(j*n/16))%n]:seed);
   const {x,z}=v,d=(x-player.x)**2+(z-player.z)**2;
   if(d<100||d>config.pedRange**2||!cameraContains(V,P,x,z)||isRoad(x,z)||!pedStaticSafe(x,z)||
    peds.some(p=>(p.x-x)**2+(p.z-z)**2<25)||otherCar(x,z,null,.8)||!lineFree(eye[0],eye[2],x,z))continue;
   const o=seed.sleep||{...seed,...v,progress:v.s,hp:100,state:'healthy',active:true,stuck:0,crossing:null};
   seed.sleep=null;seed.actor=o;seed.last=elapsed;peds.push(o);count++;added++;break
  }
 }
}
function spawnPeds(){
 crowdSeeds=[];nextCrowd=.01; peds=[];pedNavPaths??=buildPedNav();
 // Spread civilians around the blocks and all island sidewalks without spawning on the road or inside scenery.
 const paths=pedNavPaths;
 const central=paths.filter(path=>Math.abs(path.samples[0].x)<151&&Math.abs(path.samples[0].z)<151),outside=paths.filter(path=>Math.abs(path.samples[0].x)>175);
 function place(path,i){
  const n=path.samples.length;
  for(let j=0;j<n;j++){const v=path.samples[(Math.floor((i*.371%1)*n)+j)%n];if(!pedStaticSafe(v.x,v.z)||isRoad(v.x,v.z)||crowdSeeds.some(o=>Math.hypot(o.x-v.x,o.z-v.z)<.75))continue;
   crowdSeeds.push({start:path.samples.indexOf(v),...v,path,progress:v.s,v:1.35+rnd()*.6,walk:rnd()*6,look:(i+Math.floor(i/6)*3)%6,col:clothes[i%clothes.length],skin:skins[i%skins.length]});return
  }
 }
 for(let i=0;i<36&&central.length;i++)place(central[(i*7)%central.length],i);
 for(let i=0;i<Math.min(16,outside.length);i++)place(outside[i],i+36)
}
function isRoad(x,z){return roadKind(x,z)==='road'}
function crossingPermit(p,q){
 if(!isRoad(q.x,q.z))return true;
 const info=crossingInfo(q.x,q.z),prior=crossingInfo(p.x,p.z);
 if(!info)return false;
 const dx=q.x-p.x,dz=q.z-p.z;
 if(Math.abs(dx*Math.cos(info.a)-dz*Math.sin(info.a))<.67*Math.hypot(dx,dz))return false;
 // Once committed, finish the crossing even if the light changes.
 if(isRoad(p.x,p.z)&&prior&&Math.hypot(prior.x-info.x,prior.z-info.z)<1&&prior.axis===info.axis)return true;
 return info.axis===null?!cars.some(c=>Math.hypot(c.x-info.x,c.z-info.z)<(Math.abs(c.s||0)>5?13:7)):signalColor(info.ix,info.iz,info.axis)==='red';
}
function pedDynamicFree(p,x,z,r=.34){
 return !blocked(x,z,r)&&!props.some(o=>o.alive&&propDistance(o,x,z)<r*.7)&&!cars.some(c=>Math.abs(c.x-x)<5&&Math.abs(c.z-z)<5&&nearCar(x,z,c,r+.12))&&!peds.some(o=>o!==p&&!o.down&&!o.eviction&&Math.hypot(o.x-x,o.z-z)<r+.13)
}
function walkPed(p,target,dt,speed,escape=false){
 const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
 if(d<.025)return true;
 if(p.limp)speed*=.68;
 if(!p.active){p.velX=0;p.velZ=0}
 const intended=Math.atan2(dx,dz),motion=inertia(p,intended,speed,dt);
 const heading=motion.heading,step=Math.min(d,motion.speed*dt),street=isRoad(p.x,p.z);
 for(let turnBy of [0,.38,-.38,.8,-.8,1.28,-1.28]){
  const a=heading+turnBy,x=p.x+Math.sin(a)*step,z=p.z+Math.cos(a)*step;
  if(!pedDynamicFree(p,x,z))continue;
  if(isRoad(x,z)){
   if(!escape&&!crossingPermit(p,{x,z}))continue;
   if(escape&&!street)continue;
   // Never step sideways out of the zebra stripe while crossing.
   if(!escape&&Math.abs(turnBy)>.39)continue;
   if(!street&&cars.some(c=>Math.hypot(c.x-x,c.z-z)<(c.s>9?9:5)))continue;
  }
  p.x=x;p.z=z;p.a+=turn(p.a,a)*Math.min(1,dt*11);p.walk+=step*(speed>2.6?3.4:4.7);p.active=true;return true
 }
 p.active=false;return false
}
function safeCruise(c){
 const sn=Math.sin(c.a),cs=Math.cos(c.a),v=Math.max(0,c.s),grip=1-.28*wetness;
 const ahead=getRoute(c.route,c.progress+6+v*.75);
 const turnRate=Math.abs(turn(c.a,ahead.a));
 let limit=Math.min(aiSpeed(c),Math.max(3.2,9.3-5.8*turnRate)*grip);
 const arc=3+v*.93+v*v/(12*grip);
 for(const other of cars){
  if(other===c)continue;
  const x=other.x-c.x,z=other.z-c.z,forward=x*sn+z*cs;
  if(forward<.1||forward>arc+6)continue;
  const lateral=x*cs-z*sn,diff=other.a-c.a;
  const along=other.s*Math.cos(diff),across=other.s*Math.sin(diff);
  if(Math.abs(lateral)<2.05&&Math.cos(diff)>.65){
   const gap=forward-carExt(c).l-carExt(other).l;
   limit=Math.min(limit,Math.max(0,along+(gap-1.6-.82*v)*.74))
  }else if(Math.abs(across)>.9){
   const eta=-lateral/across;
   if(eta>0&&eta<2.1&&Math.abs(forward+eta*(along-v))<4.2&&(!other.ai||cars.indexOf(other)<cars.indexOf(c)))limit=Math.min(limit,Math.max(0,(forward-5)*.51))
  }
 }
 for(const o of peds){
  const dx=o.x-c.x,dz=o.z-c.z,a=dx*sn+dz*cs;
  if(a<0||a>arc+5)continue;
  const side=dx*cs-dz*sn,eta=Math.min(1.35,a/Math.max(1,v));
  const cross=o.active&&!o.down?Math.sin(o.a-c.a)*(o.v||1.7)*eta:0;
  if(Math.min(Math.abs(side),Math.abs(side+cross))<1.6)limit=Math.min(limit,Math.max(0,(a-4.1)*.84))
 }
 return limit
}
function approachingCar(p){
 for(const c of cars){const speed=Math.abs(c.s||0);if(speed<3.8)continue;const dx=p.x-c.x,dz=p.z-c.z,dd=dx*dx+dz*dz;if(dd>Math.min(625,Math.max(90,speed*speed*1.52)))continue;let dir=c.a+(c.s<0?Math.PI:0),ahead=dx*Math.sin(dir)+dz*Math.cos(dir),side=dx*Math.cos(dir)-dz*Math.sin(dir);if(ahead>0&&ahead<Math.max(4,speed*1.05)&&Math.abs(side)<2.4)return c}
 return null
}
function updatePedestrian(p,dt){
 p.hitFlash=Math.max(0,(p.hitFlash||0)-dt);
 if(p.leaveVan){
  const e=p.leaveVan,t=Math.min(1,(e.age+=dt)/1.12);lerpPerson(p,e.from,e.to,smooth01(t));p.pose='seatExit';p.poseBlend=1-t;
  if(t>=1){p.leaveVan=null;p.car=null;p.pose=null;if(p.hp<=32){knockDown(p,e.c,0);callAid(p)}else attachSidewalk(p)}return
 }
 if(p.loaded||p.onCot||p.hospital||p.extracted||p.eviction)return;
 if(p.bail&&p.down){p.bail.c.bail=false;p.bail.c.door=0;p.bail=null;p.pose=null}
 if(incapacitated(p,dt))return;
 if(p.stable&&p.hp<100){p.hp=Math.min(100,p.hp+dt*2);p.state=condition(p.hp);p.limp=p.hp<65}
 if(p.responder&&!p.down){if(p.recoverPose>0){p.recoverPose=Math.max(0,p.recoverPose-dt);if(!p.recoverPose)p.pose=null}return}
 if(bystander(p,dt)||dispute(p,dt))return;
 if(fightBack(p,dt))return;
 if(p.eviction)return;
 if(p.bail){stepExit(p,dt);return}
 if(checkWreck(p,dt))return;
 if(hearHorn(p,dt))return;
 if(p.cower>0&&!p.down&&!approachingCar(p)){
  p.cower=Math.max(0,p.cower-dt);p.active=false;p.pose=p.cower?'cower':null;
  p.a+=turn(p.a,Math.atan2(player.x-p.x,player.z-p.z))*Math.min(1,dt*7);return
 }
 if(p.pose==='cower'){p.pose=null;p.cower=0}
 if(p.down>0){
  if(p.rag&&(!p.fallen||p.downAge<4))stepRag(p,dt);
  p.downAge=(p.downAge||0)+dt;p.pose='down';const nx=p.x+(p.vx||0)*dt,nz=p.z+(p.vz||0)*dt;
  if(!blocked(nx,nz,.3)){p.x=nx;p.z=nz}p.vx=(p.vx||0)*Math.pow(.08,dt);p.vz=(p.vz||0)*Math.pow(.08,dt);
  p.down=Math.max(0,p.down-dt);if(!p.down&&cars.some(c=>nearCar(p.x,p.z,c,.9)))p.down=.2;
  if(!p.down){p.rag=null;p.pose='recover';p.recoverPose=.48;p.downAge=0;attachSidewalk(p)}return
 }
 if(p.recoverPose>0){p.recoverPose=Math.max(0,p.recoverPose-dt);if(p.recoverPose===0)p.pose=null;return}
 const urgent=approachingCar(p);
 if(urgent&&isRoad(p.x,p.z)){
  const sn=Math.sin(urgent.a),cs=Math.cos(urgent.a);
  const side=(p.x-urgent.x)*cs-(p.z-urgent.z)*sn>=0?1:-1;
  for(const sign of [side,-side]){
   const point={x:p.x+cs*sign*3.4,z:p.z-sn*sign*3.4};
   if(!blocked(point.x,point.z,.4)&&walkPed(p,point,dt,4.35,true)){
    p.fear=1.35;p.fearX=urgent.x;p.fearZ=urgent.z;p.navGoal=null;return
   }
  }
 }
 if(urgent&&isRoad(p.x,p.z)&&!(p.fear>0)){p.fear=1.5;p.fearX=urgent.x;p.fearZ=urgent.z;p.navGoal=null}
 if((p.fear||0)>0||p.evicted){
  p.fear=Math.max(0,(p.fear||0)-dt);p.evictAge=(p.evictAge||0)+dt;
  if(p.evicted){p.pose=p.evictAge<.52?'stumble':null;p.fear=Math.max(p.fear,Math.max(0,1.15-p.evictAge))}
  const dir=p.evicted?p.runA:Math.atan2(p.x-p.fearX,p.z-p.fearZ),target={x:p.x+Math.sin(dir)*6,z:p.z+Math.cos(dir)*6};
  // If displaced onto the road, head to an actual sidewalk node rather than running along the lane.
  if(isRoad(p.x,p.z)){if(!p.navGoal)attachSidewalk(p);if(p.navGoal)Object.assign(target,p.navGoal)}
  walkPed(p,target,dt,p.evicted?2.8:3.65,true);
  if(!p.fear&&(!p.evicted||p.evictAge>1.3)){p.pose=null;p.evicted=false;attachSidewalk(p)}return
 }
 if(p.role&&!p.fear){p.active=false;return}
 if(p.talk>0){p.talk=Math.max(0,p.talk-dt);p.active=false;return}
 if(!p.path){attachSidewalk(p);return}
 // Window shopping runs only for nearby, unoccupied walkers at spaced intervals.
 if(!urgent&&!p.navGoal&&!p.crossing&&elapsed>=(p.browseAt||0)){
  p.browseAt=elapsed+1.6;
  if((p.x-player.x)**2+(p.z-player.z)**2<32**2&&!isRoad(p.x,p.z)){
   const shop=nearbyCounter(p,false,5.5);
   if(shop&&cityHash(p.x,p.z,Math.floor(elapsed))<.42){
    p.a=Math.atan2(shop.x-p.x,shop.z-p.z);p.talk=1.6+(p.look||0)*.32;p.active=false;p.browseAt=elapsed+22;return
   }
  }
 }
 // Recover off-path actors after a dodge, but never let a normal route attach by walking across unmarked lanes.
 if(p.navGoal){const d=Math.hypot(p.x-p.navGoal.x,p.z-p.navGoal.z);if(d<.15){p.navGoal=null;p.stuck=0}
 else{const ok=walkPed(p,p.navGoal,dt,p.v,isRoad(p.x,p.z)&&!crossingInfo(p.x,p.z));p.stuck=ok?Math.max(0,(p.stuck||0)-dt):(p.stuck||0)+dt;if(p.stuck>2.6)attachSidewalk(p,p.path);return}}
 const q=getRoute(p.path,p.progress+p.v*dt),dist=Math.hypot(p.x-q.x,p.z-q.z);
 const catchingUp=dist>p.v*dt*1.7;
 const ok=walkPed(p,q,dt,p.v);
 if(ok){if(!catchingUp&&Math.hypot(q.x-p.x,q.z-p.z)<.1)p.progress=(p.progress+p.v*dt)%p.path.len;p.stuck=Math.max(0,(p.stuck||0)-dt*2)}
 else{p.active=false;p.stuck=(p.stuck||0)+dt;if(p.stuck>3&&!isRoad(p.x,p.z))attachSidewalk(p,p.path)}
}
function reset(){
 episode=null;sight=null;alarmAt=hitUntil=0;
courier=null;speedLimit=false;
 coffeeUntil=0;keys={};root.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));makeProps();cars=[];debris=[];broken=0;elapsed=0;money=savedMoney;deliveries=0;missionIndex=0;shake=0;transition=null;arrestScene=null;arrestLock=0;respawnPending=false;playerHP=100;stamina=100;hurtCool=0;sprintLock=false;searching=false;lastSeen=null;lostSight=0;recoveryCar=null;rival=null;rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;duelTime=0;duelFinished=false;interactContact=null;parkingHold=0;lowFuelWarn=0;previousSkid=null;skidMarks=[];skidTicker=0;cameraState=null;cameraOrbit=0;walkYaw=null;lastView=null;wanted=0;heat=0;escape=0;arrest=0;policeSpawn=0;job='free';jobStage=0;raceTime=0;initWeaponInventory();aimPitch=0;spawnPeds();closePanel();controls();
player={x:-48,z:-73,a:0,s:0,col:jacket()};
driving=carAt(player.x,player.z,0);
driving.model=selected;driving.col=paintPrefs[selected]||models[selected].col;driving.owned=true;driving.control='player';driving.ignition=true;cars.push(driving);
for(let r of roads)for(let z of [-96,-15,66,100]){
let x=r+8;
let c=carAt(x,z,Math.PI);c.model=['sedan','compact','wagon','sport'][Math.floor(rnd()*4)];if(!carHit(x,z,c.a,c)&&Math.hypot(x-player.x,z-player.z)>13)cars.push(c)
}
for(let i=0;i<routes.length;i++)spawnTraffic(routes[i]);for(let i=0;i<6;i++)spawnPatrol(i);
calls=new Map();rescue=null;medicalLog=[];nextUnit=0;
 contacts.splice(0,contacts.length,...contactHomes.map(n=>({...n,hp:100,state:'healthy',walk:0,v:1.55,skin:'#d6ae88'})));peds.push(...contacts);
 root.querySelector('.enter').textContent='Выйти из машины';
message('Свободный режим. Исследуй город.',4)
}
function message(s,t=2.3){notice.textContent=s;msgTime=t}
function turn(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function strikeProp(o,energy,a){
 if(!o.alive)return;
 o.hp=(o.hp??({crate:32,bin:62,lamp:112,fence:52}[o.type]))-energy;
 o.shake=elapsed;o.dir=a;
 if(o.hp<=0){smash(o,{a,s:4});sfx('metal',.56,o);return}
 if(o.type==='bin'||o.type==='crate'){o.vx=Math.sin(a)*energy*.072;o.vz=Math.cos(a)*energy*.072}
 sfx('thump',.4,o)
}
function updateObjects(dt){
 for(const o of props){
  if(!o.alive||!(o.vx||o.vz))continue;
  const x=o.x+o.vx*dt,z=o.z+o.vz*dt;
  if(blocked(x,z,o.r)||otherCar(x,z,null,o.r)||Math.hypot(player.x-x,player.z-z)<o.r+.38||
   props.some(b=>b!==o&&b.alive&&propDistance(b,x,z)<o.r)||peds.some(p=>Math.hypot(x-p.x,z-p.z)<o.r+.3)){
   o.vx=o.vz=0;continue
  }
  o.x=x;o.z=z;o.vx*=Math.exp(-dt*3.1);o.vz*=Math.exp(-dt*3.1);
  if(Math.hypot(o.vx,o.vz)<.05)o.vx=o.vz=0
 }
}
function smash(o,c){
 if(!o.alive)return;
 o.alive=false;broken++;o.fell=elapsed;o.dir=c.a+(c.s<0?Math.PI:0);
 const colors={crate:['#a77347','#d5aa77'],bin:['#2b514e','#516965'],lamp:['#ebbb64','#555e58'],fence:['#696e6a','#929c95']};
 for(let i=0;i<9&&debris.length<144;i++)debris.push({type:o.type==='lamp'?'chip':'fragment',x:o.x,z:o.z,y:o.type==='lamp'?3:.65,vx:(rnd()-.5)*5+Math.sin(c.a)*c.s*.35,vz:(rnd()-.5)*5+Math.cos(c.a)*c.s*.35,vy:1+rnd()*3,a:rnd()*6,life:5+rnd()*4,col:colors[o.type][i%2]});
 if(c===driving)sfx('metal',.7,o);
 for(const p of peds)if(!p.down&&!p.bail&&!p.eviction&&Math.hypot(o.x-p.x,o.z-p.z)<7){
  p.fear=2.2;p.fearX=o.x;p.fearZ=o.z;p.talk=0
 }
}
function fallenPole(out,o){
 const t=clamp((elapsed-o.fell)/.86,0,1),u=Math.sin(t*t*Math.PI*.5)*4.85;
 const pose={x:o.x,z:o.z,a:o.dir};
 const endY=groundHeight(o.x+Math.sin(o.dir)*u,o.z+Math.cos(o.dir)*u)-groundHeight(o.x,o.z);
 const h=.14+4.85*Math.cos(t*t*Math.PI*.5)+endY*t;
 limb(out,pose,[0,.12,0],[0,h,u],.122,'#626966');
 local(out,pose,0,h,u,.66,.23,.38,'#555b59')
}
function streetItem(out,o){
 const kick=Math.max(0,1-(elapsed-(o.shake??-5))/.32);
 const g={x:o.x,z:o.z,a:Math.sin(24*elapsed)*kick*.16};
 if(o.type==='crate'){
  local(out,g,0,.49,0,.95,.98,.95,o.hp<22?'#8f5e3a':'#ae8052');
  for(const s of [-1,1]){
   local(out,g,0,.49+s*.36,0,1.02,.105,1.02,'#dab685');
   local(out,g,s*.39,.49,0,.07,1,.99,'#76523b');
   local(out,g,0,.52,s*.48,.30,.23,.018,'#e1d6b3')
  }
 }else{
  local(out,g,0,.49,0,.72,.93,.73,'#305852');
  local(out,g,0,1,0,.82,.13,.82,'#1f3939');
  local(out,g,0,1.071,0,.46,.02,.4,'#101c20');
  for(const s of [-1,1])local(out,g,0,.72,s*.37,.42,.09,.024,'#d9b560')
 }
}
function mass(c){return ({compact:.90,sedan:1.10,wagon:1.36,sport:1.04,police:1.34})[c.model]||1.1}
function doorImpact(c,d,x,z){
 let side=Math.sign((x-c.x)*Math.cos(c.a)-(z-c.z)*Math.sin(c.a))||1;
 if(!c.doors)c.doors={'-1':0,'1':0};if(!c.missingDoors)c.missingDoors={};
 c.doors[side]=clamp((c.doors[side]||0)+d+(c.door>.4?16:0),0,100);
 if(c.doors[side]>=46&&!c.missingDoors[side]){
 c.missingDoors[side]=true;const cs=Math.cos(c.a),sn=Math.sin(c.a);
 debris.push({type:'door',x:c.x+cs*side*1.48,z:c.z-sn*side*1.48,y:1.05,vx:cs*side*(2.5+Math.abs(c.s)*.16)+c.kx*.3,vz:-sn*side*(2.5+Math.abs(c.s)*.16)+c.kz*.3,vy:1.7,a:c.a+side*.4,life:28,col:c.col,side});
 if(c===driving){sfx('metal');message('Дверь сорвана!',3)} 
 }
}
function healAtClinic(){
 if(driving||transition){message('Выйди из машины у медпункта');return false}
 if(Math.hypot(player.x-clinic.x,player.z-clinic.z)>6||playerHP>=100){message('Здоровье '+Math.round(playerHP)+'%');return false}
 const cost=Math.min(35,money);playerHP=100;setMoney(money-cost);sfx('repair');message('В медпункте восстановили здоровье · −'+cost+' ₽',3);return true
}
function showOutcome(detained){
 const banner=root.querySelector('.outcome');
 banner.classList.remove('show');
 banner.textContent=detained?'ПОВЯЗАЛИ':'ПАТРАЧИНО';
 banner.classList.toggle('custody',detained);
 void banner.offsetWidth;
 banner.classList.add('show');
 msgTime=0;notice.textContent='';
 lookPitch=0;cameraOrbit=0;precision=false
}
function hurtPlayer(amount){
 if(hurtCool>0||amount<=0||transition)return;
 hurtCool=1.0;playerHP=Math.max(0,playerHP-amount);shake=Math.max(shake,Math.min(.9,amount/40));sfx('thump');
 if(playerHP>0){message('Здоровье −'+Math.round(amount)+'%',2);return}
 respawnPending=true;
}
function processRespawn(){
 if(!respawnPending)return;respawnPending=false;
 if(arrestScene)releaseHold(false);
 if(episode)endRadio('Ника потеряла связь с водителем.')
 // Non-graphic recovery: return to clinic, keep purchased cars and most progress.
 if(driving){driving.s=0;driving=null}
 equipped=false;aiming=false;aimPitch=0;clearKeys();Object.assign(player,{x:clinic.x+3,z:clinic.z,a:Math.PI*.5,walk:0,pose:null,poseBlend:0});
 walkYaw=player.a;cameraState=null;cameraOrbit=0;playerHP=100;stamina=100;wanted=0;lostSight=0;searching=false;setMoney(Math.max(0,money-60));
 root.querySelector('.enter').textContent='Сесть в машину';showOutcome(false)
}
function damage(c,d,zone='front'){
 if(!Number.isFinite(d)||d<=0)return;const impact=Math.min(c.hp,c.owned?Math.max(1,Math.round(d*(1-upgrades.armor*.13))):Math.round(d));if(impact<=0)return;if(job==='clean'&&jobStage&&c===lapCar)cleanLap=false;if(job==='shift'&&courier&&c===driving)courier.bonus=Math.max(0,courier.bonus-5*impact);c.hp=clamp(c.hp-impact,0,100);if(['front','rear','side'].includes(zone))c[zone]=clamp((c[zone]||0)+impact,0,100);if(c===driving&&impact>23)hurtPlayer(Math.min(25,Math.round((impact-18)*.4)));
}
function zoneAt(c,x,z){let dx=x-c.x,dz=z-c.z,along=dx*Math.sin(c.a)+dz*Math.cos(c.a),across=dx*Math.cos(c.a)-dz*Math.sin(c.a);return Math.abs(across)>Math.abs(along)*.8?'side':along>=0?'front':'rear'}
function scar(c,x,z,y,depth,shot){
 const m=profile(c),cs=Math.cos(c.a),sn=Math.sin(c.a),dx=x-c.x,dz=z-c.z;
 const u=(dx*cs-dz*sn)/m.w,v=(dx*sn+dz*cs)/m.l;
 const side=Math.abs(u)/1.35>Math.abs(v)/2.55,s=Math.sign(side?u:v)||1;
 const mark={side,s,t:clamp(side?v:u,side?-2.12:-.96,side?2.12:.96),y:clamp(.18+(y-.18)/m.h,.62,1.04),depth,shot};
 const list=c.scars??=[];
 if(list.length>=12)list.splice(Math.max(0,list.findIndex(p=>p.shot)),1);
 for(const old of list)old.surface=null;
 list.push(mark);
 if(!side&&Math.abs(u)>.46&&mark.y>.79)(c.brokenLights??={})[(s>0?'F':'B')+Math.sign(u)]=true;
}
function shards(x,y,z,n,kind,color){
 for(let i=0;i<n&&debris.length<96;i++){
  const spark=kind==='steel'&&i%3===0;
  debris.push({type:spark?'spark':'flake',x,z,y,vx:(rnd()-.5)*7,vy:.6+rnd()*2.2,vz:(rnd()-.5)*7,a:rnd()*6,life:spark?.09+rnd()*.12:.44+rnd()*.62,col:spark?'#ffd69b':kind==='glass'?'#9eb4bb':kind==='rubber'?'#25292b':i%2?color||'#565c60':'#43494b'})
 }
}
function drawShard(out,d){
 const spark=d.type==='spark',w=spark?.009:.029+.017*Math.sin(d.a),v=spark?.038:.011;
 mesh(out,d.x,d.y,d.z,2,2,2,d.col,d.a,[[w,0,0],[-w,w,.01],[0,-d.vy*v,-.045-v*Math.hypot(d.vx,d.vz)]],[[0,1,2]])
}
function crush(c,d,x,z){
 if(d<5)return;
 const zone=zoneAt(c,x,z),side=(x-c.x)*Math.cos(c.a)-(z-c.z)*Math.sin(c.a);
 scar(c,x,z,.78,Math.min(.38,d*.008),false);
 if(d>=23){
  const pane=zone==='side'?side>0?'left':'right':zone;
  (c.glass??={})[pane]=true;
  shards(x,1.13,z,7,'glass',c.col)
 }
}
function sparks(c,hit,energy){
 const dx=hit.x-c.x,dz=hit.z-c.z,cs=Math.cos(c.a),sn=Math.sin(c.a),m=carExt(c);
 const f=1/Math.max(.001,Math.abs(dx*cs-dz*sn)/m.w,Math.abs(dx*sn+dz*cs)/m.l);
 shards(c.x+dx*f,.68,c.z+dz*f,Math.min(12,Math.ceil(energy*.67)),'steel',c.col);
}
function velocity(c){let a=Number.isFinite(c.travelAngle)&&c===driving?c.travelAngle:c.a;return [Math.sin(a)*c.s+(c.kx||0),Math.cos(a)*c.s+(c.kz||0)]}
function applyImpulse(c,vx,vz,spin){
 const sn=Math.sin(c.a),cs=Math.cos(c.a),along=vx*sn+vz*cs;
 c.s=clamp(along,-14,44);c.kx=vx-sn*c.s;c.kz=vz-cs*c.s;c.yaw=clamp((c.yaw||0)+spin,-2.8,2.8);c.travelAngle=c.a;
 if(c!==driving)c.recover=Math.max(c.recover||0,1.0);
 if(c.ai){c.displaced=true;c.accel=0}
}
function contactNormal(c,hit,nx,nz){
 // For two oriented footprints, the axis of minimum overlap is the contact normal.
 const o=hit.target;if(o&&(hit.type==='car'||(hit.type==='wall'&&o.w))){
  const A=axes(c.a),B=axes(hit.type==='car'?o.a:0),a=carExt(c),b=hit.type==='car'?carExt(o):{w:o.w/2,l:o.d/2},dx=o.x-nx,dz=o.z-nz;
  let min=Infinity,normal=null;
  for(const [u,v] of [...A,...B]){const r=a.w*Math.abs(u*A[0][0]+v*A[0][1])+a.l*Math.abs(u*A[1][0]+v*A[1][1])+b.w*Math.abs(u*B[0][0]+v*B[0][1])+b.l*Math.abs(u*B[1][0]+v*B[1][1]),d=dx*u+dz*v,overlap=r-Math.abs(d);if(overlap<min){min=overlap;const sign=Math.sign(d)||1;normal=[u*sign,v*sign]}}
  if(normal)return normal;
 }
 let dx=hit.x-nx,dz=hit.z-nz;
 if(hit.type==='wall'&&!o){dx=nx-c.x;dz=nz-c.z}
 let l=Math.hypot(dx,dz);if(l<.05){const v=velocity(c);l=Math.hypot(...v);if(l>.05)return [v[0]/l,v[1]/l];return [Math.sin(c.a),Math.cos(c.a)]}return [dx/l,dz/l]
}
function contactPoint(c,hit,n){
 const cs=Math.cos(c.a),sn=Math.sin(c.a),ext=carExt(c);
 let x=hit.x,z=hit.z;
 if(hit.type==='wall'){
  const b=hit.target;
  if(b?.w&&b.d){
   x=clamp(c.x,b.x-b.w/2,b.x+b.w/2);z=clamp(c.z,b.z-b.d/2,b.z+b.d/2)
  }else if(!b){x=c.x+n[0];z=c.z+n[1]}
 }
 const dx=x-c.x,dz=z-c.z;
 const u=dx*cs-dz*sn,v=dx*sn+dz*cs;
 const scale=Math.max(.001,Math.abs(u)/ext.w,Math.abs(v)/ext.l);
 return {x:c.x+dx/scale,z:c.z+dz/scale}
}
function resolveImpact(c,hit,nx,nz){
 const other=hit.type==='car'?hit.target:null,n=contactNormal(c,hit,nx,nz),v=velocity(c),u=other?velocity(other):[0,0],rel=(v[0]-u[0])*n[0]+(v[1]-u[1])*n[1];
 if(rel<=.25){c.s*=.72;c.kx*=.65;c.kz*=.65;return}
 const m=mass(c),om=other?mass(other):Infinity,I=1.19*rel/(1/m+(other?1/om:0)),next=[v[0]-I/m*n[0],v[1]-I/m*n[1]],point=contactPoint(c,hit,n),zone=zoneAt(c,point.x,point.z);
 const tang=(n[0]*Math.cos(c.a)-n[1]*Math.sin(c.a)),spin=tang*rel*.045;
 applyImpulse(c,next[0]*.89,next[1]*.89,spin);
 if(other){applyImpulse(other,(u[0]+I/om*n[0])*.92,(u[1]+I/om*n[1])*.92,-spin*.85);other.stall=.5}
 if(c.cool<=0){if(c.ambulance&&c.hasDriver)c.partnerHP=Math.max(0,(c.partnerHP??100)-Math.max(0,(I/m-3)*5));driverDamage(c,Math.max(0,(I/m-3)*6));collisionReaction(c,other||hit,I/m)}
 if(other&&other.cool<=0){if(other.ambulance&&other.hasDriver)other.partnerHP=Math.max(0,(other.partnerHP??100)-Math.max(0,(I/om-3)*5));driverDamage(other,Math.max(0,(I/om-3)*6));collisionReaction(other,c,I/om)}
 if(c.cool<=0&&rel>2.6){
 const impactSpeed=I/m;const d=clamp(Math.round(impactSpeed*1.48+impactSpeed*impactSpeed*.035),1,60);damage(c,d,zone);crush(c,d,point.x,point.z);
 if(zone==='side'||c.door>.4)doorImpact(c,d,point.x,point.z);
 if(other&&other.cool<=0){let z=zoneAt(other,c.x,c.z),otherSpeed=I/om,dd=clamp(Math.round(otherSpeed*1.48+otherSpeed*otherSpeed*.035),1,60);damage(other,dd,z);crush(other,dd,point.x,point.z);if(z==='side'||other.door>.4)doorImpact(other,dd,c.x,c.z);other.cool=.64}
 c.cool=.56;sparks(c,point,rel);
 if(c===driving||other===driving){shake=Math.min(1,d/32);sfx('crash',d/60,c);message('Удар! −'+d+'% · '+(other?'машина':'препятствие'));if(other?.cop&&c===driving)raiseWanted(1)}
 }
}
function inertialStep(c,dt){
 if(Math.hypot(c.kx||0,c.kz||0)<.025&&Math.abs(c.yaw||0)<.015)return;
 let vx=(c.kx||0)*dt,vz=(c.kz||0)*dt,steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.16));
 for(let i=0;i<steps;i++){let x=c.x+vx/steps,z=c.z+vz/steps;const hit=carHit(x,z,c.a,c);if(!hit){c.x=x;c.z=z}else{resolveImpact(c,hit,x,z);c.kx*=.24;c.kz*=.24;break}}
 let a=c.a+(c.yaw||0)*dt;if(!carHit(c.x,c.z,a,c)){c.a=a;if(c===driving)c.travelAngle+=turn(c.travelAngle,c.a)*.55}
 c.kx*=Math.pow(.13,dt);c.kz*=Math.pow(.13,dt);c.yaw*=Math.pow(.09,dt);
}
// Transfer part of the closing velocity to the articulated body, once per contact.
function vehiclePedImpact(c,p){
 const [vx,vz]=velocity(c),speed=Math.hypot(vx,vz);
 if(speed<.025||p.down||p.rag)return;
 const m=carExt(c),dx=p.x-c.x,dz=p.z-c.z,cs=Math.cos(c.a),sn=Math.sin(c.a);
 const side=dx*cs-dz*sn,edge=clamp((Math.abs(side)-m.w*.58)/(m.w*.42+.43),0,1);
 const closing=clamp(speed-((p.velX||0)*vx+(p.velZ||0)*vz)/speed,speed*.45,speed+3);
 const force=closing*(1-.59*edge),lift=clamp((force-3)*.32,0,6.6);
 const lateral=(Math.sign(side)||1)*(.42+edge*Math.min(5,speed*.36)+Math.min(4,force*.17));
 const forward=Math.min(19,force*.88);
 const impulse={x:vx/speed*forward+cs*lateral,z:vz/speed*forward-sn*lateral,y:lift};
 const amount=clamp(force*2.35+force*force*.138,1,100);
 p.active=false;p.fist=null;p.counter=false;p.kneel=false;p.witness=null;p.cower=0;p.inspect=null;
 p.fallA=Math.atan2(impulse.x,impulse.z);
 knockDown(p,c,force,impulse);
 if(p.police)officerHit(p,amount);else wound(p,amount,c,force);
 p.down=Math.max(p.down||0,clamp(1.25+force*.19,1.3,5.5));
 p.velX=p.velZ=0;
 c.s*=1-(.035+.085*(1-edge))/mass(c);
 if(c===driving){
  if(!p.police)raiseWanted(1);
  shake=Math.max(shake,Math.min(.46,force*.021))
 }
 sfx('thump',clamp(force*.064,.14,.95),c)
}
function moveCar(c,dt){
 const distance=c.s*dt,steps=Math.max(1,Math.ceil(Math.abs(distance)/.19)),sub=dt/steps;
 for(let i=0;i<steps;i++){
  const travel=c===driving&&Number.isFinite(c.travelAngle)?c.travelAngle:c.a,delta=c.s*sub,vx=Math.sin(travel)*delta,vz=Math.cos(travel)*delta,nx=c.x+vx,nz=c.z+vz;
  let hit=carHit(nx,nz,c.a,c);
  if(!driving&&!transition&&c!==driving&&nearCar(player.x,player.z,{x:nx,z:nz,a:c.a,model:c.model},.42)){if(Math.abs(c.s)>5.5)hurtPlayer(Math.round(Math.min(45,Math.abs(c.s)*2.1)));c.s*=.22;break}
  if(!hit){
   const next={x:nx,z:nz,a:c.a,model:c.model};
   for(const p of peds)if(inPath(p,c,next))vehiclePedImpact(c,p);
   for(const patrol of cars)if(patrol.officer?.exitAge>=1&&inPath(patrol.officer,c,next))vehiclePedImpact(c,patrol.officer);
  }












  if(!hit){c.x=nx;c.z=nz;continue}
  if(hit.type==='prop'&&Math.abs(c.s)>({crate:2.5,bin:3.1,lamp:6.5,fence:4.7}[hit.target.type]||5.5)){
   smash(hit.target,c);damage(c,Math.min(6,Math.ceil(Math.abs(c.s)*.25)),zoneAt(c,hit.x,hit.z));c.s*=.76;shake=.45;
   if(!carHit(nx,nz,c.a,c)){c.x=nx;c.z=nz;continue}
   hit=carHit(nx,nz,c.a,c);
  }
  if(!hit)continue;
  resolveImpact(c,hit,nx,nz);

  break
 }
}
// Drivetrain and tyre model. c.s is signed longitudinal speed (m/s); hp is never
// assigned here. Wheel yaw lock derives from geometry and grip, not a spin-speed constant.
const mixStep=(old,target,dt,tau)=>old+(target-old)*(1-Math.exp(-dt/tau));
function drivetrain(c,stats,dt,throttle,brake,hand){
 const speed=Math.abs(c.s||0),dir=c.s<-.2?-1:c.s>.2?1:(throttle>0?c.driveDir||1:0);
 const limits=[.29,.50,.70,.89,1.0];let gear=c.gear||0;
 c.shiftTimer=Math.max(0,(c.shiftTimer||0)-dt);
 if(dir<0)gear=-1;else if(!dir)gear=0;else{
  if(gear<1)gear=1;
  // Hysteresis prevents repeated shifts when travelling precisely at a shift threshold.
  if(c.shiftTimer===0){if(gear<5&&speed>stats.max*limits[gear-1]*(throttle>.5?.98:.85)){gear++;c.shiftTimer=.22}else if(gear>1&&speed<stats.max*limits[gear-2]*.74){gear--;c.shiftTimer=.17}}
 }
 c.gear=gear;c.throttle=throttle;c.brake=brake;
 const limit=gear<0?10:gear>0?stats.max*limits[gear-1]:stats.max*.29,base=stats.idleRPM;
 const engagement=gear!==0?clamp(speed/limit,0,1.1):0,rev=base+(stats.redline-base)*engagement*.86+throttle*(speed<1?800:260);
 c.rpm=mixStep(c.rpm||base,clamp(rev,base,stats.redline),dt,c.shiftTimer>0?.065:.12);
 return c.shiftTimer>0?.36:1;
}
// Damped suspension response. Substeps keep the springs stable on uneven frame times.
function spring(c,key,target,hz,damping,dt){
 const rate=key+'Rate',w=2*Math.PI*hz;
 let x=c[key]||0,v=c[rate]||0;
 const n=Math.ceil(dt*120),h=dt/n;
 for(let i=0;i<n;i++){
  v+=(w*w*(target-x)-2*damping*w*v)*h;
  x+=h*v
 }
 c[key]=x;c[rate]=v;return x
}
// Force-limited bicycle model. Separated from world collisions for regression tests.
function vehicleMotion(c,stats,dt,command,wet,onRoad,slope){
 dt=Math.max(.001,dt);const v=Math.abs(c.s),traction=stats.grip*(1-.28*wet)*(onRoad?1:.66);
 const both=command.go&&command.back,desired=both?0:command.back?-1:command.go?1:0;
 const opposing=desired!==0&&v>.075&&Math.sign(c.s)!==desired;
 if(opposing||both||command.hand)c.reverseHold=.22;else c.reverseHold=Math.max(0,(c.reverseHold||0)-dt);
 const hand=!!command.hand,service=both||opposing,gas=desired!==0&&!service&&!c.reverseHold&&!hand&&c.fuel>0;
 if(gas)c.driveDir=desired;
 const throttle=mixStep(c.throttle||0,gas?1:0,dt,gas?.23:.105),brake=mixStep(c.brake||0,service?1:0,dt,.105);
 const gearTorque=drivetrain(c,stats,dt,throttle,brake,hand),before=c.s;let next=before;
 const torque=spring(c,'clutch',gearTorque,3.8,.85,dt);
 if(service||hand){const force=Math.min(9.81,(service?stats.brakes*brake:0)+(hand?4.7:0)),grade=clamp(slope,-.42,.42)*9.81*Math.sign(before);next=Math.sign(before)*Math.max(0,v-Math.max(.25,force*traction+grade)*dt)}
 else{
  if(gas||(throttle>.03&&c.driveDir===Math.sign(before)&&v>.07)){
   const dir=gas?desired:c.driveDir,max=dir<0?8.2:stats.max*(onRoad?1:.73);
   next+=dir*(dir<0?stats.acc*.39:stats.acc*.52)*traction*throttle*torque*Math.max(0,1-Math.pow(v/max,1.65))*(command.limit&&dir>0?clamp((50/3.6-v)*.85,0,1):1)*dt;
  }
  const rolling=(onRoad?.36:.71)+.012*Math.abs(next)+.0027*next*next+(!gas?.38:0);
  next=Math.sign(next)*Math.max(0,Math.abs(next)-rolling*dt);
  if(Math.abs(next)>.001){const sloped=next-clamp(slope,-.42,.42)*8.4*dt;next=Math.sign(sloped)===Math.sign(next)?sloped:0;}
 }
 if(command.limit&&next>0&&!service&&!hand){
  const cap=50/3.6;
  if(next>cap)next=Math.max(cap,next-3.7*traction*dt);
  if(before<=cap)next=Math.min(next,cap)
 }
 c.s=!gas&&Math.abs(next)<.035?0:next;
 const speed=Math.abs(c.s),input=clamp(command.steer,-1,1);
 const lock=stats.steerLock/(1+speed*speed/119);
 const target=lock*input*(.54+.46*Math.abs(input));
 const rate=target*c.steer<0||Math.abs(input)<.02?3.2:2.45;
 const requested=mixStep(c.steer||0,target,dt,.105+.003*speed);
 c.steer=(c.steer||0)+clamp(requested-(c.steer||0),-rate*dt,rate*dt);
 const accel=(c.s-before)/dt,available=9.81*traction;
 const usage=clamp(Math.abs(accel)/Math.max(1,available),0,.91);
 const lateralLimit=available*Math.sqrt(1-usage*usage)*(hand?.69:1);
 const rawYaw=c.s*Math.tan(c.steer)/stats.wheelbase*(hand&&speed>4?1.32:1);
 const maxYaw=lateralLimit/Math.max(1,speed);
 const yaw=maxYaw*Math.tanh(rawYaw/maxYaw);
 const lag=.074+.0026*speed+.038*wet;
 c.yawRate=speed<.06?0:mixStep(c.yawRate||0,yaw,dt,lag);
 c.yawRate=clamp(c.yawRate,-maxYaw,maxYaw);
 const soft=c.model==='wagon'?1.16:c.model==='sport'?.72:1;
 spring(c,'visualRoll',clamp(c.yawRate*c.s*.008*soft,-.064,.064),1.85,.68,dt);
 spring(c,'visualPitch',clamp(accel*.0054*soft,-.042,.042),2.05,.64,dt);
 spring(c,'visualBounce',onRoad?0:Math.sin((c.spin||0)*1.4)*Math.min(.032,speed*.003),3.7,.58,dt);
 return {yaw:c.yawRate,rawYaw,lateralLimit,speed,hand,opposing,traction};
}
// Join consecutive rear contact patches, never connect separate slides.
let previousSkid=null;
function leaveRubber(c,dt,slip){
 if(!slip){previousSkid=null;skidTicker=0;return}
 skidTicker+=dt;
 if(previousSkid&&skidTicker<.065)return;
 skidTicker=0;
 const m=profile(c),cs=Math.cos(c.a),sn=Math.sin(c.a);
 const wheels=[-1,1].map(side=>({x:c.x+cs*side*1.23*m.w-sn*1.57*m.l,z:c.z-sn*side*1.23*m.w-cs*1.57*m.l}));
 if(previousSkid?.car===c&&elapsed-previousSkid.time<.2)wheels.forEach((b,i)=>{
  const a=previousSkid.wheels[i],d=Math.hypot(a.x-b.x,a.z-b.z);
  if(d>.025&&d<4&&isRoad(a.x,a.z)&&isRoad(b.x,b.z))
   skidMarks.push({a,b,life:18,strength:(.48+Math.min(.32,Math.abs(c.skid||0)))*(1-wetness*.48)})
 });
 previousSkid={car:c,time:elapsed,wheels};
 if(skidMarks.length>240)skidMarks.splice(0,skidMarks.length-240)
}
function drivePlayer(c,dt,onRoad){
 const stats=profileStats(c),slope=chassis(c).along;
 const flats=Object.keys(c.flats||{}),pull=flats.reduce((a,t)=>a+(t[0]==='L'?1:-1),0);
 if(flats.length){stats.max*=.58;stats.grip*=.72;stats.acc*=.68}
 const digital=(keys.left?1:0)-(keys.right?1:0),steer=Math.abs(touchSteer.value)>.02?touchSteer.value:digital;
 const motion=vehicleMotion(c,stats,dt,{go:!!keys.go,back:!!keys.back,hand:!!keys.hand,steer:clamp(steer+.09*pull,-1,1),limit:speedLimit},wetness,onRoad,slope);
 const next=c.a+motion.yaw*dt;
 if(!Number.isFinite(c.travelAngle))c.travelAngle=c.a;
 if(!carHit(c.x,c.z,next,c))c.a=next;else c.yawRate*=.35;
 const beta=Math.atan(.47*Math.tan(c.steer))/(1+motion.speed**2/175),desiredTravel=c.a+beta;
 const relax=(motion.hand&&motion.speed>4?.46:(.055+motion.speed*.003+wetness*.075))/(onRoad?1:.70);
 c.travelAngle+=turn(c.travelAngle,desiredTravel)*(1-Math.exp(-dt/relax));
 if(motion.speed<.15)c.travelAngle=c.a;
 c.skid=motion.speed>4?Math.abs(turn(c.travelAngle,desiredTravel))+Math.max(0,Math.abs(motion.rawYaw)-Math.abs(motion.yaw))*.17:0;
 leaveRubber(c,dt,(motion.hand||c.skid>.15||motion.opposing&&motion.speed>11)&&motion.speed>5&&onRoad);





 moveCar(c,dt);
}
function repair(){
 if(!driving){message('Сначала сядь в машину');return}
 if(Math.hypot(player.x-garage.x,player.z-garage.z)>12&&shopAtPlayer()?.label!=='МАСТЕРСКАЯ'){message('Сервис — зелёная метка на карте');return}
 if(Math.abs(driving.s)>2){message('Остановись в зоне сервиса');return}
 if(!needsRepair(driving)){message('Машина уже исправна');return}
 clearCabinDamage(driving);driving.hp=100;driving.front=driving.rear=driving.side=0;driving.doors={'-1':0,'1':0};driving.missingDoors={};driving.ignition=driving.fuel>0;driving.recover=0;sfx('repair');message('Машина восстановлена!',3);
}

function exitSpot(c,preferred=1){
 for(let side of [preferred,-preferred]){
 const dist=carExt(c).w+1.05,x=c.x+Math.cos(c.a)*side*dist,z=c.z-Math.sin(c.a)*side*dist;
 const hinge=personAt(c,side,.37,carExt(c).w+.51);
 if(!solid(x,z,c,.55)&&!solid(hinge.x,hinge.z,c,.29)&&!peds.some(p=>!p.down&&Math.hypot(x-p.x,z-p.z)<.56))return {x,z,side}
 }return null
}
function enter(){
 initAudio();if(transition||arrestScene||panel)return;
 if(driving){
  let c=driving;
  if(Math.abs(c.s)>2.8){message('Сначала останови машину');return}
  let to=exitSpot(c,1);if(!to){message('Нет места, чтобы выйти');return}
  c.s=0;c.doorSide=to.side;const seat=driverSeat(c),sill=personAt(c,to.side,.25,1.55);
  transition={type:'exit',car:c,from:seat,sill,to,age:0,duration:1.04,side:to.side};clearKeys();root.querySelector('.enter').textContent='Выход…';sfx('dooropen',.85,c);
 }else{
  let nearest=nearVehicle();
  if(!nearest||Math.hypot(nearest.x-player.x,nearest.z-player.z)>6){message('Подойди ближе к стоящей машине');return}
  const dx=player.x-nearest.x,dz=player.z-nearest.z,side=Math.sign(dx*Math.cos(nearest.a)-dz*Math.sin(nearest.a))||1,spot=exitSpot(nearest,side);
  if(!spot){message('Дверь заблокирована');return}
  reserveCar(nearest);const wasDriver=nearest.hasDriver,evict=wasDriver?makeEvicted(nearest,exitSpot(nearest,1)||spot):null;
  const sill=personAt(nearest,spot.side,.25,1.55),seat=driverSeat(nearest);
  // A short outside-door approach avoids the previous straight-through-body slide.
  let approach=personAt(nearest,spot.side,-.33,carExt(nearest).w+.85);
  if(solid(approach.x,approach.z,nearest,.38))approach=spot;
  const along=dx*Math.sin(nearest.a)+dz*Math.cos(nearest.a),ext=carExt(nearest);
  let corner=null;
  if(Math.abs(along)>ext.l&&Math.abs(dx*Math.cos(nearest.a)-dz*Math.sin(nearest.a))<ext.w+.34){
   const q=personAt(nearest,spot.side,Math.sign(along)*(ext.l+.5),ext.w+.64);
   if(!solid(q.x,q.z,nearest,.34))corner=q
  }
  nearest.ai=false;nearest.nerves=null;nearest.crash=null;nearest.hazards=0;nearest.coast=false;nearest.alarm=0;nearest.recover=0;nearest.kx=nearest.kz=nearest.yaw=0;nearest.s=0;nearest.doorSide=spot.side;
  transition={type:'enter',car:nearest,from:{x:player.x,z:player.z},to:seat,sill,spot:approach,corner,age:0,duration:(wasDriver?(spot.side<0?2.88:2.36):1.22)+(corner?.55:0),side:spot.side,evict};if(wasDriver){message('Водитель выходит!',2);sfx('horn',.45,nearest)}clearKeys();root.querySelector('.enter').textContent='Посадка…';sfx('dooropen',.75,nearest)
 }
}
function approachHandle(a,t){
 const stop=a.spot,point=a.corner;
 if(!point)lerpPerson(player,a.from,stop,smooth01(t));
 else if(t<.44)lerpPerson(player,a.from,point,smooth01(t/.44));
 else lerpPerson(player,point,stop,smooth01((t-.44)/.56));
 const target=point&&t<.44?point:stop;
 const heading=Math.atan2(target.x-player.x,target.z-player.z);
 player.pose='approach';player.reach=smooth01((t-.61)/.39);
 player.a=heading+turn(heading,a.car.a-a.side*Math.PI/2)*player.reach
}
function updateTransition(dt){
 if(!transition)return false;
 const a=transition,c=a.car;if(a.type==='exit')a.from=driverSeat(c);else a.to=driverSeat(c);
 a.age+=dt;const v=clamp(a.age/a.duration,0,1),open=(start,end)=>1.12*smooth01((v-start)/(end-start)),close=(start,end)=>1.12*(1-smooth01((v-start)/(end-start)));
 c.s=0;
 if(a.type==='exit'){
  c.door=v<.27?open(.02,.27):v>.78?close(.78,1):1.12;
  if(v<.62)lerpPerson(player,a.from,a.sill,smooth01((v-.14)/.48));else lerpPerson(player,a.sill,a.to,smooth01((v-.62)/.23));
  player.pose='seatExit';player.poseBlend=1-smooth01((v-.3)/.45);player.a=c.a;player.walk=(player.walk||0)+dt*7;
 }else if(a.evict){
  const e=a.evict;
  c.door=v<.41?open(.25,.41):v>.89?close(.89,1):1.12;
  if(e.entrySide!==a.side)c.driverDoor=v<.41?open(.29,.41):close(.66,.82);
  if(v<.29){approachHandle(a,v/.29)}
  else if(v<.66){lerpPerson(player,a.spot,a.spot,1);player.pose=a.side===e.entrySide?'pull':'approach';player.reach=.8;player.poseSide=a.side;player.a=c.a-a.side*Math.PI/2}
  else if(v<.82){lerpPerson(player,a.spot,a.sill,smooth01((v-.66)/.16));player.pose='seatExit';player.poseBlend=smooth01((v-.66)/.16)*.65;player.a=c.a}
  else{const cross=a.side<0&&!engine.centralSeat?.(c);
   if(cross){const passenger=personAt(c,-1,0,.53*profile(c).w);
    if(v<.89)lerpPerson(player,a.sill,passenger,smooth01((v-.82)/.07));
    else lerpPerson(player,passenger,a.to,smooth01((v-.89)/.095))
   }else lerpPerson(player,a.sill,a.to,smooth01((v-.82)/.12));player.pose='seatExit';player.poseBlend=.65+.35*smooth01((v-.8)/.16);player.a=c.a}
  if(v>.40&&e.eviction){
   if(v<.51)lerpPerson(e,e.seat,e.door,smooth01((v-.40)/.11));
   else lerpPerson(e,e.door,{x:e.exitX,z:e.exitZ},smooth01((v-.51)/.15));
   e.pose=v<.53?'seatExit':'stumble';e.poseBlend=1-smooth01((v-.41)/.16);e.walk+=dt*9;e.a=c.a;
   if(v>=.66){e.eviction=false;e.evicted=true;e.evictAge=0;e.pose='stumble';e.fear=1.15;e.fearX=c.x;e.fearZ=c.z;c.hasDriver=false;
    if(e.hp<=32){e.down=Infinity;e.evicted=false;knockDown(e,{x:c.x,z:c.z,a:c.a+e.entrySide*Math.PI/2},2)}
    sfx('thump',.3,e)}
  }
  player.walk=(player.walk||0)+dt*8;
 }else {
  c.door=v<.44?open(.19,.44):v>.83?close(.83,1):1.12;
  if(v<.38){approachHandle(a,v/.38)}
  else if(v<.68){lerpPerson(player,a.spot,a.sill,smooth01((v-.38)/.3));player.pose='seatExit';player.poseBlend=smooth01((v-.38)/.3)*.65;player.a=c.a}
  else{lerpPerson(player,a.sill,a.to,smooth01((v-.68)/.2));player.pose='seatExit';player.poseBlend=.65+.35*smooth01((v-.68)/.2);player.a=c.a}
  player.walk=(player.walk||0)+dt*8;
 }
 player.entrySide=a.side;
 if(player.pose==='seatExit')player.doorTurn=a.type==='enter'?-a.side*(1-smooth01(player.poseBlend/.6)):0;
 if(player.pose==='pull'){
  const reach=Math.sin(clamp((v-.29)/.37,0,1)*Math.PI);
  lerpPerson(player,a.spot,a.sill,reach*.69);player.pull=reach
 }
 if(v>=1){
  player.entrySide=0;player.pull=player.reach=player.doorTurn=0;c.driverDoor=c.door=0;if(a.evict){a.evict.eviction=false;a.evict.evicted=!a.evict.down;c.hasDriver=false}
  if(a.type==='exit'){c.control='parked';c.ignition=false;c.rpm=0;driving=null;walkYaw=c.a;cameraOrbit=0;cameraState=null;root.querySelector('.enter').textContent='Сесть в машину';message('Ты пешком · двигай джойстик, поворачивай вид свайпом')}
  else{equipped=false;aiming=false;aimPitch=0;driving=c;takeWheel(c);c.driverOut=false;c.slump=0;c.driverHP=50;c.brake=0;c.travelAngle=c.a;walkYaw=null;cameraOrbit=0;cameraState=null;player.x=c.x;player.z=c.z;player.a=c.a;root.querySelector('.enter').textContent='Выйти из машины';message('За рулём · '+profile(c).name);if(!c.owned&&!c.recovery)raiseWanted(1)}
  player.pose=null;player.poseBlend=0;transition=null;clearKeys();sfx('door',.8,c)
 }return true
}
const fuelButton=root.querySelector('.refuel'),fireButton=root.querySelector('.fire'),aimButton=root.querySelector('.aim');
function bindAction(button,fn){if(!button)return;button.onpointerdown=e=>{if(button.disabled||button.hidden)return;e.preventDefault();e.stopPropagation?.();initAudio();fn()};button.onclick=e=>{if(e.detail===0&&!button.disabled&&!button.hidden)fn()}}
bindAction(root.querySelector('.enter'),enter);bindAction(root.querySelector('.repair'),interact);bindAction(fuelButton,refuel);bindAction(root.querySelector('.weapon-selector'),toggleWeapon);bindAction(root.querySelector('.reload-weapon'),reloadWeapon);
let fireDrag=null;
function dragSight(start,e){
 const dx=e.clientX-start.x,dy=e.clientY-start.y;
 walkYaw=start.walkYaw-dx*.006;
 aimPitch=clamp(start.pitch-dy*.0035,-.35,.35)
}
if(fireButton){
 fireButton.onpointermove=e=>{
  if(!fireDrag||e.pointerId!==firePointer||!aiming||dragCam||weaponLocked())return;
  e.preventDefault();dragSight(fireDrag,e)
 };
 fireButton.onpointerdown=e=>{if(weaponLocked())return;e.preventDefault();e.stopPropagation?.();initAudio();if(firePointer!==null)return;firePointer=e.pointerId??-1;fireDrag=aiming&&!dragCam?{x:e.clientX,y:e.clientY,walkYaw:walkYaw??player.a,pitch:aimPitch}:null;try{fireButton.setPointerCapture(e.pointerId)}catch{};fireWeapon()};const fireUp=e=>{if(e.pointerId===firePointer||e.pointerId===undefined){firePointer=null;fireDrag=null}};fireButton.onpointerup=fireButton.onpointercancel=fireButton.onlostpointercapture=fireUp;fireButton.onclick=e=>{if(e.detail===0)fireWeapon()}}
let rearPointer=null,rearHeld=false,rearTimer=0;
function releaseRear(){
 clearTimeout(rearTimer);rearTimer=0;rearPointer=null;rearHeld=false;
 root.querySelector('.camera').classList.remove('rear')
}
function horn(){
 const c=driving;
 if(!c||transition||arrestScene||panel||shot||mapOpen||elapsed<(c.honkUntil||0))return;
 c.honkUntil=elapsed+.62;sfx('horn',.82,c);
 const dir=c.a+(c.s<-.2?Math.PI:0),sn=Math.sin(dir),cs=Math.cos(dir);
 for(const p of peds){
  if(p.down||p.eviction||p.bail||p.fear>0)continue;
  const dx=p.x-c.x,dz=p.z-c.z,along=dx*sn+dz*cs,side=dx*cs-dz*sn;
  if(along<0||along>16||Math.abs(side)>4||!lineFree(c.x,c.z,p.x,p.z))continue;
  p.listen={x:c.x,z:c.z,time:1.04,side:side>=0?1:-1,cs,sn,dodge:isRoad(p.x,p.z)&&Math.abs(side)<2.45};
  p.talk=0
 }
 const next=cars.filter(o=>{
  if(o===c||!o.ai||o.nerves||o.laneOffset||o.hp<=0||Math.cos(o.a-dir)<.87)return false;
  const dx=o.x-c.x,dz=o.z-c.z,t=dx*sn+dz*cs;
  return t>0&&t<17&&Math.abs(dx*cs-dz*sn)<2.1
 }).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
 if(next&&aiSpeed(next)>4&&next.s>1&&c.s>next.s+.8)next.giveWay=elapsed+1.6
}
function hearHorn(p,dt){
 const h=p.listen;
 if(!h)return false;
 h.time-=dt;
 if(h.time<=0||p.fear>0||p.down||approachingCar(p)){
  p.listen=null;if(h.dodge&&!p.down)attachSidewalk(p);return false
 }
 if(h.dodge&&isRoad(p.x,p.z)){
  for(const s of [h.side,-h.side]){
   if(walkPed(p,{x:p.x+h.cs*s*3,z:p.z-h.sn*s*3},dt,3.8,true))return true
  }
 }
 p.a+=turn(p.a,Math.atan2(h.x-p.x,h.z-p.z))*Math.min(1,dt*7);p.active=false;return true
}
function cameraHold(button){
 button.onpointerdown=e=>{
  if(panel||mapOpen||transition||arrestScene||shot||rearPointer!==null)return;
  e.preventDefault();e.stopPropagation?.();rearPointer=e.pointerId;
  try{button.setPointerCapture(e.pointerId)}catch{}
  if(driving)rearTimer=setTimeout(()=>{
   if(rearPointer===e.pointerId&&driving&&!transition&&!panel){rearHeld=true;button.classList.add('rear')}
  },235)
 };
 button.onpointerup=e=>{
  if(e.pointerId!==rearPointer)return;
  const tap=!rearHeld;releaseRear();if(tap&&!panel&&!transition&&!mapOpen)cycleCamera()
 };
 button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===rearPointer)releaseRear()};
 button.onclick=e=>{if(e.detail===0&&!panel&&!transition&&!mapOpen)cycleCamera()}
}
function backView(p){
 const c=driving,s=Math.sin(c.a),z=Math.cos(c.a),frame=chassis(c);
 const eye=[c.x+s*2.35,frame.y+2.32-frame.pitch*2.35,c.z+z*2.35];
 const target=[c.x-s*9,frame.y+1.03+frame.pitch*9,c.z-z*9];
 if(cameraWall(eye[0],eye[2],.18)){eye[0]=c.x;eye[2]=c.z;eye[1]=frame.y+2.54}
 lastView={eye,target,foot:false,yaw:c.a+Math.PI,player:[p.x,p.z]};return {eye,target}
}
function toggleAim(){if(!equipped||weaponLocked())return false;aiming=!aiming;aimPitch=pcView()?lookPitch:0;cameraState=null;sfx('select');return true}
if(aimButton){
 aimButton.onpointerdown=e=>{
  if(weaponLocked()||aimButton.hidden)return;
  e.preventDefault();e.stopPropagation?.();
  if(equipped){toggleAim();return}
  if(guardId!==null||player.fist)return;
  guardId=e.pointerId;player.guard=true;
  const foe=closeFightTarget();if(foe&&!foe.prop)player.a=foe.a;
  try{aimButton.setPointerCapture(guardId)}catch{}
 };
 aimButton.onpointerup=aimButton.onpointercancel=aimButton.onlostpointercapture=e=>{
  if(e.pointerId===guardId){guardId=null;player.guard=false}
 };
 aimButton.onclick=e=>{if(e.detail===0&&equipped)toggleAim()}
}
root.querySelector('.menu').onclick=()=>openPanel('jobs');root.querySelector('.close').onclick=closePanel;root.querySelector('.audio').onclick=toggleAudio;cameraHold(root.querySelector('.camera'));bindAction(root.querySelector('.honk'),horn);let mapOpen=false,waypoint=null;
const navTools=root.querySelector('.nav-tools'),navHint=root.querySelector('.nav-hint');
// Names, colour and 24-unit line art are shared by the map and its key.
const atlasTypes={
 garage:['Автосервис','#78e3b2','M15 4L12 8L16 12L20 9Q22 17 13 16L7 22L3 18L10 11Q8 3 15 4Z'],
 fuel:['АЗС','#71cfff','M3 21H15M5 21V4H14V21M5 11H14M14 13Q18 12 18 17Q21 20 21 15V8L18 5'],
 health:['Медпункт','#ff927f','M9 3H15V9H21V15H15V21H9V15H3V9H9Z'],
 police:['Полиция','#a2b9ff','M12 3L21 6Q21 17 12 22Q3 17 3 6ZM9 12L11 14L16 9'],
 food:['Продукты','#ffe498','M2 4H5L8 16H19L22 7H6M9 20H10M17 20H18'],
 cafe:['Кафе','#ffc184','M3 8H17V13Q17 18 12 18H8Q3 18 3 13ZM17 9Q25 10 17 15M3 21H19M8 3V5M13 3V5'],
 meds:['Аптека','#a5efcd','M5 12L12 5Q19 -1 22 9L12 20Q3 24 3 15ZM8 9L15 16'],
 clothes:['Ателье','#ecb0ff','M8 4Q12 10 16 4L22 8L19 13L16 11V21H8V11L5 13L2 8Z'],
 bread:['Пекарня','#f6cc82','M5 12C-2 5 7 3 12 3S26 5 19 12V20H5Z']
};
const atlas={x:0,z:0,zoom:1,scale:1,w:0,h:0,dirty:true,places:[],pins:[],filter:'',drag:null};
function atlasPlaces(){
 const list=[{...garage,type:'garage'},{...station,type:'fuel'},{...clinic,type:'health'},{...precinct,type:'police'},{x:18,z:14.25,type:'food',market:true,label:'Продукты 24 часа'}];
 const kinds={'КОФЕ':'cafe','НОЧНОЕ КАФЕ':'cafe','ХЛЕБ':'bread','АПТЕКА':'meds','АТЕЛЬЕ':'clothes','ПРОДУКТЫ':'food','МАСТЕРСКАЯ':'garage'};
 for(const s of worldSigns)if(kinds[s.label])list.push({type:kinds[s.label],label:s.label,x:s.x+s.nx*1.6,z:s.z+s.nz*1.6});
 return list
}
function atlasZoom(f,x=atlas.w/2,y=atlas.h/2){
 const z=clamp(atlas.zoom*f,1,30),k=(1-atlas.zoom/z)/atlas.scale;
 atlas.x+=(x-atlas.w/2)*k;atlas.z+=(y-atlas.h/2)*k;atlas.zoom=z;atlas.dirty=true
}
function atlasKey(){
 const bar=root.querySelector('.atlas-key');
 bar.innerHTML='<button data-type="" aria-pressed="'+(!atlas.filter)+'">Все</button>'+Object.entries(atlasTypes).map(([id,[label,color,path]])=>
 '<button data-type="'+id+'" aria-pressed="'+(atlas.filter===id)+'"><svg viewBox="0 0 24 24" stroke="'+color+'" fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'+label+'</button>').join('');
 bar.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  atlas.filter=button.dataset.type===atlas.filter?'':button.dataset.type;
  for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.type===atlas.filter));
  atlas.x=atlas.z=0;atlas.zoom=atlas.filter?Math.max(1,Math.min(atlas.w/370,atlas.h/330)/atlas.base):1;atlas.dirty=true
 }
}
function drawAtlas(){
 const rect=map.getBoundingClientRect(),w=rect.width,h=rect.height;
 if(!w||!h||!atlas.dirty&&w===atlas.w&&h===atlas.h)return;
 atlas.dirty=false;atlas.w=w;atlas.h=h;
 const ratio=Math.min(2,devicePixelRatio||1,2048/Math.max(w,h));
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(map.width!==W||map.height!==H){map.width=W;map.height=H}
 const base=atlas.base=Math.min(w/900,h/440),s=atlas.scale=base*atlas.zoom;
 const bound=(v,d,total)=>{const lim=Math.max(0,total-d/(2*s));return clamp(v,-lim,lim)};
 atlas.x=bound(atlas.x,w,450);atlas.z=bound(atlas.z,h,220);
 const ox=w/2-atlas.x*s,oy=h/2-atlas.z*s;
 m.setTransform(W/w,0,0,H/h,0,0);m.fillStyle='#132c39';m.fillRect(0,0,w,h);
 m.save();m.translate(ox,oy);m.scale(s,s);
 const line=(pts,loop)=>{m.beginPath();for(const [x,z] of pts)m.lineTo(x,z);if(loop)m.closePath()};
 for(const poly of islandPolys){line(poly,true);m.fillStyle='#344d48';m.fill();m.strokeStyle='#5c8076';m.lineWidth=2/s;m.stroke()}
 m.lineJoin='round';m.lineCap='round';
 for(const [color,pad] of [['#233539',3],['#879797',0]]){
  m.strokeStyle=color;
  for(const [set,width,loop] of [[outerLoops,15,true],[links,15,false],[cityCurves,22,false]]){
   m.lineWidth=width+pad;for(const pts of set){line(pts,loop);m.stroke()}
  }
  m.lineWidth=22+pad;for(const v of roads){line([[v,-151],[v,151]]);m.stroke();line([[-151,v],[151,v]]);m.stroke()}
 }
 m.fillStyle='#17282e';for(const b of buildings)m.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
 const dest=job==='free'?waypoint:jobTarget();
 if(dest){
  const route=episode?airGuide(player,dest):guidancePath(player,dest,!driving);
  m.lineWidth=4/s;m.strokeStyle='#ffcb59';line(route);m.stroke();
  m.beginPath();m.arc(dest.x,dest.z,7/s,0,7);m.fillStyle='#ffcb59';m.fill()
 }
 if(episode?.beam){m.fillStyle='#ff594789';m.beginPath();m.arc(episode.beam.x,episode.beam.z,7,0,7);m.fill()}
 m.restore();m.textAlign='center';m.textBaseline='middle';
 m.font='bold 12px system-ui';m.fillStyle='#c2dfd8';
 for(const [name,x,z] of [['ХОЛМЫ',-320,-202],['ЦЕНТР',0,-185],['ПОРТ',310,-125]])m.fillText(name,ox+x*s,oy+z*s);
 const pins=atlas.pins=[],r=w<480||h<340?13:16;
 for(const p of atlas.places){
  if(atlas.filter&&atlas.filter!==p.type)continue;
  const x=ox+s*p.x,y=oy+s*p.z;if(x<0||x>w||y<0||y>h)continue;
  const group=pins.find(q=>Math.hypot(x-q.x,y-q.y)<2*r+3);
  if(group)group.items.push(p);else pins.push({x,y,items:[p]})
 }
 for(const pin of pins){
  const {x,y,items}=pin,p=items[0],[name,color,path]=atlasTypes[p.type];
  m.save();m.translate(x,y);m.beginPath();m.arc(0,0,r,0,7);m.fillStyle='#0c191f';m.fill();m.strokeStyle=color;m.lineWidth=1.6;m.stroke();
  m.save();m.scale(r/15,r/15);m.translate(-12,-12);m.lineWidth=2.3;m.lineCap='round';m.lineJoin='round';
  if(typeof Path2D!=='undefined')m.stroke(new Path2D(path));else{m.fillStyle=color;m.fillText(name[0],12,12)}
  m.restore();
  if(items.length>1){
   m.beginPath();m.arc(r,-r,8,0,7);m.fillStyle='#fff0c9';m.fill();m.fillStyle='#14212b';m.font='bold 11px system-ui';m.fillText(String(items.length),r,-r)
  }
  m.restore()
 }
 if(dest&&Number.isFinite(dest.x)){
  m.beginPath();m.arc(ox+s*dest.x,oy+s*dest.z,r+4,0,7);m.lineWidth=3;m.strokeStyle='#ffcb59';m.stroke()
 }
 m.save();m.translate(ox+s*player.x,oy+s*player.z);m.rotate(-player.a);
 m.beginPath();m.moveTo(0,11);m.lineTo(-8,-8);m.lineTo(0,-5);m.lineTo(8,-8);m.closePath();m.strokeStyle='#0b171c';m.lineWidth=4;m.stroke();m.fillStyle='#fff';m.fill();m.restore()
}
function showAtlas(open){
 unlockLook(); clearKeys();mapOpen=open;map.classList.toggle('big',open);root.classList.toggle('atlas',open);
 navTools.hidden=!open;navHint.hidden=!open;navHint.textContent=job==='free'?'Коснись карты, чтобы поставить метку':'Маршрут задания';
 root.querySelector('.nav-clear').hidden=!waypoint;
 atlas.drag=null;atlas.moved=false;
 if(open){
  Object.assign(atlas,{x:0,z:0,zoom:1,filter:'',dirty:true,places:atlasPlaces()});
  navHint.textContent=job==='free'?'Выбери место · цифра увеличивает карту':'Маршрут задания';
  atlasKey();drawAtlas()
 }else{map.width=map.height=328;lastRadar=-Infinity}
}
root.querySelector('.nav-close').onclick=()=>showAtlas(false);
root.querySelector('.nav-clear').onclick=()=>{waypoint=null;showAtlas(false);message('Метка снята')};
root.querySelector('.nav-plus').onclick=()=>atlasZoom(1.7);
root.querySelector('.nav-minus').onclick=()=>atlasZoom(1/1.7);
root.querySelector('.nav-fit').onclick=()=>Object.assign(atlas,{zoom:1,x:0,z:0,dirty:true});
map.addEventListener('wheel',e=>{
 if(!mapOpen)return;e.preventDefault();const r=map.getBoundingClientRect();atlasZoom(e.deltaY<0?1.35:1/1.35,e.clientX-r.left,e.clientY-r.top)
},{passive:false});
map.onpointerdown=e=>{
 if(!mapOpen||!e.isPrimary)return;
 map.setPointerCapture?.(e.pointerId);atlas.drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:atlas.x,v:atlas.z};atlas.moved=false
};
map.onpointermove=e=>{
 const d=atlas.drag;
 if(!d&&mapOpen&&e.pointerType==='mouse'){
  const r=map.getBoundingClientRect(),pin=atlas.pins.find(q=>Math.hypot(e.clientX-r.left-q.x,e.clientY-r.top-q.y)<18);
  if(!pin)navHint.textContent=job==='free'?'Выбери место · цифра увеличивает карту':'Маршрут задания';
  else{
   const p=pin.items[0];
   navHint.textContent=(p.label||atlasTypes[p.type][0])+(pin.items.length>1?' и ещё '+(pin.items.length-1)+' · приблизить':' · '+Math.round(Math.hypot(p.x-player.x,p.z-player.z))+' м')
  }
 }
 if(!d||d.id!==e.pointerId)return;
 const x=e.clientX-d.x,y=e.clientY-d.y;
 if(Math.hypot(x,y)>5)atlas.moved=true;
 if(atlas.moved){atlas.x=d.u-x/atlas.scale;atlas.z=d.v-y/atlas.scale;atlas.dirty=true}
};
map.onpointerup=map.onpointercancel=()=>{atlas.drag=null};
map.onclick=e=>{
 if(!mapOpen){if(!panel&&!transition&&!arrestScene)showAtlas(true);return}
 if(atlas.moved){atlas.moved=false;return}
 drawAtlas();
 const rect=map.getBoundingClientRect(),u=e.clientX-rect.left,v=e.clientY-rect.top;
 const pin=atlas.pins.reduce((best,p)=>Math.hypot(p.x-u,p.y-v)<(best?Math.hypot(best.x-u,best.y-v):21)?p:best,null);
 if(pin&&pin.items.length>1){
  const n=pin.items.length;atlas.x=pin.items.reduce((a,p)=>a+p.x,0)/n;atlas.z=pin.items.reduce((a,p)=>a+p.z,0)/n;
  const rx=Math.max(1,...pin.items.map(p=>Math.abs(p.x-atlas.x))),rz=Math.max(1,...pin.items.map(p=>Math.abs(p.z-atlas.z)));
  const fit=Math.min((atlas.w/2-24)/rx,(atlas.h/2-24)/rz);
  atlas.zoom=Math.min(30,Math.max(atlas.zoom*1.3,Math.min(fit,5.4)/atlas.base));atlas.dirty=true;return
 }
 const poi=pin?.items[0],name=poi&&(poi.label||atlasTypes[poi.type][0]);
 if(job!=='free'){navHint.textContent=name||'Маршрут задания';return}
 const x=poi?.x??(atlas.x+(u-atlas.w/2)/atlas.scale),z=poi?.z??(atlas.z+(v-atlas.h/2)/atlas.scale);
 let best=null,score=Infinity;
 for(let ring=0;ring<=32;ring+=2)for(let k=0;k<(ring?24:1);k++){
  const a=k*Math.PI/12,xx=x+ring*Math.cos(a),zz=z+ring*Math.sin(a);
  if(!isLand(xx,zz)||blocked(xx,zz,.65))continue;
  const cost=ring+(poi||isRoad(xx,zz)?0:driving?12:1);
  if(cost<score){score=cost;best={x:xx,z:zz}}
 }
 if(!best){navHint.textContent='Выбери участок на суше';return}
 waypoint=poi?{...best,market:!!poi.market,label:name}:best;showAtlas(false);message(name?'Маршрут · '+name:'Метка установлена',2)
};
const keyOwners=new Map(),touchSteer={id:null,value:0};
function setAction(k,id,down){
 let owners=keyOwners.get(k);if(!owners){owners=new Set();keyOwners.set(k,owners)}
 if(down)owners.add(id);else owners.delete(id);keys[k]=owners.size>0;
 root.querySelectorAll('[data-k="'+k+'"]').forEach(el=>el.classList.toggle('active',keys[k]));
}
root.querySelectorAll('[data-k]').forEach(b=>{
 const k=b.dataset.k;
 b.onpointerdown=e=>{e.preventDefault();e.stopPropagation?.();initAudio();if(panel||transition)return;if(arrestScene){resistNow();if(arrestScene)return}try{b.setPointerCapture(e.pointerId)}catch{};setAction(k,'p'+e.pointerId,true)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>setAction(k,'p'+e.pointerId,false);
});
const steerEl=root.querySelector('.steer-pad'),steerKnob=root.querySelector('.steer-knob');
function showSteer(value){
 touchSteer.value=value;
 if(steerKnob)steerKnob.style.left=(50-value*42)+'%';
 if(steerEl){steerEl.setAttribute('aria-valuenow',String(Math.round(-value*100)));steerEl.classList.toggle('active',touchSteer.id!==null)}
}
function steerMove(e){
 const r=steerEl.getBoundingClientRect(),x=clamp(1-2*(e.clientX-r.left)/r.width,-1,1);
 showSteer(Math.abs(x)<.055?0:Math.sign(x)*(Math.abs(x)-.055)/.945);
}
steerEl?.addEventListener('pointerdown',e=>{if(!driving||transition||panel||arrestScene||touchSteer.id!==null)return;e.preventDefault();e.stopPropagation();touchSteer.id=e.pointerId;try{steerEl.setPointerCapture(e.pointerId)}catch{};steerMove(e);initAudio()});
steerEl?.addEventListener('pointermove',e=>{if(touchSteer.id===e.pointerId)steerMove(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])steerEl?.addEventListener(type,e=>{if(touchSteer.id===e.pointerId){touchSteer.id=null;showSteer(0)}});
function clearKeys(){precision=false;if(cursorAim)placeCursor(null);guardId=null;if(player){player.guard=false;player.fist=null;player.velX=player.velZ=0;player.lean=0}releaseRear();keys={};keyOwners.clear();touchSteer.id=null;showSteer(0);firePointer=null;fireDrag=null;dragCam=null;joy.x=joy.y=0;joy.id=null;const stick=root.querySelector('.stick');if(stick)stick.style.transform='translate(0px,0px)';root.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))}
const joyEl=root.querySelector('.joystick');
function joyMove(e){const r=joyEl.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,lim=r.width*.34,d=Math.hypot(x,y),k=d>lim?lim/d:1;joy.x=x*k/lim;joy.y=y*k/lim;root.querySelector('.stick').style.transform='translate('+Math.round(x*k)+'px,'+Math.round(y*k)+'px)'}
joyEl?.addEventListener?.('pointerdown',e=>{if(driving||transition||panel||joy.id!==null||arrestScene?.age>=1.6)return;e.preventDefault();e.stopPropagation?.();joy.id=e.pointerId;joy.heading=walkYaw??cameraState?.a??player.a;try{joyEl.setPointerCapture(e.pointerId)}catch{};joyMove(e);initAudio()});
joyEl?.addEventListener?.('pointermove',e=>{if(joy.id===e.pointerId)joyMove(e)});
for(let name of ['pointerup','pointercancel','lostpointercapture'])joyEl?.addEventListener?.(name,e=>{if(joy.id===e.pointerId){joy.x=joy.y=0;joy.id=null;root.querySelector('.stick').style.transform='translate(0px,0px)'}});
window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();save()}});window.addEventListener('pagehide',()=>{clearKeys();save()});window.addEventListener('orientationchange',()=>{clearKeys();dragCam=null});
const keyboard={ArrowUp:'go',KeyW:'go',ArrowDown:'back',KeyS:'back',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand',ShiftLeft:'sprint',ShiftRight:'sprint'};
function cycleCamera(){
 lookPitch=0;aimPitch=0;
 if(!driving&&!transition){walkYaw=player.a;cameraState=null;cameraOrbit=0;message('Камера снова за персонажем',1.7);sfx('select');return}
 cameraMode=(cameraMode+1)%5;cameraState=null;cameraOrbit=0;save();message('Камера: '+['обзор сзади','низкая','высокая','капот','за рулём'][cameraMode],1.7);sfx('select')
}
let dragCam=null;
let lookPitch=0,lockPending=false,hadLock=false;
let hoverLook=false,precision=false,lastPointer=null;
function pcView(){return hoverLook||mouseLocked()}
function setHoverLook(on){
 hoverLook=on;lastPointer=null;precision=false;
 root.classList.toggle('mouse-look',pcView());
 if(on){placeCursor(null);dragCam=null}
 else if(!mouseLocked())lookPitch=0
}
function pointerLook(e){
 if(e.pointerType!=='mouse'||mouseLocked()||panel||mapOpen||shot||transition||arrestScene||document.hidden)return;
 if(!hoverLook)setHoverLook(true);
 const dx=Number.isFinite(e.movementX)?e.movementX:lastPointer?e.clientX-lastPointer.x:0;
 const dy=Number.isFinite(e.movementY)?e.movementY:lastPointer?e.clientY-lastPointer.y:0;
 lastPointer={x:e.clientX,y:e.clientY};
 mouseLook({movementX:dx,movementY:dy})
}
function desktopClick(e){
 if(!mouseLocked()&&(lastCanvasPointer!=='mouse'||e.sourceCapabilities?.firesTouchEvents))return;
 if(panel||mapOpen||shot||transition||arrestScene)return;
 if(!pcView())setHoverLook(true);
 if(!mouseLocked()&&canvas.requestPointerLock&&(e.button===0||e.button===2))captureLook();
 if(driving)return;
 if(e.button===2){
  if(equipped){precision=true;if(!aiming)toggleAim();aimPitch=lookPitch}
  else if(!player.fist)player.guard=true;
  return
 }
 mouseShot(e)
}
function desktopRelease(e){
 if(e.button===0)releaseMouse();
 if(e.button===2){precision=false;if(guardId===null)player.guard=false}
}
function mouseLocked(){return document.pointerLockElement===canvas}
function unlockLook(){
 lockPending=false; setHoverLook(false);
 if(mouseLocked())document.exitPointerLock?.()
}
function lockFailure(){
 lockPending=false;message('Камера следует за мышью в пределах окна',2)
}
function captureLook(){
 if(panel||mapOpen||shot||lockPending||mouseLocked())return;
 if(!canvas.requestPointerLock){lockFailure();return}
 lockPending=true;
 try{canvas.requestPointerLock()?.catch?.(()=>{if(lockPending)lockFailure()})}catch{lockFailure()}
}
function lockChanged(){
 const locked=mouseLocked();
 if(locked&&!hadLock&&(!lockPending||panel||mapOpen||shot||document.hidden)){unlockLook();return}
 lockPending=false;
 if(locked){
  dragCam=null;placeCursor(null);if(!hoverLook)lookPitch=aiming?aimPitch:0;
  if(!driving)walkYaw=walkYaw??player.a
 }else if(hadLock){clearKeys();setHoverLook(false);cameraOrbit=0;cameraState=null}
 root.classList.toggle('mouse-look',locked);hadLock=locked
}
function mouseLook(e){
 if(!pcView()||panel||shot||mapOpen||arrestScene||transition)return;
 const gain=precision?.00145:aiming?.0021:.0033,dx=(e.movementX||0)*gain,dy=(e.movementY||0)*gain;
 if(driving)cameraOrbit=turn(0,cameraOrbit-dx);
 else walkYaw=(walkYaw??player.a)-dx;
 lookPitch=clamp(lookPitch-dy,-.64,.42);
 if(aiming)aimPitch=lookPitch
}
document.addEventListener('pointerlockchange',lockChanged);
document.addEventListener('pointerlockerror',()=>{if(lockPending)lockFailure()});
document.addEventListener('mousemove',e=>{if(mouseLocked())mouseLook(e)});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&hoverLook)setHoverLook(false)},true);
canvas.addEventListener('wheel',e=>{
 if(weaponLocked()||mapOpen||shot||!e.deltaY||e.ctrlKey)return;
 e.preventDefault();selectWeapon(weaponIndex+Math.sign(e.deltaY))
},{passive:false});
window.addEventListener('blur',unlockLook);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let lastCanvasPointer='mouse';
canvas.addEventListener('mousedown',desktopClick);
window.addEventListener('mouseup',desktopRelease);
canvas.addEventListener('mouseleave',()=>{if(!mouseLocked()){desktopRelease({button:2});releaseMouse();lastPointer=null;precision=false;if(cursorAim)placeCursor(null)}});
canvas.addEventListener('pointerdown',e=>{lastCanvasPointer=e.pointerType||'mouse';if(mouseLocked()||panel||dragCam||mapOpen||transition||(typeof arrestScene!=='undefined'&&arrestScene))return;
 if(e.pointerType==='mouse')return;
 if(cursorAim)placeCursor(null);
 fireDrag=null;dragCam={x:e.clientX,y:e.clientY,pitch:aimPitch,orbit:cameraOrbit,walkYaw:walkYaw??player.a,onFoot:!driving&&!transition,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){pointerLook(e);return}if(dragCam?.id===e.pointerId){const delta=(e.clientX-dragCam.x)*(aiming?.006:.010);if(dragCam.onFoot){if(aiming)dragSight(dragCam,e);else walkYaw=dragCam.walkYaw-delta}else cameraOrbit=clamp(dragCam.orbit-delta,-Math.PI,Math.PI)}});
for(let name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(name==='pointercancel')releaseMouse();if(dragCam?.id===e.pointerId)dragCam=null})

function desktopDown(e){
 const k=e.code;
 if(e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
 if(shot){if(k==='Escape'&&!e.repeat)photoMode(false);return}
 if(panel){
  if(k==='Escape'&&!e.repeat){if(panel==='broadcast')radioAction(['dial','fork'].includes(screenMode)?'abort':'back');else closePanel()}
  return
 }
 if(mapOpen){if(k==='Escape'||k==='Tab'||k==='KeyM'){e.preventDefault();if(!e.repeat)showAtlas(false)}return}
 if(!keyboard[k]&&!/^(Key[LBEFGRTQXHCMJ]|Digit[1-4]|Escape|Tab)$/.test(k))return;
 e.preventDefault();if(e.repeat)return;
 initAudio();
 if(arrestScene&&k==='Space'){resistNow();return}
 if(k==='KeyJ'&&episode){jamScan();return}
 if(k==='KeyQ'||k==='Space'&&!driving){
  if(!weaponLocked()&&firePointer===null){firePointer=k;fireWeapon()}return
 }
 if(keyboard[k]){setAction(keyboard[k],'k'+k,true);return}
 if(transition||arrestScene)return;
 if(k.startsWith('Digit'))selectWeapon(Number(k[5])-1);
 switch(k){
  case 'KeyL':if(mouseLocked())unlockLook();else captureLook();break;
  case 'KeyE':if(!driving&&!shopAtPlayer()&&nearVehicle()&&!atTill()&&!getContact()&&Math.hypot(player.x-clinic.x,player.z-clinic.z)>=6)enter();else interact();break;
  case 'KeyF':if(driving||nearVehicle())enter();else interact();break;
  case 'KeyG':refuel();break;
  case 'KeyR':if(equipped)reloadWeapon();else toggleWeapon();break;
  case 'KeyT':reloadWeapon();break;
  case 'KeyX':if(equipped)toggleAim();else if(!weaponLocked()&&!player.fist)player.guard=true;break;
  case 'KeyH':horn();break;
  case 'KeyB':if(driving&&rearPointer===null){rearPointer=k;rearHeld=true}break;
  case 'KeyC':cycleCamera();break;
  case 'Tab':case 'KeyM':showAtlas(true);break;
  case 'Escape':openPanel('jobs');break
 }
}
function desktopUp(e){
 const k=e.code;
 if(k==='KeyX'&&guardId===null)player.guard=false;
 if(k==='KeyB'&&rearPointer===k)releaseRear();
 if(firePointer===k)firePointer=null;
 if(keyboard[k])setAction(keyboard[k],'k'+k,false)
}
window.addEventListener('keydown',desktopDown);
window.addEventListener('keyup',desktopUp);

function local(out,c,x,y,z,w,h,d,col){
if(c.model){const m=profile(c);x*=m.w;w*=m.w;z*=m.l;d*=m.l;y=.18+(y-.18)*m.h;h*=m.h}
let cs=Math.cos(c.a),sn=Math.sin(c.a);
box(out,c.x+x*cs+z*sn,y,c.z-x*sn+z*cs,w,h,d,col,c.a);
}
function localMesh(out,c,verts,faceset,col,material=null,smooth=false){
 const m=c.model?profile(c):{w:1,h:1,l:1}, vv=verts.map(v=>{const x=v[0]*m.w,z=v[2]*m.l;return[x,.18+(v[1]-.18)*m.h,z]}),mins=[0,1,2].map(k=>Math.min(...vv.map(v=>v[k]))),maxs=[0,1,2].map(k=>Math.max(...vv.map(v=>v[k]))),mid=mins.map((v,k)=>(v+maxs[k])*.5),sz=mins.map((v,k)=>Math.max(.002,maxs[k]-v)),cs=Math.cos(c.a),sn=Math.sin(c.a);
 mesh(out,c.x+mid[0]*cs+mid[2]*sn,mid[1],c.z-mid[0]*sn+mid[2]*cs,sz[0],sz[1],sz[2],col,c.a,vv.map(v=>v.map((q,k)=>(q-mid[k])*2/sz[k])),faceset,material??(c.model&&(col===c.col||col==='#726359')?8:null),smooth);
}
function loft(out,c,stations,col){
 const verts=[],fac=[],N=8;
 for(let [z,w,bottom,top] of stations){const h=top-bottom;verts.push(
 [-w*.76,bottom,z],[w*.76,bottom,z],[w,bottom+h*.27,z],[w,top-h*.22,z],[w*.83,top,z],[-w*.83,top,z],[-w,top-h*.22,z],[-w,bottom+h*.27,z])}
 fac.push([...Array(N)].map((_,i)=>i),[...Array(N)].map((_,i)=>(stations.length-1)*N+i));
 for(let k=0;k<stations.length-1;k++)for(let i=0;i<N;i++){const j=(i+1)%N;fac.push([k*N+i,k*N+j,(k+1)*N+j,(k+1)*N+i])}
 localMesh(out,c,verts,fac,col)
}
function roundedLoft(out,c,stations,col,N=16,material=null,roof=null){
 const verts=[],fac=[],roofFaces=[],pow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
 for(let [z,w,bottom,top,round=.73] of stations){const h=(top-bottom)*.5,mid=(top+bottom)*.5;for(let i=0;i<N;i++){const a=i*2*Math.PI/N;verts.push([w*pow(Math.cos(a),round),mid+h*pow(Math.sin(a),round),z])}}
 fac.push([...Array(N)].map((_,i)=>i),[...Array(N)].map((_,i)=>(stations.length-1)*N+i));
 for(let k=0;k<stations.length-1;k++)for(let i=0;i<N;i++){
 const j=(i+1)%N,face=[k*N+i,k*N+j,(k+1)*N+j,(k+1)*N+i],mid=Math.sin((i+.5)*2*Math.PI/N);
 const side=Math.sign(Math.cos((i+.5)*2*Math.PI/N))||1;
 if(c.model&&material===8&&stations.length>=12&&k>=5&&k<7&&Math.abs(Math.cos((i+.5)*2*Math.PI/N))>.64&&mid<.73&&mid>-.58&&(c.missingDoors?.[side]||doorAngle(c,side)>.01))continue;
 if(c.model&&material===8&&stations.length>=12&&k>=4&&k<8&&mid>.73)continue;
 if(roof&&k>=roof.start&&k<roof.end&&mid>.52)roofFaces.push(face);else fac.push(face)
 }
 if(material===8&&stations.length>=12&&c.scars?.length)shapeDamage(out,c,verts,fac);
 localMesh(out,c,verts,fac,col,material,true);if(roofFaces.length)localMesh(out,c,verts,roofFaces,roof.col,8,true);
}
function shapeDamage(out,c,verts,faces){
 for(const p of c.scars){
  const axis=p.side?0:2,k=2-axis;
  for(const v of verts){
   if(v[axis]*p.s<(p.side?.88:1.75))continue;
   const f=1-((v[k]-p.t)/(p.shot?.52:1.07))**2-((v[1]-p.y)/.64)**2;
   if(f>0)v[axis]-=p.s*p.depth*f*f
  }
 }
 if(Math.abs(c.x-player.x)+Math.abs(c.z-player.z)>32)return;
 // Project onto the deformed triangles in body space. The contact box is wider than the paint.
 for(const p of c.scars){
  if(!p.shot)continue;
  const axis=p.side?0:2,k=2-axis;
  const key=[c.front,c.rear,c.side,c.door>.01,c.driverDoor>.01,c.missingDoors?.[1],c.missingDoors?.[-1],c.scars.length,c.scars[0]===p].join("/");
  if(p.surface===key){for(const [ring,color] of p.rings)panelMesh(out,c,ring,color);continue}
  p.rings=[];p.surface=key;
  let best=0,du=0,dv=0;
  for(const face of faces){
   const A=verts[face[0]];
   if(A[axis]*p.s<.45)continue;
   for(let j=2;j<face.length;j++){
    const B=verts[face[j-1]],C=verts[face[j]],x=B[k]-A[k],y=B[1]-A[1],u=C[k]-A[k],v=C[1]-A[1],det=x*v-y*u;
    if(Math.abs(det)<.00001)continue;
    const b=((p.t-A[k])*v-(p.y-A[1])*u)/det,h=((p.y-A[1])*x-(p.t-A[k])*y)/det;
    if(b<0||h<0||b+h>1.00001)continue;
    const l=B[axis]-A[axis],r=C[axis]-A[axis],dist=(A[axis]+b*l+h*r)*p.s;
    if(dist>best){best=dist;du=(l*v-r*y)/det;dv=(r*x-l*u)/det}
   }
  }
  if(best<.6||Math.abs(du)+Math.abs(dv)>2)continue;
  for(const edge of [true,false]){
   const ring=[];
   for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7,d=edge?(i%2?.052:.067):.036,x=d*Math.cos(a),y=d*Math.sin(a);
    const q=[0,p.y+y,0];q[k]=p.t+x;q[axis]=p.s*(best+(edge?.009:.015))+du*x+dv*y;ring.push(q)
   }
   const color=edge?'#999691':'#111619';p.rings.push([ring,color]);panelMesh(out,c,ring,color)
  }
 }
}
function panelMesh(out,c,verts,col){localMesh(out,c,verts,[[...verts.keys()]],col)}
function bodyShell(out,c,body,frontD,rearD){
 const sporty=c.model==='sport',tall=c.model==='wagon'||c.model==='compact',rear=-2.56+rearD,front=2.57-frontD;
 const L=14,hood=sporty?1.14:1.25,tail=tall?1.18:1.26;
 // Gradually tapered bonnet, wheel housings and rounded rear rather than blocks.
 roundedLoft(out,c,[
 [rear, .88,.58,.94,.87],[rear+.10,1.10,.44,1.09,.81],[rear+.27,1.31,.39,tail,.68],[-1.70,1.36,.63,tail+.018,.58],[-1.31,1.39,.51,tail+.04,.60],[-.86,1.35,.39,1.26,.66],[0,1.34,.40,1.26,.67],[.86,1.36,.40,1.25,.64],[1.35,1.40,.53,hood+.01,.60],[1.75,1.38,.64,hood,.62],[front-.28,1.26,.42,hood-.06,.72],[front-.10,1.10,.47,1.03,.82],[front,.86,.61,.90,.93]
 ],body,L,8);
 // dark undercarriage, curved wheel arch trim. 
 beveled(out,c,0,.32,0,1.82,.20,3.98,'#293237',.9,.98);
 for(let s of [-1,1]){
  local(out,c,s*1.17,.43,0,.18,.15,1.65,'#374148');
  for(let z of [-1.57,1.57]){
   let vs=[],fs=[];for(let i=0;i<=12;i++){let a=i*Math.PI/12;vs.push([s*1.356,.48+Math.sin(a)*.56,z+Math.cos(a)*.56],[s*1.381,.48+Math.sin(a)*.665,z+Math.cos(a)*.665])}
   for(let i=0;i<12;i++)fs.push([i*2,i*2+1,i*2+3,i*2+2]);localMesh(out,c,vs,fs,'#32383c',6,false)
  }
 }
 // Separate panes, roof and posts. Glass travels with the hinged door.
 const back=tall?(c.model==='compact'?-2.02:-2.25):sporty?-1.98:-1.64;
 const backTop=tall?back+.31:sporty?-.69:-.99,frontTop=sporty?.25:tall?.60:.47;
 const forward=sporty?1.32:1.13,roofY=tall?2.10:1.99;
 const top=roofY-.092,base=1.20,b=1.16,t=tall?1.025:.975,post=sporty?-.55:-.39;
 // Single planes have no inside. Use local outward winding, independent of world coordinates.
 const pane=(v,col='#bad9de',mat=18,reverse=false)=>localMesh(out,c,v,[reverse?[3,2,1,0]:[0,1,2,3]],col,mat);
 roundedLoft(out,c,[[backTop-.065,t*.95,top-.026,top+.035,.45],[backTop+.12,t+.035,top,roofY,.43],[frontTop-.13,t+.035,top,roofY,.43],[frontTop+.052,t*.96,top-.024,top+.034,.45]],body,12,8);
 for(const [low,high] of [[back,backTop],[forward,frontTop]]){
  if(!c.glass?.[low>0?'front':'rear'])pane([[-b,base,low],[b,base,low],[t,top,high],[-t,top,high]],undefined,18,low<0);
  local(out,c,0,top,high,2*t,.056,.067,'#222a30')
 }
 for(const s of [-1,1]){
  const side=(a,d,A,D,color,material)=>pane([[s*b,base,a],[s*b,base,d],[s*t,top,D],[s*t,top,A]],color,material,s>0);
  const gap=c.missingDoors?.[s]||doorAngle(c,s)>.01;
  side(back,back+.20,backTop,backTop+(sporty?.04:.13),body,8);
  side(back+.20,post-.05,backTop+(sporty?.04:.13),post-.05);
  side(post-.05,post+.05,post-.05,post+.05,'#202830',0);
  if(!gap&&!c.glass?.[s>0?'left':'right'])side(post+.05,forward-.095,post+.05,frontTop-.08);
  side(forward-.095,forward,frontTop-.08,frontTop,body,8);
  if(tall)side(-1.38,-1.30,-1.38,-1.30,'#252c31',0);
  local(out,c,s*1.16,base,-.32,.04,.046,2.95,sporty?'#262b31':'#a3aeb3');
  local(out,c,s*1.33,.86,post,.024,.44,.037,'#3b454d');
  if(!gap)local(out,c,s*1.352,1.035,-.26,.054,.052,.23,'#c7c9c4');
  local(out,c,s*1.336,.67,.0,.028,.045,2.64,'#82959b');
  beveled(out,c,s*1.40,1.23,.67,.36,.19,.38,body,.78,.87);
 }

 // Nose vents and hood seams visually follow curved shell instead of a separate slab.
 for(let side of [-1,1])local(out,c,side*.73,hood-.003,1.62-frontD,.022,.013,.78,'#5d6162');
 if(tall)beveled(out,c,0,roofY-.04,-2.05,1.65,.085,.38,body,.78,.85);
}

function cabin(out,c,dist){
 const tall=['compact','wagon'].includes(c.model),sport=c.model==='sport';
 const trim=c.cop?'#374453':sport?'#713639':c.model==='sedan'?'#755445':tall?'#485057':'#524539';
 const leather='#21292e',silver='#96a3a5';
 local(out,c,0,.53,0,2.28,.12,2.68,leather);
 local(out,c,0,1.13,.83,2.26,.27,.54,'#2d3539');
 if(!sport)local(out,c,0,1.16,-1.12,2.12,.54,.27,trim);
 for(const s of [-1,1]){
  local(out,c,s*.53,1.02,-.29,.77,.71,.22,trim);
  local(out,c,s*.53,1.49,-.29,.43,.28,.19,leather);
  if(dist>23)continue;
  local(out,c,s*.53,.69,.05,.79,.19,.78,trim);
  for(const k of [-1,1])local(out,c,s*.53+k*.34,1.04,-.18,.117,.65,.16,leather);
  local(out,c,s*.53,1.36,-.29,.21,.17,.052,silver);
  if(!sport)local(out,c,s*.53,1.48,-1.10,.41,.22,.21,trim);
 }
 if(dist>23)return;
 local(out,c,0,.82,.22,.26,.39,1.13,leather);
 local(out,c,0,1.14,.55,.37,.18,.033,'#66929a');
 local(out,c,.53,1.26,.63,.54,.12,.17,leather);
 local(out,c,0,tall?1.91:1.81,.57,.39,.117,.07,leather);
 local(out,c,0,tall?1.91:1.81,.529,.34,.085,.018,silver);
 const rim=[],faces=[],spin=(c.steer||0)*1.3;
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8+spin,j=2*i,n=(j+2)%32;
  for(let r of [.225,.283])rim.push([.53+r*Math.cos(a),1.19+r*Math.sin(a),.489+r*.22*Math.sin(a)]);
  faces.push([j,j+1,n+1,n]);
  if(i%8===0)panelMesh(out,c,[[.53,1.15,.49],[.53,1.23,.49],rim[j+1],rim[j]],silver)
 }
 localMesh(out,c,rim,faces,'#171c1e',0);
 local(out,c,.53,1.19,.48,.21,.17,.055,leather)
}
function driverLook(c){if(c.ambulance)return {col:'#168787',skin:'#e3ae82'};
 const i=cars.indexOf(c)+1;
 return c.cop?{col:'#344b69',skin:'#d6ae88'}:{
  col:['#82513d','#506976','#ba904b','#777e8d','#496953','#683b45'][i%6],
  skin:['#d6ae88','#b78462','#946246','#ebbb99','#cd9672'][i%5]}
}
function driverSeat(c){
 const center=engine.centralSeat?.(c);
 return personAt(c,1,center?.31:0,center?0:.53*profile(c).w)
}
function drawOccupants(out,c,loaded){
 const dist=Math.hypot(c.x-player.x,c.z-player.z);
 if(dist>42)return;
 signalLamps(out,c);
 if(loaded&&!loaded.concept){
  const first=out.length,old=foundationHeight;foundationHeight=0;
  try{cabin(out,c,dist)}finally{foundationHeight=old}
  alignCar(out,first,c,loaded.pose,[])
 }
 const changing=transition?.car===c;
 const hero=driving===c;
 if(changing||hero&&arrestScene||!hero&&(!c.hasDriver||c.officer))return;
 const actor=hero?player:{...driverLook(c),slump:c.slump,flinch:c.flinch,nerves:c.crash||c.nerves},point=driverSeat(c);
 if(c.ambulance&&rescue?.car===c&&!hero)engine.seat?.(medicAt(c,1),c,personAt(c,-1,0,.42),1);
 if(engine.seat?.(actor,c,point,1))return;
 // Distant occupants stay in the shared geometry batch.
 const first=out.length,old=foundationHeight,m=profile(c);
 foundationHeight=0;
 try{
  local(out,c,.53,1.16,0,.69,.61,.32,actor.col);
  beveled(out,c,.53,1.59,0,.34,.42,.34,actor.skin||'#c7ab90');
  local(out,c,.53,1.78,0,.35,.12,.36,'#41362e')
 }finally{foundationHeight=old}
 alignCar(out,first,c,chassis(c),[])
}
function drawFarCar(out,c,ranges){
 const m=profile(c),body=c.hp<20?'#726359':c.col;
 roundedLoft(out,c,[[-2.50,.97,.45,1.0],[-2.28,1.29,.40,1.20],[0,1.35,.39,1.25],[2.30,1.27,.42,1.15],[2.51,.94,.48,.96]],body,8,8);
 roundedLoft(out,c,[[-(c.model==='wagon'?2.15:1.5),.90,1.12,1.24],[-.88,1.03,1.12,1.96],[.48,1.06,1.12,1.96],[1.02,.91,1.12,1.25]],'#354d60',8,4,{start:1,end:2,col:body});
 
 for(let s of [-1,1]){for(let z of [-1.57,1.57]){let cs=Math.cos(c.a),sn=Math.sin(c.a),x=s*1.23*m.w,zz=z*m.l,first=out.length;ringsMesh(out,c.x+x*cs+zz*sn,wheelRadius(c),c.z-x*sn+zz*cs,.34,wheelRadius(c)*2,wheelRadius(c)*2,'#191f24',c.a,[[-1,1],[1,1]],10,'x');ranges.push([first,out.length])}local(out,c,s*.86,.95,-2.43,.67,.23,.09,'#b64741')}
 for(let sign of [-1,1]){local(out,c,sign*.84,.93,2.40,.64,.20,.10,'#e5e0cb');local(out,c,sign*1.14,.73,0,.05,.05,2.40,'#8e9ba1')}local(out,c,0,.64,2.44,1.65,.18,.10,'#353e44');if(c.cop)local(out,c,0,2.12,-.25,1.5,.20,.37,c.pursuit?(Math.sin(elapsed*18)>0?'#ec5a57':'#7ecfff'):'#506171')
}
function wheelRadius(c){return c.model==='compact'?.35:c.model==='sport'?.385:.39}
// Cache one local mesh per wheel style. Only the spokes rotate inside the tyre.
const wheelCache=new Map();
function wheel(out,c,x,z){
 const m=profile(c),side=Math.sign(x),flat=!!c.flats?.[(side>0?'L':'R')+(z>0?'F':'B')];
 const tier=graphics().mode,detail=tier==='eco'&&c!==driving?'traffic':tier;
 const key=c.model+':'+side+':'+detail+':'+flat;
 let part=wheelCache.get(key);
 if(!part){
  const vertices=[],radius=wheelRadius(c)*(flat?.83:1);
  const old=foundationHeight;let split;
  try{foundationHeight=0;split=buildWheel(vertices,c,side,radius,detail)}finally{foundationHeight=old}
  part={data:new Float32Array(vertices),radius,split:split??vertices.length};wheelCache.set(key,part)
 }
 const ca=Math.cos(c.a),sa=Math.sin(c.a),a=c.a+(z>0?(c.steer||0):0),ax=Math.cos(a),az=Math.sin(a);
 const wx=c.x+x*m.w*ca+z*m.l*sa,wz=c.z-x*m.w*sa+z*m.l*ca;
 const {data,radius,split}=part,cp=Math.cos(c.spin||0),sp=Math.sin(c.spin||0);
 for(let i=0;i<data.length;i+=12){
  let y=data[i+1],v=data[i+2],ny=data[i+8],nz=data[i+9];
  if(i>=split){
   const h=y-radius;y=radius+cp*h-sp*v;v=sp*h+cp*v;
   const tmp=ny;ny=cp*tmp-sp*nz;nz=sp*tmp+cp*nz
  }
  out.push(wx+ax*data[i]+az*v,y,wz-az*data[i]+ax*v,data[i+3],data[i+4],data[i+5],data[i+6],
   ax*data[i+7]+az*nz,ny,-az*data[i+7]+ax*nz,data[i+10],data[i+11])
 }
}
function buildWheel(out,c,side,radius,detail){
 const m=profile(c),wx=0,wz=0,a=0,ax=1,az=0,spin=0,width=.34*m.w/.78;

 ringsMesh(out,wx,radius,wz,width,radius*2,radius*2,'#191f24',a,detail==='high'?[[-1,.81],[-.76,.94],[-.35,1],[.35,1],[.76,.94],[1,.81]]:[[-1,.82],[-.57,1],[.57,1],[1,.82]],graphics().mode==='eco'?10:graphics().mode==='balanced'?14:20,'x');
 const hx=wx+side*ax*(width*.52),hz=wz+side*az*(width*.52),rim=wheelRadius(c)*1.33;
 if(detail==='traffic'){
  ringsMesh(out,hx,radius,hz,.045,rim,rim,'#9b9e9c',a,[[-1,1],[1,.94]],8,'x');
  ringsMesh(out,hx+side*ax*.025,radius,hz+side*az*.025,.026,rim*.68,rim*.68,'#303a3e',a,[[-1,1],[1,1]],8,'x');return
 }
 ringsMesh(out,hx,radius,hz,.045,rim,rim,'#9b9e9c',a,[[-1,1],[1,.94]],16,'x');
 ringsMesh(out,hx+side*ax*.025,radius,hz+side*az*.025,.026,rim*.79,rim*.79,'#303a3e',a,[[-1,1],[1,1]],16,'x');
 ringsMesh(out,hx+side*ax*.035,radius,hz+side*az*.035,.05,rim*.32,rim*.32,'#7c8585',a,[[-1,1],[1,1]],10,'x');
 const spokes=({compact:6,sedan:8,wagon:5,sport:10,police:7})[c.model]||5;
 const split=out.length;
 const hub={x:hx+side*ax*.043,z:hz+side*az*.043,a},v=[],f=[];
 for(let i=0;i<spokes;i++){
  const t=spin+i*Math.PI*2/spokes,j=v.length;
  for(const [r,b] of [[.13,-.29],[.13,.29],[.46,.22],[.46,.035]]){
   v.push([0,radius+Math.cos(t+b)*rim*r,Math.sin(t+b)*rim*r])
  }
  f.push([j,j+1,j+2,j+3])
 }
 localMesh(out,hub,v,f,c.cop?'#77828a':c.model==='sport'?'#abb0b3':'#cad0ce',8);
 return split
}
function doorAngle(c,s){return s===1&&c.driverDoor?c.driverDoor:c.doorSide===s?c.door||0:0}
function drawDoor(out,c,s,body){
 const m=profile(c),hingeX=s*1.35*m.w,hingeZ=.75*m.l,cs=Math.cos(c.a),sn=Math.sin(c.a),hx=c.x+hingeX*cs+hingeZ*sn,hz=c.z-hingeX*sn+hingeZ*cs;
 const ang=c.a-s*doorAngle(c,s),d=.78*m.l,dx=hx-Math.sin(ang)*d,dz=hz-Math.cos(ang)*d;
 box(out,dx,.98*m.h,dz,.11,.73*m.h,1.56*m.l,body,ang);
 if(!c.glass?.[s>0?'left':'right'])box(out,dx,1.59*m.h+.04,dz,.02,.57*m.h,1.55*m.l,'#bad9de',ang,18);
 box(out,dx,1.88*m.h+.04,dz,.11,.07,1.58*m.l,body,ang);
 box(out,dx+s*Math.cos(ang)*.073,1.08*m.h,dz-s*Math.sin(ang)*.073,.10,.045,.30,'#cbd1d1',ang);
}

function plate(out,c,end,offset){
 const start=out.length,id=cars.indexOf(c)&31;
 local(out,c,0,end>0?.72:.76,end*2.675+offset,.86,.206,.026,'#ffffff');
 for(let i=start;i<out.length;i+=12){
  const j=(i-start)/12,face=Math.floor(j/6);
  if(face!==(end>0?1:0))continue;
  const point=corner[faces[face][[0,1,2,0,2,3][j%6]]];
  out[i+6]=16;out[i+10]=(id%4+.5+point[0]*end*.493)/4;
  out[i+11]=1-(Math.floor(id/4)+.5-point[1]*.476)/8
 }
}
// Sample the surface under the four contact patches. All lengths are metres.
function tyreHeight(x,z){
 const kind=roadKind(x,z);
 return groundHeight(x,z)+(kind==='road'?.064:kind==='sidewalk'?.035:-.029)
}
function chassis(c,halfTrack=1.23*profile(c).w,halfBase=1.57*profile(c).l,center=0){
 const cs=Math.cos(c.a),sn=Math.sin(c.a);
 function at(x,z){return tyreHeight(c.x+cs*x+sn*z,c.z-sn*x+cs*z)}
 const fl=at(halfTrack,center+halfBase),fr=at(-halfTrack,center+halfBase);
 const rl=at(halfTrack,center-halfBase),rr=at(-halfTrack,center-halfBase);
 const along=(fl+fr-rl-rr)/(4*halfBase),across=(fl+rl-fr-rr)/(4*halfTrack);
 const pitch=-Math.atan(along),roll=Math.atan(across*Math.cos(pitch));
 const y=(fl+fr+rl+rr)*.25-center*along;
 return {y:y+(c.visualBounce||0),pitch:pitch-(c.visualPitch||0),roll:roll+(c.visualRoll||0),roadPitch:pitch,roadRoll:roll,along,across}
}
// The legacy builder emits yawed vertices. Rotate them together around the chassis,
// including their normals. Wheels follow the road separately from the sprung body.
function alignCar(out,start,c,pose,ranges){
 const C=Math.cos(c.a),S=Math.sin(c.a);
 function rotate(from,to,pitch,roll,base){
  const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  for(let i=from;i<to;i+=12){
   for(let j=0;j<=7;j+=7){
    const k=i+j,x=out[k]-(j?0:c.x),z=out[k+2]-(j?0:c.z),y=out[k+1];
    const u=C*x-S*z,v=S*x+C*z,h=sr*u+cr*y;
    const a=cr*u-sr*y,b=sp*h+cp*v;
    out[k]=C*a+S*b+(j?0:c.x);out[k+1]=cp*h-sp*v+(j?0:base);out[k+2]=C*b-S*a+(j?0:c.z)
   }
  }
 }
 let cursor=start;
 for(const [a,b] of ranges){
  rotate(cursor,a,pose.pitch,pose.roll,pose.y);
  rotate(a,b,pose.roadPitch,pose.roadRoll,pose.y);
  // Pick the supporting tyre vertex, including camber at terrain seams.
  let lowest=a;
  for(let i=a+12;i<b;i+=12)if(out[i+1]<out[lowest+1])lowest=i;
  const gap=out[lowest+1]-tyreHeight(out[lowest],out[lowest+2]);
  for(let i=a;i<b;i+=12)out[i+1]-=gap;
  cursor=b
 }
 rotate(cursor,out.length,pose.pitch,pose.roll,pose.y)
}
// Reuse local-space bodywork across matching cars. Animated parts stay separate.
const shellCache=new Map();
function emitShell(out,c,body,front,rear){
 if(fallback||front||rear||c.scars?.length||c.door>.01||c.driverDoor>.01||
    c.missingDoors?.[1]||c.missingDoors?.[-1]||c.glass&&(c.glass.left||c.glass.right||c.glass.front||c.glass.rear)){
  bodyShell(out,c,body,front,rear);return
 }
 const key=c.model+'|'+body;
 let data=shellCache.get(key);
 if(!data){
  const local=[];
  bodyShell(local,{model:c.model,col:c.col,x:0,z:0,a:0},body,0,0);
  data=new Float32Array(local);
  if(shellCache.size>=24)shellCache.delete(shellCache.keys().next().value);
  shellCache.set(key,data)
 }
 const C=Math.cos(c.a),S=Math.sin(c.a);
 for(let i=0;i<data.length;i+=12){
  const x=data[i],z=data[i+2],nx=data[i+7],nz=data[i+9];
  out.push(c.x+C*x+S*z,data[i+1],c.z+C*z-S*x,data[i+3],data[i+4],data[i+5],data[i+6],
   C*nx+S*nz,data[i+8],C*nz-S*nx,data[i+10],data[i+11])
 }
}
function drawCar(out,c){
 if(Math.hypot(c.x-player.x,c.z-player.z)>115)return;
 const start=out.length,old=foundationHeight,ranges=[];
 foundationHeight=0;
 try{buildCar(out,c,ranges)}finally{foundationHeight=old}
 alignCar(out,start,c,chassis(c),ranges)
}
function buildCar(out,c,ranges){
const distance=Math.hypot(c.x-player.x,c.z-player.z);if(distance>graphics().carRange&&c!==driving)return;if(distance>graphics().carDetail&&c!==driving){drawFarCar(out,c,ranges);if(c.ambulance)ambulanceBody(out,c);return}
const frontD=Math.min(.48,(c.front||0)*.007),rearD=Math.min(.45,(c.rear||0)*.007),body=c.hp<20?'#726359':c.col;
if(fallback)ringsMesh(out,c.x,.16,c.z,3.12*profile(c).w,.025,5.35*profile(c).l,'#343c42',c.a,[[-1,1],[1,1]],12);
if(distance<(graphics().mode==='eco'?24:42)||c===driving)cabin(out,c,distance);
emitShell(out,c,body,frontD,rearD);if(c.ambulance)ambulanceBody(out,c);
if(distance<24){
 plate(out,c,1,-frontD);plate(out,c,-1,rearD);
 const hatch=c.model==='compact'||c.model==='wagon';
 for(let side of [-1,1]){
  local(out,c,side*1.35,.72,0,.042,.054,1.93,'#292f34');
  local(out,c,side*1.36,1.06,.40,.03,.046,.255,'#a9aca5');
  local(out,c,side*1.41,1.245,.503,.21,.096,.036,'#83979e');
 }
 local(out,c,0,.765,-2.681+rearD,.69,.115,.014,'#a6a99f');
 for(let i=-2;i<=2;i++)local(out,c,i*.106,.765,-2.694+rearD,.055,.091,.012,'#393d3b');
 local(out,c,0,1.002,-2.559+rearD,.16,.085,.044,'#b3b8b2');
 if(hatch)local(out,c,0,1.29,-2.25+rearD,.87,.038,.045,'#272e33');
 if(c===driving&&job==='shift'){
  local(out,c,0,2.28,-.32,1.06,.32,.50,'#c79651');
  for(let i=-1;i<=1;i++)local(out,c,i*.24,2.28,-.58,.11,.14,.026,'#343731')
 }
}
for(let s of [-1,1]){
 if(doorAngle(c,s)>.01&&!c.missingDoors?.[s]){drawDoor(out,c,s,body)}
 for(let z of [-1.57,1.57]){const first=out.length;wheel(out,c,s*1.23,z);ranges.push([first,out.length])}
 roundedLoft(out,{...c,x:c.x+Math.cos(c.a)*s*.78*profile(c).w,z:c.z-Math.sin(c.a)*s*.78*profile(c).w},[[2.44-frontD,.29,.89,1.08,.7],[2.53-frontD,.32,.91,1.07,.72],[2.57-frontD,.24,.94,1.05,.85]],c.front>55||c.brokenLights?.['F'+s]?'#695e55':'#f6e5ae',10,5);
 roundedLoft(out,{...c,x:c.x+Math.cos(c.a)*s*.79*profile(c).w,z:c.z-Math.sin(c.a)*s*.79*profile(c).w},[[-2.59+rearD,.24,.91,1.05,.85],[-2.53+rearD,.31,.89,1.07,.68],[-2.45+rearD,.28,.89,1.08,.7]],c.rear>60||c.brokenLights?.['B'+s]?'#664747':c===driving&&(c.brake>.1||keys.hand)?'#ff4331':'#c64c49',10,5);
 local(out,c,s*.99,.88,-2.57+rearD,.30,.08,.05,'#e1b46c');local(out,c,s*.58,.93,-2.59+rearD,.17,.10,.05,'#e4dfc8');

}
local(out,c,0,.84,2.49-frontD,1.13,.37,.14,'#26323a');
if(c.model==='sport'||c.model==='compact'){
 for(let j=0;j<3;j++)local(out,c,0,.81+j*.09,2.58-frontD,1.08,.029,.045,c.model==='sport'?'#565b60':'#a3aba9')
}else for(let i=-2;i<=2;i++)local(out,c,i*.18,.85,2.58-frontD,.045,.30,.045,'#9babb0');
if(distance<28){
 // Distinct running lights, including vertical tails on long roofs.
 const stopping=c.brake>.1||c===driving&&keys.hand||c.stall>0;
 if(c.rear<55&&(stopping||c.model==='sport'))local(out,c,0,1.04,-2.61+rearD,1.48,.052,.045,stopping?'#ff4330':'#ad3833');
 for(const s of [-1,1]){
  if(c.front<55&&!c.brokenLights?.["F"+s]){
   const length=c.model==='compact'?.33:.57;
   local(out,c,s*.79,1.054,2.573-frontD,length,.042,.034,c.cop?'#d8edff':'#fff4d8');
   if(c.model==='sport')local(out,c,s*1.04,.98,2.565-frontD,.047,.162,.042,'#fff4d8')
  }
  if(c.rear<55&&!c.brokenLights?.["B"+s]&&(c.model==='wagon'||c.model==='compact')){
   local(out,c,s*1.02,1.04,-2.51+rearD,.17,.34,.11,stopping?'#ff4331':'#a13338');
   local(out,c,s*1.02,1.08,-2.573+rearD,.17,.054,.018,'#e1d3b8')
  }
 }
}
if(distance<19){
 for(const side of [-1,1]){
  local(out,c,side*.85,.53,2.56-frontD,.31,.117,.045,'#1c292f');
  local(out,c,side*.85,.53,2.594-frontD,.20,.067,.032,'#d7e3de');
  local(out,c,side*1.35,.96,.93,.036,.076,.157,'#db9247');

 }
 if(c.model==='sport')local(out,c,.75,.39,-2.62+rearD,.30,.15,.17,'#898f92');
 if(c.model==='wagon')for(const z of [-1.21,.28])local(out,c,0,2.21,z,1.79,.09,.13,'#3b4347')
}
local(out,c,0,1.085,2.47-frontD,1.12,.055,.10,'#c7c5bd');
local(out,c,0,.72,2.60-frontD,.68,.22,.07,'#e1dfd0');
local(out,c,-.75,.39,-2.62+rearD,.30,.15,.17,'#898f92');

roundedLoft(out,c,[[2.35-frontD,1.19,.40,.65],[2.51-frontD,1.10,.41,.62],[2.61-frontD,.87,.45,.58]],c.front>25?'#564a43':'#313d45',10,6);
roundedLoft(out,c,[[-2.65+rearD,.90,.43,.59],[-2.55+rearD,1.13,.37,.65],[-2.35+rearD,1.23,.42,.67]],'#313d45',10,6);
local(out,c,0,.76,-2.61+rearD,.88,.25,.11,'#ddd9c6');
if(c.model==='sport')local(out,c,0,1.47,-2.06,2.62,.12,.43,body);
if(c.model==='wagon')for(let s of [-1,1])local(out,c,s*.77,2.16,-.45,.11,.12,2.13,'#27313a');
if(c.cop){local(out,c,0,2.17,-.24,1.85,.18,.38,'#283943');local(out,c,-.49,2.3,-.24,.79,.18,.38,c.pursuit&&Math.sin(elapsed*18)>0?'#ff7770':'#6f3030');local(out,c,.49,2.3,-.24,.79,.18,.38,c.pursuit&&Math.sin(elapsed*18)<0?'#7ecfff':'#274c99');for(let s of [-1,1])local(out,c,s*1.39,.88,0,.055,.28,4.1,'#3f79b8')}

if(c.hp<48)for(let i=0;i<(graphics().mode==='eco'?2:5);i++){let v=(elapsed*1.45+i*.48)%2.4;let dx=Math.sin(v*4)*.35,dz=1.5,cs=Math.cos(c.a),sn=Math.sin(c.a),size=.28+v*.42;ringsMesh(out,c.x+dx*cs+dz*sn,1.4+v,c.z-dx*sn+dz*cs,size,size,size,c.hp<20?'#43494d':'#818b8a',v,[[-1,.35],[-.25,1],[.45,.78],[1,.2]],7)}
}
function limb(out,p,A,B,r,col){
 const dir=norm(B.map((v,k)=>v-A[k])),X=norm(cross(Math.abs(dir[1])>.9?[1,0,0]:[0,1,0],dir)),Z=cross(dir,X),verts=[],f=[],N=8;
 for(let k=0;k<2;k++){const a=k?B:A;for(let i=0;i<N;i++){let t=i*2*Math.PI/N;verts.push(a.map((v,j)=>v+r*(Math.cos(t)*X[j]+Math.sin(t)*Z[j])*(k?.85:1)))}}
 f.push(Array.from({length:N},(_,i)=>N-1-i),Array.from({length:N},(_,i)=>N+i));for(let i=0;i<N;i++)f.push([i,(i+1)%N,(i+1)%N+N,i+N]);localMesh(out,p,verts,f,col,col==='#79614b'?15:14,true);
}
// Point-mass ragdoll. A fixed substep keeps limb constraints stable on slower phones.
function knockDown(p,c,speed,impulse=null){
 const a=c.a+(c.s<0?Math.PI:0),cs=Math.cos(a),sn=Math.sin(a);
 const sign=(p.x-c.x)*cs-(p.z-c.z)*sn>0?1:-1;
 const y=tyreHeight(p.x,p.z),points=[],links=[];
 const point=(u,h,r)=>{
  const x=p.x+u*cs,z=p.z-u*sn;
  const forward=Math.min(8,speed*.32)*(.64+h*.31),side=sign*(1.55+h*.76);
  if(impulse){
   // Feet lag the pelvis, shoulders tip and spin around the point of contact.
   const k=.48+.60*h,tip=(h-.8)*.72;
   const vx=impulse.x*k+sn*tip+cs*sign*tip,vz=impulse.z*k+cs*tip-sn*sign*tip;
   const vy=impulse.y*(.86+.17*h)+u*.8;
   points.push({x,y:y+h,z,r,px:x-vx/90,py:y+h-vy/90,pz:z-vz/90});return
  }
  points.push({x,y:y+h,z,r,px:x-(sn*forward+cs*side)/90,py:y+h-(1.4+Math.min(3,speed*.10)+.47*u)/90,pz:z-(cs*forward-sn*side)/90})
 };
 point(0,.84,.16);point(0,1.31,.17);point(0,1.63,.18);
 for(const side of [-1,1]){
  point(.14*side,.49,.108);point(.16*side,.14,.103);
  point(.234*side,1.30,.098);point(.31*side,1.04,.086);point(.35*side,.78,.08)
 }
 for(const [a,b,stiff=1] of [[0,1],[1,2],[0,2,.56],[0,3],[3,4],[0,8],[8,9],[1,5],[1,10],[5,6],[6,7],[10,11],[11,12],[5,10],[0,5],[0,10],[3,8,.28],[4,9,.09],[0,4,.09],[0,9,.09],[5,7,.13],[10,12,.13]]){
  const A=points[a],B=points[b];links.push([A,B,Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z),stiff])
 }
 p.rag={points,links,left:0,launch:impulse};p.downAge=0;p.vx=p.vz=0;p.pose='down';
 for(const other of peds)if(other!==p&&!other.down&&Math.hypot(p.x-other.x,p.z-other.z)<11){
  other.fear=2.6;other.fearX=p.x;other.fearZ=p.z;other.navGoal=null
 }
}
function stepRag(p,dt){
 const r=p.rag;if(!r)return;
 r.left+=dt;
 const near=cars.filter(c=>Math.abs(c.x-p.x)<6&&Math.abs(c.z-p.z)<6);
 while(r.left>=1/90){
  r.left-=1/90;
  for(const q of r.points){
   const {x,y,z}=q;
   q.x+=(x-q.px)*.992;q.y+=(y-q.py)*.996-9.81/8100;q.z+=(z-q.pz)*.992;
   q.px=x;q.py=y;q.pz=z
  }
  for(let iter=0;iter<7;iter++){
   for(const [a,b,length,stiff] of r.links){
    const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,k=.5*stiff*(1-length/Math.max(.0001,Math.hypot(x,y,z)));
    a.x+=x*k;a.y+=y*k;a.z+=z*k;b.x-=x*k;b.y-=y*k;b.z-=z*k
   }
   for(const q of r.points){
    if(iter===6&&(blocked(q.x,q.z,q.r)||props.some(b=>b.alive&&Math.abs(q.x-b.x)<2&&Math.hypot(q.x-b.x,q.z-b.z)<q.r+b.r))){q.x=q.px;q.z=q.pz}
    let floor=tyreHeight(q.x,q.z)+q.r;
    for(const c of near)if(nearCar(q.x,q.z,c,q.r)){
     const {w,l}=carExt(c),sn=Math.sin(c.a),cs=Math.cos(c.a),dx=q.x-c.x,dz=q.z-c.z;
     const u=dx*cs-dz*sn,v=dx*sn+dz*cs;
     const sx=w+q.r-Math.abs(u),sz=l+q.r-Math.abs(v);
     if(sx<=0||sz<=0)continue;
     const top=tyreHeight(q.x,q.z)+1+.52*smooth01((.84-Math.abs(v)/l)/.35)+q.r;
     if(q.y>=top-.17){
      // A contact correction must not inject a second launch velocity into Verlet.
      if(q.y<top)q.py+=top-q.y;
      floor=Math.max(floor,top);continue
     }
     const push=Math.min(.085,Math.min(sx,sz)),du=sx<sz?Math.sign(u||1)*push:0,dv=sx>=sz?Math.sign(v||1)*push:0;
     const X=du*cs+dv*sn,Z=dv*cs-du*sn;
     if(!blocked(q.x+X,q.z+Z,q.r)){q.x+=X;q.z+=Z;q.px+=X;q.pz+=Z}
    }
    floor=Math.max(floor,tyreHeight(q.x,q.z)+q.r);
    if(q.y<floor){const vy=q.y-q.py;
     if(iter===0&&q===r.points[0]&&vy<-.052&&!r.fallHit){
      r.fallHit=true;wound(p,Math.min(55,(-vy*90-4.68)*6),p,0)
     }q.y=floor;q.py=floor+Math.min(0,vy)*.12;q.px+=(q.x-q.px)*.26;q.pz+=(q.z-q.pz)*.26}
   }
  }
  if(r.launch){
   const cap=(r.launch.y+1.35)/90;
   for(const q of r.points)if(q.y-q.py>cap)q.py=q.y-cap
  }
  p.x=r.points[0].x;p.z=r.points[0].z
 }
}
function drawRag(out,p){
 const q=p.rag.points,origin={x:0,z:0,a:0},shirt=p.col||'#496b92',skin=p.skin||'#c7ab90',pants='#303b48';
 const xyz=k=>[q[k].x,q[k].y,q[k].z];
 const old=surfaceBuild;surfaceBuild=true;
 try{
  limb(out,origin,xyz(0),xyz(1),.164,shirt);limb(out,origin,xyz(1),xyz(2),.079,skin);
  limb(out,origin,xyz(5),xyz(10),.114,shirt);
  for(const j of [0,5]){
   limb(out,origin,xyz(0),xyz(j+3),.106,pants);limb(out,origin,xyz(j+3),xyz(j+4),.088,pants);
   limb(out,origin,xyz(j+5),xyz(j+6),.084,shirt);limb(out,origin,xyz(j+6),xyz(j+7),.072,shirt);
   box(out,q[j+4].x,q[j+4].y,q[j+4].z,.16,.15,.25,'#232832',p.a);
   box(out,q[j+7].x,q[j+7].y,q[j+7].z,.125,.14,.13,skin,p.a)
  }
  ringsMesh(out,q[2].x,q[2].y,q[2].z,.296,.345,.30,skin,p.a,[[-1,.32],[-.6,.79],[0,1],[.65,.84],[1,.4]],10);
  ringsMesh(out,q[2].x,q[2].y+.095,q[2].z,.30,.166,.31,'#362c25',p.a,[[-1,.96],[.35,.86],[1,.31]],10)
 }finally{surfaceBuild=old}
}

function drawPerson(out,p,walking){
 if(p.kneel&&!p.down){drawMedic(out,p);return}
 if(!p.down&&(p.pose==='seatExit'||p.pose==='seated')){
  const car=p===player?(transition?.car||arrestScene?.playerCar):p.eviction?transition?.car:p.car;
  if(car&&engine.seat?.(p,car,p,p.poseBlend||0))return
 }
 if(p.rag&&p.down>0){drawRag(out,p);return}
 if(p.down>0&&(p.downAge||0)>.3){
 const f={x:p.x,z:p.z,a:p.fallA||p.a};beveled(out,f,0,.22,0,.50,.27,.87,p.col||'#496b92');
 ringsMesh(out,f.x+Math.sin(f.a)*.63,.24,f.z+Math.cos(f.a)*.63,.36,.33,.36,p.skin||'#c7ab90',f.a,[[-1,.28],[-.4,1],[.4,1],[1,.25]],8);
 for(let s of [-1,1]){local(out,f,s*.17,.14,-.67,.22,.21,.78,'#303b48');local(out,f,s*.37,.14,.12,.19,.19,.54,p.col||'#496b92')}return;
 }
 const col=p.col||'#496b92',skin=p.skin||'#c7ab90',stride=walking?Math.sin(p.walk||elapsed*10)*.24:0,bob=(walking?Math.abs(Math.sin((p.walk||elapsed*10)*2))*.035:0)-(p.pose==='seatExit'?.37*(p.poseBlend||0):p.pose==='stumble'?.16:p.down>0?.48*smooth01((p.downAge||0)/.3):p.recoverPose>0?.48*(p.recoverPose/.55):p.pose==='hit'?.12:0),dist=Math.hypot(p.x-player.x,p.z-player.z);
 if(dist>graphics().pedDetail){beveled(out,p,0,.97,0,.52,.78,.34,col);beveled(out,p,0,1.58,0,.34,.43,.34,skin);for(let s of [-1,1]){local(out,p,s*.17,.4,s*stride,.2,.65,.22,'#303b48');local(out,p,s*.34,1.02,-s*stride*.5,.16,.58,.18,col)}return}
 roundedLoft(out,p,[[-.19,.12,.80+bob,1.23+bob],[-.12,.24,.76+bob,1.36+bob],[0,.27,.75+bob,1.41+bob],[.12,.22,.77+bob,1.35+bob],[.18,.13,.81+bob,1.25+bob]],col,12,14);
 if(dist<15){
  local(out,p,0,1.085+bob,.183,.022,.49,.018,'#393e3d');
  local(out,p,0,.81+bob,0,.45,.07,.35,'#272e34');
  for(const k of [-1,1]){
   local(out,p,k*.125,1.15+bob,.156,.13,.087,.033,col);
   local(out,p,k*.068,1.645+bob,.164,.042,.022,.018,'#433a35');
   local(out,p,k*.075,1.684+bob,.155,.069,.014,.021,'#51433b');
  }
  local(out,p,0,1.59+bob,.18,.042,.079,.04,skin);
  local(out,p,0,1.532+bob,.147,.072,.012,.018,'#805d50');
  if(p===player){
   roundedLoft(out,p,[[-.267,.088,1.10+bob,1.26+bob],[-.195,.214,1.12+bob,1.40+bob],[-.065,.19,1.24+bob,1.43+bob]],'#394955',10,14);
   local(out,p,0,1.025+bob,-.194,.36,.027,.014,'#acb8af')
  }
 }
 // Pelvis, neck, faceted rounded head and hair cap.
 local(out,p,0,.76+bob,0,.43,.22,.31,'#303b48');
 ringsMesh(out,p.x,1.43+bob,p.z,.17,.16,.16,skin,p.a,[[-1,.9],[1,.75]],7);
 ringsMesh(out,p.x,1.63+bob,p.z,.35,.43,.36,skin,p.a,[[-1,.29],[-.80,.60],[-.43,.89],[.02,1],[.45,.88],[.77,.67],[1,.26]],12);
 ringsMesh(out,p.x,1.80+bob,p.z-.008,.37,.18,.37,'#413c35',p.a,[[-1,.87],[-.45,1],[.32,.90],[.79,.65],[1,.22]],12);
 for(let sign of [-1,1]){local(out,p,sign*.166,1.61+bob,0,.07,.10,.08,skin)}
 for(let s of [-1,1]){
 let k=s*stride,hip=[s*.135,.72+bob,0],knee=[s*.145,.44+Math.min(0,bob*.5), k*.45-.06+(p.pose==='seatExit'?.15*(p.poseBlend||0):0)],ankle=[s*.15,.12,k];
 limb(out,p,hip,knee,.114,'#35414b');limb(out,p,knee,ankle,.095,'#303b48');
 beveled(out,p,s*.15,.095,k+.10,.23,.17,.34,'#222c35',.86,.94);
 let shoulder=[s*.26,1.29+bob,0],elbow=[s*.34,1.06+bob,-k*.58],hand=[s*.36,.84+bob,-k*.86+.04];if(p===player&&equipped){elbow=[s*.29,1.19,.25];hand=[s*.14,1.22,.55];if(typeof reloadAt!=='undefined'&&reloadAt>elapsed){elbow=[s*.27,.98,.14];hand=[s*.11,1.02,.37]}}
 if(p.pose==='cower'){elbow=[s*.30,1.32,.19];hand=[s*.14,1.67,.12]}
 else if(p.pose==='pull'){elbow=[s*.25,1.15,.22];hand=[s*.18,1.10,.58]}
 else if(p.pose==='handsUp'){elbow=[s*.40,1.52,.04];hand=[s*.44,1.82,.12]}
 else if(p.pose==='cuffed'){elbow=[s*.30,1.04,-.14];hand=[s*.10,.97,-.36]}
 else if(p.pose==='cuff'){elbow=[s*.26,1.03,.22];hand=[s*.13,.99,.52]}
 else if(p.pose==='stumble'||p.down>0||p.pose==='hit'){elbow=[s*.43,.97+bob,.14];hand=[s*.56,.83+bob,.24]}
 else if(p.pose==='aim'){elbow=[s*.24,1.22,.30];hand=[s*.10,1.23,.57-(p.shotFlash||0)*.25]}
 else if(p.pose==='reload'){elbow=[s*.24,.99,.25];hand=[s*.12,1.03,.32]}
 limb(out,p,shoulder,elbow,.092,col);limb(out,p,elbow,hand,.071,col);
 local(out,p,hand[0],hand[1]-.045,hand[2],.13,.14,.13,skin);
 }
}

function update(dt){
if(panel==='broadcast'){if(screenMode==='dial'&&!document.hidden)receiverStep(dt);return}
if(shot)return;
if(mapOpen)return;
if(job==='free'&&waypoint&&Math.hypot(player.x-waypoint.x,player.z-waypoint.z)<(driving?5:2.5)){message(waypoint.market?'Вход под вывеской · подойди к кассе':'Ты на месте',3);waypoint=null}
if(panel){updateAudio(dt);return}elapsed+=dt;fightStep(dt);updateObjects(dt);updateWeapon();msgTime-=dt;hurtCool=Math.max(0,hurtCool-dt);if(driving||transition)stamina=Math.min(100,stamina+dt*9);clock=(clock+dt*.06)%24;daylight=night();wetness+=(Number(rain)-wetness)*(1-Math.exp(-dt/(rain?7:48)));weatherTimer-=dt;if(weatherTimer<=0){rain=!rain;weatherTimer=rain?70:100}
for(let c of cars){c.cool=Math.max(0,c.cool-dt);c.spin=(c.spin+c.s*dt/wheelRadius(c))%(Math.PI*2);inertialStep(c,dt);
 if(c!==driving||c.hp<=0){
  const dv=(c.s-(c.lastRideSpeed??c.s))/Math.max(.001,dt);
  const yaw=turn(c.lastRideHeading??c.a,c.a)/Math.max(.001,dt);
  if(Math.abs(c.s)>.03||Math.abs(c.visualRoll||0)+Math.abs(c.visualPitch||0)>.0001){
   spring(c,'visualRoll',clamp(yaw*c.s*.006,-.043,.043),2,.73,dt);
   spring(c,'visualPitch',clamp(dv*.004,-.031,.031),2.1,.71,dt)
  }
  c.visualBounce=0
 }
 c.lastRideSpeed=c.s;c.lastRideHeading=c.a;
 tickIncident(c,dt);
 if(c.recover>0){c.recover=Math.max(0,c.recover-dt);if(c!==driving){c.s*=Math.pow(.24,dt);if(Math.abs(c.s)>.25)moveCar(c,dt)}}else if(!c.driverOut&&!c.ai&&!c.cop&&!c.ambulance&&!c.racer&&c!==driving&&Math.abs(c.s)>.2){c.s*=Math.pow(.12,dt);moveCar(c,dt)}
 }
if(arrestScene){if(driving)driving.s=0}else if(updateTransition(dt)){}else if(driving){
let c=driving;
if(c.hp>0){
const stats=profileStats(c);const onRoad=isRoad(c.x,c.z);
if(c.fuel===undefined)c.fuel=100;
 const consumption=(.006+Math.abs(c.s)*.009+(keys.go?.075:0))*dt;
 c.fuel=Math.max(0,c.fuel-consumption);lowFuelWarn=Math.max(0,lowFuelWarn-dt);
 if(c.fuel<12&&lowFuelWarn===0){message(c.fuel<=0?'Бензин закончился. Эвакуация доступна в меню.':'Мало бензина. Ищи голубую метку АЗС.',4);lowFuelWarn=15}
 c.ignition=c.hp>0&&c.fuel>0;drivePlayer(c,dt,onRoad);if(!c.ignition)c.rpm=0;
}else{c.throttle=0;c.brake=0;c.rpm=0;c.gear=0;c.s*=Math.exp(-2.8*dt);if(Math.abs(c.s)>.08)moveCar(c,dt);else c.s=0;if(msgTime<=0)notice.textContent='Машина разбита. Выйди и найди другую.'}
player.x=c.x;player.z=c.z;player.a=c.a;
}else{
let mag=Math.hypot(joy.x,joy.y),speed=0,heading=player.moveHeading??player.a,canRun=(mag>.83||keys.sprint)&&!aiming&&!inMarket()&&!sprintLock&&stamina>0;
if(mag>.10){heading=(walkYaw??joy.heading)-Math.atan2(joy.x,-joy.y);speed=3.85*clamp((mag-.10)/.73,0,1)+(canRun?2.75*clamp((mag-.83)/.17,0,1):0)}
else{const dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.back?1:0)-(keys.go?1:0);if(dx||dy){heading=(walkYaw??player.a)-Math.atan2(dx,-dy);speed=(canRun?6.6:3.85)}}
{stamina=Math.min(100,stamina+dt*8);if(stamina>24)sprintLock=false}
if(player.stagger>0){
 player.stagger=Math.max(0,player.stagger-dt);heading=player.shove;speed=player.stagger*11;
 player.walkSpeed=speed;player.pose=player.stagger?'stumble':null
}
 if(elapsed<coffeeUntil&&speed>3.85&&!aiming&&!inMarket()&&!player.stagger)speed*=1.13;
if(player.fist||player.guard)speed*=.32;
if(speed>0&&!player.fist){player.moveHeading=heading;player.a+=turn(player.a,heading)*(1-Math.exp(-dt*12))}
if(aiming&&equipped){player.a+=turn(player.a,walkYaw??player.a)*Math.min(1,dt*15);speed*=.66}
const stride=inertia(player,heading,speed,dt,true);heading=stride.heading;player.walkSpeed=stride.speed;
if(player.walkSpeed<.06)player.walkSpeed=0;
const ox=player.x,oz=player.z;
let x=ox+Math.sin(heading)*player.walkSpeed*dt,z=oz+Math.cos(heading)*player.walkSpeed*dt;
if(speed>0&&solid(x,z,null,.45)){
 // Assist close turns around parked cars without steering into a different street.
 for(const delta of [.32,-.32,.68,-.68,1.08,-1.08]){
  const X=ox+Math.sin(heading+delta)*player.walkSpeed*dt*.87,Z=oz+Math.cos(heading+delta)*player.walkSpeed*dt*.87;
  if(!solid(X,Z,null,.45)){x=X;z=Z;break}
 }
}
if(!solid(x,z,null,.45)){player.x=x;player.z=z}else if(!solid(x,player.z,null,.45))player.x=x;else if(!solid(player.x,z,null,.45))player.z=z;
const moved=Math.hypot(player.x-ox,player.z-oz);
if(moved<player.walkSpeed*dt*.9){player.velX=(player.x-ox)/Math.max(.001,dt);player.velZ=(player.z-oz)/Math.max(.001,dt)}
if(oz<=15.46&&inMarket())message('24 ЧАСА · подойди к стойке и нажми «Касса»',3);
player.walkSpeedActual=moved/Math.max(.001,dt);
if(moved>.001){player.walk=(player.walk||0)+moved*2.35;stepTick+=moved;if(stepTick>(canRun?1.35:1.04)){stepTick=0;sfx('step')}}
else if(speed>0)player.walkSpeed=0;


}
observeStreet(dt);
for(let c of cars)if(c.ai){
 if(c.crash)continue;if(c.hp<=0){c.s=0;continue}if(c.recover>0)continue;
 if(c.displaced){
  const best=nearestRoutePoint(c.route,c.x,c.z),base=getRoute(c.route,best.s);
  const x=c.x-base.x,z=c.z-base.z;
  c.progress=best.s+x*Math.sin(base.a)+z*Math.cos(base.a);
  c.laneOffset=x*Math.cos(base.a)-z*Math.sin(base.a);
  c.laneReturning=true;c.laneGoal=0;c.arcStart=c.laneOffset;c.arcDist=0;c.indicate=0;c.passDistance=0;c.displaced=false;c.readyToPass=true;
  if(Math.abs(c.laneOffset)<.02)c.laneOffset=0
 }
 const baseRoute=getRoute(c.route,c.progress);
 if(Math.hypot(c.x-baseRoute.x,c.z-baseRoute.z)>6&&!c.laneOffset){const routeNear=nearestRoutePoint(c.route,c.x,c.z);c.progress=routeNear.s;let q=getRoute(c.route,c.progress+3);copDrive(c,q,3.8,dt);continue}
 const ahead=getRoute(c.route,c.progress+Math.max(4,Math.abs(c.s)*1.1)),near=getRoute(c.route,c.progress+2.6);
 const following=cars.find(o=>o!==c&&(nearCar(ahead.x,ahead.z,o,1.3)||nearCar(near.x,near.z,o,1.4)));
 const walker=!driving&&nearCar(player.x,player.z,{x:ahead.x,z:ahead.z,a:ahead.a,model:c.model},1.0)||peds.some(o=>!o.down&&nearCar(o.x,o.z,{x:ahead.x,z:ahead.z,a:ahead.a,model:c.model},.65));
 let targetSpeed=safeCruise(c),blockedAhead=!!following||walker;
 if(blockedAhead){
  targetSpeed=Math.min(targetSpeed,0);c.wait=(c.wait||0)+dt;
  if(!c.laneOffset&&c.wait>1.3&&aiSpeed(c)>0.25&&elapsed>(c.hornAt||0)&&Math.hypot(c.x-player.x,c.z-player.z)<35){sfx('horn',.35,c);c.hornAt=elapsed+4.5+rnd()*3}
  // Shift only into the other lane of the same direction. Never cross the solid centre.
  const stranded=following&&(!following.hasDriver||following.driverOut||following.hp<=0||following.bail||following.recover>0);
  const patience=stranded?1.15:c.patient?2.1:3.3;
  if(!walker&&following&&Math.abs(following.s)<1.6&&aiSpeed(c)>3&&c.wait>patience&&!c.laneOffset&&elapsed>=(c.nextPass||0)){
   c.nextPass=elapsed+.42;
   if(stranded||!signalApproach(following)||aiSpeed(following)>3)requestLane(c);
  }
 }else c.wait=Math.max(0,(c.wait||0)-dt*2);
 if(c.giveWay>elapsed&&!walker&&!following&&aiSpeed(c)>4&&!c.laneOffset&&requestLane(c))c.giveWay=0;
 targetSpeed=dangerSpeed(c,targetSpeed,following);
 if(c.laneOffset){
  targetSpeed=passSpeed(c,dt);
  if(targetSpeed>0&&makeRoom(c,dt))continue;
  if(targetSpeed===0&&c.s<0)c.s=0;
  if(c.indicate>0&&!c.laneReturning&&following)targetSpeed=0
 }
 if(c.flats&&Object.keys(c.flats).length)targetSpeed=Math.min(targetSpeed,4.2);
 if(c.yieldUntil>elapsed&&!c.laneOffset)targetSpeed=0;
 c.brake=targetSpeed<c.s-.28?1:0;
 const braking=targetSpeed<c.s,limit=braking?(c.nerves?11:walker?9:7.6):(c.nerves?5.8:3.1);
 const demand=clamp((targetSpeed-c.s)*3,-limit,limit)/Math.sqrt(mass(c));
 c.accel=mixStep(c.accel||0,demand,dt,braking?.095:.24);
 c.s=Math.max(0,c.s+clamp(c.accel*dt,Math.min(0,targetSpeed-c.s),Math.max(0,targetSpeed-c.s)));
 if(c.s<.035&&!targetSpeed)c.s=0;
 const {step,off,x,z,nextA,steer,dist,from}=trafficStep(c,c.s*dt,dt);
 const obstacle=c.s*dt>.0001?carHit(x,z,nextA,c):null;
 if(obstacle?.type==='car'&&c.cool<=0&&c.s>2.6){
  resolveImpact(c,obstacle,x,z);continue
 }
 if(c.s*dt>.0001&&!obstacle&&!streetContact(c,{x,z,a:nextA,model:c.model})&&!peds.some(o=>!o.down&&nearCar(o.x,o.z,{x,z,a:nextA,model:c.model},.55))){
  c.steer=steer;c.arcDist=dist;c.arcStart=from;
  c.x=x;c.z=z;c.progress=(c.progress+step)%c.route.len;
  if(c.laneOffset){
   c.laneOffset=off;c.passDistance=(c.passDistance||0)+step;
   if(off===0&&c.laneGoal===0){c.laneOffset=0;c.laneReturning=false;c.passDistance=0}
  }
  c.a=nextA;c.stall=0;
 }else if(c.s*dt>.0001){c.s=0;c.accel=0;c.stall=(c.stall||0)+dt}
}

for(let ped of peds)updatePedestrian(ped,dt);
for(let i=peds.length-1;i>=0;i--){
 const ped=peds[i];if(ped.hospital)peds.splice(i,1)
}
 processRespawn();
 if(panel==='broadcast')return;
 completeJob(dt);
 if(panel==='broadcast')return;
 updateRival(dt);
 updateRescue(dt);
 updatePolice(dt);
 updateAudio(dt);
 shake=Math.max(0,shake-dt*3);if(driving&&!pcView()&&!dragCam&&(keys.go||keys.back))cameraOrbit*=Math.pow(.05,dt);for(let t of skidMarks)t.life-=dt;skidMarks=skidMarks.filter(t=>t.life>0);
 for(let d of debris){d.life-=dt;d.y+=d.vy*dt;d.vy-=9.8*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.a+=dt*(d.y>.22?3:0);if(d.y<.2){d.y=.2;d.vy=Math.abs(d.vy)*.14;d.vx*=.77;d.vz*=.77;if(d.type==='door'&&Math.hypot(d.vx,d.vz)<.08){d.vx=d.vz=d.vy=0}}}
debris=debris.filter(d=>d.life>0);
if(msgTime<=0&&(!driving||driving.hp>0))notice.textContent='';
}
function raiseWanted(n=1){
 const first=!wanted;
 wanted=clamp(wanted+n,0,6);heat=20;escape=0;lostSight=0;searching=false;
 lastSeen={x:player.x,z:player.z};
 // Dispatch time belongs to the incident, repeated reports cannot restart it.
 if(first)policeSpawn=wanted===1?10:wanted===2?8:6;
 sfx('alert')
}
function dispatchPatrol(cops,dt){
 if(!wanted){policeSpawn=0;return []}
 const active=cops.filter(c=>c.pursuit).slice(0,wanted);
 policeSpawn=Math.max(0,policeSpawn-dt);
 if(policeSpawn>0||active.length>=wanted)return active;
 let best=null,score=Infinity;
 const goal=lastSeen||player;
 for(const c of cops){
  if(c.pursuit||c.recover>0||c.officer?.down)continue;
  const d=Math.hypot(c.x-goal.x,c.z-goal.z);
  if(d<score){score=d;best=c}
 }
 if(best){active.push(best);policeSpawn=Math.max(4,10-wanted)}
 return active
}
function spawnPatrol(i=0){
 const c=carAt(0,0,0);c.cop=true;c.ignition=true;c.model='police';c.col=models.police.col;c.ai=false;c.hasDriver=true;c.hp=100;c.pursuit=false;
 const r=routes[[0,5,8,3,16,21][i%6]];
 for(let j=0;j<90;j++){const progress=(r.len*(.14+i*.24)+j*13)%r.len,q=getRoute(r,progress);
 if(Math.hypot(q.x-player.x,q.z-player.z)<55||carHit(q.x,q.z,q.a,c))continue;
 Object.assign(c,q,{s:0,stall:0,route:r,progress,patrolProgress:progress,patrolTarget:null});cars.push(c);return c}
 return null
}
function nearestRoutePoint(r,x,z){
 let best={d:Infinity,s:0};for(let t=0;t<r.len;t+=2.5){let q=getRoute(r,t),d=Math.hypot(q.x-x,q.z-z);if(d<best.d)best={d,s:t,...q}}
 return best
}
function copDrive(c,q,targetSpeed,dt){
 const heading=Math.atan2(q.x-c.x,q.z-c.z),delta=turn(c.a,heading),st=profileStats(c),v=Math.abs(c.s),desired=clamp(delta,-st.steerLock,st.steerLock);
 c.steer=mixStep(c.steer||0,desired,dt,.10);
 const target=targetSpeed*Math.max(.25,1-Math.abs(delta)*.5),decel=st.brakes*(rain?.75:1);c.s+=clamp(target-c.s,-decel*dt,st.acc*.65*dt);
 const yaw=c.s*Math.tan(c.steer)/st.wheelbase,cap=9.81*st.grip*(rain?.75:1)/Math.max(1,Math.abs(c.s));let next=c.a+clamp(yaw,-cap,cap)*dt;
 if(!carHit(c.x,c.z,next,c))c.a=next;
 let ox=c.x,oz=c.z;moveCar(c,dt);
 if(Math.hypot(c.x-ox,c.z-oz)<.025&&Math.hypot(q.x-c.x,q.z-c.z)>4)c.stall+=dt;else c.stall=Math.max(0,c.stall-dt);
 if(c.stall>3){c.s=-3.1;let a=c.a+c.s*Math.tan(-.58)/st.wheelbase*dt;if(!carHit(c.x,c.z,a,c))c.a=a;moveCar(c,dt);if(c.stall>4.5){c.stall=0;c.nav=null}}
}

function copWaypoint(c,goal=player){
 const target=goal,dx=target.x-c.x,dz=target.z-c.z,d=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);
 let clear=true;const e=Math.min(d,75);for(let t=3;t<e;t+=4)if(blocked(c.x+Math.sin(ang)*t,c.z+Math.cos(ang)*t,1.8)){clear=false;break}
 if(clear&&d<75){c.nav=null;return {x:target.x,z:target.z}}
 const near=v=>roads.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a,roads[0]),gx=near(c.x),gz=near(c.z),tx=near(target.x),tz=near(target.z);
 if(c.nav&&Math.hypot(c.x-c.nav.x,c.z-c.nav.z)>6)return c.nav;
 let q;
 if(Math.abs(c.x)>150||Math.abs(target.x)>150){const path=guidancePath(c,target,false);const next=path.find(p=>Math.hypot(p[0]-c.x,p[1]-c.z)>7);if(next)return {x:next[0],z:next[1]}}
 const onX=Math.abs(c.x-gx)<13,onZ=Math.abs(c.z-gz)<13;
 if(onX&&!onZ){
  const candidates=roads.filter(r=>Math.abs(r-c.z)>4);
  const end=candidates.reduce((a,b)=>Math.abs(b-c.z)+Math.abs(b-tz)*1.25<Math.abs(a-c.z)+Math.abs(a-tz)*1.25?b:a,candidates[0]);q={x:gx,z:end};
 }else if(onZ&&!onX){
  const candidates=roads.filter(r=>Math.abs(r-c.x)>4);
  const end=candidates.reduce((a,b)=>Math.abs(b-c.x)+Math.abs(b-tx)*1.25<Math.abs(a-c.x)+Math.abs(a-tx)*1.25?b:a,candidates[0]);q={x:end,z:gz};
 }else if(onX&&onZ){
  if(gx!==tx&&gz!==tz)q=Math.abs(target.x-c.x)>Math.abs(target.z-c.z)?{x:gx+Math.sign(tx-gx)*80,z:gz}:{x:gx,z:gz+Math.sign(tz-gz)*80};
  else if(gx!==tx)q={x:gx+Math.sign(tx-gx)*80,z:gz};
  else if(gz!==tz)q={x:gx,z:gz+Math.sign(tz-gz)*80};
  else q={x:target.x,z:target.z}
 }else q=Math.abs(c.x-gx)<Math.abs(c.z-gz)?{x:gx,z:c.z}:{x:c.x,z:gz};
 c.nav=q;return q
}
function startRival(){
 const options=cars.filter(c=>c!==driving&&!c.cop&&!c.ambulance&&!c.recovery&&!c.bail&&!c.driverOut&&c.hp>55&&Math.hypot(c.x-player.x,c.z-player.z)<50).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
 rival=options[0]||null;if(!rival)return false;
 rival.control=null;rival.ignition=true;rival.racer=true;rival.ai=false;rival.hasDriver=true;rival.recover=0;rival.stall=0;rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;return true
}
function updateRival(dt){
 if(job!=='duel'||!jobStage||!rival||rivalDone)return;
 if(rival.driverOut||rival===driving)return;
 if(rival.hp<=0){rival.s=0;rival.racer=false;return}
 if(rival.recover>0)return;
 const q=raceCourse[Math.min(3,rivalStage+1)],d=Math.hypot(rival.x-q.x,rival.z-q.z);
 if(d<8){rivalStage++;rivalNav=[];rivalNavIndex=0;if(rivalStage>=3){rivalDone=true;rival.racer=false;rival.s=0;message('Соперник финишировал!',3);return}}
 if(!rivalNav.length){rivalNav=guidancePath(rival,raceCourse[Math.min(3,rivalStage+1)],false).slice(1);rivalNavIndex=0}
 while(rivalNavIndex<rivalNav.length-1&&Math.hypot(rival.x-rivalNav[rivalNavIndex][0],rival.z-rivalNav[rivalNavIndex][1])<7)rivalNavIndex++;
 const point=rivalNav[rivalNavIndex]||[q.x,q.z];copDrive(rival,{x:point[0],z:point[1]},Math.min(23,Math.max(6,Math.hypot(rival.x-point[0],rival.z-point[1])*.9)),dt);
 if(rival.stall>2.8){rivalNav=[];rivalNavIndex=0}
}
function canSeePlayer(c){
 const dx=player.x-c.x,dz=player.z-c.z,dist=Math.hypot(dx,dz);if(dist>(rain?53:66))return false;
 for(let t=2;t<dist-2;t+=4){if(cameraWall(c.x+dx*t/dist,c.z+dz*t/dist,.17))return false}return true
}
function combatOfficers(){return cars.filter(c=>c.cop&&c.officer&&c.officer.exitAge>.57).map(c=>c.officer)}
function officerHit(o,damageValue=25){
 if(!o||!o.police)return false;
 const d=Math.max(1,Number(damageValue)||25);wound(o,d,player,5);o.hitFlash=.4;o.stagger=.42;o.shoot=Math.max(.55,o.shoot||0);
 if(o.hp<=32||d>=50){o.down=o.hp<=32?Infinity:3.5;o.downAge=0;o.pose='down';o.active=false}
 if(arrestScene?.officer===o&&arrestScene.age<2.1){releaseHold(false)}
 raiseWanted(1);return true
}
function makeOfficer(c,spot){
 const from=driverSeat(c),sill=personAt(c,spot.side,.25,1.55);
 c.officer={...from,toX:spot.x,toZ:spot.z,from,sill,exitAge:0,a:c.a,col:'#344b69',skin:'#d6ae88',walk:0,shoot:.5,hp:(c.driverHP??50)*2,police:true,car:c,pose:'seatExit',poseBlend:1,active:false};
 c.doorSide=spot.side;c.s=0;sfx('dooropen',.45,c)
}
function walkOfficer(o,target,dt,speed=3.7,ignore=null){
 let dx=target.x-o.x,dz=target.z-o.z,d=Math.hypot(dx,dz);
 if(d<.12){o.active=false;return true}
 const a=Math.atan2(dx,dz),v=Math.min(d,speed*dt);
 for(let offset of [0,.48,-.48,.95,-.95,1.45,-1.45,1.9,-1.9]){
  const h=a+offset,x=o.x+Math.sin(h)*v,z=o.z+Math.cos(h)*v;
  if(!solid(x,z,ignore,.34)&&!combatOfficers().some(p=>p!==o&&!p.down&&Math.hypot(p.x-x,p.z-z)<.44)){
   o.x=x;o.z=z;o.a+=turn(o.a,h)*Math.min(1,dt*10);o.walk+=dt*10;o.active=true;return true
  }
 }o.active=false;return false
}
function updateOfficer(c,dt,pursuit){
 const o=c.officer;if(!o)return;
 o.hitFlash=Math.max(0,(o.hitFlash||0)-dt);o.stagger=Math.max(0,(o.stagger||0)-dt);
 if(incapacitated(o,dt)){o.exitAge=1;o.seatAge=undefined;c.door=0;return}
 if(o.exitAge<1){
  o.exitAge=Math.min(1,o.exitAge+dt/1.05);const t=o.exitAge;
  c.door=t<.30?1.12*smooth01(t/.30):t>.76?1.12*(1-smooth01((t-.76)/.24)):1.12;
  if(t<.68)lerpPerson(o,o.from,o.sill,smooth01((t-.18)/.5));else lerpPerson(o,o.sill,{x:o.toX,z:o.toZ},smooth01((t-.68)/.27));
  o.pose='seatExit';o.poseBlend=1-smooth01((t-.38)/.5);o.walk+=dt*8;c.s=0;
  if(t>=1){c.hasDriver=false;o.pose=null;o.poseBlend=0;c.door=0}return
 }
 if(o.down>0){
  if(o.rag)stepRag(o,dt);
  o.downAge=(o.downAge||0)+dt;o.down=Math.max(0,o.down-dt);o.pose='down';o.active=false;
  if(o.down===0){o.rag=null;o.recoverPose=.55;o.pose='recover';o.downAge=0}return
 }
 if(o.recoverPose>0){o.recoverPose=Math.max(0,o.recoverPose-dt);if(!o.recoverPose)o.pose=null;return}
 if(o.stagger>0){o.pose='hit';o.active=false;return}
 let dist=Math.hypot(o.x-player.x,o.z-player.z);
 const returning=!pursuit||(driving&&Math.abs(driving.s)>4)||dist>42||searching||o.returning;
 if(returning){
  o.returning=true;o.pose=null;o.shoot=Math.max(.5,o.shoot||0);
  const target={x:o.toX,z:o.toZ};
  if(o.seatAge!==undefined){
   o.seatAge+=dt;const t=clamp(o.seatAge/1.02,0,1);c.door=t<.25?1.12*smooth01(t/.25):t>.78?1.12*(1-smooth01((t-.78)/.22)):1.12;
   if(t<.64)lerpPerson(o,o.returnFrom,o.sill,smooth01((t-.16)/.48));else lerpPerson(o,o.sill,o.from,smooth01((t-.64)/.2));
   o.pose='seatExit';o.poseBlend=smooth01((t-.3)/.45);o.a=c.a;
   if(t>=1){c.driverHP=o.hp/2;c.occupant=null;c.officer=null;c.hasDriver=true;c.door=0;sfx('door',.5,c)}return
  }
  if(Math.hypot(o.x-target.x,o.z-target.z)<.75){o.seatAge=0;o.returnFrom={x:o.x,z:o.z};sfx('dooropen',.45,c)}
  else walkOfficer(o,target,dt,3.8);
  return
 }
 o.shoot=Math.max(0,(o.shoot||0)-dt);o.reload=Math.max(0,(o.reload||0)-dt);o.shotFlash=Math.max(0,(o.shotFlash||0)-dt);
 const able=wanted>=2&&!o.reload&&dist<(wanted>=4?16:6)&&canSeePlayer(o)&&!peds.some(p=>{
  const dx=p.x-o.x,dz=p.z-o.z,u=(player.x-o.x)/Math.max(.01,dist),v=(player.z-o.z)/Math.max(.01,dist),t=dx*u+dz*v;
  return !p.down&&t>0&&t<dist&&Math.abs(dx*v-dz*u)<.66
 })&&!cars.some(a=>a!==driving&&a!==c&&nearCar((o.x+player.x)*.5,(o.z+player.z)*.5,a,.22));
 const ideal=driving?2.45:wanted>=4&&arrestLock<=0?6.5:1.32;
 if(dist>ideal||!able&&dist>2.5){o.pose=null;walkOfficer(o,player,dt,3.65)}
 else{o.active=false;o.a+=turn(o.a,Math.atan2(player.x-o.x,player.z-o.z))*Math.min(1,dt*12);o.pose=wanted>=2?'aim':null}
 if(o.reload>0){o.pose='reload';o.active=false}
 else if(able){
  o.pose='aim';o.a+=turn(o.a,Math.atan2(player.x-o.x,player.z-o.z))*Math.min(1,dt*12);
  if(o.shoot<=0){
   o.shoot=1.0+rnd()*1.25;o.shotFlash=.19;o.mag=(o.mag??5)-1;sfx(wanted>=4?'pistol':'alert',.5,o);
   if(rnd()<.42){if(wanted<4){stamina=Math.max(0,stamina-35);sprintLock=true;message('Оглушён',1.2)}hurtPlayer(wanted>=4?12:5)}
   if(o.mag<=0){o.reload=1.18;o.mag=5;sfx('reload',.5,o)}
  }
 }
 c.s=0
}
const resist=root.querySelector('.resist');
function releaseHold(fight){
 const a=arrestScene;if(!a)return;
 if(a.playerCar){
  a.playerCar.door=0;
  if(driving){player.x=driving.x;player.z=driving.z;player.a=driving.a}
 }
 arrestScene=null;arrest=0;arrestLock=fight?3.6:2.5;
 player.pose=null;player.poseBlend=0;cameraState=null;resist.hidden=true;
 if(a.officer&&!a.officer.down){a.officer.pose=null;a.officer.stagger=fight?.85:.35}
 if(fight)raiseWanted(1)
}
function resistNow(){
 if(arrestScene&&arrestScene.age<1.6)releaseHold(true)
}
resist.onpointerdown=e=>{e.preventDefault();e.stopPropagation();resistNow()};
resist.onclick=resistNow;
function beginArrest(c,o){
 if(arrestScene||transition||arrestLock>0||!o||o.down||o.returning)return false;
 let spot=driving?exitSpot(driving,Math.sign((o.x-driving.x)*Math.cos(driving.a)-(o.z-driving.z)*Math.sin(driving.a))||1):null;if(driving&&!spot)return false;
 arrestScene={car:c,officer:o,age:0,duration:2.65,from:driving?driverSeat(driving):{x:player.x,z:player.z,a:player.a},playerCar:driving,spot,level:wanted};
 if(driving){driving.s=0;driving.kx=driving.kz=driving.yaw=0;driving.doorSide=spot.side}
 equipped=false;aiming=false;clearKeys();player.pose='handsUp';o.pose='approach';resist.hidden=false;sfx('alert',.4,o);return true
}
function advanceArrest(dt){
 const a=arrestScene;if(!a)return false;const o=a.officer;
 if(o.down||!wanted||Math.hypot(o.x-player.x,o.z-player.z)>5.6){releaseHold(false);return true}
 if(a.age<1.6&&(keys.go||keys.back||keys.left||keys.right||Math.hypot(joy.x,joy.y)>.19)){
  releaseHold(true);return true
 }
 a.age+=dt;
 if(a.playerCar&&a.age<.82){
  const car=a.playerCar,t=smooth01((a.age-.14)/.57);car.door=1.08*smooth01(a.age/.24);car.s=0;
  lerpPerson(player,a.from,a.spot,t);player.pose='seatExit';player.poseBlend=1-t;player.a=car.a;
 }else{
  if(driving){driving.door=0;driving=null;walkYaw=player.a;cameraState=null;root.querySelector('.enter').textContent='Сесть в машину';
   releaseHold(false);return true
  }
  if(a.age>=1.55&&Math.hypot(o.x-player.x,o.z-player.z)>1.85){releaseHold(false);return true}
  player.pose=a.age<1.3?'handsUp':'cuffed';player.poseBlend=0;
  const behind={x:player.x-Math.sin(player.a)*.95,z:player.z-Math.cos(player.a)*.95};
  if(a.age<1.55){walkOfficer(o,behind,dt,3.8);o.pose='approach'}else{o.active=false;o.pose='cuff';o.a=Math.atan2(player.x-o.x,player.z-o.z)}
 }
 if(a.age>=a.duration){
  if(a.playerCar)a.playerCar.door=0;setMoney(money-80*a.level);wanted=0;heat=0;arrest=0;driving=null;arrestScene=null;o.pose=null;
  Object.assign(player,{x:precinct.x,z:precinct.z,a:0,pose:null,poseBlend:0});walkYaw=0;cameraState=null;equipped=false;aiming=false;aimPitch=0;clearKeys();root.querySelector('.enter').textContent='Сесть в машину';showOutcome(true);sfx('fail');endRadio('Патруль забрал кассету.')
 }return true
}
function updatePolice(dt){
 arrestLock=Math.max(0,arrestLock-dt);
 if(arrestScene){advanceArrest(dt);return}
 const cops=cars.filter(c=>c.cop&&!c.control&&c!==driving&&c!==transition?.car&&!c.driverOut&&c.hp>0);
 const active=dispatchPatrol(cops,dt);


 let nearest=Infinity,visible=wanted&&active.some(c=>canSeePlayer(c.officer&&!c.officer.down?c.officer:c));if(wanted&&active.length){if(visible){lastSeen={x:player.x,z:player.z};lostSight=0;searching=false}else{lostSight+=dt;if(lostSight>2.5)searching=true}}
 let captor=null,captorD=Infinity;
 for(let c of cops){
 const pursuit=active.includes(c);
 if(c.pursuit&&!pursuit){const best=nearestRoutePoint(c.route,c.x,c.z);c.patrolProgress=best.s;c.patrolTarget=null;c.nav=null}
 c.pursuit=pursuit;
 if(c.officer){
  updateOfficer(c,dt,pursuit);
  if(pursuit&&c.officer&&!c.officer.down&&!c.officer.returning&&c.officer.exitAge>=1){
   const o=c.officer,d=Math.hypot(o.x-player.x,o.z-player.z);nearest=Math.min(nearest,d);if(d<captorD&&canSeePlayer(o)){captor={c,o};captorD=d}
  }c.s=0;continue
 }
 if(c.recover>0)continue;
 if(pursuit){
 const d=Math.hypot(c.x-player.x,c.z-player.z);nearest=Math.min(nearest,d);
 const dismount=(!driving||Math.abs(driving.s)<1.6)&&!searching&&d<19&&canSeePlayer(c);
 if(dismount&&Math.abs(c.s)<4.0){let spot=exitSpot(c);if(spot){makeOfficer(c,spot);continue}}
 const lead=driving&&!searching?Math.min(1.3,d/30)*(active.indexOf(c)%2===0?.34:1):0;
 const prediction=lead?{x:player.x+Math.sin(driving.a)*driving.s*lead,z:player.z+Math.cos(driving.a)*driving.s*lead}:player;
 const chase=searching&&lastSeen?lastSeen:lead&&!blocked(prediction.x,prediction.z,1.3)?prediction:player,dist=Math.hypot(chase.x-c.x,chase.z-c.z);const q=copWaypoint(c,chase);copDrive(c,q,dismount?(dist<12?0:Math.min(4.0,(dist-11)*.65)):dist<7?0:Math.min(searching?13:22+wanted*3,Math.max(4,dist*.6)),dt)
 }else{
 let q=getRoute(c.route,c.patrolProgress),dist=Math.hypot(c.x-q.x,c.z-q.z);
 if(dist>1.8){let nearest=nearestRoutePoint(c.route,c.x,c.z);c.patrolProgress=nearest.s;let next=getRoute(c.route,nearest.s+2.7);copDrive(c,next,3.0,dt)}
 else{
  const ahead=getRoute(c.route,c.patrolProgress+Math.max(5,c.s*1.2));
  let blockedAhead=cars.some(o=>o!==c&&nearCar(ahead.x,ahead.z,o,1.25))||peds.some(o=>!o.down&&nearCar(o.x,o.z,{...ahead,model:c.model},.8));
  let speed=blockedAhead?0:aiSpeed(c)*.90;c.s=Math.max(0,c.s+clamp(speed-c.s,-8*dt,3*dt));let step=c.s*dt,at=getRoute(c.route,c.patrolProgress+step),na=c.a+turn(c.a,at.a)*Math.min(1,dt*9);
  if(step>.001&&!carHit(at.x,at.z,na,c)){c.steer=clamp(turn(c.a,na)*8,-.4,.4);c.x=at.x;c.z=at.z;c.a=na;c.patrolProgress=(c.patrolProgress+step)%c.route.len}else c.s=Math.max(0,c.s-12*dt)
 }
 }
 }
 if(!wanted){arrest=0;escape=0;searching=false;lostSight=0;lastSeen=null;return}
 heat=Math.max(0,heat-dt);
 if(nearest>48||searching){escape+=dt;if(escape>10&&heat===0){wanted--;escape=0;heat=8;if(!wanted)sfx('reward')}}
 else escape=0;
 const stopped=driving?Math.abs(driving.s)<1.55&&!keys.go&&!keys.back:Math.hypot(joy.x,joy.y)<.12&&!keys.go&&!keys.back&&!keys.left&&!keys.right;
 if(captor&&captorD<(driving?3.7:1.75)&&stopped&&visible&&arrestLock<=0&&!transition){arrest+=dt;if(arrest>.72)beginArrest(captor.c,captor.o)}
 else arrest=Math.max(0,arrest-dt)
}
// Audio is driven by the vehicle's engine state, not the HUD speed. Short PCM
// loops contain irregular combustion/exhaust transients and resonant body noise.
// No recorded sample or network dependency is required.
const engineSounds={
 sedan:{cyl:4,idle:870,red:5750,base:52,body:117,pipe:245,dark:.96,mech:.78},
 compact:{cyl:4,idle:990,red:6700,base:58,body:154,pipe:310,dark:.71,mech:1.04},
 wagon:{cyl:4,idle:780,red:5100,base:46,body:87,pipe:192,dark:1.15,mech:.83},
 sport:{cyl:6,idle:940,red:7100,base:66,body:125,pipe:276,dark:1.05,mech:1.11},
 police:{cyl:6,idle:840,red:6200,base:60,body:104,pipe:221,dark:1.1,mech:.91}
};
let sound=null;daylight=night();
function audioEngineState(c,last,dt,local=false){
 const model=engineSounds[c?.model]?c.model:'sedan',recipe=engineSounds[model],v=Math.abs(c?.s||0);
 let speed=v,gear=local&&Number.isFinite(c?.gear)?Math.round(c.gear):Math.max(1,Math.min(5,Math.floor(speed/7)+1));
 let throttle=local&&Number.isFinite(c?.throttle)?clamp(c.throttle,0,1):(local?(keys.go?1:keys.back&&c?.s<0?.65:0):clamp(.17+(speed-(last?.speed??speed))/Math.max(dt,.025)*.12+speed*.014,0,.7));
 let shift=local&&Number.isFinite(c?.shiftTimer)?c.shiftTimer:0;
 const ratio=[.9,1,1.75,2.50,3.55,4.65][Math.max(0,Math.min(5,Math.abs(gear)))]||1;
 const idle=recipe.idle;
 const targetRPM=local&&Number.isFinite(c?.rpm)?clamp(c.rpm,idle,recipe.red*1.07):clamp(idle+speed*255/ratio+throttle*(speed<.9?1300:390),idle,recipe.red);
 const smoothing=1-Math.exp(-Math.max(dt,0)*9);
 let rpm=last?.rpm===undefined?targetRPM:last.rpm+(targetRPM-last.rpm)*smoothing;
 let load=last?.load===undefined?throttle:last.load+(throttle-last.load)*Math.min(1,dt*7);
 if(last&&gear!==last.gear&&gear>0&&last.gear>0)shift=Math.max(.15,shift);
 shift=Math.max(0,shift,(last?.shift||0)-dt);
 const running=!!c&&c.ignition!==false&&c.hp>0&&(c.fuel??100)>.01&&!panel;
 return {model,rpm,gear,load,shift,speed,running,recipe};
}
function audioSpatial(source,range=80){
 if(!source||!player)return{gain:1,pan:0,dist:0};
 const dx=source.x-player.x,dz=source.z-player.z,dist=Math.hypot(dx,dz);
 const yaw=driving?player.a+cameraOrbit:(walkYaw??player.a);
 // Camera's visual right is -X when looking down +Z.
 const side=(-dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,dist);
 let gain=Math.pow(1+dist/12,-1.34)*clamp((range-dist)/Math.max(1,range*.24),0,1);
 return {gain,pan:clamp(side*Math.min(1,dist/4),-.96,.96),dist};
}
function audioParam(param,value,time,tau=.055){
 if(!param||!Number.isFinite(value))return;
 if(param.setTargetAtTime)param.setTargetAtTime(value,time,Math.max(.009,tau));
 else param.value=value;
}
function initAudio(){
 if(muted)return;
 try{
 if(sound){if(sound.ctx.state==='suspended')sound.ctx.resume().catch(()=>{});return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const ctx=new AC(),master=ctx.createGain(),lim=ctx.createDynamicsCompressor?.();
 master.gain.value=.62;
 if(lim){lim.threshold.value=-16;lim.knee.value=22;lim.ratio.value=5;lim.attack.value=.004;lim.release.value=.24;master.connect(lim);lim.connect(ctx.destination)}else master.connect(ctx.destination);
 function bus(){
  let gain=ctx.createGain();gain.gain.value=0;let pan=ctx.createStereoPanner?.();
  if(pan){gain.connect(pan);pan.connect(master)}else gain.connect(master);
  return{gain,pan};
 }
 let noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.2),ctx.sampleRate),data=noise.getChannelData(0),prng=73291;
 const rand=()=>{prng=(Math.imul(prng,1664525)+1013904223)|0;return ((prng>>>0)/4294967296)*2-1};
 for(let i=0;i<data.length;i++)data[i]=rand();
 // Each recipe makes an integer number of pulses per loop, with a damped
 // cylinder pressure envelope, different cylinder strengths and resonant
 // body/exhaust modes. Built once per profile, then shared by traffic voices.
 const kits={};
 function makeKit(model){
  if(kits[model])return kits[model];
  const r=engineSounds[model],sampleRate=ctx.sampleRate,cycles=Math.round(r.base*.80/r.cyl)*r.cyl;
  const length=Math.max(512,Math.round(cycles/r.base*sampleRate));
  function buffer(kind){
   const b=ctx.createBuffer(1,length,sampleRate),d=b.getChannelData(0);
   let strengths=Array.from({length:cycles},(_,i)=>.84+.10*Math.sin(i*2.39)+.07*Math.cos(i*.79)+.035*rand());
   let smoothNoise=0,lastInput=0,center=0,max=0;
   // Precompute pressure response of one firing pulse. Interpolation keeps
   // mobile preparation inexpensive and avoids expensive trig per PCM sample.
   const resolution=384,wave=new Float32Array(resolution*3+2);
   for(let j=0;j<wave.length;j++){
    const age=j/resolution/r.base,on=1-Math.exp(-age*1250);
    if(kind===0)wave[j]=.65*on*Math.exp(-age*58)*(Math.sin(age*r.body*Math.PI*2)*.61+Math.sin(age*r.pipe*Math.PI*2+.18)*.22)+on*Math.exp(-age*145)*Math.sin(age*r.base*2*Math.PI)*.11;
    else wave[j]=.65*on*Math.exp(-age*98)*(Math.sin(age*r.pipe*Math.PI*2)*.45+Math.sin(age*r.body*1.76*Math.PI*2)*.29+Math.sin(age*r.body*Math.PI*2)*.20)+(1-Math.exp(-age*2800))*Math.exp(-age*280)*Math.sin(age*r.pipe*2.2*Math.PI*2)*.11;
   }
   for(let i=0;i<d.length;i++){
    let cyc=i*cycles/d.length,k=Math.floor(cyc),t=cyc-k;
    let pressure=0,ix=t*resolution,j=Math.floor(ix),f=ix-j;
    for(let n=0;n<3;n++){let q=j+n*resolution,amp=strengths[(k-n+cycles)%cycles];pressure+=amp*(wave[q]+(wave[q+1]-wave[q])*f)}
    const n=rand();smoothNoise+=(n-smoothNoise)*.12;
    let comb=pressure+(kind===0?.025:.075)*smoothNoise*(.22+.78*Math.exp(-t*3));
    // eliminate constant offsets before normalizing the loop.
    const hp=comb-lastInput+center*.996;lastInput=comb;center=hp;d[i]=hp;max=Math.max(max,Math.abs(hp));
   }
   const peak=Math.max(max,.05);
   const seam=Math.min(Math.round(sampleRate*.003),Math.floor(d.length/12));
   // Crossfade the loop boundary to avoid clicks, independent of playback rate.
   const joint=(d[0]+d[d.length-1])*.5;for(let i=0;i<seam;i++){let f=Math.pow(Math.sin(i/Math.max(1,seam-1)*Math.PI*.5),2),e=d.length-1-i;d[e]=joint+(d[e]-joint)*f;d[i]=joint+(d[i]-joint)*f}
   for(let i=0;i<d.length;i++)d[i]*=.74/peak;
   return b;
  }
  return kits[model]={idle:buffer(0),load:buffer(1),recipe:r};
 }
 function filteredNoise(filterType,freq,out,Q=.8){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=noise;src.loop=true;filter.type=filterType;filter.frequency.value=freq;if(filter.Q)filter.Q.value=Q;gain.gain.value=0;
  src.connect(filter);filter.connect(gain);gain.connect(out);src.start();return{src,filter,gain};
 }
 function newVoice(){
  return {bus:bus(),model:null,idle:null,power:null,actor:null,state:null};
 }
 function sourceLayer(buffer,out,freq,type='lowpass'){
  const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
  node.buffer=buffer;node.loop=true;filter.type=type;filter.frequency.value=freq;if(filter.Q)filter.Q.value=.75;g.gain.value=0;
  node.connect(filter);filter.connect(g);g.connect(out);node.start();return{node,filter,g};
 }
 function setVoiceModel(voice,model){
  if(voice.model===model)return;
  for(let n of [voice.idle,voice.power])if(n){try{audioParam(n.g.gain,0,ctx.currentTime,.018);n.node.stop(ctx.currentTime+.12)}catch{}}
  const k=makeKit(model);voice.idle=sourceLayer(k.idle,voice.bus.gain,530);voice.power=sourceLayer(k.load,voice.bus.gain,1100);voice.model=model;
 }
 // Local voice, three nearby traffic voices and two sirens. The fixed pool
 // bounds the audio graph even with dozens of vehicles in the world.
 const engine=newVoice(),traffic=Array.from({length:3},newVoice);
 const roadBed=filteredNoise('bandpass',540,master,.5),tire=filteredNoise('bandpass',1350,master,1.1),wind=filteredNoise('lowpass',520,master,.5);
 const weather=filteredNoise('lowpass',1750,master,.5),ambient=filteredNoise('lowpass',160,master,.6),air=filteredNoise('bandpass',940,master,.48);
 const sirens=Array.from({length:2},()=>{let b=bus(),a=ctx.createOscillator(),h=ctx.createOscillator(),g=ctx.createGain(),q=ctx.createGain();a.type='sine';h.type='sine';g.gain.value=.18;q.gain.value=.021;a.connect(g);h.connect(q);g.connect(b.gain);q.connect(b.gain);a.start();h.start();return{bus:b,a,h}});
 sound={ctx,master,noise,engine,traffic,sirens,roadBed,tire,wind,weather,ambient,air,setVoiceModel,tick:0,makeKit,audioWallClock:0,lastAmbience:-8,birdAt:-12};
 ctx.resume().catch(()=>{});
 }catch{sound=null}
}
function toggleAudio(){muted=!muted;if(!muted)initAudio();if(sound)audioParam(sound.master.gain,muted?0:.62,sound.ctx.currentTime,.055);save();controls();if(!muted)sfx('select')}
function sfx(name,power=1,source=null){
 if(muted||!sound)return;
 try{
 const {ctx,master,noise}=sound,t=ctx.currentTime;
 const p=clamp(Number(power)||0,.05,1.5),sp=audioSpatial(source,90);if(sp.gain<.012)return;
 const out=ctx.createGain();out.gain.value=sp.gain;const pan=ctx.createStereoPanner?.();
 if(pan){pan.pan.value=sp.pan;out.connect(pan);pan.connect(master)}else out.connect(master);
 // Cleanup once the longest synthetic cue has ended; no accumulation of
 // transient graph nodes during NPC traffic or firefights.
 let remaining=0;const cleanup=()=>{if(--remaining<=0){out.disconnect?.();pan?.disconnect?.()}};
 function tone(f1,f2,d,amp,type='sine',delay=0){
  let start=t+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,f1),start);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),start+d);g.gain.setValueAtTime(.001,start);g.gain.exponentialRampToValueAtTime(Math.max(.002,amp*p),start+Math.min(.01,d*.2));g.gain.exponentialRampToValueAtTime(.001,start+d);o.connect(g);g.connect(out);remaining++;o.onended=()=>{o.disconnect?.();g.disconnect?.();cleanup()};o.start(start);o.stop(start+d+.02);
 }
 function burst(d,amp,f,type='lowpass',delay=0,Q=.8){
  const o=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter(),start=t+delay;
  o.buffer=noise;filter.type=type;filter.frequency.value=f;if(filter.Q)filter.Q.value=Q;g.gain.setValueAtTime(Math.max(.002,amp*p),start);g.gain.exponentialRampToValueAtTime(.001,start+d);o.connect(filter);filter.connect(g);g.connect(out);remaining++;o.onended=()=>{o.disconnect?.();filter.disconnect?.();g.disconnect?.();cleanup()};o.start(start);o.stop(start+d+.018)
 }
 switch(name){
 case 'shot':case 'pistol':case 'automatic':case 'shotgun':{
   // Stylized arcade transients; deliberately broad, fictional sound cues.
   const heavy=name==='shotgun';burst(heavy?.19:.115,heavy?.40:.33,heavy?1140:1700,'highpass');burst(.11,.18,380,'lowpass');tone(102,34,.10,.17,'sine');burst(.22,.045,1000,'lowpass',.075);break;
 }
 case 'reload':burst(.055,.105,1950,'bandpass');tone(520,260,.055,.052,'triangle');burst(.07,.085,1080,'bandpass',.18);tone(730,340,.065,.044,'triangle',.19);break;
 case 'punch':case 'thump':burst(.11,.19,340);tone(105,40,.135,.18,'sine');break;
 case 'crash':burst(.34,.36,810,'lowpass');tone(85,28,.32,.28,'sine');burst(.24,.23,1600,'bandpass',.016);tone(270,78,.15,.105,'triangle',.022);burst(.21,.081,3200,'highpass',.08);break;
 case 'metal':burst(.32,.23,2300,'bandpass');tone(955,244,.18,.10,'triangle');tone(1370,430,.18,.049,'sine',.04);break;
 case 'dooropen':burst(.075,.085,1140,'bandpass');tone(175,106,.095,.08,'triangle');break;
 case 'door':burst(.065,.17,640);tone(142,62,.13,.22,'sine');burst(.11,.11,1180,'bandpass',.012);tone(360,120,.071,.04,'triangle',.013);break;
 case 'step':{
  const paved=!source?isRoad(player.x,player.z):isRoad(source.x,source.z);
  burst(.069,.10,paved?720:440,'bandpass');tone(117,53,.081,.05,'sine');burst(.045,.037,paved?1850:1100,'highpass',.016);break;
 }
 case 'horn':tone(402,398,.36,.15,'triangle');tone(489,486,.36,.10,'triangle');tone(801,796,.36,.026,'sine');break;
 case 'gear':burst(.07,.045,760,'bandpass');tone(162,78,.072,.054,'triangle');break;
 case 'bird':tone(1660,2320,.10,.011,'sine');tone(2020,1510,.13,.008,'sine',.11);break;
 case 'reward':for(let i=0;i<4;i++){let f=[440,554,659,880][i];tone(f,f,.19,.09,'sine',i*.085)}break;
 case 'repair':for(let i=0;i<3;i++){burst(.10,.09,1400,'bandpass',i*.11);tone(350+i*160,200+i*150,.18,.08,'triangle',i*.11)}break;
 case 'alert':tone(360,680,.23,.09,'triangle');tone(680,450,.24,.085,'triangle',.24);break;
 case 'fail':tone(250,110,.4,.12,'triangle');tone(180,60,.3,.085,'sine',.22);break;
 default:tone(520,730,.10,.043,'sine');
 }
 }catch{}
}
function updateAudio(dt){
 if(!sound)return;try{
 const {ctx,engine,traffic,sirens,roadBed,tire,wind,weather,ambient,air,setVoiceModel}=sound,t=ctx.currentTime;
 sound.tick+=Math.max(0,dt||0);if(sound.tick<.034)return;const d=Math.min(.14,sound.tick);sound.tick=0;sound.audioWallClock+=d;
 function updateVoice(voice,actor,local){
  if(!actor){audioParam(voice.bus.gain.gain,0,t,.10);voice.actor=null;voice.state=null;return}
  if(actor!==voice.actor){voice.actor=actor;voice.state=null}
  const s=audioEngineState(actor,voice.state,d,local);voice.state=s;
  if(!s.running){audioParam(voice.bus.gain.gain,0,t,.11);return}
  setVoiceModel(voice,s.model);
  const sp=local?{gain:1,dist:0,pan:0}:audioSpatial(actor,64);
  // Combustion frequency tracks engine RPM, which also changes under load
  // when stationary and falls on a simulated gear shift. Pulse-loop playback
  // produces realistic low exhaust tones without oscillator buzz.
  const shiftGain=1-.57*clamp(s.shift/.2,0,1);
  const rate=clamp(s.rpm*s.recipe.cyl/120/s.recipe.base,.31,3.7);
  const load=s.load,rev=clamp((s.rpm-s.recipe.idle)/(s.recipe.red-s.recipe.idle),0,1);
  const distanceLowpass=1/(1+sp.dist*.035);
  audioParam(voice.idle.node.playbackRate,rate,t,.095);audioParam(voice.power.node.playbackRate,rate,t,.07);
  audioParam(voice.idle.filter.frequency,(430+rev*425)*s.recipe.dark*distanceLowpass,t,.09);
  audioParam(voice.power.filter.frequency,(520+load*1350+rev*350)*s.recipe.mech*distanceLowpass,t,.075);
  audioParam(voice.idle.g.gain,(.24+.12*(1-load)+rev*.02)*shiftGain,t,.07);
  audioParam(voice.power.g.gain,(.048+.34*load+.035*rev)*shiftGain,t,.055);
  audioParam(voice.bus.gain.gain,(local?.82:.35)*sp.gain,t,.09);
  audioParam(voice.bus.pan?.pan,sp.pan,t,.075);
 }
 const c=driving,eng=c&&c.hp>0&&!panel,v=Math.abs(c?.s||0);
 updateVoice(engine,c,true);
 const nearby=cars.filter(o=>o!==c&&o.hp>0&&(o.ai||o.cop||o.racer||Math.abs(o.s)>1)&&(o.fuel??100)>.01).map(o=>({o,dist:Math.hypot(o.x-player.x,o.z-player.z)})).filter(e=>e.dist<64).sort((a,b)=>a.dist-b.dist).slice(0,traffic.length+2);
 const used=new Set();
 // Stable voice assignments stop nearest-neighbour shuffling from producing
 // hard audio cutoffs when two cars briefly cross at the same distance.
 for(const voice of traffic){let e=nearby.find(q=>q.o===voice.actor);if(e&&e.dist<48){used.add(e.o);updateVoice(voice,e.o,false)}else if(voice.actor&&!e){updateVoice(voice,null,false)}}
 for(const voice of traffic){
  if(voice.actor&&used.has(voice.actor))continue;
  const e=nearby.find(q=>!used.has(q.o));if(e){used.add(e.o);updateVoice(voice,e.o,false)}else updateVoice(voice,null,false);
 }
 // Friction and tire rolling are separate from engine, so a stopped car can
 // rev naturally and a rolling car can coast with quiet exhaust.
 const paved=!!c&&isRoad(c.x,c.z);
 const skidding=eng&&v>5?(Math.abs(c.skid||0)*1.7+(keys.hand?.55:0)+((c.brake??(keys.back?1:0))>.75&&v>13?.26:0)):0;
 audioParam(tire.gain.gain,eng?clamp(skidding*(.07+v*.003),0,.19):0,t,.07);
 audioParam(tire.filter.frequency,740+v*34+(paved?220:0),t,.08);
 audioParam(roadBed.gain.gain,eng?Math.min(.15,v*.0037)*(paved?1:1.4):0,t,.13);
 audioParam(roadBed.filter.frequency,(paved?330:235)+v*9,t,.12);
 audioParam(wind.gain.gain,eng?Math.min(.13,v*v*.00013):0,t,.18);
 audioParam(wind.filter.frequency,330+v*16,t,.14);
 audioParam(weather.gain.gain,rain&&!panel?.135:0,t,.26);
 audioParam(ambient.gain.gain,!panel?.036:0,t,.35);
 audioParam(air.gain.gain,!panel?.012*(.7+daylight*.5):0,t,.35);
 if(!panel&&daylight>.55&&sound.audioWallClock-sound.birdAt>9.6){sound.birdAt=sound.audioWallClock;sfx('bird',.42,{x:player.x+12,z:player.z-6})}
 const police=cars.filter(o=>(o.siren||wanted&&o.cop&&o.pursuit)&&o.hp>0&&!o.officer).map(o=>({o,sp:audioSpatial(o,125)})).sort((a,b)=>a.sp.dist-b.sp.dist).slice(0,sirens.length);
 sirens.forEach((s,i)=>{const entry=police[i],sp=entry?.sp,phase=(sound.audioWallClock*.80+i*.47)%1;const freq=550+Math.sin(phase*Math.PI)*510;
   audioParam(s.a.frequency,freq,t,.065);audioParam(s.h.frequency,freq*2,t,.065);audioParam(s.bus.gain.gain,entry&&!panel?.94*sp.gain:0,t,.14);audioParam(s.bus.pan?.pan,sp?.pan||0,t,.075);
 })
 }catch{}
}
root.addEventListener?.('pointerdown',()=>initAudio(),{passive:true});
function norm(a){let l=Math.hypot(...a)||1;return a.map(v=>v/l)}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
function view(eye,target){
let z=norm(eye.map((v,i)=>v-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);
return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]
}
function multiply(a,b){let r=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];return r}
function perspective(aspect){let f=1/Math.tan(Math.PI/6)*Math.min(1,Math.max(.69,aspect/.86)),n=.17,F=340;return [f/aspect,0,0,0,0,f,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]}

const fx=root.querySelector('.fx'),fxc=fx.getContext('2d');
function guidancePath(p,d,onFoot){
 if(Math.abs(p.x)>155||Math.abs(d.x)>155){let route=[],reg=x=>x<-175?0:x>175?1:-1;const a=reg(p.x),b=reg(d.x),gate=i=>i===0?[-150,-40]:[150,40],conn=i=>outerLoops[i][0];const follow=(i,from,to)=>{let r=polyRoute(outerLoops[i]),n=nearestRoutePoint(r,from[0],from[1]),m=nearestRoutePoint(r,to[0],to[1]),dist=(m.s-n.s+r.len)%r.len,dir=dist<r.len/2?1:-1;dist=Math.min(dist,r.len-dist);let q=[from];for(let j=0;j<dist;j+=6){let v=getRoute(r,n.s+dir*j);q.push([v.x,v.z])}return [...q,to]};if(a===b&&a!==-1)return follow(a,[p.x,p.z],[d.x,d.z]);if(a!==-1)route.push(...follow(a,[p.x,p.z],conn(a)),gate(a));else route.push([p.x,p.z]);const t=b!==-1?gate(b):[d.x,d.z],start=route.at(-1);route.push(...gridGuidancePath({x:start[0],z:start[1]},{x:t[0],z:t[1]},false));if(b!==-1)route.push(conn(b),...follow(b,conn(b),[d.x,d.z]));return route}
 return gridGuidancePath(p,d,onFoot)
}
function gridGuidancePath(p,d,onFoot){
 if(onFoot)return [[p.x,p.z],[d.x,d.z]];
 const near=v=>roads.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a,roads[0]);
 const sx=near(p.x),sz=near(p.z),dx=near(d.x),dz=near(d.z);
 const startVertical=Math.abs(p.x-sx)<=Math.abs(p.z-sz),endVertical=Math.abs(d.x-dx)<=Math.abs(d.z-dz);
 let a=startVertical?[sx,p.z]:[p.x,sz],b=endVertical?[dx,d.z]:[d.x,dz];
 const result=[[p.x,p.z],a];
 if(startVertical&&endVertical&&sx===dx)result.push(b);
 else if(!startVertical&&!endVertical&&sz===dz)result.push(b);
 else if(startVertical&&!endVertical)result.push([sx,dz],b);
 else if(!startVertical&&endVertical)result.push([dx,sz],b);
 else if(startVertical)result.push([sx,sz],[dx,sz],b);
 else result.push([sx,sz],[sx,dz],b);
 result.push([d.x,d.z]);return result
}
function renderFX(eye,target){
 if(!fxc)return;const W=Math.max(1,canvas.clientWidth),H=Math.max(1,canvas.clientHeight);if(fx.width!==W||fx.height!==H){fx.width=W;fx.height=H}
 const c=fxc;c.clearRect(0,0,W,H);const V=view(eye,target),f=perspective(W/H)[5]*H*.5;
 function P(x,y,z){y+=groundHeight(x,z);let a=V[0]*x+V[4]*y+V[8]*z+V[12],b=V[1]*x+V[5]*y+V[9]*z+V[13],d=-(V[2]*x+V[6]*y+V[10]*z+V[14]);return d>.28?[W/2+a*f/d,H/2-b*f/d,d]:null}
 function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(255,235,184,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}

 if(wanted||rescue?.car.siren){for(let a of cars)if(a.siren||a.cop&&a.pursuit){const q=P(a.x,a.siren?2.84:2.4,a.z);if(q&&q[0]>-15&&q[0]<W+15&&q[1]>0&&q[1]<H)glow(q[0],q[1],clamp(650/q[2],6,55),Math.sin(elapsed*18)>0?'rgba(255,66,59,.8)':'rgba(55,145,255,.82)')}}
 if(arrestScene&&arrestScene.age>2.25){c.fillStyle='rgba(8,12,17,'+clamp((arrestScene.age-2.25)/.4,0,.98)+')';c.fillRect(0,0,W,H)}
 if(rain&&!inMarket()){c.strokeStyle='rgba(205,229,250,.21)';c.lineWidth=1.1;c.beginPath();for(let i=0;i<graphics().rain;i++){const x=((i*137.73+elapsed*75)%W+W)%W,y=(i*91.61+elapsed*(230+i%5*37))%H;c.moveTo(x,y);c.lineTo(x-3-(i%4),y+9+(i%7)*2)}c.stroke();let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(130,166,200,.075)');g.addColorStop(1,'rgba(30,55,80,.11)');c.fillStyle=g;c.fillRect(0,0,W,H)}
}
function cameraWall(x,z,margin=.33){
 return buildings.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin)
}
let shot=null;
const lens=root.querySelector('.photo-lens'),touches=new Map();
function photoMode(on){
 unlockLook(); clearKeys();touches.clear();
 if(on){
  closePanel();
  shot={fresh:true,a:cameraState?.a??player.a,pitch:.23,dist:driving?7.4:4.1};
 }else shot=null;
 root.classList.toggle('photograph',on);lens.hidden=!on
}
function photoView(p){
 const a=shot.a,s=Math.sin(a),c=Math.cos(a),e=Math.sin(shot.pitch);
 const target=[p.x,groundHeight(p.x,p.z)+(driving?.86:1.04),p.z];
 let distance=shot.dist;
 for(let d=.28;d<distance;d+=.22){
  const k=d*Math.cos(shot.pitch);
  if(cameraWall(p.x-s*k,p.z-c*k,.15)){distance=Math.max(.16,d-.23);break}
 }
 const x=p.x-s*distance*Math.cos(shot.pitch),z=p.z-c*distance*Math.cos(shot.pitch);
 return {eye:[x,Math.max(groundHeight(x,z)+.28,target[1]+distance*e),z],target}
}
lens.addEventListener('pointerdown',e=>{
 if(!shot)return;
 e.preventDefault();try{lens.setPointerCapture(e.pointerId)}catch{}
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,tap:true});
 if(touches.size>1)for(const t of touches.values())t.tap=false
});
lens.addEventListener('pointermove',e=>{
 const t=touches.get(e.pointerId);if(!t||!shot)return;
 const dx=e.clientX-t.x,dy=e.clientY-t.y;
 if(Math.hypot(e.clientX-t.startX,e.clientY-t.startY)>5)t.tap=false;
 if(touches.size===1){
  shot.a-=dx*.009;shot.pitch=clamp(shot.pitch+dy*.006,-.19,1.31)
 }else if(touches.size===2){
  const b=[...touches.values()].find(v=>v!==t);
  const old=Math.hypot(t.x-b.x,t.y-b.y),next=Math.hypot(e.clientX-b.x,e.clientY-b.y);
  if(old>8&&next>8)shot.dist=clamp(shot.dist*old/next,driving?3.55:1.7,15)
 }
 t.x=e.clientX;t.y=e.clientY
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])lens.addEventListener(event,e=>{
 const t=touches.get(e.pointerId);touches.delete(e.pointerId);
 if(event==='pointerup'&&t?.tap&&shot)photoMode(false)
});
lens.addEventListener('wheel',e=>{if(shot){e.preventDefault();shot.fresh=true;shot.dist=clamp(shot.dist+e.deltaY*.008,driving?3.55:1.7,15)}},{passive:false});
window.addEventListener('blur',()=>touches.clear());

function inCockpit(){return !!(!rearHeld&&cameraMode===4&&driving&&!transition&&!arrestScene&&!shot)}
function computeView(p){
 if(rearHeld&&driving&&!shot&&!arrestScene&&!transition)return backView(p);
 if(inCockpit()){
  const c=driving,seat=driverSeat(c),frame=chassis(c),m=profile(c);
  const height=engine.centralSeat?.(c)?1.40:.18+((['compact','wagon'].includes(c.model)?2.10:1.99)-.18)*m.h;
  const dir=c.a+clamp(cameraOrbit,-1.47,1.47),cs=Math.cos(c.a),sn=Math.sin(c.a);
  const h=height-.30,off=.103-frame.pitch*h,lean=-frame.roll*h;
  const eye=[seat.x+sn*off+cs*lean,frame.y+h+frame.roll*(engine.centralSeat?.(c)?0:.53*m.w),seat.z+cs*off-sn*lean];
  const target=[eye[0]+Math.sin(dir)*12,eye[1]+(pcView()?12*Math.tan(lookPitch):0)-12*(.058+frame.pitch*Math.cos(dir-c.a)),eye[2]+Math.cos(dir)*12];
  lastView={eye,target,foot:false,yaw:dir,player:[p.x,p.z]};return {eye,target}
 }
 if(shot)return photoView(p);
 if(inMarket()&&!arrestScene){
  const yaw=walkYaw??p.a,y=groundHeight(18,18)+1.71;
  const eye=[p.x,y,p.z],target=[p.x+Math.sin(yaw)*4,y-.39+(pcView()?4*Math.tan(lookPitch):aiming?4*Math.tan(aimPitch):0),p.z+Math.cos(yaw)*4];
  lastView={eye,target,foot:true,aim:aiming,yaw,player:[p.x,p.z]};cameraState=null;return {eye,target}
 }
 const onFoot=!driving&&!transition;
 if(onFoot&&walkYaw===null)walkYaw=p.a;
 const aimingNow=onFoot&&equipped&&aiming;const yaw=onFoot?walkYaw:p.a+cameraOrbit;
 if(!cameraState||cameraState.foot!==onFoot)cameraState={a:yaw,dist:onFoot?4.7:9.1,foot:onFoot};
 const stamp=displayTime??elapsed,cameraDt=clamp(stamp-(cameraState.lastTime??(stamp-.016)),0,.08);
 cameraState.lastTime=stamp;
 const speedRatio=driving?clamp(Math.abs(driving.s)/32,0,1):0;
 const lag=onFoot?.046:.102+speedRatio*.072;
 cameraState.a+=turn(cameraState.a,yaw)*(aimingNow||pcView()?1:1-Math.exp(-cameraDt/lag));
 const ca=cameraState.a,cs=Math.cos(ca),sn=Math.sin(ca),mode=transition||arrestScene?0:cameraMode;
 let goal=onFoot?(aimingNow?(precision?2.45:3.85):5.25):driving?([8.15,6.55,17.4,6.6][mode]+Math.min(2,Math.abs(driving.s)*.067)):7.8;
 let height=onFoot?(aimingNow?2.65:3.42):driving?[4.38,3.10,11.3,3.0][mode]:4.6;
 let blockedView=false;
 // Check the whole eye-to-player ray, not only its endpoint. Close to a wall the camera retracts and rises.
 for(let d=.65;d<goal;d+=.42){
  if(cameraWall(p.x-sn*d,p.z-cs*d,onFoot?.25:.52)){
   let lo=Math.max(0,d-.42),hi=d;
   for(let j=0;j<5;j++){const m=(lo+hi)*.5;if(cameraWall(p.x-sn*m,p.z-cs*m,onFoot?.25:.52))hi=m;else lo=m}
   blockedView=true;goal=Math.max(.18,lo-.14);break
  }
 }
 if(goal<3.0&&onFoot)height+=1.9*(1-goal/3);
 const closing=goal<cameraState.dist;
 cameraState.dist=mixStep(cameraState.dist,goal,cameraDt,closing?.085:.16);
 if(closing&&blockedView)cameraState.dist=goal;
 const dist=cameraState.dist,sway=onFoot?0:shake*.10*Math.sin(elapsed*88);
 const lean=driving&&mode<2?clamp((driving.visualRoll||0)*6,-.34,.34):0;
 let eye=[p.x-sn*dist+cs*(sway-lean),height+sway+(driving&&mode<2?(driving.visualPitch||0)*1.6:0),p.z-cs*dist-sn*(sway-lean)];if(onFoot&&cameraWall(eye[0],eye[2],.18)){cameraState.dist=.18;eye=[p.x-sn*.18,5.6,p.z-cs*.18]}
 // The walking camera is centered on the *current* world coordinates of the player and independent of their facing.
 // Holding the joystick to the left/back no longer moves the gaze away from the character.
 let target=onFoot?[p.x+sn*1.65,1.36,p.z+cs*1.65]:[p.x+Math.sin(p.a)*Math.max(.6,5.5-Math.abs(cameraOrbit)*2.5),1.28,p.z+Math.cos(p.a)*Math.max(.6,5.5-Math.abs(cameraOrbit)*2.5)];
 if(driving&&mode===3&&!transition){let dir=p.a+cameraOrbit*.65;eye=[p.x+Math.sin(p.a)*1.24,2.16*profile(driving).h,p.z+Math.cos(p.a)*1.24];target=[eye[0]+Math.sin(dir)*14,1.68,eye[2]+Math.cos(dir)*14]}
 if(driving&&mode<2&&!transition){
  const reach=clamp((driving.yawRate||0)*.24,-.18,.18);
  cameraState.reach=mixStep(cameraState.reach??reach,reach,cameraDt,.085);
  const ahead=clamp(3.2+speedRatio*1.35-Math.abs(cameraOrbit)*1.8,.35,4.55);
  target=[p.x+Math.sin(ca+cameraState.reach)*ahead,1.38,p.z+Math.cos(ca+cameraState.reach)*ahead]
 }
 if(aimingNow){
  const shift=cameraWall(eye[0]-cs*.48,eye[2]+sn*.48,.18)?0:.48;
  eye[0]-=cs*shift;eye[2]+=sn*shift;
  // Keep the sight at chest height seven metres ahead in both shoulder views.
  const shoulder=precision?1.87:2.22,drop=(shoulder-1.27)/(7+dist);
  eye[1]=shoulder+groundHeight(p.x,p.z)-groundHeight(eye[0],eye[2]);
  target=[p.x+sn*13,shoulder+(Math.tan(aimPitch)-drop)*(13+dist),p.z+cs*13]
 }
 if(driving&&mode<3&&!transition){
  // Both ends of the chase camera follow one chassis plane, not two unrelated road tiles.
  const frame=chassis(driving),slope=clamp(frame.along,-.24,.24);
  cameraState.slope=mixStep(cameraState.slope??slope,slope,cameraDt,.19);
  const tilt=cameraState.slope*Math.cos(ca-p.a);
  eye[1]=Math.max(groundHeight(eye[0],eye[2])+.5,eye[1]+frame.y-dist*tilt);
  target[1]+=frame.y+tilt*Math.hypot(target[0]-p.x,target[2]-p.z)
 }else{
  eye[1]+=groundHeight(eye[0],eye[2]);
  target[1]+=driving?groundHeight(target[0],target[2]):groundHeight(p.x,p.z)
 }

 if(pcView()&&!aimingNow&&!transition&&!arrestScene){
  if(onFoot||mode<3){
   const rise=Math.min(dist,9)*Math.tan(lookPitch);
   eye[1]=Math.max(groundHeight(eye[0],eye[2])+.4,eye[1]-rise);
   target[1]+=Math.tan(lookPitch)*(onFoot?1.65:2.6)
  }else target[1]+=14*Math.tan(lookPitch)
 }
 lastView={eye,target,aim:aimingNow,foot:onFoot,yaw:ca,player:[p.x,p.z]};
 return {eye,target};
}
const dynamicTriangles=[],propGeometry=new WeakMap();
let lastRadar=-Infinity,lastHUD=-Infinity,radarBig=false;
function render(){
 if(mapOpen){drawAtlas();return}
bootStage('Камера');let p=player,{eye,target}=computeView(p);const phase=(clock-6)*Math.PI/12,sunDir=norm([-Math.cos(phase)*.72,Math.max(.09,Math.sin(phase)),.46]),dusk=clamp(1-Math.abs(Math.sin(phase))*2.2,0,1)*clamp(daylight*2.8,0,1);

photoQuality=!!shot;const config=graphics(),[w,h]=frameSize(canvas.clientWidth,canvas.clientHeight,devicePixelRatio||1,shot?{pixels:1800000,ratio:2.5}:config,shot?1:qualityMode==='auto'?qualityScale:1);
const vx=target[0]-eye[0],vz=target[2]-eye[2],len=Math.hypot(vx,vz)||1;
const visible=(o,range)=>{
 const dx=o.x-p.x,dz=o.z-p.z;if(dx*dx+dz*dz>range*range)return false;
 if(config.mode==='high'||shot||dx*dx+dz*dz<22*22)return true;
 const ex=o.x-eye[0],ez=o.z-eye[2],forward=(ex*vx+ez*vz)/len,side=Math.abs(ex*vz-ez*vx)/len;
 // Keep a generous allowance for wide landscape cameras and nearby shadows.
 return forward>-12&&side<Math.max(14,forward*2.15+12)
};
const V=view(eye,target),P=perspective(w/h);
streamCrowd(eye,V,P,config);
engine.begin({skidMarks,w,h,cockpit:inCockpit(),episode,chassis,tyreHeight,inside:inMarket(),cars,peds,props,eye,target,fov:2*Math.atan(1/perspective(w/h)[5])*180/Math.PI,sunDir,daylight,dusk,wetness,elapsed,p,driving,transition,groundHeight,profile,qualityMode:shot?'high':config.mode,job});
bootStage('Геометрия объектов');const dyn=dynamicTriangles;dyn.length=0;
for(let o of signals)if(visible(o,config.propRange)){
 const color=signalColor(o.ix,o.iz,o.axis),colors=['#723a39','#77623a','#31553b'];
 const active=['red','yellow','green'].indexOf(color);colors[active]=['#f16758','#f7cb55','#5be192'][active];
 for(let i=0;i<3;i++){let xx=o.x+(o.axis==='x'?o.side*.205:0),zz=o.z+(o.axis==='z'?o.side*.205:0);box(dyn,xx,3.60-i*.34,zz,.25,.24,.055,colors[i],o.a)}
}
for(let i=0;i<14;i++){const angle=i*Math.PI*2/14,cy=(elapsed*.8+i*.031)%1;let r=1.3*(.24+cy*.9),y=1.8+Math.sin(cy*Math.PI)*1.5-cy*.25;box(dyn,Math.cos(angle)*r,y,Math.sin(angle)*r,.045,.19,.045,'#9bdde7',angle)}

for(let o of props)if(visible(o,config.propRange)){
if(!o.alive){if(o.type==='lamp'&&elapsed-o.fell<15)fallenPole(dyn,o);continue}
const cacheable=!o.vx&&!o.vz&&elapsed-(o.shake??-5)>.32;
 const cached=cacheable&&propGeometry.get(o);
 if(cached&&cached.x===o.x&&cached.z===o.z&&cached.hp===o.hp){for(const v of cached.data)dyn.push(v);continue}
 const first=dyn.length;
 if(o.type==='crate'||o.type==='bin'){streetItem(dyn,o)}
 else if(o.type==='lamp'){
box(dyn,o.x,2.5,o.z,.23,5,.23,'#68716f');
box(dyn,o.x+.4,5,o.z,1.15,.22,.28,'#767e7a');
box(dyn,o.x+.83,4.87,o.z,.43,.13,.55,'#e1ddc2')
}else{
box(dyn,o.x,.6,o.z,3.8,.12,.17,'#777e75');
box(dyn,o.x,1.25,o.z,3.8,.12,.17,'#777e75');
for(let i=-1;i<=1;i++)box(dyn,o.x+i*1.5,.65,o.z,.11,1.3,.14,'#555f57');
}
if(cacheable)propGeometry.set(o,{x:o.x,z:o.z,hp:o.hp,data:dyn.slice(first)});
}
for(let d of debris){if(!visible(d,config.propRange))continue;if(d.type==='door'){let q={x:d.x,z:d.z,a:d.a};beveled(dyn,q,0,d.y,0,.12,.77,1.52,d.col,.85,.86);box(dyn,d.x,d.y+.45,d.z,.095,.35,1.42,'#354d60',d.a)}else if(d.type==='spark'||d.type==='flake')drawShard(dyn,d);else if(d.type==='chip')box(dyn,d.x,d.y,d.z,.048,.025,.085,d.col,d.a);else box(dyn,d.x,d.y,d.z,.18,.18,.6,d.col,d.a)}
drawRescue(dyn);cars.forEach(c=>{if(c!==driving&&c!==transition?.car&&!visible(c,config.carRange))return;const loaded=!c.ambulance&&engine.vehicle(c);if(!loaded)drawCar(dyn,c);drawOccupants(dyn,c,loaded);const o=c.officer;if(o&&Math.hypot(o.x-p.x,o.z-p.z)<95){drawPerson(dyn,o,o.active||o.pose==='seatExit');if(!o.down&&(o.pose==='aim'||o.pose==='reload')){local(dyn,o,.09,o.pose==='reload'?1.03:1.22,o.pose==='reload'?.39:.66,.10,.12,.27,'#30353a');if(o.shotFlash>0)local(dyn,o,.09,1.22,.84,.14,.14,.14,'#f8deb4')}}});
for(let o of peds)if(!o.onCot&&!o.loaded&&!o.hospital&&(o.eviction||visible(o,config.pedRange)&&cameraContains(V,P,o.x,o.z,1.8))){if(o.kneel||!engine.walker(o,o.active))drawPerson(dyn,o,o.active||o.eviction);}
p.armed=equipped&&!driving&&!transition&&!arrestScene;
p.kick=p.armed?clamp(1-(elapsed-lastShotAt)/.16,0,1)**2:0;
p.load=p.armed&&reloadIndex>=0?Math.sin(Math.PI*clamp((reloadAt-elapsed)/weaponSpec().reload,0,1)):0;
if(p.armed){const w=weaponSpec(),long=w.id!=='pistol',Y=1.27-.24*p.load+.09*p.kick,L=long?(w.id==='shotgun'?.75:.60):.29,Z=.62-.27*p.load-.08*p.kick;
 local(dyn,p,.10,Y,Z+L*.1,.105,.115,L,'#30353a');
 local(dyn,p,.10,Y-.07,Z-L*.15,.105,.16,.13,'#54555a');
 if(long){local(dyn,p,.10,Y-.025,Z-L*.54,.12,.17,.22,'#615f58');if(w.id==='automatic')local(dyn,p,.10,Y-.16,Z,.08,.23,.14,'#32383a')}
 if(elapsed-lastShotAt<.07)local(dyn,p,.10,Y,Z+L*.69,.16,.16,.18,'#ffdb8d')
}
if(arrestScene||transition){
 if(!(transition&&['approach','pull'].includes(p.pose)&&engine.walker(p,p.pose==='approach')))drawPerson(dyn,p,!!transition)
}else if(!driving&&(!inMarket()||shot)&&!engine.walker(p,(p.walkSpeedActual||0)>.14))drawPerson(dyn,p,(p.walkSpeedActual||0)>.14);
for(let n of contacts)if(!n.down&&!n.loaded&&!n.hospital&&Math.hypot(n.x-p.x,n.z-p.z)<90){

 mesh(dyn,n.x,2.25+Math.sin(elapsed*2)*.10,n.z,.46,.60,.46,'#71cbe9',elapsed*.4,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]);
}

if(rival&&rival.racer)mesh(dyn,rival.x,2.55,rival.z,.60,.76,.60,'#fb825a',elapsed,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]);
const customRoute=job==='free'&&waypoint, dest=customRoute||jobTarget();
if(job==='parking'){for(let side of [-1,1]){box(dyn,dest.x+side*1.8,.205,dest.z,.12,.038,6.6,'#efca69');box(dyn,dest.x,.207,dest.z+side*3.3,3.7,.038,.12,'#efca69')}}
if(job==='taxi'&&jobStage===0){const wait={x:dest.x+3.1,z:dest.z,a:Math.PI*.25,col:'#e0bd79',skin:'#d6ae88'};drawPerson(dyn,wait,false)}
if(job==='air'){
 airArrows(dyn,p,dest);
 const rad=episode.route?5:3.3;
 for(let i=0;i<24;i++){const t=i*Math.PI/12;box(dyn,dest.x+Math.sin(t)*rad,.23,dest.z+Math.cos(t)*rad,rad*.215,.09,.22,'#43efd6',t,5)}
}else if(job!=='free'||customRoute?.market){const walkingTarget=job==='parcel'||customRoute?.market||job==='night'&&(jobStage===1||jobStage===3),radius=walkingTarget?1.55:3.2,markerColor=job==='clean'?'#65d8d0':walkingTarget?'#ffe297':'#f9cb5b';
if(job==='clean'){
 const following=lapGates[(jobStage+1)%lapGates.length],a=Math.atan2(following.x-dest.x,following.z-dest.z);
 for(const side of [-1,1]){
  const X=dest.x+side*Math.cos(a)*4.7,Z=dest.z-side*Math.sin(a)*4.7;
  box(dyn,X,1.66,Z,.14,3.2,.14,'#5ed8ce',a,12);
  for(let j=0;j<5;j++)box(dyn,X,2+j*.25,Z,.46,.24,.18,j%2?'#203136':'#e7e8d9',a)
 }
}
for(let i=0;i<20;i++){let ang=i*Math.PI/10,xx=dest.x+Math.sin(ang)*radius,zz=dest.z+Math.cos(ang)*radius;box(dyn,xx,.23,zz,radius*.32,.055,.16,markerColor,ang+Math.PI/2)}
const pulse=.14*Math.sin(elapsed*3.1),sz=walkingTarget?.60:.92;
mesh(dyn,dest.x,1.05+pulse,dest.z,sz,sz*1.52,sz,'#efca69',elapsed*.8,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]],null,false);
}
if((job==='parcel'||job==='night'&&jobStage>=2)&&!driving&&!transition&&(!inMarket()||shot)){
 const cs=Math.cos(p.a),sn=Math.sin(p.a),x=p.x-sn*.245,z=p.z-cs*.245;
 ringsMesh(dyn,x,1.05,z,.46,.54,.27,'#c98e3f',p.a,[[-1,.72],[-.65,1],[.55,1],[1,.65]],10);
 local(dyn,p,0,1.15,-.39,.31,.06,.025,'#f4cc7c');
}

const garageVisible=visible(garage,60),stationVisible=visible(station,60);
if(garageVisible||stationVisible)for(let i=0;i<12;i++){let a=i*Math.PI/6;if(garageVisible)box(dyn,garage.x+Math.sin(a)*4,.25,garage.z+Math.cos(a)*4,1.6,.1,.25,'#63d6a0',a+Math.PI/2);if(stationVisible)box(dyn,station.x+Math.sin(a)*4,.25,station.z+Math.cos(a)*4,1.6,.1,.25,'#68c3f1',a+Math.PI/2)}
drawAircraft(dyn);bootStage('Three.js / кадр');engine.draw(dyn);
renderFX(eye,target);
const nowUI=typeof performance!=='undefined'?performance.now():elapsed*1000,bigNow=false;
if(nowUI-lastRadar>= (bigNow?75:125)||radarBig!==bigNow){lastRadar=nowUI;radarBig=bigNow;
m.setTransform(2,0,0,2,0,0);m.clearRect(0,0,164,164);m.fillStyle='#294c59';m.fillRect(0,0,164,164);
m.save();m.translate(82,82);const big=false;m.scale(.68,.68);m.translate(-p.x,-p.z);for(const poly of islandPolys){m.fillStyle='#485c52';m.beginPath();poly.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));m.closePath();m.fill()}for(const [pts,loop] of [...outerLoops.map(p=>[p,true]),...links.map(p=>[p,false])]){m.strokeStyle='#abb4ac';m.lineWidth=15;m.beginPath();pts.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));if(loop)m.closePath();m.stroke()}
m.fillStyle='#abb4ac';for(let r of roads){m.fillRect(r-11,-151,22,302);m.fillRect(-151,r-11,302,22)}for(let pts of cityCurves){m.strokeStyle='#abb4ac';m.lineWidth=22;m.beginPath();pts.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));m.stroke()}
m.fillStyle='#293b39';for(let b of buildings)m.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
if((job!=='free'||customRoute)&&typeof m.stroke==='function'){
 const path=episode?airGuide(p,dest):guidancePath(p,dest,!driving);m.strokeStyle=episode?'#5effed':'#edc56aa8';m.lineWidth=big?10:4;m.lineJoin='round';m.lineCap='round';m.setLineDash?.(!driving?[4,4]:[7,4]);m.beginPath();for(let i=0;i<path.length;i++)i?m.lineTo(...path[i]):m.moveTo(...path[i]);m.stroke();m.setLineDash?.([]);
}
if(episode?.beam){m.fillStyle='#ff594789';m.beginPath();m.arc(episode.beam.x,episode.beam.z,7,0,Math.PI*2);m.fill()}
for(let c of cars){m.fillStyle=c===driving?'#ffffff':c.siren?'#81f1ff':c.cop&&!c.control?(c.pursuit?'#f06f65':'#70a6ed'):c.racer?'#f78a5c':c.recovery?'#e7c56e':c.ai?'#bdaa7d':'#7b9ca1';m.beginPath();m.arc(c.x,c.z,3.3,0,7);m.fill()}
if(wanted&&searching&&lastSeen){m.fillStyle='#f0bd5729';m.beginPath();m.arc(lastSeen.x,lastSeen.z,24,0,Math.PI*2);m.fill()}if(job!=='free'||customRoute){m.fillStyle=episode?'#5effed':customRoute?'#ffb254':'#edc56a';m.beginPath();m.arc(dest.x,dest.z,7,0,Math.PI*2);m.fill();}
m.fillStyle='#70d9aa';m.beginPath();m.arc(garage.x,garage.z,6,0,Math.PI*2);m.fill();m.fillStyle='#69c7f5';m.beginPath();m.arc(station.x,station.z,6,0,Math.PI*2);m.fill();m.fillStyle='#83a5ff';m.beginPath();m.arc(precinct.x,precinct.z,5.5,0,Math.PI*2);m.fill();m.fillStyle='#e8817e';m.beginPath();m.arc(clinic.x,clinic.z,5.5,0,Math.PI*2);m.fill();for(let n of contacts){m.fillStyle='#73cde8';m.fillRect(n.x-2.6,n.z-2.6,5.2,5.2)}
for(let o of peds){m.fillStyle='#cfb798';m.fillRect(o.x-1,o.z-1,2,2)}
m.translate(p.x,p.z);m.rotate(-p.a);if(big)m.scale(3.2,3.2);m.strokeStyle='#12211f';m.lineWidth=big?8:3;m.fillStyle='#fcffef';m.beginPath();m.moveTo(0,8);m.lineTo(-5,-5);m.lineTo(5,-5);m.closePath();m.stroke();m.fill();m.restore();
}
if(nowUI-lastHUD>=80){lastHUD=nowUI;
let hp=driving?driving.hp:100;
root.querySelector('.control').hidden=!driving&&!transition;root.querySelector('.foot-control').hidden=!!driving||!!transition;const kmh=driving?Math.round(Math.abs(driving.s)*3.6):0;root.querySelector('.hud')?.classList?.toggle('onfoot',!driving&&!transition);root.querySelector('.speed').textContent=kmh;root.querySelector('.instruments').classList.toggle('limited',speedLimit);root.querySelector('.gear').textContent=driving?(driving.s<-.5?'R':kmh>1?'D'+Math.max(1,driving.gear||1):'N'):'·';root.querySelector('.speedbar i').style.width=Math.min(100,kmh/155*100)+'%';
root.querySelector('.health').style.width=hp+'%';
root.querySelector('.health').style.background=hp>50?'#82cf99':hp>20?'#dfb661':'#de6a65';
root.querySelector('.status').textContent=driving?profile(driving).name+': '+hp+'%':equipped?'Патроны: '+ammo:'Пешком';
root.querySelector('.money').textContent='₽ '+money;const fuel=driving?Math.round(driving.fuel??100):0;root.querySelector('.fuel-label').textContent=driving?fuel+'%':'—';root.querySelector('.fuelbar i').style.width=fuel+'%';root.querySelector('.fuelbar i').style.background=fuel<12?'#ed9571':'#79b9e8';root.querySelector('.refuel').setAttribute?.('data-mode',driving?'fuel':equipped?'armed':'weapon');root.querySelector('.refuel').textContent=driving?(Math.hypot(p.x-station.x,p.z-station.z)<11?'Заправить':'АЗС'):(equipped?'Убрать · '+ammo:'Оружие');const reticle=root.querySelector('.reticle');if(reticle)reticle.hidden=!(equipped&&aiming&&!driving&&!transition);
const bearing=turn(!driving&&walkYaw!==null?(cameraState?.a??walkYaw):p.a,Math.atan2(dest.x-p.x,dest.z-p.z)),nav=Math.abs(bearing)>2.35?'↓':bearing>.36?'←':bearing<-.36?'→':'↑';
radioHUD();root.querySelector('.mission').hidden=!!episode||job==='free'&&!customRoute;root.querySelector('.mission').textContent=customRoute?nav+'  '+Math.round(Math.hypot(p.x-dest.x,p.z-dest.z))+' м':job==='free'?'':nav+' '+jobLabel()+' · '+Math.round(Math.hypot(p.x-dest.x,p.z-dest.z))+' м'+(job==='race'&&jobStage?' · '+Math.ceil(raceTime)+' с':job==='duel'&&jobStage?' · '+Math.ceil(duelTime)+' с':'');
updateContextHUD();root.querySelector('.life-text').textContent=Math.round(playerHP);root.querySelector('.lifebar i').style.width=playerHP+'%';root.querySelector('.clock').textContent=fmtClock()+(rain?' · 🌧':'');root.querySelector('.wanted').hidden=!wanted;root.querySelector('.wanted').textContent='★'.repeat(wanted);root.querySelector('.wanted').classList.toggle('searching',searching);
const perf=root.querySelector('.perf-fps');if(perf)perf.textContent=Math.round(renderStats.fps)+' FPS · '+qualityLabels[graphics().mode];
}
}
// Interpolate the last two fixed steps only during drawing. Never feed visual poses to collisions.
const motionKeys=['x','z','a','spin','steer','s','yawRate','visualRoll','visualPitch','visualBounce'];
const history=new WeakMap();
let motionTick=0,displayTime=null;
function remember(o){
 let h=history.get(o);
 if(!h){h={prev:[],live:[]};history.set(o,h)}
 h.tick=motionTick;
 for(let i=0;i<motionKeys.length;i++)h.prev[i]=o[motionKeys[i]]
}
function snapshotMotion(){
 motionTick++;for(const c of cars)remember(c);
 if(driving&&!transition)remember(player)
}
function blendMotion(o,t,restore){
 const h=history.get(o);
 if(!h||h.tick!==motionTick)return;
 if(restore){if(!h.applied)return;h.applied=false}
 else{
  if(Math.abs(o.x-h.prev[0])+Math.abs(o.z-h.prev[1])>2)return;
  h.applied=true
 }
 for(let i=0;i<motionKeys.length;i++){
  const key=motionKeys[i],v=o[key],prev=h.prev[i];
  if(restore){if(h.live[i]!==undefined)o[key]=h.live[i];continue}
  h.live[i]=v;
  if(Number.isFinite(v)&&Number.isFinite(prev))o[key]=prev+(i===2||i===3?turn(prev,v):v-prev)*t
 }
}
function drawMotion(){
 if(shot||panel||transition||arrestScene)return render();
 const t=clamp(simulationDebt*60,0,1);
 displayTime=elapsed+(t-1)/60;
 try{
  for(const c of cars)blendMotion(c,t,false);
  if(driving)blendMotion(player,t,false);
  render()
 }finally{
  displayTime=null;
  for(const c of cars)blendMotion(c,1,true);
  blendMotion(player,1,true)
 }
}
let nextDraw=0;
let last=0,lastRender=-100,frameCount=0,renderWindow=0,renderFrames=0,simulationDebt=0;
bootStage('Создание мира');reset();
if(new URLSearchParams(location.search).get('episode')==='1')radioScreen('brief');

function frame(now){
 try{
  const raw=last?Math.max(0,now-last):16,dt=Math.min(.08,raw/1000);last=now;
  if(document.hidden){last=0;simulationDebt=0;requestAnimationFrame(frame);return}
  const begin=typeof performance!=='undefined'?performance.now():0;simulationDebt=simulationDebt+dt;
  if(panel==='jobs')engine.statusLine(root.querySelector('.asset-state'));bootStage('Обновление мира');while(simulationDebt+1e-8>=1/60){if(simulationDebt+1e-8<2/60)snapshotMotion();update(1/60);simulationDebt-=1/60;}
  if(panel==='broadcast'&&frameCount>0&&now-lastRender<160){requestAnimationFrame(frame);return}
  photoQuality=!!shot;const config=graphics();
  if(!shot?now>=nextDraw-Math.min(3,raw*.18):now-lastRender>=(touches.size?25:150)||shot.fresh){
   if(shot)shot.fresh=false;
   drawMotion();const interval=1000/config.fps;nextDraw=shot||nextDraw<=0||now-nextDraw>=interval?now+interval:nextDraw+interval;lastRender=now;frameCount++;renderFrames++;
   window.__r17Boot?.ready(fallback?'Совместимый 3D':'WebGL',frameCount);
   
  }
  const cost=Math.max(0,performance.now()-begin);renderStats.frameMs=renderStats.frameMs*.85+cost*.15;
  if(!shot&&!panel&&!mapOpen&&raw<200)sampleGraphics(raw,cost);
  renderWindow+=raw;if(renderWindow>=1000){renderStats.fps=renderFrames*1000/renderWindow;renderWindow=renderFrames=0}
  requestAnimationFrame(frame);
 }catch(error){console.error('Frame failed',error);bootFail('Игровой кадр',error)}
}
requestAnimationFrame(frame);
}catch(error){if(window.__r17Boot)window.__r17Boot.fail('Запуск игры',error);else throw error}
})();
