
(()=>{
try{
const root=document.getElementById('r17'),map=root.querySelector('.map'),m=map.getContext('2d');
let canvas=root.querySelector('.world'),fallback=null,gl=null,shaderFailed=false,forceSoftware=false,graphicsReason='';
try{forceSoftware=localStorage.getItem('r17-compatible-3d')==='1'}catch{}
let requestedMode='';
try{requestedMode=new URLSearchParams(location.search||'').get('mode')||''}catch{}
if(requestedMode==='compat')forceSoftware=true;
if(requestedMode==='webgl')forceSoftware=false;
function bootStage(stage){window.__r17Boot?.stage(stage)}
function bootFail(stage,error){if(window.__r17Boot)window.__r17Boot.fail(stage,error);else console.error(stage,error)}
bootStage('Инициализация рендера');
try{if(!forceSoftware)gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'default'})}catch{}
const notice=root.querySelector('.notice');
function enableSoftware(reason){
 graphicsReason=reason;const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;fallback=canvas.getContext('2d');
 if(!fallback)return false;gl=new Proxy({}, {get:()=>()=>null});root.querySelector('.brand').textContent='РАЙОН 17 · V14';return true
}
if(!gl&&!enableSoftware(forceSoftware?'manual':'no-webgl')){bootFail('Контекст',new Error('Браузер не создал WebGL или Canvas2D'));return}
function switchRenderer(mode){
 try{localStorage.setItem('r17-compatible-3d',mode==='compat'?'1':'0')}catch{}
 try{const u=new URL(location.href);u.searchParams.set('mode',mode);u.searchParams.set('v','14');location.replace(u.href);return true}catch{}
 return false
}
function reloadSoftware(){
 if(forceSoftware||requestedMode==='compat'||fallback){bootFail('Рендер',new Error('Совместимый режим не запустился'));return false}
 notice.textContent='Перезапуск в совместимом режиме…';
 if(!switchRenderer('compat'))bootFail('Рендер',new Error('Не удалось переключить режим'));
 return true
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notice.textContent='Перезапуск в совместимом 3D…';reloadSoftware()});
const shader=(type,source)=>{let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!fallback&&gl.getShaderParameter(sh,gl.COMPILE_STATUS)===false){shaderFailed=true;console.warn('3D shader:',gl.getShaderInfoLog(sh))}return sh};
const pr=gl.createProgram();
gl.attachShader(pr,shader(gl.VERTEX_SHADER,`
attribute vec3 aPos;
attribute vec2 aSurface;varying mediump vec2 vSurface;
attribute vec3 aCol;
attribute float aMat;
attribute vec3 aNorm;
uniform mat4 uVP;
uniform mediump vec3 uEye;
varying mediump vec3 vCol;
varying mediump vec3 vWorld;
varying mediump float vDist;
varying mediump float vMat;
varying mediump vec3 vNorm;
void main(){
gl_Position=uVP*vec4(aPos,1.);
vSurface=aSurface;vCol=aCol;
vWorld=aPos;
vMat=aMat;vNorm=aNorm;
vDist=distance(uEye,aPos);
}`));
gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying mediump vec3 vCol;
varying mediump vec3 vWorld;
varying mediump float vDist;
varying mediump float vMat;
varying mediump vec3 vNorm;
uniform mediump vec3 uEye;
uniform sampler2D uAtlas;
varying mediump vec2 vSurface;
uniform float uDay;
uniform float uRain;
uniform float uDusk;
uniform vec3 uSunDir;
float h2(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
vec3 horizonColor(){return mix(mix(vec3(.085,.12,.17),vec3(.65,.70,.70),uDay),vec3(.75,.57,.44),uDusk*.34)*(1.-uRain*.13);}
void main(){
 if(vMat>9.5&&vMat<10.5){gl_FragColor=vec4(.025,.032,.035,vCol.r*(.70+.30*uDay));return;}
 if(vMat>12.5&&vMat<13.5){gl_FragColor=vec4(1.,.75,.43,vCol.r);return;}
 vec3 normal=normalize(vNorm),viewDir=normalize(uEye-vWorld);
 float up=clamp(normal.y*.5+.5,0.,1.),sun=max(0.,dot(normal,uSunDir));
 vec3 warm=mix(vec3(1.,.96,.85),vec3(1.,.65,.39),uDusk);
 vec3 light=mix(vec3(.19,.25,.35),vec3(.62,.67,.67),uDay)*(.77+.23*up);
 light+=warm*sun*uDay*(1.-uRain*.57)*.57;
 vec3 base=vCol;
 float detail=1.-smoothstep(23.,76.,vDist);
 vec2 p=vWorld.xz;
 float fleck=h2(floor(p*31.+vec2(vWorld.y*7.)))-.5;
 float patches=noise2(p*.19+vec2(vWorld.y*.09));
 float vertical=1.-abs(normal.y);
 if(vMat<1.5){
   float wear=noise2(p*vec2(.27,.65));
   float crack=1.-smoothstep(.012,.036,abs(fract(p.x*.22+noise2(p*.36)*.65)-.5));
   vec2 lane=abs(mod(p+40.,80.)-40.);
   float across=min(lane.x,lane.y);
   float path=abs(mod(across,5.5)-2.75);
   float tracks=(1.-smoothstep(.15,.55,abs(path-.89)))*smoothstep(10.,15.,max(lane.x,lane.y))*(1.-smoothstep(10.,11.,across));
   float aggregate=h2(floor(p*54.))-.5;float repair=smoothstep(.56,.64,noise2(floor(p*2.)*.065));base*=1.+aggregate*.19*detail-repair*.12*detail;base*=.98+patches*.24+(fleck*.21+(wear-.5)*.14-crack*.13-tracks*.095)*detail;
 }else if(vMat<2.5){
   float grime=noise2(vec2((vWorld.x+vWorld.z)*.65,vWorld.y*.16));
   base*=.87+patches*.20+(grime-.5)*.19*detail+fleck*.07*detail;
   float stain=pow(noise2(vec2((vWorld.x+vWorld.z)*1.3,vWorld.y*.055)),4.);
   base*=1.-stain*.23*vertical;
 }else if(vMat<3.5){base*=.80+patches*.37+fleck*.19*detail;}
 else if(vMat>10.5&&vMat<11.5){
   float xx=abs(normal.x)>.5?vWorld.z:vWorld.x;
   float row=floor(vWorld.y/.28);
   vec2 cell=vec2(xx/.57+mod(row,2.)*.5,vWorld.y/.28),joint=fract(cell);
   float mortar=max(1.-smoothstep(.026,.07,min(joint.x,1.-joint.x)),1.-smoothstep(.035,.08,min(joint.y,1.-joint.y)));
   base*=.84+.24*h2(floor(cell))+fleck*.12*detail;
   base=mix(base,vec3(.57,.53,.46),mortar*.67*vertical*detail);
 }else if(vMat>8.5&&vMat<9.5){base*=.78+patches*.31+fleck*.19*detail;}
 else if(vMat<6.5){base*=1.+fleck*.055*detail;}
 if(vMat<6.5||vMat>8.5){
   float luma=dot(base,vec3(.2126,.7152,.0722));
   base=mix(vec3(luma),base,(vMat>8.5&&vMat<9.5)|| (vMat>2.5&&vMat<3.5)?.62:.84);
 }
 vec4 texel=texture2D(uAtlas,vSurface);
 if(vMat>7.5&&vMat<8.5)base*=1.+(texel.r-.45)*.55*detail;
 if(vMat>8.5&&vMat<9.5)base*=.60+.89*texel.b;
 if(vMat>13.5&&vMat<14.5)base*=.65+.74*texel.g;
 if(vMat>14.5&&vMat<15.5)base*=.53+.98*texel.a;
 vec3 color=base*light;
 if(vMat>7.5&&vMat<8.5){
   float fres=pow(1.-max(0.,dot(normal,viewDir)),3.);
   float spec=pow(max(0.,dot(normal,normalize(viewDir+uSunDir))),36.);
   color=mix(color,mix(vec3(.15,.22,.29),vec3(.54,.65,.71),uDay),(.10+fres*.28)*(.6+.4*up));
   vec3 reflected=reflect(-viewDir,normal);
   float skyline=smoothstep(-.05,.17,reflected.y);
   color*=.83+.23*skyline;color+=vec3(.16,.18,.19)*pow(1.-abs(reflected.y),6.)*(.25+.75*uDay);
   color+=warm*spec*(.33+.22*uRain)*uDay;
 }else if(vMat>3.5&&vMat<4.5){
   float fres=pow(1.-max(0.,dot(normal,viewDir)),2.);
   color=mix(color,mix(vec3(.11,.18,.26),vec3(.45,.56,.62),uDay),.16+fres*.45);
   vec3 reflected=reflect(-viewDir,normal);
   color*=.68+.37*smoothstep(-.08,.24,reflected.y);
   color+=warm*.21*pow(max(0.,dot(normal,normalize(viewDir+uSunDir))),18.)*uDay;
 }else if(vMat>11.5&&vMat<12.5){color=mix(base*light,base*1.07,(1.-uDay)*.92);}
 if(vMat<1.5){
   float puddle=smoothstep(.43,.71,patches)*uRain;
   float fres=pow(1.-max(0.,dot(normal,viewDir)),3.);
   color*=1.-uRain*.17;
   color=mix(color,horizonColor(),puddle*(.08+fres*.30));
   color+=warm*pow(max(0.,dot(normal,normalize(viewDir+uSunDir))),48.)*puddle*uDay*.18;
 }
 float fog=1.-exp(-vDist*(.00185+.0027*uRain)-vDist*vDist*.000015);
 color=clamp(mix(color,horizonColor(),clamp(fog,0.,.97)),0.,1.);
 gl_FragColor=vec4(color,vMat>6.5&&vMat<7.5?.22*uDay:1.);
}`));
gl.linkProgram(pr);
if(!fallback&&(shaderFailed||gl.getProgramParameter(pr,gl.LINK_STATUS)===false)){
 console.warn('3D link:',gl.getProgramInfoLog(pr));if(!enableSoftware('shader-link')){bootFail('Шейдеры',new Error('Не удалось включить совместимый 3D'));return}
}
gl.useProgram(pr);
// RGBA material atlas: automotive clearcoat, twill, leaf clusters, bark.
function makeSurfaceAtlas(){
 const n=128,pixels=new Uint8Array(n*n*4),tau=Math.PI*2;
 let state=1947;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,u=x/n*tau,v=y/n*tau,grain=rand()-.5;
  pixels[i]=112+grain*43+Math.sin(v*3+Math.sin(u*2))*15+(rand()>.976?66:0);
  pixels[i+1]=119+Math.sin((u+v)*24)*39+Math.cos((u-v)*32)*18+grain*33;
  pixels[i+2]=72+rand()*35+Math.sin(u*3+Math.sin(v*5))*13;
  const groove=Math.sin(u*15+.8*Math.sin(v*2)+Math.sin(u*7+v)*1.3);
  pixels[i+3]=120+groove*33-(groove<-.77?37:0)+grain*42+Math.sin(4*u)*14;
 }
 for(let k=0;k<410;k++){
  const x=rand()*n,y=rand()*n,a=rand()*tau,c=Math.cos(a),q=Math.sin(a),l=3+rand()*6,tone=91+rand()*102;
  for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++){
   const along=(dx*c+dy*q)/l,across=(dy*c-dx*q)/(l*.43);
   if(Math.abs(along)**1.4+across*across>1)continue;
   const i=(((Math.floor(y)+dy+128)%128)*128+(Math.floor(x)+dx+128)%128)*4;
   pixels[i+2]=tone+across*21+(Math.abs(across)<.1?20:0);
  }
 }
 return pixels
}
const atlasPixels=makeSurfaceAtlas();
if(!fallback){
 const atlas=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,atlasPixels);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 gl.uniform1i(gl.getUniformLocation(pr,'uAtlas'),0);
}
const aSurface=gl.getAttribLocation(pr,'aSurface');
const aPos=gl.getAttribLocation(pr,'aPos'),aCol=gl.getAttribLocation(pr,'aCol'),aMat=gl.getAttribLocation(pr,'aMat'),aNorm=gl.getAttribLocation(pr,'aNorm'),uVP=gl.getUniformLocation(pr,'uVP'),uEye=gl.getUniformLocation(pr,'uEye'),uDay=gl.getUniformLocation(pr,'uDay'),uRain=gl.getUniformLocation(pr,'uRain'),uSunDir=gl.getUniformLocation(pr,'uSunDir'),uDusk=gl.getUniformLocation(pr,'uDusk');
const staticBuf=gl.createBuffer(),dynamicBuf=gl.createBuffer(),decalBuf=gl.createBuffer();
let staticChunks=[],staticVertexCount=0,renderStats={staticTriangles:0,visibleTriangles:0,visibleChunks:0,frameMs:0};
let skyPr=null,skyBuf=null,skyPos=null,skyDay=null,skyTime=null,skyForward=null,skyRight=null,skyUp=null,skyLens=null,skySun=null,skyWet=null,skyDusk=null;
if(!fallback){
 skyPr=gl.createProgram();gl.attachShader(skyPr,shader(gl.VERTEX_SHADER,`
 attribute vec2 aXY;varying mediump vec2 vUV;void main(){vUV=aXY;gl_Position=vec4(aXY,0.,1.);}
 `));gl.attachShader(skyPr,shader(gl.FRAGMENT_SHADER,`
 #ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
 #else
 precision mediump float;
 #endif
 varying mediump vec2 vUV;uniform float uSun;uniform float uTime;uniform float uWet;uniform float uDusk;
 uniform vec3 uForward;uniform vec3 uRight;uniform vec3 uUp;uniform vec2 uLens;uniform vec3 uSunDir;
 float h(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){
  vec3 ray=normalize(uForward+uRight*vUV.x*uLens.x+uUp*vUV.y*uLens.y);
  float elev=max(0.,ray.y),horizon=exp(-elev*5.);
  vec3 top=mix(vec3(.035,.055,.10),vec3(.28,.40,.52),uSun);
  vec3 bottom=mix(vec3(.085,.12,.17),vec3(.76,.76,.72),uSun);
  bottom=mix(bottom,vec3(.76,.55,.39),uDusk*.55);
  vec3 col=mix(top,bottom,horizon);
  float overcast=uWet*.75;
  col=mix(col,vec3(.40,.45,.48)*(.25+.75*uSun),overcast);
  vec2 uv=ray.xz/(max(.11,ray.y)+.22)*2.8+vec2(uTime*.006,-uTime*.002);
  float cloud=n(uv)*.57+n(uv*2.1)*.29+n(uv*4.6)*.14;
  float mask=smoothstep(.53-overcast*.18,.73,cloud)*smoothstep(.01,.17,elev);
  vec3 cloudColor=mix(vec3(.14,.17,.22),vec3(.77,.78,.75),uSun);
  cloudColor=mix(cloudColor,vec3(.55,.55,.52),overcast);
  col=mix(col,cloudColor,mask*.83);
  float sun=max(0.,dot(ray,uSunDir));
  col+=vec3(1.,.68,.37)*(pow(sun,60.)*.19+smoothstep(.9991,.9997,sun)*.59)*uSun*(1.-overcast);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }
 `));gl.linkProgram(skyPr);
 if(gl.getProgramParameter(skyPr,gl.LINK_STATUS)===false){console.warn('Sky shader skipped');skyPr=null}else{
 skyPos=gl.getAttribLocation(skyPr,'aXY');skyDay=gl.getUniformLocation(skyPr,'uSun');skyTime=gl.getUniformLocation(skyPr,'uTime');
 skyForward=gl.getUniformLocation(skyPr,'uForward');skyRight=gl.getUniformLocation(skyPr,'uRight');skyUp=gl.getUniformLocation(skyPr,'uUp');skyLens=gl.getUniformLocation(skyPr,'uLens');skySun=gl.getUniformLocation(skyPr,'uSunDir');skyWet=gl.getUniformLocation(skyPr,'uWet');skyDusk=gl.getUniformLocation(skyPr,'uDusk');
 skyBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW)
 }
}

gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
gl.clearColor(.68,.74,.77,1);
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
 const relY=y,terrainY=surfaceBuild?0:groundHeight(x,z);if(!surfaceBuild)y+=foundationHeight??terrainY;
const material=matOverride??matFor(col,y,w,h,d);if(fallback){(out.shapes??=[]).push({x,y,z,w,h,d,col,a,material,...(relY<.3&&h<.25?{ground:true,layer:material===7?4:relY+3.1}:{})});return}
let cs=Math.cos(a),sn=Math.sin(a),c=rgb(col);
let v=corner.map(q=>[x+q[0]*w*.5*cs+q[2]*d*.5*sn,y+q[1]*h*.5,z-q[0]*w*.5*sn+q[2]*d*.5*cs]);
const normals=[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]];
for(let i=0;i<faces.length;i++){let f=faces[i],n=normals[i],normal=[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs];for(let k of [0,1,2,0,2,3]){let p=v[f[k]];out.push(...p,...c,material,...normal,0,0)}}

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
  if(dot(n,mid.map((v,k)=>v-[x,y,z][k]))<0)n=n.map(v=>-v);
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
const clothes=['#cf8b45','#496b92','#8f4e45','#50806a','#a49a7e','#534e66'];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const models={
 sedan:{name:'Классика',price:0,acc:12,max:30,turn:2.05,w:.68,l:.91,h:.77,col:'#a44b43',steerLock:.59,grip:.91,brakes:9.6,redline:6100,idleRPM:860},
 compact:{name:'Хэтчбек',price:300,acc:14,max:32,turn:2.5,w:.65,l:.79,h:.80,col:'#bba05e',steerLock:.63,grip:.95,brakes:10,redline:6450,idleRPM:900},
 wagon:{name:'Универсал',price:500,acc:10.5,max:29,turn:1.87,w:.71,l:.98,h:.81,col:'#5b8375',steerLock:.54,grip:.83,brakes:8.7,redline:5400,idleRPM:810},
 sport:{name:'Купе GT',price:850,acc:18,max:43,turn:2.35,w:.72,l:.92,h:.69,col:'#467da9',steerLock:.56,grip:1.07,brakes:11.5,redline:6900,idleRPM:980},
 police:{name:'Патруль',price:9999,acc:16,max:37,turn:2.3,w:.81,l:.95,h:.86,col:'#d6dbd8',steerLock:.60,grip:1.00,brakes:10.6,redline:6500,idleRPM:880}
};
const profile=c=>models[c?.model]||models.sedan;
let respawnPending=false,playerHP=100,stamina=100,hurtCool=0,sprintLock=false,searching=false,lastSeen=null,lostSight=0,interactContact=null,recoveryCar=null,rival=null,rivalStage=0,rivalDone=false,rivalNav=[],rivalNavIndex=0,duelTime=0,duelFinished=false,paintPrefs={},joy={x:0,y:0,id:null,heading:0},parkingHold=0,lowFuelWarn=0,cameraMode=0,cameraOrbit=0,cameraState=null,walkYaw=null,lastView=null,qualityMode='auto',adaptiveScale=1,slowFrames=0,skidMarks=[],skidTicker=0,staticIndex=null,patterns=null;
let courier=null,speedLimit=false;
let career={shift:0,delivery:0,taxi:0,race:0,parking:0,night:0,recovery:0,duel:0,district:0},owned=['sedan'],selected='sedan',upgrades={motor:0,steer:0,armor:0},savedMoney=0,transition=null,wanted=0,heat=0,escape=0,arrest=0,policeSpawn=0,clock=16.35,rain=false,wetness=.18,weatherTimer=40,muted=false,panel='',job='free',jobStage=0,raceTime=0,jobCount=0,stepTick=0,daylight=1;
function loadSave(){try{const d=JSON.parse(localStorage.getItem('r17-v3')||'null');if(!d)return;savedMoney=clamp(Number(d.money)||0,0,999999);owned=['sedan',...(Array.isArray(d.owned)?d.owned.filter(k=>models[k]&&k!=='police'&&k!=='sedan'):[])];selected=owned.includes(d.selected)?d.selected:'sedan';for(let k of Object.keys(upgrades))upgrades[k]=clamp(Math.floor(Number(d.upgrades?.[k])||0),0,3);if(d.paintPrefs&&typeof d.paintPrefs==='object')for(let k of Object.keys(models))if(/^#[0-9a-f]{6}$/i.test(d.paintPrefs[k]||''))paintPrefs[k]=d.paintPrefs[k];for(let k of Object.keys(career))career[k]=clamp(Math.floor(Number(d.career?.[k])||0),0,999999);muted=!!d.muted;qualityMode=d.qualityMode==='eco'?'eco':'auto';cameraMode=[0,1,2,3].includes(d.cameraMode)?d.cameraMode:0}catch{}}
function save(){try{savedMoney=money;localStorage.setItem('r17-v3',JSON.stringify({money,owned,selected,upgrades,muted,qualityMode,cameraMode,career,paintPrefs}))}catch{}}
loadSave();if(forceSoftware)qualityMode='eco';
const controls=()=>{root.querySelector('.audio').textContent=muted?'🔇':'🔊';root.querySelector('.audio').setAttribute?.('aria-label',muted?'Включить звук':'Выключить звук')};
function setMoney(value){money=Math.max(0,Math.round(value));save()}
function completeCareer(k,reward){if(Object.prototype.hasOwnProperty.call(career,k))career[k]++;setMoney(money+reward)}
function reputation(){return 1+Math.floor(Object.values(career).reduce((a,b)=>a+b,0)/5)}
function profileStats(c){const m=profile(c),ownedCar=c.owned,tune=ownedCar?upgrades.steer:0;return {acc:m.acc+(ownedCar?upgrades.motor*1.6:0),max:m.max+(ownedCar?upgrades.motor*3:0),turn:m.turn+tune*.16,wheelbase:3.14*m.l,steerLock:m.steerLock+tune*.025,grip:m.grip*(1+tune*.035),brakes:m.brakes,idleRPM:m.idleRPM,redline:m.redline}}
function carExt(c){let m=profile(c);return {w:1.43*m.w,l:2.6*m.l}}
const night=()=>clamp(.34+.84*Math.cos((clock-12)*Math.PI/12),.15,1);
function fmtClock(){const t=Math.floor(clock*60)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function stopDuel(){
 if(rival){rival.racer=false;rival.s=0;rival.ai=false;rival.hasDriver=true;rival=null}rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;duelTime=0;duelFinished=false
}
function pickRecovery(){
 const options=cars.filter(c=>c!==driving&&!c.cop&&!c.owned&&!c.ai&&!c.racer&&Math.hypot(c.x-player.x,c.z-player.z)>32).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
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
function pickJob(k){
 courier=k==='shift'?startShift(missionIndex):null;
 if(job==='duel')stopDuel();if(recoveryCar){recoveryCar.recovery=false;recoveryCar=null}
 job=k;jobStage=0;raceTime=0;jobCount=0;parkingHold=0;
 if(k==='recovery'&&!pickRecovery()){job='free';closePanel();message('Свободных машин для эвакуации пока нет');return}if(k==='night'&&night()>.56){clock=20.25;daylight=night()}closePanel();message(k==='shift'?'Три адреса · остановись на каждой метке на 1,2 с':k==='free'?'Свободный режим':k==='district'?'Маршрут по трём островам':k==='duel'?'Дуэль · доедь до старта':k==='recovery'?'Найди неисправную машину · эвакуируй в сервис':k==='night'?'Ночная доставка · припаркуйся рядом с кафе':k==='taxi'?'Такси · подъедь к пассажиру':k==='race'?'Гонка · доедь до старта':k==='parking'?'Парковка · поставь машину в разметку':'Доставка · жёлтая метка',3);sfx('select')}
function jobTarget(){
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
 if(job==='shift')return courier.hold>0?'Передача '+Math.min(100,Math.round(courier.hold/1.2*100))+'%':'Посылка '+(jobStage+1)+'/3 · премия '+courier.bonus+' ₽';
 return job==='free'?'':job==='district'?'Три острова · '+(jobStage+1)+'/3':job==='duel'?(jobStage?'Дуэль · '+jobStage+'/3 · соперник '+rivalStage+'/3':'Дуэль · старт'):job==='recovery'?(jobStage?'2/2 · Привези в сервис':'1/2 · Найди разбитую машину'):job==='night'?['1/4 · Подъедь к кафе','2/4 · Выйди и забери заказ','3/4 · Отвези на АЗС','4/4 · Выйди и передай заказ'][jobStage%4]:job==='parking'?'Парковка '+(parkingHold>0?Math.round(parkingHold/1.5*100)+'%':'· встань ровно'):job==='taxi'?(jobStage?'Такси · высадка':'Такси · пассажир'):job==='race'?(jobStage?'Гонка '+jobStage+'/3':'Гонка · старт'):'Доставка '+(deliveries+1)}
function completeJob(dt){
 if(job==='free')return;
 const target=jobTarget();
 if(job==='shift'){runShift(dt,target);return}
 if(job==='district'){if(driving&&Math.hypot(player.x-target.x,player.z-target.z)<9){if(++jobStage>=3){completeCareer('district',600);job='free';jobStage=0;message('Три острова · +600 ₽');sfx('reward')}else message('Следующий остров')}return}
 if(job==='recovery'){
  if(!recoveryCar||recoveryCar.hp<=0){message('Машина окончательно разбита. Возьми новый заказ.',3);pickJob('free');return}
  if(!jobStage&&driving===recoveryCar&&!transition){jobStage=1;message('Машина найдена! Аккуратно довези её до сервиса',4);sfx('select')}
  else if(jobStage===1&&driving===recoveryCar&&!transition&&Math.hypot(player.x-garage.x,player.z-garage.z)<8&&Math.abs(driving.s)<2){completeCareer('recovery',320);driving.hp=100;driving.front=driving.rear=driving.side=0;recoveryCar.recovery=false;recoveryCar=null;jobStage=0;jobCount++;message('Механик принял машину! +320 ₽',4);sfx('reward');job='free'}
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
 return contacts.find(n=>Math.hypot(n.x-p.x,n.z-p.z)<3.15)||null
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
function selectWeapon(i){if(weaponLocked())return false;if(equipped&&weaponIndex>0&&weaponStocks[weaponIndex])weaponStocks[weaponIndex].ammo=ammo;weaponIndex=(i+weaponList.length)%weaponList.length;equipped=weaponIndex!==0;aiming=equipped;aimPitch=0;reloadAt=0;reloadIndex=-1;cameraState=null;if(equipped){ammo=weaponStocks[weaponIndex].ammo;walkYaw=walkYaw??player.a}else ammo=0;sfx('select');return true}
function toggleWeapon(){return selectWeapon(weaponIndex+1)}
function reloadWeapon(){if(weaponLocked()||!equipped||reloadAt>elapsed)return false;const w=weaponSpec(),stock=weaponStocks[weaponIndex];if(!stock||!stock.reserve||ammo>=w.cap)return false;reloadIndex=weaponIndex;reloadAt=elapsed+w.reload;firePointer=null;sfx('reload');return true}
function restockWeapons(){for(let i=1;i<weaponList.length;i++){weaponStocks[i].ammo=weaponList[i].cap;weaponStocks[i].reserve=weaponList[i].reserve}if(equipped)ammo=weaponStocks[weaponIndex].ammo;reloadAt=0;reloadIndex=-1}
function updateWeapon(){if(!equipped&&weaponIndex!==0){if(weaponStocks[weaponIndex])weaponStocks[weaponIndex].ammo=ammo;weaponIndex=0;reloadAt=0;reloadIndex=-1;firePointer=null}
 if(reloadIndex>0&&reloadAt<=elapsed){const w=weaponSpec(),stock=weaponStocks[weaponIndex];if(equipped&&reloadIndex===weaponIndex&&stock){const n=Math.min(w.cap-ammo,stock.reserve);ammo+=n;stock.reserve-=n;stock.ammo=ammo}reloadIndex=-1;reloadAt=0}
 if(firePointer!==null&&!weaponLocked()&&weaponSpec().id==='automatic'&&reloadIndex<0)fireWeapon()
}
function fireWeapon(){
 if(weaponLocked()||shotAt>elapsed||reloadIndex>=0)return false;const w=weaponSpec(),isFist=w.id==='fist',yaw=(!isFist&&aiming)?(walkYaw??player.a):player.a;
 if(!isFist&&ammo<=0){if(!reloadWeapon())message('Нет патронов');return false}
 if(!isFist){ammo--;weaponStocks[weaponIndex].ammo=ammo;sfx(w.id==='pistol'?'shot':w.id,1,player);if(wanted===0||heat<16)raiseWanted(1)}else sfx('punch');
 lastShotAt=elapsed;shotAt=elapsed+w.cool;
 const targets=[...peds,...(typeof combatOfficers==='function'?combatOfficers():cars.map(c=>c.officer).filter(Boolean))];
 let hit=null,best=Infinity,hitCar=null;
 const baseY=groundHeight(player.x,player.z)+1.2;
 function clearLine(d){for(let t=.75;t<d-.25;t+=1.2){const X=player.x+Math.sin(yaw)*t,Z=player.z+Math.cos(yaw)*t,Y=baseY+Math.tan(aiming?aimPitch:0)*t;if(cameraWall(X,Z,.14)||groundHeight(X,Z)>.16+Y)return false}return true}
 for(const o of targets){const d=Math.hypot(o.x-player.x,o.z-player.z),bearing=Math.atan2(o.x-player.x,o.z-player.z),inCone=Math.abs(turn(yaw,bearing))<(isFist?.66:Math.max(w.id==='shotgun'?.14:.022,.48/Math.max(1,d))),heightOK=isFist||Math.abs(groundHeight(o.x,o.z)+1.2-(baseY+Math.tan(aiming?aimPitch:0)*d))<.85;
  if(d<w.radius&&d<best&&!o.down&&inCone&&heightOK&&clearLine(d)){hit=o;best=d}
  if(!isFist&&d<40&&!o.down&&!o.police){o.fear=4+rnd()*3;o.fearX=player.x;o.fearZ=player.z;o.talk=0}
 }
 if(!isFist)for(const c of cars){const d=Math.hypot(c.x-player.x,c.z-player.z),angle=Math.abs(turn(yaw,Math.atan2(c.x-player.x,c.z-player.z)));if(d<w.radius&&d<best&&angle<Math.max(.03,1.05/Math.max(d,1))&&Math.abs(groundHeight(c.x,c.z)+.9-(baseY+Math.tan(aiming?aimPitch:0)*d))<1.4&&clearLine(d)){hitCar=c;hit=null;best=d}}
 if(hit){if(isFist&&(wanted===0||heat<16))raiseWanted(1);if(hit.police&&typeof officerHit==='function')officerHit(hit,w.damage);else{hit.down=isFist?2.1:4.5;hit.hitFlash=.28;hit.vx=hit.vz=0}}
 else if(hitCar)damage(hitCar,Math.max(1,Math.round(w.damage*.18)),'side');
 return true
}
function nearVehicle(){let best=null,d=6;for(const c of cars){if(c.hp<=0||c.cop||c.racer||Math.abs(c.s)>=1.2)continue;const q=Math.hypot(c.x-player.x,c.z-player.z);if(q<d){best=c;d=q}}return best}
function contextualActions(){const context={enter:false,repair:'',fuel:false};if(transition||panel||(typeof arrestScene!=='undefined'&&arrestScene))return context;
 if(driving){context.enter=Math.abs(driving.s)<=2.8;context.repair=Math.hypot(player.x-garage.x,player.z-garage.z)<12?'service':'';context.fuel=Math.hypot(player.x-station.x,player.z-station.z)<11}
 else{context.enter=!!nearVehicle();context.repair=Math.hypot(player.x-clinic.x,player.z-clinic.z)<6?'heal':getContact()||peds.some(o=>!o.down&&!o.eviction&&!o.police&&Math.hypot(o.x-player.x,o.z-player.z)<2.7)?'talk':''}
 return context
}
function updateContextHUD(){
 const c=contextualActions(),group=root.querySelector('.actions'),enterButton=root.querySelector('.enter'),repairButton=root.querySelector('.repair');
 group?.setAttribute?.('data-driving',String(!!driving));enterButton.hidden=!c.enter;enterButton.disabled=!!driving&&Math.abs(driving.s)>2.8;enterButton.setAttribute?.('data-mode',driving?'exit':'enter');enterButton.setAttribute?.('aria-label',driving?'Выйти из автомобиля':'Сесть в автомобиль');
 repairButton.hidden=!c.repair;repairButton.setAttribute?.('data-mode',c.repair);repairButton.setAttribute?.('aria-label',c.repair==='talk'?'Поговорить':c.repair==='heal'?'Посетить медпункт':'Гараж');
 fuelButton.hidden=!c.fuel;fuelButton.setAttribute?.('aria-label','Заправить автомобиль');
 const ws=weaponSpec(),icon=root.querySelector('.weapon-selector'),count=root.querySelector('.weapon-ammo');
 if(icon){icon.disabled=weaponLocked();if(lastWeaponIcon!==ws.id){lastWeaponIcon=ws.id;icon.innerHTML='<svg viewBox="0 0 '+(ws.id==='fist'?'30 30':ws.id==='pistol'?'40 32':'64 32')+'" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+ws.mark+'"/></svg>';icon.setAttribute('aria-label','В руках: '+ws.label+'. Сменить оружие')}}
 if(count){count.hidden=!equipped;count.textContent=equipped?(reloadIndex>=0?'↻ '+ammo+'/'+weaponStocks[weaponIndex].reserve:ammo+' / '+weaponStocks[weaponIndex].reserve):''}
 if(fireButton){fireButton.hidden=weaponLocked();fireButton.setAttribute?.('aria-label',equipped?'Выстрел':'Удар')}
 const rb=root.querySelector('.reload-weapon');if(rb){rb.hidden=weaponLocked()||!equipped||ammo>=ws.cap||!weaponStocks[weaponIndex]?.reserve;rb.disabled=reloadIndex>=0}
 if(aimButton){aimButton.hidden=weaponLocked()||!equipped;aimButton.setAttribute?.('aria-pressed',String(aiming))}
 const cross=root.querySelector('.reticle');if(cross)cross.hidden=weaponLocked()||!equipped||!aiming
}

function interact(){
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
 if(transition)return;clearKeys();panel=type;root.querySelector('.sheet').hidden=false;drawPanel();
}
function drawPanel(){
 if(!panel)return;const title=root.querySelector('.sheet-title'),body=root.querySelector('.sheet-body');let html='';
 if(panel==='contact'&&interactContact){title.textContent='КОНТАКТ';html+='<div class="npc-card"><strong>'+interactContact.name+'</strong>'+interactContact.text+'</div>'+buttonHTML('Взять задание','job:'+interactContact.role)+buttonHTML('Пока нет','close');}
 else if(panel==='garage'){
 title.textContent='ГАРАЖ · ₽ '+money;
 html+='<p>Выбери машину, купи новую или настрой характеристики. Ремонт в сервисе бесплатный.</p>'+buttonHTML('Починить автомобиль','repair',false,!driving||driving.hp===100);
 html+='<h3>Автомобили</h3>';
 for(let k of Object.keys(models).filter(k=>k!=='police')){
 const m=models[k],is=owned.includes(k);html+=buttonHTML(m.name+' · '+Math.round(m.max*3.6)+' км/ч'+(is?(selected===k?' · выбрана':' · в гараже'):' · '+m.price+' ₽'),'car:'+k,selected===k,is?false:money<m.price)
 }
 html+='<h3>Покраска · 60 ₽</h3>'+buttonHTML('Графитовый металлик','paint:#46535e',false,money<60)+buttonHTML('Сине-зелёный','paint:#347a81',false,money<60)+buttonHTML('Вишнёвый','paint:#a34159',false,money<60)+buttonHTML('Жемчужный','paint:#d7d9d2',false,money<60);
 html+='<h3>Тюнинг · влияет на свои машины</h3>';for(let [k,label] of [['motor','Мотор'],['steer','Управление'],['armor','Защита кузова']]){let l=upgrades[k],cost=180+l*120;html+=buttonHTML(label+' · '+l+'/3'+(l<3?' · '+cost+' ₽':' · максимум'),'upgrade:'+k,false,l>=3||money<cost)}
 }else{
 title.textContent='РАЙОН 17 · V14';
 html+='<p>Двигайся по жёлтым меткам. Для такси нужно остановиться. Зелёная метка — гараж, голубая — АЗС. В парковке остановись ровно в разметке.</p><h3>Задания</h3>';
 html+='<div class="career"><strong>Репутация '+reputation()+'</strong><span>Заказов выполнено: '+Object.values(career).reduce((a,b)=>a+b,0)+'</span></div>';
 html+=buttonHTML('Свободный режим','job:free',job==='free')+buttonHTML('Курьерская смена · 3 адреса · 450 ₽ + до 200 ₽ без повреждений','job:shift',job==='shift')+buttonHTML('Ограничитель 50 км/ч · '+(speedLimit?'вкл':'выкл'),'limiter',speedLimit)+buttonHTML('Три острова · 600 ₽','job:district',job==='district')+buttonHTML('Ночной курьер · 420 ₽ (машина + пешком)','job:night',job==='night')+buttonHTML('Уличная дуэль с соперником · до 520 ₽','job:duel',job==='duel')+buttonHTML('Перегон разбитой машины · 320 ₽','job:recovery',job==='recovery')+buttonHTML('Курьер · 150 ₽ за заказ','job:delivery',job==='delivery')+buttonHTML('Такси · 220 ₽ за поездку','job:taxi',job==='taxi')+buttonHTML('Уличная гонка · 350 ₽','job:race',job==='race')+buttonHTML('Парковка на точность · 180 ₽','job:parking',job==='parking');
 html+='<h3>Город</h3>'+buttonHTML('Эвакуация в гараж · 50 ₽','tow')+buttonHTML('Пополнить игровые патроны · 40 ₽','ammo',false,money<40)+buttonHTML('Сменить день / ночь','time')+buttonHTML(rain?'Выключить дождь':'Включить дождь','rain',rain)+buttonHTML(muted?'Включить все звуки':'Выключить звук','audio',!muted)+buttonHTML('Подать звуковой сигнал','horn')+buttonHTML('Камера: '+['обзор сзади','низкая','высокая','капот'][cameraMode],'camera')+buttonHTML('Графика: '+(qualityMode==='eco'?'эконом':'авто'),'quality',qualityMode==='eco')+buttonHTML(fallback?'Совместимое 3D · включено':'Совместимое 3D · переключить','compat',!!fallback);
 html+='<p>Деньги, машины, тюнинг и число выполненных заказов сохраняются в этом браузере. В розыске не останавливайся около патруля, иначе будет штраф.</p>';
 }
 body.innerHTML=html;body.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>menuAction(b.dataset.action))
}
function menuAction(act){
 initAudio();
 if(act==='limiter'){speedLimit=!speedLimit;drawPanel();return}if(act.startsWith('job:'))return pickJob(act.slice(4));if(act==='close')return closePanel();if(act.startsWith('paint:')){let col=act.slice(6);if(driving&&driving.owned&&money>=60&&/^#[0-9a-f]{6}$/i.test(col)){paintPrefs[driving.model]=col;driving.col=col;setMoney(money-60);sfx('reward');message('Кузов перекрашен!')}}
 if(act==='ammo'&&money>=40){restockWeapons();setMoney(money-40);message('Боезапас восстановлен');drawPanel();return}
 if(act==='tow'){if(driving&&Math.abs(driving.s)>2){message('Сначала остановись');return}if(money<50){message('Нужно 50 ₽');return}const loc={x:garage.x,z:garage.z};if(driving&&!carHit(loc.x,loc.z,0,driving)){Object.assign(driving,loc,{a:0,s:0,fuel:Math.max(20,driving.fuel)});Object.assign(player,loc)}else if(!driving){Object.assign(player,{x:garage.x-8,z:garage.z});cameraState=null}else{message('Гараж занят');return}setMoney(money-50);closePanel();return}
 if(act==='time'){clock=clock>=18||clock<6?12:22;daylight=night();sfx('select')}
 if(act==='rain'){rain=!rain;weatherTimer=90;sfx('select')}
 if(act==='audio')toggleAudio();
 if(act==='compat'){if(!switchRenderer(fallback?'webgl':'compat'))bootFail('Рендер',new Error('Не удалось переключить режим'));return}if(act==='horn')sfx('horn');if(act==='camera')cycleCamera();if(act==='quality'){qualityMode=qualityMode==='eco'?'auto':'eco';adaptiveScale=1;slowFrames=0;save();sfx('select')}
 if(act==='repair')repair();if(act==='refuel')refuel();
 if(act.startsWith('car:'))buyCar(act.slice(4));
 if(act.startsWith('upgrade:')){let k=act.slice(8),l=upgrades[k],cost=180+l*120;if(l<3&&money>=cost){upgrades[k]++;setMoney(money-cost);sfx('reward');message('Тюнинг установлен')}}
 drawPanel()
}
function buyCar(k){
 if(!models[k]||k==='police'||!driving||transition||Math.abs(driving.s)>2||Math.hypot(player.x-garage.x,player.z-garage.z)>12)return false;
 const m=models[k];if(!owned.includes(k)&&money<m.price)return false;
 const prior=driving.model;driving.model=k;
 if(carHit(driving.x,driving.z,driving.a,driving)){driving.model=prior;message('Освободи место в гараже');return false}
 if(!owned.includes(k)){owned.push(k);setMoney(money-m.price)}
 selected=k;driving.col=paintPrefs[k]||m.col;driving.owned=true;driving.hp=100;driving.front=driving.rear=driving.side=0;driving.doors={'-1':0,'1':0};driving.missingDoors={};save();sfx('reward');message('Выбрана машина: '+m.name);return true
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
 box(stat,x,h/2,z,w,h,d,color,0,brick?11:2);
 box(stat,x,-.78,z,w,1.56,d,'#727a72');
 box(stat,x,.48,z,w+.14,.96,d+.14,brick?'#74665c':'#777e78');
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
   const lit=rnd()<.26,glazing=lit?'#c8af85':windowPal[(idx+column+floor)%4];
   if(floor===0&&(side===front&&commercial||side===entrySide&&entryClear(xx)))continue;
   const enclosed=panel&&floor>0&&side===back&&(column+idx)%3===1&&cityHash(x+xx,z+floor,11)>.43;
   const ww=panel?2.16:brick?1.70:1.9,wh=brick?1.56:1.40;
   box(stat,x+xx,yy,atZ(side,.035),ww+.16,wh+.16,.12,frame);
   box(stat,x+xx,yy,atZ(side,.115),ww,wh,.065,glazing,0,lit?12:4);
   box(stat,x+xx,yy,atZ(side,.155),.07,wh,.05,frame);
   if(brick)box(stat,x+xx,yy+.31,atZ(side,.155),ww,.055,.05,frame);
   box(stat,x+xx,yy-wh*.5-.065,atZ(side,.16),ww+.25,.13,.28,'#a8a89b');
   // Recessed-looking balcony bays versus occasional open rail balconies.
   if(floor>0&&(column+idx)%3===1&&(side===back||panel&&side===front&&column%2===1)){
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
   box(stat,atX(side,.115),yy,z+zz,.065,1.27,1.62,glass,0,lit?12:4);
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
  const names=['ХЛЕБ','ПРОДУКТЫ','АТЕЛЬЕ','ЦВЕТЫ','МАСТЕРСКАЯ','КОФЕ'];
  let shop=0;
  for(let xx=-w/2+4;xx<w/2-3;xx+=7.8,shop++){
   const cx=x+xx,side=front,awning=['#657b70','#916c57','#546774','#8e805e'][(idx+shop)%4];
   box(stat,cx,1.47,atZ(side,.06),5.45,2.45,.16,'#77796c');
   box(stat,cx,1.46,atZ(side,.16),5.11,2.12,.08,'#36515b',0,4);
   for(let q of [-1,0,1])box(stat,cx+q*1.72,1.46,atZ(side,.21),.09,2.12,.08,frame);
   box(stat,cx,1.09,atZ(side,.24),.83,2.03,.10,'#495f63',0,4);
   box(stat,cx,2.74,atZ(side,.40),5.65,.32,.72,awning);
   box(stat,cx,3.13,atZ(side,.16),5.12,.47,.20,'#d3c7ac');
   const label=names[Math.floor(cityHash(cx,z,23)*names.length)];
   worldSigns.push({x:cx,y:3.13+foundationHeight-groundHeight(cx,atZ(side,.30)),z:atZ(side,.30),label,nx:0,nz:side,w:5.1,neon:false});
  }
 }
 foundationHeight=null;
}
function organicCrown(x,y,z,wx,hy,dz,col,seed){
 const N=wx>=3.9?16:12,R=wx>=3.9?10:7,vs=[],fs=[];
 for(let j=0;j<=R;j++){const t=Math.PI*j/R;for(let i=0;i<N;i++){let ang=i*2*Math.PI/N,r=Math.max(.025,Math.sin(t)),lobe=1+.17*Math.sin(ang*3+seed+t*2)+.10*Math.sin(ang*5-seed+t*4)+.04*Math.sin(ang*11+t*9);vs.push([Math.cos(ang)*r*lobe,Math.cos(t),Math.sin(ang)*r*lobe])}}
 for(let j=0;j<R;j++)for(let i=0;i<N;i++){let k=(i+1)%N;fs.push([j*N+i,j*N+k,(j+1)*N+k,(j+1)*N+i])}
 mesh(stat,x,y,z,wx,hy,dz,col,seed,vs,fs,9,true);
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
kiosk(18,18,8,4.8,'#a78e69','24 ЧАСА');kiosk(-18,-18,6.6,4.5,'#849b89','');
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
 buildings.push({x,z,w,d,h,col:region?'#a2a19a':'#d7c8ad'});
 box(stat,x,h/2,z,w,h,d,region?'#a2a19a':'#d7c8ad');
 mesh(stat,x,h+1.1,z,w+1,2.2,d+1,region?'#5c6870':'#ad7863',0,[[-1,-1,-1],[1,-1,-1],[0,1,-1],[-1,-1,1],[1,-1,1],[0,1,1]],[[0,2,1],[3,4,5],[0,3,5,2],[2,5,4,1],[0,1,4,3]]);
 for(let j=-1;j<=1;j++)box(stat,x+j*w*.29,h*.57,z-d/2-.022,w*.18,h*.31,.07,'#48677a');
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
// Pack static triangles into spatial chunks once. Large surfaces are kept in a
// separate global draw range; the rest can be culled without losing their bounds.
function buildStaticChunks(){
 if(fallback)return;
 const cells=new Map(),big={vertices:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],global:true};
 for(let i=0;i<stat.length;i+=36){
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let j=0;j<3;j++)for(let k=0;k<3;k++){let n=stat[i+j*12+k];lo[k]=Math.min(lo[k],n);hi[k]=Math.max(hi[k],n)}
  const huge=hi[0]-lo[0]>56||hi[2]-lo[2]>56;
  let key=Math.floor((lo[0]+hi[0])/112)+','+Math.floor((lo[2]+hi[2])/112);
  let group=huge?big:cells.get(key);
  if(!group){group={vertices:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};cells.set(key,group)}
  for(let j=0;j<36;j++)group.vertices.push(stat[i+j]);
  for(let k=0;k<3;k++){group.lo[k]=Math.min(group.lo[k],lo[k]);group.hi[k]=Math.max(group.hi[k],hi[k])}
 }
 staticVertexCount=stat.length/12;renderStats.staticTriangles=staticVertexCount/3;
 const packed=new Float32Array(stat.length);let offset=0;
 for(let group of [big,...cells.values()]){
  if(!group.vertices.length)continue;
  packed.set(group.vertices,offset);
  const c=group.lo.map((v,k)=>(v+group.hi[k])*.5),rad=Math.hypot(...group.hi.map((v,k)=>(v-group.lo[k])*.5));
  staticChunks.push({first:offset/12,count:group.vertices.length/12,c,rad,global:!!group.global});
  offset+=group.vertices.length;
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);
 // GPU retains the packed data; don't keep a second full JS copy on the phone.
 stat.length=0;
}
buildStaticChunks();
function visibleStaticChunks(eye,target,aspect){
 const forward=norm(target.map((v,k)=>v-eye[k])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);
 const f=perspective(aspect)[5],sx=aspect/f,sy=1/f,range=qualityMode==='eco'?185:235;
 return staticChunks.filter(chunk=>{
  if(chunk.global)return true;
  const delta=chunk.c.map((q,k)=>q-eye[k]),d=dot(delta,forward),r=chunk.rad+4;
  if(d+r<.05||d-r>range||Math.hypot(...delta)-r>range+20)return false;
  return Math.abs(dot(delta,right))<=Math.max(0,d)*sx+r*(1+sx)&&Math.abs(dot(delta,up))<=Math.max(0,d)*sy+r*(1+sy)
 });
}
const palette=['#9c5046','#b7b2a1','#4b626f','#64776a','#a5916b','#343c42','#839096'];
function carAt(x,z,a,ai=false){return{x,z,a,s:0,hp:100,fuel:100,front:0,rear:0,side:0,doors:{'-1':0,'1':0},missingDoors:{},kx:0,kz:0,yaw:0,recover:0,hasDriver:ai,skid:0,steer:0,spin:0,throttle:0,brake:0,gear:0,rpm:850,shiftTimer:0,driveDir:0,reverseHold:0,door:0,doorSide:1,model:ai?['sedan','compact','wagon','sport'][Math.floor(rnd()*4)]:'sedan',col:palette[Math.floor(rnd()*palette.length)],ai,cool:0,stall:0,route:null,progress:0}}
function blocked(x,z,r){
if(!isLand(x,z))return true;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!isLand(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}
return buildings.some(b=>{let dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);return dx*dx+dz*dz<r*r})||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<r+o.r)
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
 const dx=x-c.x,dz=z-c.z,cs=Math.cos(c.a),sn=Math.sin(c.a);
 const e=carExt(c);return Math.hypot(Math.max(0,Math.abs(dx*cs-dz*sn)-e.w-.05),Math.max(0,Math.abs(dx*sn+dz*cs)-e.l-.05))<r
}
function propAt(x,z,a,model,ignore=null){const e=carExt({model});return props.find(o=>o!==ignore&&o.alive&&(o.type==='fence'?boxHit(x,z,a,e.w,e.l,o.x,o.z,0,1.94,.18):nearCar(o.x,o.z,{x,z,a,model},o.r)))}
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
function solid(x,z,self,r=2.7){return blocked(x,z,r)||otherCar(x,z,self,r)||props.some(o=>o.alive&&Math.hypot(o.x-x,o.z-z)<r+o.r)}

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
function canChangeLane(c,progress,off){
 if(!c.route.laneShift||Math.abs(off-c.route.laneShift)>.01)return false;
 const a=getRoute(c.route,progress).a;
 for(let d of [0,2,4,7,10,14,18,22]){const q=lanePoint(c.route,progress+d,off);if(Math.abs(turn(a,q.a))>.20)return false;if(!isRoad(q.x,q.z)||carHit(q.x,q.z,q.a,c)||(!driving&&nearCar(player.x,player.z,{x:q.x,z:q.z,a:q.a,model:c.model},.9))||peds.some(o=>!o.down&&nearCar(o.x,o.z,{x:q.x,z:q.z,a:q.a,model:c.model},.8)))return false}
 return true
}
function getRoute(r,s){
s=(s%r.len+r.len)%r.len;
for(let i=0;i<r.pts.length;i++){let p=r.pts[i],q=r.pts[(i+1)%r.pts.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(s<=l)return{x:p[0]+(q[0]-p[0])*s/l,z:p[1]+(q[1]-p[1])*s/l,a:Math.atan2(q[0]-p[0],q[1]-p[1])};s-=l}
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
 const seat=personAt(c,spot.side,.28,.52),door=personAt(c,spot.side,.28,1.56),ext=carExt(c);
 let end=personAt(c,spot.side,-1.7,ext.w+1.25);
 if(solid(end.x,end.z,c,.38))end=personAt(c,spot.side,2.1,ext.w+1.25);
 if(solid(end.x,end.z,c,.38))end={x:spot.x,z:spot.z};
 const e={...seat,a:c.a,seat,door,exitX:end.x,exitZ:end.z,col:'#777e8d',skin:'#d6ae88',active:false,walk:0,v:1.8,eviction:true,evicted:false,evictAge:0,runA:c.a+spot.side*Math.PI/2,pose:'seated',poseBlend:1};
 peds.push(e);return e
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
function spawnPeds(){
 peds=[];pedNavPaths??=buildPedNav();
 // Spread civilians around the blocks and all island sidewalks without spawning on the road or inside scenery.
 const paths=pedNavPaths;
 const central=paths.filter(path=>Math.abs(path.samples[0].x)<151&&Math.abs(path.samples[0].z)<151),outside=paths.filter(path=>Math.abs(path.samples[0].x)>175);
 function place(path,i){
  const n=path.samples.length;
  for(let j=0;j<n;j++){const v=path.samples[(Math.floor((i*.371%1)*n)+j)%n];if(!pedStaticSafe(v.x,v.z)||isRoad(v.x,v.z)||peds.some(o=>Math.hypot(o.x-v.x,o.z-v.z)<.75))continue;
   peds.push({...v,path,progress:v.s,v:1.35+rnd()*.6,walk:rnd()*6,col:clothes[i%clothes.length],skin:skins[i%skins.length],active:true,stuck:0,crossing:null});return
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
 return !blocked(x,z,r)&&!props.some(o=>o.alive&&Math.hypot(o.x-x,o.z-z)<o.r+r*.7)&&!cars.some(c=>Math.abs(c.x-x)<5&&Math.abs(c.z-z)<5&&nearCar(x,z,c,r+.12))&&!peds.some(o=>o!==p&&!o.down&&!o.eviction&&Math.hypot(o.x-x,o.z-z)<r+.13)
}
function walkPed(p,target,dt,speed,escape=false){
 const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
 if(d<.025)return true;
 const heading=Math.atan2(dx,dz),step=Math.min(d,speed*dt),street=isRoad(p.x,p.z);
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
  p.x=x;p.z=z;p.a+=turn(p.a,a)*Math.min(1,dt*11);p.walk+=dt*(speed>2.6?13:8);p.active=true;return true
 }
 p.active=false;return false
}
function approachingCar(p){
 for(const c of cars){const speed=Math.abs(c.s||0);if(speed<3.8)continue;const dx=p.x-c.x,dz=p.z-c.z,dd=dx*dx+dz*dz;if(dd>90)continue;let dir=c.a+(c.s<0?Math.PI:0),ahead=dx*Math.sin(dir)+dz*Math.cos(dir),side=dx*Math.cos(dir)-dz*Math.sin(dir);if(ahead>0&&ahead<Math.max(4,speed*1.05)&&Math.abs(side)<2.4)return c}
 return null
}
function updatePedestrian(p,dt){
 p.hitFlash=Math.max(0,(p.hitFlash||0)-dt);
 if(p.eviction)return;
 if(p.down>0){
  p.downAge=(p.downAge||0)+dt;p.pose='down';const nx=p.x+(p.vx||0)*dt,nz=p.z+(p.vz||0)*dt;
  if(!blocked(nx,nz,.3)){p.x=nx;p.z=nz}p.vx=(p.vx||0)*Math.pow(.08,dt);p.vz=(p.vz||0)*Math.pow(.08,dt);
  p.down=Math.max(0,p.down-dt);if(!p.down&&cars.some(c=>nearCar(p.x,p.z,c,.9)))p.down=.2;
  if(!p.down){p.pose='recover';p.recoverPose=.48;p.downAge=0;attachSidewalk(p)}return
 }
 if(p.recoverPose>0){p.recoverPose=Math.max(0,p.recoverPose-dt);if(p.recoverPose===0)p.pose=null;return}
 const urgent=approachingCar(p);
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
 if(p.talk>0){p.talk=Math.max(0,p.talk-dt);p.active=false;return}
 if(!p.path){attachSidewalk(p);return}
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
courier=null;speedLimit=false;
keys={};root.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));makeProps();cars=[];debris=[];broken=0;elapsed=0;money=savedMoney;deliveries=0;missionIndex=0;shake=0;transition=null;arrestScene=null;arrestLock=0;respawnPending=false;playerHP=100;stamina=100;hurtCool=0;sprintLock=false;searching=false;lastSeen=null;lostSight=0;recoveryCar=null;rival=null;rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;duelTime=0;duelFinished=false;interactContact=null;parkingHold=0;lowFuelWarn=0;skidMarks=[];skidTicker=0;cameraState=null;cameraOrbit=0;walkYaw=null;lastView=null;wanted=0;heat=0;escape=0;arrest=0;policeSpawn=0;job='free';jobStage=0;raceTime=0;initWeaponInventory();aimPitch=0;spawnPeds();closePanel();controls();
player={x:-48,z:-73,a:0,s:0};
driving=carAt(player.x,player.z,0);
driving.model=selected;driving.col=paintPrefs[selected]||models[selected].col;driving.owned=true;cars.push(driving);
for(let r of roads)for(let z of [-96,-15,66,100]){
let x=r+8;
let c=carAt(x,z,Math.PI);c.model=['sedan','compact','wagon','sport'][Math.floor(rnd()*4)];if(!carHit(x,z,c.a,c)&&Math.hypot(x-player.x,z-player.z)>13)cars.push(c)
}
for(let i=0;i<routes.length;i++)spawnTraffic(routes[i]);for(let i=0;i<6;i++)spawnPatrol(i);
root.querySelector('.enter').textContent='Выйти из машины';
message('Свободный режим. Исследуй город.',4)
}
function message(s,t=2.3){notice.textContent=s;msgTime=t}
function turn(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function smash(o,c){
o.alive=false;broken++;
for(let i=0;i<8;i++)debris.push({x:o.x,z:o.z,y:o.type==='lamp'?2:.6,vx:(rnd()-.5)*8+Math.sin(c.a)*c.s*.4,vz:(rnd()-.5)*8+Math.cos(c.a)*c.s*.4,vy:2+rnd()*5,a:rnd()*6,life:8,col:i%2?'#555e58':'#8c9390'});
if(c===driving){message(o.type==='lamp'?'Фонарь сбит':'Ограждение разбито');sfx('metal');}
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
function hurtPlayer(amount){
 if(hurtCool>0||amount<=0||transition)return;
 hurtCool=1.0;playerHP=Math.max(0,playerHP-amount);shake=Math.max(shake,Math.min(.9,amount/40));sfx('thump');
 if(playerHP>0){message('Здоровье −'+Math.round(amount)+'%',2);return}
 respawnPending=true;
}
function processRespawn(){
 if(!respawnPending)return;respawnPending=false;
 // Non-graphic recovery: return to clinic, keep purchased cars and most progress.
 if(driving){driving.s=0;driving=null}
 equipped=false;aiming=false;aimPitch=0;clearKeys();Object.assign(player,{x:clinic.x+3,z:clinic.z,a:Math.PI*.5,walk:0});
 walkYaw=player.a;cameraState=null;cameraOrbit=0;playerHP=100;stamina=100;wanted=0;lostSight=0;searching=false;setMoney(Math.max(0,money-60));
 root.querySelector('.enter').textContent='Сесть в машину';message('Ты пришёл в себя у медпункта. Лечение — 60 ₽.',5)
}
function damage(c,d,zone='front'){
 if(!Number.isFinite(d)||d<=0)return;const impact=Math.min(c.hp,c.owned?Math.max(1,Math.round(d*(1-upgrades.armor*.13))):Math.round(d));if(impact<=0)return;if(job==='shift'&&courier&&c===driving)courier.bonus=Math.max(0,courier.bonus-5*impact);c.hp=clamp(c.hp-impact,0,100);if(['front','rear','side'].includes(zone))c[zone]=clamp((c[zone]||0)+impact,0,100);if(c===driving&&impact>23)hurtPlayer(Math.min(25,Math.round((impact-18)*.4)));
}
function zoneAt(c,x,z){let dx=x-c.x,dz=z-c.z,along=dx*Math.sin(c.a)+dz*Math.cos(c.a),across=dx*Math.cos(c.a)-dz*Math.sin(c.a);return Math.abs(across)>Math.abs(along)*.8?'side':along>=0?'front':'rear'}
function sparks(c,hit,energy){
 for(let i=0;i<Math.min(14,Math.ceil(energy));i++)debris.push({x:c.x+Math.sin(c.a)*Math.sign(c.s||1)*2.1,z:c.z+Math.cos(c.a)*Math.sign(c.s||1)*2.1,y:.7,vx:(rnd()-.5)*8,vz:(rnd()-.5)*8,vy:1+rnd()*3,a:rnd()*6,life:.45+rnd()*.65,col:i%2?'#f6b65d':'#c8d7dc'});
}
function velocity(c){let a=Number.isFinite(c.travelAngle)&&c===driving?c.travelAngle:c.a;return [Math.sin(a)*c.s+(c.kx||0),Math.cos(a)*c.s+(c.kz||0)]}
function applyImpulse(c,vx,vz,spin){
 const sn=Math.sin(c.a),cs=Math.cos(c.a),along=vx*sn+vz*cs;
 c.s=clamp(along,-14,44);c.kx=vx-sn*c.s;c.kz=vz-cs*c.s;c.yaw=clamp((c.yaw||0)+spin,-2.8,2.8);c.travelAngle=c.a;
 if(c!==driving)c.recover=Math.max(c.recover||0,1.0);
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
function resolveImpact(c,hit,nx,nz){
 const other=hit.type==='car'?hit.target:null,n=contactNormal(c,hit,nx,nz),v=velocity(c),u=other?velocity(other):[0,0],rel=(v[0]-u[0])*n[0]+(v[1]-u[1])*n[1];
 if(rel<=.25){c.s*=.72;c.kx*=.65;c.kz*=.65;return}
 const m=mass(c),om=other?mass(other):Infinity,I=1.19*rel/(1/m+(other?1/om:0)),next=[v[0]-I/m*n[0],v[1]-I/m*n[1]],zone=zoneAt(c,hit.x,hit.z);
 const tang=(n[0]*Math.cos(c.a)-n[1]*Math.sin(c.a)),spin=tang*rel*.045;
 applyImpulse(c,next[0]*.89,next[1]*.89,spin);
 if(other){applyImpulse(other,(u[0]+I/om*n[0])*.92,(u[1]+I/om*n[1])*.92,-spin*.85);other.stall=.5}
 if(c.cool<=0&&rel>2.6){
 const impactSpeed=I/m;const d=clamp(Math.round(impactSpeed*1.48+impactSpeed*impactSpeed*.035),1,60);damage(c,d,zone);
 if(zone==='side'||c.door>.4)doorImpact(c,d,hit.x,hit.z);
 if(other&&other.cool<=0){let z=zoneAt(other,c.x,c.z),otherSpeed=I/om,dd=clamp(Math.round(otherSpeed*1.48+otherSpeed*otherSpeed*.035),1,60);damage(other,dd,z);if(z==='side'||other.door>.4)doorImpact(other,dd,c.x,c.z);other.cool=.64}
 c.cool=.56;sparks(c,hit,rel);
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
function moveCar(c,dt){
 const distance=c.s*dt,steps=Math.max(1,Math.ceil(Math.abs(distance)/.19)),sub=dt/steps;
 for(let i=0;i<steps;i++){
  const travel=c===driving&&Number.isFinite(c.travelAngle)?c.travelAngle:c.a,delta=c.s*sub,vx=Math.sin(travel)*delta,vz=Math.cos(travel)*delta,nx=c.x+vx,nz=c.z+vz;
  let hit=carHit(nx,nz,c.a,c);
  if(!driving&&!transition&&c!==driving&&nearCar(player.x,player.z,{x:nx,z:nz,a:c.a,model:c.model},.42)){if(Math.abs(c.s)>5.5)hurtPlayer(Math.round(Math.min(45,Math.abs(c.s)*2.1)));c.s*=.22;break}
  let ped=peds.find(o=>!o.down&&nearCar(o.x,o.z,{x:nx,z:nz,a:c.a,model:c.model},.48));
  if(!ped&&typeof combatOfficers==='function')ped=combatOfficers().find(o=>!o.down&&nearCar(o.x,o.z,{x:nx,z:nz,a:c.a,model:c.model},.48));
  if(ped&&!hit){
   if(c===driving&&Math.abs(c.s)>5.2){
    const speed=Math.abs(c.s),a=c.a+(rnd()>.5?1:-1)*Math.PI*.35;
    if(typeof combatOfficers==='function'&&combatOfficers().includes(ped)&&typeof officerHit==='function')officerHit(ped,Math.min(100,speed*5));
    ped.down=Math.max(ped.down||0,4.8);ped.active=false;ped.fallA=a;ped.vx=Math.sin(a)*Math.min(5,speed*.3);ped.vz=Math.cos(a)*Math.min(5,speed*.3);
    raiseWanted(1);c.s*=.66;shake=.35;sfx('thump',.6,c);message('Столкновение с пешеходом! Розыск повышен',3.2);
   }else{
    // Pedestrians evade continuously in their AI update; a slow vehicle yields instead of teleporting them.
    ped.fear=Math.max(ped.fear||0,1.8);ped.fearX=c.x;ped.fearZ=c.z;c.s=0;if(c===driving&&elapsed-(c.lastYield||-5)>2){message('Пропусти пешехода');c.lastYield=elapsed}break;
   }
  }
  if(!hit){c.x=nx;c.z=nz;continue}
  if(hit.type==='prop'&&Math.abs(c.s)>5.5){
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
// Force-limited bicycle model. Separated from world collisions for regression tests.
function vehicleMotion(c,stats,dt,command,wet,onRoad,slope){
 dt=Math.max(.001,dt);const v=Math.abs(c.s),traction=stats.grip*(1-.28*wet)*(onRoad?1:.66);
 const both=command.go&&command.back,desired=both?0:command.back?-1:command.go?1:0;
 const opposing=desired!==0&&v>.075&&Math.sign(c.s)!==desired;
 if(opposing||both||command.hand)c.reverseHold=.22;else c.reverseHold=Math.max(0,(c.reverseHold||0)-dt);
 const hand=!!command.hand,service=both||opposing,gas=desired!==0&&!service&&!c.reverseHold&&!hand&&c.fuel>0;
 if(gas)c.driveDir=desired;
 const throttle=mixStep(c.throttle||0,gas?1:0,dt,gas?.15:.06),brake=mixStep(c.brake||0,service?1:0,dt,.075);
 const gearTorque=drivetrain(c,stats,dt,throttle,brake,hand),before=c.s;let next=before;
 if(service||hand){const force=Math.min(9.81,(service?stats.brakes*brake:0)+(hand?4.7:0)),grade=clamp(slope,-.42,.42)*9.81*Math.sign(before);next=Math.sign(before)*Math.max(0,v-Math.max(.25,force*traction+grade)*dt)}
 else{
  if(gas||(throttle>.03&&c.driveDir===Math.sign(before)&&v>.07)){
   const dir=gas?desired:c.driveDir,max=dir<0?8.2:stats.max*(onRoad?1:.73);
   next+=dir*(dir<0?stats.acc*.47:stats.acc*.72)*traction*throttle*gearTorque*Math.max(0,1-Math.pow(v/max,1.65))*(command.limit&&dir>0?clamp((50/3.6-v)*.85,0,1):1)*dt;
  }
  const rolling=(onRoad?.36:.71)+.012*Math.abs(next)+.0027*next*next+(throttle<.03?.65:0);
  next=Math.sign(next)*Math.max(0,Math.abs(next)-rolling*dt);
  if(Math.abs(next)>.15){const sloped=next-clamp(slope,-.42,.42)*5.5*dt;next=Math.sign(sloped)===Math.sign(next)?sloped:0;}
 }
 if(command.limit&&next>0&&!service&&!hand){
  const cap=50/3.6;
  if(next>cap)next=Math.max(cap,next-3.7*traction*dt);
  if(before<=cap)next=Math.min(next,cap)
 }
 c.s=Math.abs(next)<.035?0:next;
 const speed=Math.abs(c.s),input=clamp(command.steer,-1,1);
 const lock=stats.steerLock/(1+speed*speed/150),target=lock*input*(.58+.42*Math.abs(input));
 c.steer=mixStep(c.steer||0,target,dt,Math.abs(input)>.02?.115:.18);
 const accel=(c.s-before)/dt,available=9.81*traction,usage=clamp(Math.abs(accel)/Math.max(1,available),0,.87),lateralLimit=available*Math.sqrt(1-usage*usage)*(hand?.72:1);
 const rawYaw=c.s*Math.tan(c.steer)/stats.wheelbase*(hand&&speed>4?1.18:1);
 const yaw=speed<.06?0:clamp(rawYaw,-lateralLimit/Math.max(1,speed),lateralLimit/Math.max(1,speed));
 c.yawRate=speed<.06?0:mixStep(c.yawRate||0,yaw,dt,hand?.11:.14);
 c.yawRate=speed<.06?0:clamp(c.yawRate,-lateralLimit/Math.max(1,speed),lateralLimit/Math.max(1,speed));
 c.visualRoll=mixStep(c.visualRoll||0,clamp(-c.yawRate*c.s*.011,-.065,.065),dt,.16);
 c.visualPitch=mixStep(c.visualPitch||0,clamp(-accel*.006,-.043,.043),dt,.16);
 c.visualBounce=mixStep(c.visualBounce||0,onRoad?0:Math.sin((c.spin||0)*1.4)*Math.min(.035,speed*.004),dt,.10);
 return {yaw:c.yawRate,rawYaw,lateralLimit,speed,hand,opposing,traction};
}
function drivePlayer(c,dt,onRoad){
 const stats=profileStats(c),slope=(groundHeight(c.x+Math.sin(c.a)*2,c.z+Math.cos(c.a)*2)-groundHeight(c.x-Math.sin(c.a)*2,c.z-Math.cos(c.a)*2))/4;
 const digital=(keys.left?1:0)-(keys.right?1:0),steer=Math.abs(touchSteer.value)>.02?touchSteer.value:digital;
 const motion=vehicleMotion(c,stats,dt,{go:!!keys.go,back:!!keys.back,hand:!!keys.hand,steer,limit:speedLimit},wetness,onRoad,slope);
 const next=c.a+motion.yaw*dt;
 if(!Number.isFinite(c.travelAngle))c.travelAngle=c.a;
 if(!carHit(c.x,c.z,next,c))c.a=next;else c.yawRate*=.35;
 const beta=Math.atan(.42*Math.tan(c.steer)),desiredTravel=c.a+beta;
 const relax=(motion.hand&&motion.speed>4?.37:(.085+wetness*.09))/(onRoad?1:.70);
 c.travelAngle+=turn(c.travelAngle,desiredTravel)*(1-Math.exp(-dt/relax));
 if(motion.speed<.15)c.travelAngle=c.a;
 c.skid=motion.speed>4?Math.abs(turn(c.travelAngle,desiredTravel))+Math.max(0,Math.abs(motion.rawYaw)-Math.abs(motion.yaw))*.17:0;
 if((motion.hand||c.skid>.15||motion.opposing&&motion.speed>11)&&motion.speed>5&&onRoad){
  skidTicker+=dt;if(skidTicker>.085){skidTicker=0;const m=profile(c);
   for(let side of [-1,1])skidMarks.push({x:c.x+Math.cos(c.a)*side*1.23*m.w-Math.sin(c.a)*1.57*m.l,z:c.z-Math.sin(c.a)*side*1.23*m.w-Math.cos(c.a)*1.57*m.l,a:c.travelAngle,life:18,len:Math.max(.28,motion.speed*.09)});
   if(skidMarks.length>140)skidMarks.splice(0,skidMarks.length-140)
  }
 }
 moveCar(c,dt);
}
function repair(){
 if(!driving){message('Сначала сядь в машину');return}
 if(Math.hypot(player.x-garage.x,player.z-garage.z)>12){message('Сервис — зелёная метка на карте');return}
 if(Math.abs(driving.s)>2){message('Остановись в зоне сервиса');return}
 if(driving.hp===100&&!Object.values(driving.missingDoors||{}).some(Boolean)){message('Машина уже исправна');return}
 driving.hp=100;driving.front=driving.rear=driving.side=0;driving.doors={'-1':0,'1':0};driving.missingDoors={};sfx('repair');message('Машина восстановлена!',3);
}

function exitSpot(c,preferred=1){
 for(let side of [preferred,-preferred]){
 const dist=carExt(c).w+1.05,x=c.x+Math.cos(c.a)*side*dist,z=c.z-Math.sin(c.a)*side*dist;
 if(!solid(x,z,c,.55))return {x,z,side}
 }return null
}
function enter(){
 initAudio();if(transition||arrestScene||panel)return;
 if(driving){
  let c=driving;
  if(Math.abs(c.s)>2.8){message('Сначала останови машину');return}
  let to=exitSpot(c,1);if(!to){message('Нет места, чтобы выйти');return}
  c.s=0;c.doorSide=to.side;const seat=personAt(c,to.side,.25,.52),sill=personAt(c,to.side,.25,1.55);
  transition={type:'exit',car:c,from:seat,sill,to,age:0,duration:1.04,side:to.side};clearKeys();root.querySelector('.enter').textContent='Выход…';sfx('dooropen',.85,c);
 }else{
  let nearest=nearVehicle();
  if(!nearest||Math.hypot(nearest.x-player.x,nearest.z-player.z)>6){message('Подойди ближе к стоящей машине');return}
  const dx=player.x-nearest.x,dz=player.z-nearest.z,side=Math.sign(dx*Math.cos(nearest.a)-dz*Math.sin(nearest.a))||1,spot=exitSpot(nearest,side);
  if(!spot){message('Дверь заблокирована');return}
  const wasDriver=nearest.hasDriver,evict=wasDriver?makeEvicted(nearest,spot):null;
  const sill=personAt(nearest,spot.side,.25,1.55),seat=personAt(nearest,spot.side,.25,.52);
  // A short outside-door approach avoids the previous straight-through-body slide.
  let approach=personAt(nearest,spot.side,1.1,carExt(nearest).w+1.13);
  if(solid(approach.x,approach.z,nearest,.38))approach=spot;
  nearest.ai=false;nearest.recover=0;nearest.kx=nearest.kz=nearest.yaw=0;nearest.s=0;nearest.doorSide=spot.side;
  transition={type:'enter',car:nearest,from:{x:player.x,z:player.z},to:seat,sill,spot:approach,age:0,duration:wasDriver?2.36:1.22,side:spot.side,evict};if(wasDriver){message('Водитель выходит!',2);sfx('horn',.45,nearest)}clearKeys();root.querySelector('.enter').textContent='Посадка…';sfx('dooropen',.75,nearest)
 }
}
function updateTransition(dt){
 if(!transition)return false;
 const a=transition,c=a.car;a.age+=dt;const v=clamp(a.age/a.duration,0,1),open=(start,end)=>1.12*smooth01((v-start)/(end-start)),close=(start,end)=>1.12*(1-smooth01((v-start)/(end-start)));
 c.s=0;
 if(a.type==='exit'){
  c.door=v<.27?open(.02,.27):v>.78?close(.78,1):1.12;
  if(v<.62)lerpPerson(player,a.from,a.sill,smooth01((v-.14)/.48));else lerpPerson(player,a.sill,a.to,smooth01((v-.62)/.23));
  player.pose='seatExit';player.poseBlend=1-smooth01((v-.3)/.45);player.a=c.a;player.walk=(player.walk||0)+dt*7;
 }else if(a.evict){
  const e=a.evict;
  c.door=v<.41?open(.25,.41):v>.89?close(.89,1):1.12;
  if(v<.29){lerpPerson(player,a.from,a.spot,smooth01(v/.29));player.pose='approach';player.a=Math.atan2(a.spot.x-a.from.x,a.spot.z-a.from.z)}
  else if(v<.66){lerpPerson(player,a.spot,a.spot,1);player.pose='pull';player.poseSide=a.side;player.a=c.a-a.side*Math.PI/2}
  else if(v<.82){lerpPerson(player,a.spot,a.sill,smooth01((v-.66)/.16));player.pose='seatExit';player.poseBlend=smooth01((v-.66)/.16)*.65;player.a=c.a}
  else{lerpPerson(player,a.sill,a.to,smooth01((v-.82)/.12));player.pose='seatExit';player.poseBlend=.65+.35*smooth01((v-.8)/.16);player.a=c.a}
  if(v>.40&&e.eviction){
   if(v<.51)lerpPerson(e,e.seat,e.door,smooth01((v-.40)/.11));
   else lerpPerson(e,e.door,{x:e.exitX,z:e.exitZ},smooth01((v-.51)/.15));
   e.pose=v<.53?'seatExit':'stumble';e.poseBlend=1-smooth01((v-.41)/.16);e.walk+=dt*9;e.a=c.a;
   if(v>=.66){e.eviction=false;e.evicted=true;e.evictAge=0;e.pose='stumble';e.fear=1.15;e.fearX=c.x;e.fearZ=c.z;c.hasDriver=false;sfx('thump',.3,e)}
  }
  player.walk=(player.walk||0)+dt*8;
 }else {
  c.door=v<.44?open(.19,.44):v>.83?close(.83,1):1.12;
  if(v<.38){lerpPerson(player,a.from,a.spot,smooth01(v/.38));player.pose='approach';player.a=Math.atan2(a.spot.x-a.from.x,a.spot.z-a.from.z)}
  else if(v<.68){lerpPerson(player,a.spot,a.sill,smooth01((v-.38)/.3));player.pose='seatExit';player.poseBlend=smooth01((v-.38)/.3)*.65;player.a=c.a}
  else{lerpPerson(player,a.sill,a.to,smooth01((v-.68)/.2));player.pose='seatExit';player.poseBlend=.65+.35*smooth01((v-.68)/.2);player.a=c.a}
  player.walk=(player.walk||0)+dt*8;
 }
 if(v>=1){
  c.door=0;if(a.evict){a.evict.eviction=false;a.evict.evicted=true;c.hasDriver=false}
  if(a.type==='exit'){driving=null;walkYaw=c.a;cameraOrbit=0;cameraState=null;root.querySelector('.enter').textContent='Сесть в машину';message('Ты пешком · двигай джойстик, поворачивай вид свайпом')}
  else{equipped=false;aiming=false;aimPitch=0;driving=c;c.travelAngle=c.a;walkYaw=null;cameraOrbit=0;cameraState=null;player.x=c.x;player.z=c.z;player.a=c.a;root.querySelector('.enter').textContent='Выйти из машины';message('За рулём · '+profile(c).name);if(!c.owned&&!c.recovery)raiseWanted(1)}
  player.pose=null;player.poseBlend=0;transition=null;clearKeys();sfx('door',.8,c)
 }return true
}
const fuelButton=root.querySelector('.refuel'),fireButton=root.querySelector('.fire'),aimButton=root.querySelector('.aim');
function bindAction(button,fn){if(!button)return;button.onpointerdown=e=>{if(button.disabled||button.hidden)return;e.preventDefault();e.stopPropagation?.();initAudio();fn()};button.onclick=e=>{if(e.detail===0&&!button.disabled&&!button.hidden)fn()}}
bindAction(root.querySelector('.enter'),enter);bindAction(root.querySelector('.repair'),interact);bindAction(fuelButton,refuel);bindAction(root.querySelector('.weapon-selector'),toggleWeapon);bindAction(root.querySelector('.reload-weapon'),reloadWeapon);
if(fireButton){fireButton.onpointerdown=e=>{if(weaponLocked())return;e.preventDefault();e.stopPropagation?.();initAudio();if(firePointer!==null)return;firePointer=e.pointerId??-1;try{fireButton.setPointerCapture(e.pointerId)}catch{};fireWeapon()};const fireUp=e=>{if(e.pointerId===firePointer||e.pointerId===undefined)firePointer=null};fireButton.onpointerup=fireButton.onpointercancel=fireButton.onlostpointercapture=fireUp;fireButton.onclick=e=>{if(e.detail===0)fireWeapon()}}
function toggleAim(){if(!equipped||weaponLocked())return false;aiming=!aiming;aimPitch=0;cameraState=null;sfx('select');return true}
bindAction(aimButton,toggleAim);root.querySelector('.menu').onclick=()=>openPanel('jobs');root.querySelector('.close').onclick=closePanel;root.querySelector('.audio').onclick=toggleAudio;root.querySelector('.camera').onclick=cycleCamera;let mapOpen=false,waypoint=null;
const navTools=root.querySelector('.nav-tools'),navHint=root.querySelector('.nav-hint');
function showAtlas(open){
 clearKeys();mapOpen=open;map.classList.toggle('big',open);root.classList.toggle('atlas',open);
 navTools.hidden=!open;navHint.hidden=!open;navHint.textContent=job==='free'?'Коснись карты, чтобы поставить метку':'Маршрут задания';
 root.querySelector('.nav-clear').hidden=!waypoint;
}
root.querySelector('.nav-close').onclick=()=>showAtlas(false);
root.querySelector('.nav-clear').onclick=()=>{waypoint=null;showAtlas(false);message('Метка снята')};
map.onclick=e=>{
 if(!mapOpen){if(!panel&&!transition&&!arrestScene)showAtlas(true);return}
 if(job!=='free'){showAtlas(false);return}
 const rect=map.getBoundingClientRect(),x=((e.clientX-rect.left)/rect.width-.5)*164/.174,z=((e.clientY-rect.top)/rect.height-.5)*164/.174;
 let best=null,score=Infinity;
 for(let ring=0;ring<=32;ring+=2)for(let k=0;k<(ring?24:1);k++){
  const a=k*Math.PI/12,xx=x+ring*Math.cos(a),zz=z+ring*Math.sin(a);
  if(!isLand(xx,zz)||blocked(xx,zz,.65))continue;
  const cost=ring+(isRoad(xx,zz)?0:driving?12:1);
  if(cost<score){score=cost;best={x:xx,z:zz}}
 }
 if(!best){navHint.textContent='Выбери участок на суше';return}
 waypoint=best;showAtlas(false);message('Метка установлена',1.5)
};
const keyOwners=new Map(),touchSteer={id:null,value:0};
function setAction(k,id,down){
 let owners=keyOwners.get(k);if(!owners){owners=new Set();keyOwners.set(k,owners)}
 if(down)owners.add(id);else owners.delete(id);keys[k]=owners.size>0;
 root.querySelectorAll('[data-k="'+k+'"]').forEach(el=>el.classList.toggle('active',keys[k]));
}
root.querySelectorAll('[data-k]').forEach(b=>{
 const k=b.dataset.k;
 b.onpointerdown=e=>{e.preventDefault();e.stopPropagation?.();initAudio();if(panel||arrestScene||transition)return;try{b.setPointerCapture(e.pointerId)}catch{};setAction(k,'p'+e.pointerId,true)};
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
 showSteer(Math.abs(x)<.10?0:Math.sign(x)*(Math.abs(x)-.10)/.90);
}
steerEl?.addEventListener('pointerdown',e=>{if(!driving||transition||panel||arrestScene||touchSteer.id!==null)return;e.preventDefault();e.stopPropagation();touchSteer.id=e.pointerId;try{steerEl.setPointerCapture(e.pointerId)}catch{};steerMove(e);initAudio()});
steerEl?.addEventListener('pointermove',e=>{if(touchSteer.id===e.pointerId)steerMove(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])steerEl?.addEventListener(type,e=>{if(touchSteer.id===e.pointerId){touchSteer.id=null;showSteer(0)}});
function clearKeys(){keys={};keyOwners.clear();touchSteer.id=null;showSteer(0);firePointer=null;dragCam=null;joy.x=joy.y=0;joy.id=null;const stick=root.querySelector('.stick');if(stick)stick.style.transform='translate(0px,0px)';root.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))}
const joyEl=root.querySelector('.joystick');
function joyMove(e){const r=joyEl.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,lim=r.width*.34,d=Math.hypot(x,y),k=d>lim?lim/d:1;joy.x=x*k/lim;joy.y=y*k/lim;root.querySelector('.stick').style.transform='translate('+Math.round(x*k)+'px,'+Math.round(y*k)+'px)'}
joyEl?.addEventListener?.('pointerdown',e=>{if(driving||transition||panel||joy.id!==null||(typeof arrestScene!=='undefined'&&arrestScene))return;e.preventDefault();e.stopPropagation?.();joy.id=e.pointerId;joy.heading=walkYaw??cameraState?.a??player.a;try{joyEl.setPointerCapture(e.pointerId)}catch{};joyMove(e);initAudio()});
joyEl?.addEventListener?.('pointermove',e=>{if(joy.id===e.pointerId)joyMove(e)});
for(let name of ['pointerup','pointercancel','lostpointercapture'])joyEl?.addEventListener?.(name,e=>{if(joy.id===e.pointerId){joy.x=joy.y=0;joy.id=null;root.querySelector('.stick').style.transform='translate(0px,0px)'}});
window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();save()}});window.addEventListener('pagehide',()=>{clearKeys();save()});window.addEventListener('orientationchange',()=>{clearKeys();dragCam=null});
const keyboard={ArrowUp:'go',w:'go',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',' ':'hand'};
function cycleCamera(){
 if(!driving&&!transition){walkYaw=player.a;cameraState=null;cameraOrbit=0;message('Камера снова за персонажем',1.7);sfx('select');return}
 cameraMode=(cameraMode+1)%4;cameraState=null;cameraOrbit=0;save();message('Камера: '+['обзор сзади','низкая','высокая','капот'][cameraMode],1.7);sfx('select')
}
let dragCam=null;
canvas.addEventListener('pointerdown',e=>{if(panel||dragCam||(typeof arrestScene!=='undefined'&&arrestScene))return;dragCam={x:e.clientX,y:e.clientY,pitch:aimPitch,orbit:cameraOrbit,walkYaw:walkYaw??player.a,onFoot:!driving&&!transition,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{if(dragCam?.id===e.pointerId){const delta=(e.clientX-dragCam.x)*(aiming?.006:.010);if(dragCam.onFoot){walkYaw=dragCam.walkYaw-delta;if(aiming)aimPitch=clamp(dragCam.pitch-(e.clientY-dragCam.y)*.0035,-.35,.35)}else cameraOrbit=clamp(dragCam.orbit-delta,-Math.PI,Math.PI)}});
for(let name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(dragCam?.id===e.pointerId)dragCam=null})

window.addEventListener('keydown',e=>{initAudio();if(panel){if(e.key==='Escape')closePanel();return}const key=({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'})[e.code]||e.key;if(keyboard[key]){setAction(keyboard[key],'k'+e.code,true);e.preventDefault()}if(!e.repeat){if(e.code==='KeyE'||e.key==='e')enter();if(e.code==='KeyF')interact();if(e.code==='KeyG')refuel();if(e.code==='KeyR')toggleWeapon();if(e.code==='KeyT')reloadWeapon();if(e.code==='KeyQ')fireWeapon();if(e.code==='KeyX')toggleAim();if(e.code==='KeyH')sfx('horn');if(e.code==='KeyC')cycleCamera();if(e.code==='KeyM')openPanel('jobs')}});
window.addEventListener('keyup',e=>{const key=({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'})[e.code]||e.key;if(keyboard[key])setAction(keyboard[key],'k'+e.code,false)});
function bodyHeightOffset(c,x,z){return (c.visualRoll||0)*x+(c.visualPitch||0)*z+(c.visualBounce||0)}
function local(out,c,x,y,z,w,h,d,col){
if(c.model){const m=profile(c);x*=m.w;w*=m.w;z*=m.l;d*=m.l;y=.18+(y-.18)*m.h;h*=m.h}
let cs=Math.cos(c.a),sn=Math.sin(c.a);
box(out,c.x+x*cs+z*sn,y+(c.model?bodyHeightOffset(c,x,z):0),c.z-x*sn+z*cs,w,h,d,col,c.a);
}
function localMesh(out,c,verts,faceset,col,material=null,smooth=false){
 const m=c.model?profile(c):{w:1,h:1,l:1}, vv=verts.map(v=>{const x=v[0]*m.w,z=v[2]*m.l;return[x,.18+(v[1]-.18)*m.h+(c.model?bodyHeightOffset(c,x,z):0),z]}),mins=[0,1,2].map(k=>Math.min(...vv.map(v=>v[k]))),maxs=[0,1,2].map(k=>Math.max(...vv.map(v=>v[k]))),mid=mins.map((v,k)=>(v+maxs[k])*.5),sz=mins.map((v,k)=>Math.max(.002,maxs[k]-v)),cs=Math.cos(c.a),sn=Math.sin(c.a);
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
 if(c.model&&material===8&&stations.length>=12&&k>=5&&k<7&&Math.abs(Math.cos((i+.5)*2*Math.PI/N))>.64&&mid<.73&&mid>-.58&&c.missingDoors?.[side])continue;
 if(roof&&k>=roof.start&&k<roof.end&&mid>.52)roofFaces.push(face);else fac.push(face)
 }
 localMesh(out,c,verts,fac,col,material,true);if(roofFaces.length)localMesh(out,c,verts,roofFaces,roof.col,8,true);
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
 const back=tall?-2.25:-1.55,backTop=tall?-1.90:-.91,frontTop=sporty?.29:.48,forward=sporty?1.12:1.05,roofY=tall?2.10:1.99;
 roundedLoft(out,c,[
 [back,.90,1.14,1.24,.86],[back+.16,1.04,1.15,tall?1.76:1.42,.80],
 [backTop,1.10,1.16,roofY-.03,.55],[backTop+.18,1.10,1.17,roofY,.49],
 [frontTop-.14,1.105,1.17,roofY,.49],[frontTop+.09,1.08,1.16,roofY-.08,.55],
 [forward-.16,1.07,1.14,1.52,.68],[forward,.91,1.13,1.25,.86]
 ],'#354d60',16,4,{start:2,end:5,col:body});
 // Window pillars sweep with the profile. A thin chrome waist line and recessed handles.
 for(let sign of [-1,1]){
  const X=sign*1.09;
  panelMesh(out,c,[[X,1.23,back+.16],[X,1.23,back+.28],[sign*.94,roofY-.16,backTop+.17],[sign*.94,roofY-.16,backTop+.04]],body);
  panelMesh(out,c,[[X,1.24,forward-.07],[X,1.24,forward-.19],[sign*.95,roofY-.18,frontTop-.02],[sign*.95,roofY-.18,frontTop+.10]],body);
  local(out,c,sign*1.10,(roofY+1.25)*.5,-.35,.045,(roofY-1.25)*.82,.095,body);
  local(out,c,sign*1.33,.86,-.38,.024,.44,.037,'#3b454d');
  if(!c.missingDoors?.[sign])local(out,c,sign*1.352,1.035,-.56,.054,.052,.23,'#c7c9c4');else{local(out,c,sign*.64,.91,-.20,.52,.52,.96,'#293235');beveled(out,c,sign*.64,1.30,-.64,.52,.66,.28,'#3f4a50',.85,.88)}
  local(out,c,sign*1.336,.67,.0,.028,.045,2.64,'#82959b');
  beveled(out,c,sign*1.40,1.23,.67,.36,.19,.38,'#283840',.78,.87);
 }
 // Nose vents and hood seams visually follow curved shell instead of a separate slab.
 for(let side of [-1,1])local(out,c,side*.73,hood-.003,1.62-frontD,.022,.013,.78,'#5d6162');
 if(tall)beveled(out,c,0,roofY-.04,-2.05,1.65,.085,.38,body,.78,.85);
}

function drawFarCar(out,c){
 const m=profile(c),body=c.hp<20?'#726359':c.col;
 roundedLoft(out,c,[[-2.50,.97,.45,1.0],[-2.28,1.29,.40,1.20],[0,1.35,.39,1.25],[2.30,1.27,.42,1.15],[2.51,.94,.48,.96]],body,8,8);
 roundedLoft(out,c,[[-(c.model==='wagon'?2.15:1.5),.90,1.12,1.24],[-.88,1.03,1.12,1.96],[.48,1.06,1.12,1.96],[1.02,.91,1.12,1.25]],'#354d60',8,4,{start:1,end:2,col:body});
 
 for(let s of [-1,1]){for(let z of [-1.57,1.57]){let cs=Math.cos(c.a),sn=Math.sin(c.a),x=s*1.29*m.w,zz=z*m.l;ringsMesh(out,c.x+x*cs+zz*sn,wheelRadius(c),c.z-x*sn+zz*cs,.34,wheelRadius(c)*2,wheelRadius(c)*2,'#191f24',c.a,[[-1,1],[1,1]],10,'x')}local(out,c,s*.86,.95,-2.43,.67,.23,.09,'#b64741')}
 for(let sign of [-1,1]){local(out,c,sign*.84,.93,2.40,.64,.20,.10,'#e5e0cb');local(out,c,sign*1.14,.73,0,.05,.05,2.40,'#8e9ba1')}local(out,c,0,.64,2.44,1.65,.18,.10,'#353e44');if(c.cop)local(out,c,0,2.12,-.25,1.5,.20,.37,c.pursuit?(Math.sin(elapsed*18)>0?'#ec5a57':'#7ecfff'):'#506171')
}
function wheelRadius(c){return c.model==='compact'?.35:c.model==='sport'?.385:.39}
function wheel(out,c,x,z){
 const m=profile(c),radius=wheelRadius(c);x*=m.w;z*=m.l;let cs=Math.cos(c.a),sn=Math.sin(c.a),wx=c.x+x*cs+z*sn,wz=c.z-x*sn+z*cs;
 const a=c.a+(z>0?(c.steer||0):0),ax=Math.cos(a),az=-Math.sin(a),fx=Math.sin(a),fz=Math.cos(a),side=Math.sign(x),spin=c.spin||0,width=.34*m.w/.78;
 ringsMesh(out,wx,radius,wz,width,radius*2,radius*2,'#191f24',a,[[-1,.81],[-.76,.94],[-.35,1],[.35,1],[.76,.94],[1,.81]],20,'x');
 const hx=wx+side*ax*(width*.52),hz=wz+side*az*(width*.52),rim=radius*1.33;
 ringsMesh(out,hx,radius,hz,.045,rim,rim,'#9b9e9c',a,[[-1,1],[1,.94]],16,'x');
 ringsMesh(out,hx+side*ax*.025,radius,hz+side*az*.025,.026,rim*.79,rim*.79,'#303a3e',a,[[-1,1],[1,1]],16,'x');
 ringsMesh(out,hx+side*ax*.035,radius,hz+side*az*.035,.05,rim*.32,rim*.32,'#7c8585',a,[[-1,1],[1,1]],10,'x');
 for(let i=0;i<5;i++){let t=spin+i*Math.PI*2/5;for(let k=1;k<=2;k++){let rr=rim*(.15+k*.10),yy=Math.cos(t)*rr,zz=Math.sin(t)*rr;box(out,hx+side*ax*.041+fx*zz,radius+yy,hz+side*az*.041+fz*zz,.028,.055,.055,'#b8c0be',a)}}
}
function drawDoor(out,c,s,body){
 const m=profile(c),hingeX=s*1.35*m.w,hingeZ=.75*m.l,cs=Math.cos(c.a),sn=Math.sin(c.a),hx=c.x+hingeX*cs+hingeZ*sn,hz=c.z-hingeX*sn+hingeZ*cs;
 const ang=c.a-s*(c.door||0),d=.78*m.l,dx=hx-Math.sin(ang)*d,dz=hz-Math.cos(ang)*d;
 box(out,dx,.98*m.h,dz,.11,.73*m.h,1.56*m.l,body,ang);
 box(out,dx,1.44*m.h,dz,.085,.36*m.h,1.55*m.l,'#466779',ang);
 box(out,dx,1.64*m.h,dz,.11,.07,1.58*m.l,body,ang);
 box(out,dx+s*Math.cos(ang)*.073,1.08*m.h,dz-s*Math.sin(ang)*.073,.10,.045,.30,'#cbd1d1',ang);
}

function drawCar(out,c){
const distance=Math.hypot(c.x-player.x,c.z-player.z);if(distance>115)return;if(distance>(fallback?46:68)&&c!==driving){drawFarCar(out,c);return}
const frontD=Math.min(.48,(c.front||0)*.007),rearD=Math.min(.45,(c.rear||0)*.007),body=c.hp<20?'#726359':c.col;
if(fallback)ringsMesh(out,c.x,.16,c.z,3.12*profile(c).w,.025,5.35*profile(c).l,'#343c42',c.a,[[-1,1],[1,1]],12);
bodyShell(out,c,body,frontD,rearD);
if(distance<24){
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
 if(c.door>.01&&c.doorSide===s&&!c.missingDoors?.[s]){drawDoor(out,c,s,body)}
 for(let z of [-1.57,1.57])wheel(out,c,s*1.23,z);
 roundedLoft(out,{...c,x:c.x+Math.cos(c.a)*s*.78*profile(c).w,z:c.z-Math.sin(c.a)*s*.78*profile(c).w},[[2.44-frontD,.29,.89,1.08,.7],[2.53-frontD,.32,.91,1.07,.72],[2.57-frontD,.24,.94,1.05,.85]],c.front>55?'#695e55':'#f6e5ae',10,5);
 roundedLoft(out,{...c,x:c.x+Math.cos(c.a)*s*.79*profile(c).w,z:c.z-Math.sin(c.a)*s*.79*profile(c).w},[[-2.59+rearD,.24,.91,1.05,.85],[-2.53+rearD,.31,.89,1.07,.68],[-2.45+rearD,.28,.89,1.08,.7]],c.rear>60?'#664747':c===driving&&(c.brake>.1||keys.hand)?'#ff4331':'#c64c49',10,5);
 local(out,c,s*.99,.88,-2.57+rearD,.30,.08,.05,'#e1b46c');local(out,c,s*.58,.93,-2.59+rearD,.17,.10,.05,'#e4dfc8');
 if(c.side>20){local(out,c,s*1.4,.67,-.1,.07,.5,1.9,'#544b48');for(let k=0;k<3;k++)local(out,c,s*1.44,.68+k*.1,-.1,.045,.025,1.25,'#b3b0a7')}
}
local(out,c,0,.84,2.49-frontD,1.13,.37,.14,'#26323a');
for(let i=-2;i<=2;i++)local(out,c,i*.18,.85,2.58-frontD,.045,.30,.045,'#9babb0');
local(out,c,0,1.085,2.47-frontD,1.12,.055,.10,'#c7c5bd');
local(out,c,0,.72,2.60-frontD,.68,.22,.07,'#e1dfd0');
local(out,c,-.75,.39,-2.62+rearD,.30,.15,.17,'#898f92');

roundedLoft(out,c,[[2.35-frontD,1.19,.40,.65],[2.51-frontD,1.10,.41,.62],[2.61-frontD,.87,.45,.58]],c.front>25?'#564a43':'#313d45',10,6);
roundedLoft(out,c,[[-2.65+rearD,.90,.43,.59],[-2.55+rearD,1.13,.37,.65],[-2.35+rearD,1.23,.42,.67]],'#313d45',10,6);
local(out,c,0,.76,-2.61+rearD,.88,.25,.11,'#ddd9c6');
if(c.model==='sport')local(out,c,0,1.47,-2.06,2.62,.12,.43,body);
if(c.model==='wagon')for(let s of [-1,1])local(out,c,s*.77,2.16,-.45,.11,.12,2.13,'#27313a');
if(c.cop){local(out,c,0,2.17,-.24,1.85,.18,.38,'#283943');local(out,c,-.49,2.3,-.24,.79,.18,.38,c.pursuit&&Math.sin(elapsed*18)>0?'#ff7770':'#6f3030');local(out,c,.49,2.3,-.24,.79,.18,.38,c.pursuit&&Math.sin(elapsed*18)<0?'#7ecfff':'#274c99');for(let s of [-1,1])local(out,c,s*1.39,.88,0,.055,.28,4.1,'#3f79b8')}

if(c.hp<48)for(let i=0;i<5;i++){let v=(elapsed*1.45+i*.48)%2.4;let dx=Math.sin(v*4)*.35,dz=1.5,cs=Math.cos(c.a),sn=Math.sin(c.a),size=.28+v*.42;ringsMesh(out,c.x+dx*cs+dz*sn,1.4+v,c.z-dx*sn+dz*cs,size,size,size,c.hp<20?'#43494d':'#818b8a',v,[[-1,.35],[-.25,1],[.45,.78],[1,.2]],7)}
}
function limb(out,p,A,B,r,col){
 const dir=norm(B.map((v,k)=>v-A[k])),X=norm(cross(Math.abs(dir[1])>.9?[1,0,0]:[0,1,0],dir)),Z=cross(dir,X),verts=[],f=[],N=8;
 for(let k=0;k<2;k++){const a=k?B:A;for(let i=0;i<N;i++){let t=i*2*Math.PI/N;verts.push(a.map((v,j)=>v+r*(Math.cos(t)*X[j]+Math.sin(t)*Z[j])*(k?.85:1)))}}
 f.push(Array.from({length:N},(_,i)=>N-1-i),Array.from({length:N},(_,i)=>N+i));for(let i=0;i<N;i++)f.push([i,(i+1)%N,(i+1)%N+N,i+N]);localMesh(out,p,verts,f,col,col==='#79614b'?15:14,true);
}
function drawPerson(out,p,walking){
 if(p.down>0&&(p.downAge||0)>.3){
 const f={x:p.x,z:p.z,a:p.fallA||p.a};beveled(out,f,0,.22,0,.50,.27,.87,p.col||'#496b92');
 ringsMesh(out,f.x+Math.sin(f.a)*.63,.24,f.z+Math.cos(f.a)*.63,.36,.33,.36,p.skin||'#c7ab90',f.a,[[-1,.28],[-.4,1],[.4,1],[1,.25]],8);
 for(let s of [-1,1]){local(out,f,s*.17,.14,-.67,.22,.21,.78,'#303b48');local(out,f,s*.37,.14,.12,.19,.19,.54,p.col||'#496b92')}return;
 }
 const col=p.col||'#496b92',skin=p.skin||'#c7ab90',stride=walking?Math.sin(p.walk||elapsed*10)*.24:0,bob=(walking?Math.abs(Math.sin((p.walk||elapsed*10)*2))*.035:0)-(p.pose==='seatExit'?.37*(p.poseBlend||0):p.pose==='stumble'?.16:p.down>0?.48*smooth01((p.downAge||0)/.3):p.recoverPose>0?.48*(p.recoverPose/.55):p.pose==='hit'?.12:0),dist=Math.hypot(p.x-player.x,p.z-player.z);
 if(dist>34){beveled(out,p,0,.97,0,.52,.78,.34,col);beveled(out,p,0,1.58,0,.34,.43,.34,skin);for(let s of [-1,1]){local(out,p,s*.17,.4,s*stride,.2,.65,.22,'#303b48');local(out,p,s*.34,1.02,-s*stride*.5,.16,.58,.18,col)}return}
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
 if(p.pose==='pull'){elbow=[s*.25,1.15,.22];hand=[s*.18,1.10,.58]}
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
if(mapOpen)return;
if(job==='free'&&waypoint&&Math.hypot(player.x-waypoint.x,player.z-waypoint.z)<(driving?5:2.5)){waypoint=null;message('Ты на месте',2)}
if(panel){updateAudio(dt);return}elapsed+=dt;updateWeapon();msgTime-=dt;hurtCool=Math.max(0,hurtCool-dt);if(driving||transition)stamina=Math.min(100,stamina+dt*9);clock=(clock+dt*.06)%24;daylight=night();wetness+=(Number(rain)-wetness)*(1-Math.exp(-dt/(rain?7:48)));weatherTimer-=dt;if(weatherTimer<=0){rain=!rain;weatherTimer=rain?70:100}
for(let c of cars){c.cool=Math.max(0,c.cool-dt);c.spin=(c.spin+c.s*dt/wheelRadius(c))%(Math.PI*2);inertialStep(c,dt);
 if(c.recover>0){c.recover=Math.max(0,c.recover-dt);if(c!==driving){c.s*=Math.pow(.24,dt);if(Math.abs(c.s)>.25)moveCar(c,dt)}}else if(!c.ai&&!c.cop&&!c.racer&&c!==driving&&Math.abs(c.s)>.2){c.s*=Math.pow(.12,dt);moveCar(c,dt)}
 }
if(arrestScene){if(driving)driving.s=0}else if(updateTransition(dt)){}else if(driving){
let c=driving;
if(c.hp>0){
const stats=profileStats(c);const onRoad=isRoad(c.x,c.z);
if(c.fuel===undefined)c.fuel=100;
 const consumption=(.006+Math.abs(c.s)*.009+(keys.go?.075:0))*dt;
 c.fuel=Math.max(0,c.fuel-consumption);lowFuelWarn=Math.max(0,lowFuelWarn-dt);
 if(c.fuel<12&&lowFuelWarn===0){message(c.fuel<=0?'Бензин закончился. Эвакуация доступна в меню.':'Мало бензина. Ищи голубую метку АЗС.',4);lowFuelWarn=15}
 drivePlayer(c,dt,onRoad);
}else{c.throttle=0;c.brake=0;c.rpm=0;c.gear=0;c.s*=Math.exp(-2.8*dt);if(Math.abs(c.s)>.08)moveCar(c,dt);else c.s=0;if(msgTime<=0)notice.textContent='Машина разбита. Выйди и найди другую.'}
player.x=c.x;player.z=c.z;player.a=c.a;
}else{
let mag=Math.hypot(joy.x,joy.y),speed=0,heading=player.moveHeading??player.a,canRun=keys.run&&!sprintLock&&stamina>0;
if(mag>.10){heading=(walkYaw??joy.heading)-Math.atan2(joy.x,-joy.y);speed=(canRun?6.6:3.85)*clamp((mag-.10)/.90,0,1)}
else{const dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.back?1:0)-(keys.go?1:0);if(dx||dy){heading=(walkYaw??player.a)-Math.atan2(dx,-dy);speed=(canRun?6.6:3.85)}}
if(canRun&&speed>0){stamina=Math.max(0,stamina-dt*13);if(stamina===0)sprintLock=true}else{stamina=Math.min(100,stamina+dt*8);if(stamina>24)sprintLock=false}
if(speed>0){player.moveHeading=heading;player.a+=turn(player.a,heading)*(1-Math.exp(-dt*12))}
if(aiming&&equipped){player.a+=turn(player.a,walkYaw??player.a)*Math.min(1,dt*15);speed*=.66}
player.walkSpeed=mixStep(player.walkSpeed||0,speed,dt,speed>0?.11:.075);
if(player.walkSpeed<.06)player.walkSpeed=0;
const ox=player.x,oz=player.z,x=ox+Math.sin(heading)*player.walkSpeed*dt,z=oz+Math.cos(heading)*player.walkSpeed*dt;
if(!solid(x,z,null,.45)){player.x=x;player.z=z}else if(!solid(x,player.z,null,.45))player.x=x;else if(!solid(player.x,z,null,.45))player.z=z;
const moved=Math.hypot(player.x-ox,player.z-oz);
player.walkSpeedActual=moved/Math.max(.001,dt);
if(moved>.001){player.walk=(player.walk||0)+moved*2.35;stepTick+=moved;if(stepTick>(canRun?1.35:1.04)){stepTick=0;sfx('step')}}
else if(speed>0)player.walkSpeed=0;


}
for(let c of cars)if(c.ai){
 if(c.hp<=0){c.s=0;continue}if(c.recover>0)continue;
 const baseRoute=getRoute(c.route,c.progress);
 if(Math.hypot(c.x-baseRoute.x,c.z-baseRoute.z)>2.2&&!c.laneOffset){const routeNear=nearestRoutePoint(c.route,c.x,c.z);c.progress=routeNear.s;let q=getRoute(c.route,c.progress+3);copDrive(c,q,3.8,dt);continue}
 const ahead=getRoute(c.route,c.progress+Math.max(4,Math.abs(c.s)*1.1)),near=getRoute(c.route,c.progress+2.6);
 const following=cars.find(o=>o!==c&&(nearCar(ahead.x,ahead.z,o,1.3)||nearCar(near.x,near.z,o,1.4)));
 const walker=!driving&&nearCar(player.x,player.z,{x:ahead.x,z:ahead.z,a:ahead.a,model:c.model},1.0)||peds.some(o=>!o.down&&nearCar(o.x,o.z,{x:ahead.x,z:ahead.z,a:ahead.a,model:c.model},.65));
 let targetSpeed=aiSpeed(c),blockedAhead=!!following||walker;
 if(blockedAhead){
  targetSpeed=Math.min(targetSpeed,0);c.wait=(c.wait||0)+dt;
  if(c.wait>1.3&&aiSpeed(c)>0.25&&elapsed>(c.hornAt||0)&&Math.hypot(c.x-player.x,c.z-player.z)<35){sfx('horn',.35,c);c.hornAt=elapsed+4.5+rnd()*3}
  // Shift only into the other lane of the same direction. Never cross the solid centre.
  if(c.wait>2.1&&c.patient&&!c.laneOffset&&targetSpeed===0){
   const off=c.route.laneShift;if(canChangeLane(c,c.progress,off)){c.laneGoal=off;c.laneOffset=Math.sign(off)*.001;c.passDistance=0;c.wait=0;targetSpeed=4.8}
  }
 }else c.wait=Math.max(0,(c.wait||0)-dt*2);
 if(c.laneOffset){
  // Remain in the passing lane until the original lane has a clear forward gap.
  const current=lanePoint(c.route,c.progress,c.laneOffset),next=lanePoint(c.route,c.progress+Math.max(4,c.s*1.1),c.laneOffset);
  const aheadBlocked=cars.some(o=>o!==c&&nearCar(next.x,next.z,o,1.3))||peds.some(o=>!o.down&&nearCar(o.x,o.z,{...next,model:c.model},.7));
  targetSpeed=aheadBlocked?0:Math.min(aiSpeed(c),5.2);
  if((c.passDistance||0)>16&&!c.laneReturning){
   let ok=true;for(let d of [0,3,6,9,12]){const q=getRoute(c.route,c.progress+d);if(carHit(q.x,q.z,q.a,c)||peds.some(o=>!o.down&&nearCar(o.x,o.z,{...q,model:c.model},.7)))ok=false}
   if(ok){c.laneGoal=0;c.laneReturning=true}
  }
  if(Math.abs(turn(current.a,getRoute(c.route,c.progress+10).a))>.25&&!c.laneReturning){
   // Finish the merge before the intersection, or stop and wait.
   const q=getRoute(c.route,c.progress+3);if(!carHit(q.x,q.z,q.a,c)){c.laneGoal=0;c.laneReturning=true}else targetSpeed=0
  }
  const proposed=c.laneOffset+(c.laneGoal-c.laneOffset)*Math.min(1,dt*1.1);
  const pos=lanePoint(c.route,c.progress,proposed);
  if(!carHit(pos.x,pos.z,pos.a,c))c.laneOffset=proposed;
  if(Math.abs(c.laneOffset)<.02&&c.laneGoal===0){c.laneOffset=0;c.laneReturning=false;c.passDistance=0}
 }
 c.s+=clamp(targetSpeed-c.s,-8*dt,3.5*dt);c.s=Math.max(0,c.s);
 const step=c.s*dt,q=getRoute(c.route,c.progress+step),off=c.laneOffset||0,x=q.x+off*Math.cos(q.a),z=q.z-off*Math.sin(q.a),nextA=c.a+turn(c.a,q.a)*Math.min(1,dt*9);
 if(step>.001&&!carHit(x,z,nextA,c)&&(!driving?!nearCar(player.x,player.z,{x,z,a:nextA,model:c.model},.7):true)&&!peds.some(o=>!o.down&&nearCar(o.x,o.z,{x,z,a:nextA,model:c.model},.55))){
  c.steer=clamp(turn(c.a,nextA)*8,-.4,.4);c.x=x;c.z=z;c.progress=(c.progress+step)%c.route.len;if(c.laneOffset)c.passDistance=(c.passDistance||0)+step;c.a=nextA;c.stall=0;
 }else if(step>.001){c.s=Math.max(0,c.s-12*dt);c.stall+=dt}
}

for(let ped of peds)updatePedestrian(ped,dt);
 processRespawn();
 completeJob(dt);
 updateRival(dt);
 updatePolice(dt);
 updateAudio(dt);
 shake=Math.max(0,shake-dt*3);if(driving&&!dragCam&&(keys.go||keys.back))cameraOrbit*=Math.pow(.05,dt);for(let t of skidMarks)t.life-=dt;skidMarks=skidMarks.filter(t=>t.life>0);
 for(let d of debris){d.life-=dt;d.y+=d.vy*dt;d.vy-=9.8*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.a+=dt*3;if(d.y<.2){d.y=.2;d.vy=Math.abs(d.vy)*.14;d.vx*=.77;d.vz*=.77;if(d.type==='door'&&Math.hypot(d.vx,d.vz)<.08){d.vx=d.vz=d.vy=0}}}
debris=debris.filter(d=>d.life>0);
if(msgTime<=0&&(!driving||driving.hp>0))notice.textContent='';
}
function raiseWanted(n=1){wanted=clamp(wanted+n,0,6);heat=20;escape=0;lostSight=0;searching=false;lastSeen={x:player.x,z:player.z};policeSpawn=0;sfx('alert')}
function spawnPatrol(i=0){
 const c=carAt(0,0,0);c.cop=true;c.model='police';c.col=models.police.col;c.ai=false;c.hasDriver=true;c.hp=100;c.pursuit=false;
 const r=routes[[0,5,8,3,16,21][i%6]];
 for(let j=0;j<90;j++){const progress=(r.len*(.14+i*.24)+j*13)%r.len,q=getRoute(r,progress);
 if(Math.hypot(q.x-player.x,q.z-player.z)<22||carHit(q.x,q.z,q.a,c))continue;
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
 const options=cars.filter(c=>c!==driving&&!c.cop&&!c.recovery&&c.hp>55&&Math.hypot(c.x-player.x,c.z-player.z)<50).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
 rival=options[0]||null;if(!rival)return false;
 rival.racer=true;rival.ai=false;rival.hasDriver=true;rival.recover=0;rival.stall=0;rivalStage=0;rivalDone=false;rivalNav=[];rivalNavIndex=0;return true
}
function updateRival(dt){
 if(job!=='duel'||!jobStage||!rival||rivalDone)return;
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
 const d=Math.max(1,Number(damageValue)||25);o.hp=Math.max(0,(o.hp??100)-d);o.hitFlash=.4;o.stagger=.42;o.shoot=Math.max(.55,o.shoot||0);
 if(o.hp<=0||d>=50){o.down=3.5;o.downAge=0;o.pose='down';o.active=false}
 if(arrestScene?.officer===o&&arrestScene.age<2.1){arrestScene=null;player.pose=null;arrest=0;arrestLock=1.8}
 raiseWanted(1);return true
}
function makeOfficer(c,spot){
 const from=personAt(c,spot.side,.25,.52),sill=personAt(c,spot.side,.25,1.55);
 c.officer={...from,toX:spot.x,toZ:spot.z,from,sill,exitAge:0,a:c.a,col:'#344b69',skin:'#d6ae88',walk:0,shoot:.5,hp:100,police:true,car:c,pose:'seatExit',poseBlend:1,active:false};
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
 if(o.exitAge<1){
  o.exitAge=Math.min(1,o.exitAge+dt/1.05);const t=o.exitAge;
  c.door=t<.30?1.12*smooth01(t/.30):t>.76?1.12*(1-smooth01((t-.76)/.24)):1.12;
  if(t<.68)lerpPerson(o,o.from,o.sill,smooth01((t-.18)/.5));else lerpPerson(o,o.sill,{x:o.toX,z:o.toZ},smooth01((t-.68)/.27));
  o.pose='seatExit';o.poseBlend=1-smooth01((t-.38)/.5);o.walk+=dt*8;c.s=0;
  if(t>=1){c.hasDriver=false;o.pose=null;o.poseBlend=0;c.door=0}return
 }
 if(o.down>0){
  o.downAge=(o.downAge||0)+dt;o.down=Math.max(0,o.down-dt);o.pose='down';o.active=false;
  if(o.down===0){o.hp=Math.max(30,o.hp);o.recoverPose=.55;o.pose='recover';o.downAge=0}return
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
   if(t>=1){c.officer=null;c.hasDriver=true;c.door=0;sfx('door',.5,c)}return
  }
  if(Math.hypot(o.x-target.x,o.z-target.z)<.75){o.seatAge=0;o.returnFrom={x:o.x,z:o.z};sfx('dooropen',.45,c)}
  else walkOfficer(o,target,dt,3.8);
  return
 }
 o.shoot=Math.max(0,(o.shoot||0)-dt);o.reload=Math.max(0,(o.reload||0)-dt);o.shotFlash=Math.max(0,(o.shotFlash||0)-dt);
 const able=wanted>=2&&!o.reload&&dist<(wanted>=4?16:6)&&canSeePlayer(o);
 const ideal=wanted>=4?7.0:2.5;
 if(dist>ideal||!able&&dist>2.5){o.pose=null;walkOfficer(o,player,dt,3.65)}
 else{o.active=false;o.a+=turn(o.a,Math.atan2(player.x-o.x,player.z-o.z))*Math.min(1,dt*12);o.pose=wanted>=2?'aim':null}
 if(o.reload>0){o.pose='reload';o.active=false}
 else if(able){
  o.pose='aim';o.a+=turn(o.a,Math.atan2(player.x-o.x,player.z-o.z))*Math.min(1,dt*12);
  if(o.shoot<=0){
   o.shoot=1.0+rnd()*1.25;o.shotFlash=.19;o.mag=(o.mag??5)-1;sfx(wanted>=4?'pistol':'alert',.5,o);
   if(rnd()<.42){if(wanted<4){stamina=Math.max(0,stamina-35);sprintLock=true;message('Оглушён · восстанови силы',1.8)}hurtPlayer(wanted>=4?12:5)}
   if(o.mag<=0){o.reload=1.18;o.mag=5;sfx('reload',.5,o)}
  }
 }
 c.s=0
}
function beginArrest(c,o){
 if(arrestScene||transition||arrestLock>0||!o||o.down||o.returning)return false;
 let spot=driving?exitSpot(driving,1):null;if(driving&&!spot)return false;
 arrestScene={car:c,officer:o,age:0,duration:2.65,from:{x:player.x,z:player.z,a:player.a},playerCar:driving,spot,level:wanted};
 if(driving){driving.s=0;driving.kx=driving.kz=driving.yaw=0;driving.doorSide=spot.side}
 equipped=false;aiming=false;clearKeys();player.pose='handsUp';o.pose='approach';message('Полиция: стой! Не двигайся.',2.6);sfx('alert',.4,o);return true
}
function advanceArrest(dt){
 const a=arrestScene;if(!a)return false;const o=a.officer;
 if(a.age<.55&&(keys.run||keys.go||keys.back||keys.left||keys.right||Math.hypot(joy.x,joy.y)>.2)){
  arrestScene=null;arrestLock=1.8;arrest=0;player.pose=null;if(a.playerCar)a.playerCar.door=0;o.pose=null;raiseWanted(1);message('Сопротивление задержанию',2);return true
 }
 a.age+=dt;
 if(a.playerCar&&a.age<.82){
  const car=a.playerCar,t=smooth01((a.age-.14)/.57);car.door=1.08*smooth01(a.age/.24);car.s=0;
  lerpPerson(player,a.from,a.spot,t);player.pose='seatExit';player.poseBlend=1-t;player.a=car.a;
 }else{
  if(driving){driving.door=0;driving=null;walkYaw=player.a;cameraState=null;root.querySelector('.enter').textContent='Сесть в машину'}
  player.pose=a.age<1.3?'handsUp':'cuffed';player.poseBlend=0;
  const behind={x:player.x-Math.sin(player.a)*.95,z:player.z-Math.cos(player.a)*.95};
  if(a.age<1.55){walkOfficer(o,behind,dt,3.8);o.pose='approach'}else{o.active=false;o.pose='cuff';o.a=Math.atan2(player.x-o.x,player.z-o.z)}
 }
 if(a.age>=a.duration){
  if(a.playerCar)a.playerCar.door=0;setMoney(money-80*a.level);wanted=0;heat=0;arrest=0;driving=null;arrestScene=null;o.pose=null;
  Object.assign(player,{x:precinct.x,z:precinct.z,a:0,pose:null,poseBlend:0});walkYaw=0;cameraState=null;equipped=false;aiming=false;aimPitch=0;clearKeys();root.querySelector('.enter').textContent='Сесть в машину';message('Задержан · доставлен в отделение',4);sfx('fail')
 }return true
}
function updatePolice(dt){
 arrestLock=Math.max(0,arrestLock-dt);
 if(arrestScene){advanceArrest(dt);return}
 const cops=cars.filter(c=>c.cop&&c.hp>0);
 const oldActive=cops.filter(c=>c.pursuit);
 let active=wanted?oldActive.slice(0,wanted):[];
 if(wanted&&active.length<wanted){let rest=cops.filter(c=>!active.includes(c)).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));active.push(...rest.slice(0,wanted-active.length))}
 let nearest=Infinity,visible=wanted&&active.some(c=>canSeePlayer(c.officer&&!c.officer.down?c.officer:c));if(wanted){if(visible){lastSeen={x:player.x,z:player.z};lostSight=0;searching=false}else{lostSight+=dt;if(lostSight>2.5)searching=true}}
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
 const chase=searching&&lastSeen?lastSeen:player,dist=Math.hypot(chase.x-c.x,chase.z-c.z);const q=copWaypoint(c,chase);copDrive(c,q,dismount?(dist<12?0:Math.min(4.0,(dist-11)*.65)):dist<7?0:Math.min(searching?13:22+wanted*3,Math.max(4,dist*.6)),dt)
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
 if(nearest>48||searching){escape+=dt;if(escape>10&&heat===0){wanted--;escape=0;heat=8;if(!wanted){message('Ты ушёл от полиции!',3);sfx('reward')}else message('Розыск снижен')}}
 else escape=0;
 const stopped=driving?Math.abs(driving.s)<2.4:!keys.run&&Math.hypot(joy.x,joy.y)<.12&&!keys.go&&!keys.back&&!keys.left&&!keys.right;
 if(captor&&captorD<(driving?5.4:3.35)&&stopped&&visible&&arrestLock<=0&&!transition){arrest+=dt;if(arrest>.45)beginArrest(captor.c,captor.o)}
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
 const running=!!c&&c.hp>0&&(c.fuel??100)>.01&&!panel;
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
 const police=cars.filter(o=>wanted&&o.cop&&o.pursuit&&o.hp>0&&!o.officer).map(o=>({o,sp:audioSpatial(o,125)})).sort((a,b)=>a.sp.dist-b.sp.dist).slice(0,sirens.length);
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

function indexStatic(){
 if(staticIndex)return;staticIndex={global:[],cells:new Map()};if(!stat.shapes)return;
 for(let o of stat.shapes){
  o.extent=Math.max(o.w,o.h,o.d);o.radius=Math.hypot(o.w,o.h,o.d)*.5;o.base=rgb(o.col);
  if(!o.world){const cs=Math.cos(o.a),sn=Math.sin(o.a);o.world=corner.map(q=>[o.x+q[0]*o.w*.5*cs+q[2]*o.d*.5*sn,o.y+q[1]*o.h*.5,o.z-q[0]*o.w*.5*sn+q[2]*o.d*.5*cs])}
  if(o.extent>9){staticIndex.global.push(o);continue}
  const k=Math.floor(o.x/36)+','+Math.floor(o.z/36);if(!staticIndex.cells.has(k))staticIndex.cells.set(k,[]);staticIndex.cells.get(k).push(o);
 }
}
function makePatterns(c){
 if(patterns!==null)return;patterns={};
 if(!document.createElement||!c.createPattern)return;
 try{
 for(const [mat,ch] of [[8,0],[14,1],[9,2],[15,3]]){
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const brush=tile.getContext('2d'),img=brush.createImageData(128,128);
  for(let i=0;i<atlasPixels.length;i+=4){
   const value=atlasPixels[i+ch],light=value>128?248:15;
   img.data[i]=img.data[i+1]=img.data[i+2]=light;img.data[i+3]=Math.min(190,Math.abs(value-128)*2)
  }
  brush.putImageData(img,0,0);patterns[mat]=c.createPattern(tile,'repeat')
 }
 for(let material of [1,2,3,11]){
  let tile=document.createElement('canvas');tile.width=96;tile.height=96;let ctx=tile.getContext('2d');if(!ctx)continue;
  let seed=material*1789;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<2200;i++){let x=rand()*96,y=rand()*96,k=rand();ctx.fillStyle=k>.53?'rgba(246,239,222,.32)':'rgba(24,28,30,.32)';let n=material===1?.7:material===2?.8:1;ctx.fillRect(x,y,n+rand(),n+rand())}
  if(material===9)for(let i=0;i<850;i++){let x=rand()*96,y=rand()*96;ctx.fillStyle=i%3===0?'rgba(26,52,21,.55)':i%3===1?'rgba(148,185,90,.52)':'rgba(55,100,38,.44)';ctx.beginPath();ctx.ellipse(x,y,1.1+rand()*1.9,.65+rand()*1.05,rand()*3.14,0,Math.PI*2);ctx.fill()}
  if(material===3)for(let i=0;i<70;i++){let x=rand()*96,y=rand()*96;ctx.fillStyle=i%2?'rgba(33,49,26,.42)':'rgba(176,187,115,.35)';ctx.fillRect(x,y,1.1,2.4)}
  if(material===11){for(let row=0;row<12;row++){ctx.fillStyle='rgba(228,217,193,.48)';ctx.fillRect(0,row*8,96,1);for(let col=-1;col<4;col++){const x=col*24+(row%2)*12;ctx.fillStyle='rgba(224,207,181,.46)';ctx.fillRect(x,row*8,1,8);ctx.fillStyle='rgba(48,28,20,'+(.12+rand()*.32)+')';ctx.fillRect(x+1,row*8+1,23,7)}}}
  patterns[material]=c.createPattern(tile,'repeat');
 }
 }catch{}
}
function renderSoftware(eye,target,dyn){
 const c=fallback,W=canvas.width,H=canvas.height,V=view(eye,target),f=perspective(W/H)[5]*H*.5;
 let gradient=c.createLinearGradient(0,0,0,H);
 const blend=(a,b)=>'rgb('+a.map((v,k)=>Math.round(v+(b[k]-v)*daylight)).join(',')+')';
 gradient.addColorStop(0,blend([12,25,48],[84,142,187]));gradient.addColorStop(.55,blend([43,63,92],[186,209,221]));gradient.addColorStop(1,blend([38,48,57],[170,181,165]));
 c.fillStyle=gradient;c.fillRect(0,0,W,H);
 // Procedural sky horizon, no bitmap downloads.
 const sunX=W*(.20+.60*((clock+4)%24)/24),sunY=H*(.15+.12*Math.cos(clock*Math.PI/12));
 if(daylight>.24){const sky=c.createRadialGradient(sunX,sunY,0,sunX,sunY,W*.26);sky.addColorStop(0,'rgba(250,220,170,.34)');sky.addColorStop(1,'rgba(255,235,195,0)');c.fillStyle=sky;c.fillRect(0,0,W,H*.52)}
 else{c.fillStyle='rgba(226,234,244,.50)';for(let i=0;i<40;i++){let x=(i*127.31)%W,y=(i*57.17)%(H*.27);c.fillRect(x,y,i%6===0?1.4:.75,i%6===0?1.4:.75)}}
 if(daylight>.35){for(let i=0;i<9;i++){let x=((i*181+elapsed*.45)%(W+200))-100,y=H*(.045+(i%4)*.038);for(let j=0;j<4;j++){let xx=x+j*W*.018,yy=y-Math.sin(j*.9)*H*.018,rad=W*(.06+j*.008);let cloud=c.createRadialGradient(xx,yy,0,xx,yy,rad);cloud.addColorStop(0,'rgba(246,248,245,.25)');cloud.addColorStop(1,'rgba(228,236,230,0)');c.fillStyle=cloud;c.fillRect(xx-rad,yy-rad,rad*2,rad*2)}}}
 indexStatic();makePatterns(c);
 const coords=(x,y,z)=>[V[0]*x+V[4]*y+V[8]*z+V[12],V[1]*x+V[5]*y+V[9]*z+V[13],-(V[2]*x+V[6]*y+V[10]*z+V[14])];
 const project=q=>[W/2+q[0]*f/q[2],H/2-q[1]*f/q[2]];
 const output=[],tileDepthCache=new Map();
 function clip(poly){
  const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ina=a[2]>.25,inb=b[2]>.25;
   if(ina)result.push(a);if(ina!==inb){let t=(.25-a[2])/(b[2]-a[2]);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.25])}
  }return result
 }
 function shape(o,isStatic){
  const dx=o.x-eye[0],dy=o.y-eye[1],dz=o.z-eye[2],distance=Math.hypot(dx,dy,dz);
  // Large roads/ground always remain; skip subpixel detail at distance.
  const extent=o.extent||Math.max(o.w,o.h,o.d),eco=qualityMode==='eco'||adaptiveScale<.86;
  if(distance>165+extent*.55||distance>(eco?62:112)&&extent<2||distance>(eco?35:54)&&extent<.55)return;if(!isStatic&&distance>13&&!o.ground){const top=o.y+Math.min(1.0,o.h*.35);let hidden=false;for(let t=.28;t<.93;t+=.13){const x=eye[0]+dx*t,z=eye[2]+dz*t,y=eye[1]+(top-eye[1])*t;if(groundHeight(x,z)>y+.16){hidden=true;break}}if(hidden)return}
  const center=coords(o.x,o.y,o.z),radius=o.radius||Math.hypot(o.w,o.h,o.d)*.5;
  if(center[2]+radius<.25||Math.abs(center[0])>Math.max(0,center[2])*(W*.55/f)+radius*1.5)return;
  const cs=Math.cos(o.a),sn=Math.sin(o.a),verts=o.world?o.world.map(v=>coords(...v)):corner.map(q=>coords(o.x+q[0]*o.w*.5*cs+q[2]*o.d*.5*sn,o.y+q[1]*o.h*.5,o.z-q[0]*o.w*.5*sn+q[2]*o.d*.5*cs));
  const localEye=[-dx*cs+dz*sn,-dy,-dx*sn-dz*cs],visible=[localEye[2]<-o.d/2,localEye[2]>o.d/2,localEye[0]<-o.w/2,localEye[0]>o.w/2,localEye[1]>o.h/2,localEye[1]<-o.h/2];
  const base=o.base||rgb(o.col);
  const count=o.data?o.data.length:6;
  for(let i=0;i<count;i++)if(o.data?dot(o.data[i].normal,eye.map((v,k)=>v-o.data[i].mid[k]))>0:visible[i]){
   const face=o.data?o.data[i].face:faces[i].slice(0,4),q=clip(face.map(n=>verts[n]));if(q.length<3)continue;
   const pts=q.map(project),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
   if(Math.max(...xs)<0||Math.min(...xs)>W||Math.max(...ys)<0||Math.min(...ys)>H)continue;
   const depth=q.reduce((a,v)=>a+v[2],0)/q.length,fog=clamp((depth-84)/155,0,.55),shade=o.data?o.data[i].shade:faces[i][4];
   const ambient=[.38+.66*daylight,.46+.54*daylight,.58+.38*daylight],horizon=[.08+.61*daylight,.14+.61*daylight,.22+.54*daylight];
   if(o.col==='#d7b77d'){for(let k=0;k<3;k++)ambient[k]=Math.max(ambient[k],.85)}
   let wet=o.material===1?wetness*.21:0;
   const gray=base[0]*.213+base[1]*.715+base[2]*.072,mutedTone=o.material===9||o.material===3?.34:.13;
   const color='rgb('+base.map((v,k)=>Math.round(255*clamp(((v+(gray-v)*mutedTone)*shade*ambient[k]*(1-wet)+[.18,.26,.34][k]*wet)*(1-fog)+horizon[k]*fog,0,1))).join(',')+')';
   const ground=o.ground||o.y<0||o.h<.2&&o.y<.3;let tileDepth=depth;if(ground){const tx=o.tileX??Math.floor(o.x/terrainStep),tz=o.tileZ??Math.floor(o.z/terrainStep),key=tx+','+tz;if(!tileDepthCache.has(key)){const x=(tx+.5)*terrainStep,z=(tz+.5)*terrainStep;tileDepthCache.set(key,coords(x,groundHeight(x,z),z)[2])}tileDepth=tileDepthCache.get(key)}
   output.push({pts,color,depth,ground,tileDepth,layer:o.layer??o.y,shadow:o.material===7,foliage:o.material===9,gloss:(o.material===8||o.material===4)&&depth<40&&Math.max(...ys)-Math.min(...ys)>8?o.material:0,texture:(qualityMode==='eco'?depth<24&&(o.material===1||o.material===11||o.material===8||o.material===9||o.material===14||o.material===15):(depth<65||o.material===1&&o.y<.3))&&Math.min(W,Math.max(...xs))-Math.max(0,Math.min(...xs))>(o.material>=8?3:35)&&Math.min(H,Math.max(...ys))-Math.max(0,Math.min(...ys))>(o.material>=8?3:28)?patterns?.[o.material]:null})
  }
 }
 for(const o of staticIndex.global)shape(o,true);const gx=Math.floor(eye[0]/36),gz=Math.floor(eye[2]/36);for(let x=gx-3;x<=gx+3;x++)for(let z=gz-3;z<=gz+3;z++)for(const o of staticIndex.cells.get(x+','+z)||[])shape(o,true);
 for(const o of dyn.shapes||[])shape(o,false);
 // Terrain and markings are painted first to avoid road overlays hiding props.
 output.sort((a,b)=>a.ground!==b.ground?(a.ground?-1:1):a.ground?((a.layer===-2)!==(b.layer===-2)?(a.layer===-2?-1:1):b.tileDepth-a.tileDepth||a.layer-b.layer||b.depth-a.depth):b.depth-a.depth);
 for(let o of output){c.globalAlpha=o.shadow?.22*daylight:1;c.fillStyle=o.color;c.beginPath();for(let i=0;i<o.pts.length;i++)i?c.lineTo(...o.pts[i]):c.moveTo(...o.pts[i]);c.closePath();c.fill();if(o.gloss){let ys=o.pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo>1){let g=c.createLinearGradient(0,lo,0,hi);g.addColorStop(0,o.gloss===4?'rgba(181,218,237,.18)':'rgba(236,245,248,.13)');g.addColorStop(.42,'rgba(230,237,240,.02)');g.addColorStop(1,'rgba(13,25,34,.10)');c.fillStyle=g;c.fill()}}if(o.texture){c.globalAlpha=o.foliage?.47:.20;c.fillStyle=o.texture;c.fill();c.globalAlpha=1}c.globalAlpha=1}
}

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
 if(daylight<.65){
 const strength=(1-daylight);
 if(driving&&fallback){
 for(let side of [-1,1]){let cs=Math.cos(driving.a),sn=Math.sin(driving.a),sx=driving.x+side*.85*cs+sn*2.7,sz=driving.z-side*.85*sn+cs*2.7;
  const near=P(sx+sn*4.2,.10,sz+cs*4.2),far1=P(sx+sn*23+cs*4.8,.11,sz+cs*23-sn*4.8),far2=P(sx+sn*23-cs*4.8,.11,sz+cs*23+sn*4.8);
  if(near&&far1&&far2){let g=c.createLinearGradient(near[0],near[1],(far1[0]+far2[0])/2,(far1[1]+far2[1])/2);g.addColorStop(0,'rgba(255,232,174,'+(strength*.21)+')');g.addColorStop(1,'rgba(255,232,174,0)');c.fillStyle=g;c.beginPath();c.moveTo(near[0],near[1]);c.lineTo(far1[0],far1[1]);c.lineTo(far2[0],far2[1]);c.closePath();c.fill()}
 }}
 for(let o of props)if(o.alive&&o.type==='lamp'&&Math.hypot(o.x-player.x,o.z-player.z)<95){const q=P(o.x+.83,4.87,o.z);if(q&&q[0]>-30&&q[0]<W+30&&q[1]>-30&&q[1]<H+30){glow(q[0],q[1],clamp(360/q[2],4,27),'rgba(255,221,152,'+(strength*.73)+')');let ground=P(o.x+.83,.20,o.z);if(ground&&ground[0]>-40&&ground[0]<W+40&&ground[1]>0&&ground[1]<H)glow(ground[0],ground[1],clamp(550/ground[2],5,32),'rgba(255,211,129,'+(strength*.12)+')')}}
 for(let a of cars)if(a!==driving&&Math.hypot(a.x-player.x,a.z-player.z)<65){let q=P(a.x+Math.sin(a.a)*2.5,1.03,a.z+Math.cos(a.a)*2.5);if(q&&q[0]>0&&q[0]<W&&q[1]>0&&q[1]<H)glow(q[0],q[1],clamp(180/q[2],3,17),'rgba(255,231,173,'+(strength*.45)+')')}
 }
 for(let o of worldSigns){const dx=eye[0]-o.x,dz=eye[2]-o.z,dist=Math.hypot(dx,dz);if(dist>62||dx*o.nx+dz*o.nz<2)continue;
 let hidden=false;for(let t=3;t<dist-2.8;t+=4){if(blocked(eye[0]-dx*t/dist,eye[2]-dz*t/dist,.15)){hidden=true;break}}if(hidden)continue;
 let q=P(o.x,o.y,o.z);if(!q||q[0]<0||q[0]>W||q[1]<0||q[1]>H)continue;let fs=clamp(f*(o.font||.36)/q[2],5,21);c.font='800 '+fs+'px system-ui';c.textAlign='center';c.textBaseline='middle';if(o.neon&&daylight<.65){glow(q[0],q[1],clamp(280/q[2],5,22),'rgba(255,195,94,.35)');c.fillStyle='#ffe4a3';c.shadowColor='#efb967';c.shadowBlur=4;c.fillText?.(o.label,q[0],q[1]);c.shadowBlur=0}else{c.fillStyle='#192832';c.fillText?.(o.label,q[0],q[1])}
 }
 if(wanted){for(let a of cars)if(a.cop&&a.pursuit){const q=P(a.x,2.4,a.z);if(q&&q[0]>-15&&q[0]<W+15&&q[1]>0&&q[1]<H)glow(q[0],q[1],clamp(650/q[2],6,55),Math.sin(elapsed*18)>0?'rgba(255,66,59,.8)':'rgba(55,145,255,.82)')}}
 if(arrestScene&&arrestScene.age>2.25){c.fillStyle='rgba(8,12,17,'+clamp((arrestScene.age-2.25)/.4,0,.98)+')';c.fillRect(0,0,W,H)}
 if(rain){c.strokeStyle='rgba(200,225,249,.32)';c.lineWidth=1.1;c.beginPath();for(let i=0;i<100;i++){const x=((i*137.73+elapsed*75)%W+W)%W,y=(i*91.61+elapsed*(230+i%5*37))%H;c.moveTo(x,y);c.lineTo(x-9,y+20+(i%7)*2)}c.stroke();let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(130,166,200,.14)');g.addColorStop(1,'rgba(30,55,80,.11)');c.fillStyle=g;c.fillRect(0,0,W,H)}
}
function cameraWall(x,z,margin=.33){
 return buildings.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin)
}
function computeView(p){
 const onFoot=!driving&&!transition;
 if(onFoot&&walkYaw===null)walkYaw=p.a;
 const aimingNow=onFoot&&equipped&&aiming;const yaw=onFoot?walkYaw:p.a+cameraOrbit;
 if(!cameraState||cameraState.foot!==onFoot)cameraState={a:yaw,dist:onFoot?4.7:9.1,foot:onFoot};
 cameraState.a+=turn(cameraState.a,yaw)*(aimingNow?1:onFoot?.32:.23);
 const ca=cameraState.a,cs=Math.cos(ca),sn=Math.sin(ca),mode=transition?0:cameraMode;
 let goal=onFoot?(aimingNow?3.7:4.7):driving?([9.1,7.1,17.4,6.6][mode]+Math.min(2,Math.abs(driving.s)*.067)):7.8;
 let height=onFoot?(aimingNow?2.45:2.55):driving?[3.65,2.78,11.3,3.0][mode]:4.6;
 // Check the whole eye-to-player ray, not only its endpoint. Close to a wall the camera retracts and rises.
 for(let d=.65;d<goal;d+=.42){
  if(cameraWall(p.x-sn*d,p.z-cs*d,onFoot?.25:.52)){goal=Math.max(.18,d-.55);break}
 }
 if(goal<3.0&&onFoot)height+=1.9*(1-goal/3);
 cameraState.dist=goal<cameraState.dist?goal:cameraState.dist+(goal-cameraState.dist)*.18;
 const dist=cameraState.dist,sway=onFoot?0:shake*.10*Math.sin(elapsed*88);
 let eye=[p.x-sn*dist+cs*sway,height+sway,p.z-cs*dist];if(onFoot&&cameraWall(eye[0],eye[2],.18)){cameraState.dist=.18;eye=[p.x-sn*.18,5.6,p.z-cs*.18]}
 // The walking camera is centered on the *current* world coordinates of the player and independent of their facing.
 // Holding the joystick to the left/back no longer moves the gaze away from the character.
 let target=onFoot?[p.x+sn*.35,1.10,p.z+cs*.35]:[p.x+Math.sin(p.a)*Math.max(.6,5.5-Math.abs(cameraOrbit)*2.5),1.28,p.z+Math.cos(p.a)*Math.max(.6,5.5-Math.abs(cameraOrbit)*2.5)];
 if(driving&&mode===3&&!transition){let dir=p.a+cameraOrbit*.65;eye=[p.x+Math.sin(p.a)*1.24,2.16*profile(driving).h,p.z+Math.cos(p.a)*1.24];target=[eye[0]+Math.sin(dir)*14,1.68,eye[2]+Math.cos(dir)*14]}
 if(aimingNow){eye[0]-=cs*.58;eye[2]+=sn*.58;target=[p.x+sn*18,1.20+Math.tan(aimPitch)*18,p.z+cs*18]}
 eye[1]+=groundHeight(eye[0],eye[2]);target[1]+=groundHeight(p.x,p.z);
 lastView={eye,target,foot:onFoot,yaw:ca,player:[p.x,p.z]};
 return {eye,target};
}
// Ground-conforming decals have a separate transparent pass before dynamic geometry.
function groundDecal(out,x,z,rx,rz,a,alpha,material){
 const N=qualityMode==='eco'?10:16,cs=Math.cos(a),sn=Math.sin(a);
 if(!isLand(x,z)||alpha<=.001)return;
 function v(t,r,opacity){let u=Math.cos(t)*rx*r,w=Math.sin(t)*rz*r,X=x+u*cs+w*sn,Z=z-u*sn+w*cs;return[X,groundHeight(X,Z)+.152,Z,opacity,0,0,material,0,1,0,0,0]}
 const center=v(0,0,alpha);
 for(let i=0;i<N;i++){const t=i*2*Math.PI/N,k=(i+1)*2*Math.PI/N,A=v(t,.53,alpha*.67),B=v(k,.53,alpha*.67),C=v(t,1,0),D=v(k,1,0);
   if(!isLand(C[0],C[2])||!isLand(D[0],D[2]))continue;
   out.push(...center,...A,...B,...A,...C,...D,...A,...D,...B);
 }
}
function drawGroundDecals(){
 if(fallback)return;
 const d=[],p=player;
 for(const c of cars){if(Math.hypot(c.x-p.x,c.z-p.z)>56)continue;const e=carExt(c);
  groundDecal(d,c.x,c.z,e.w*1.50,e.l*1.22,c.a,.40,10);
  groundDecal(d,c.x,c.z,e.w*.98,e.l*.91,c.a,.27,10);
 }
 for(const o of peds){if(Math.hypot(o.x-p.x,o.z-p.z)<31)groundDecal(d,o.x,o.z,o.down?.72:.46,o.down?1.05:.42,o.a,.30,10)}
 if(!driving||transition)groundDecal(d,p.x,p.z,.47,.42,p.a,.38,10);
 if(daylight<.72){
  const k=clamp((.72-daylight)/.60,0,1);
  const lamps=props.filter(o=>o.alive&&o.type==='lamp'&&Math.hypot(o.x-p.x,o.z-p.z)<38).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,7);
  for(const o of lamps)groundDecal(d,o.x+.83,o.z,4.0,4.0,0,k*.19,13);
  if(driving&&driving.hp>0){
    const c=driving,m=profile(c),sn=Math.sin(c.a),cs=Math.cos(c.a);
    for(const side of [-1,1]){const x=c.x+cs*side*.78*m.w+sn*2.56*m.l,z=c.z-sn*side*.78*m.w+cs*2.56*m.l;
      let reach=14;for(let t=2;t<14;t+=2)if(blocked(x+sn*t,z+cs*t,.15)){reach=t;break}
      if(reach>3)groundDecal(d,x+sn*reach*.52,z+cs*reach*.52,1.9,reach*.52,c.a,k*.34,13)
    }
  }
 }
 if(!d.length)return;
 gl.bindBuffer(gl.ARRAY_BUFFER,decalBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,48,0);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,48,12);gl.vertexAttribPointer(aMat,1,gl.FLOAT,false,48,24);gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,48,28);gl.enableVertexAttribArray(aSurface);gl.vertexAttribPointer(aSurface,2,gl.FLOAT,false,48,40);
 gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,d.length/12);gl.depthMask(true);
}
function render(){
bootStage('Камера');let p=player,{eye,target}=computeView(p);const phase=(clock-6)*Math.PI/12,sunDir=norm([-Math.cos(phase)*.72,Math.max(.09,Math.sin(phase)),.46]),dusk=clamp(1-Math.abs(Math.sin(phase))*2.2,0,1)*clamp(daylight*2.8,0,1);

let ratio=Math.min(devicePixelRatio||1,fallback?1:1.5,Math.sqrt(1000000/Math.max(1,canvas.clientWidth*canvas.clientHeight)))*(qualityMode==='eco'?.72:adaptiveScale);
let w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
bootStage(fallback?'Canvas2D / подготовка':'WebGL / небо');
if(!fallback){gl.viewport(0,0,canvas.width,canvas.height);
gl.clearColor(.07+.61*daylight,.12+.62*daylight,.19+.58*daylight,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
if(skyPr){gl.disable(gl.DEPTH_TEST);gl.useProgram(skyPr);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);gl.enableVertexAttribArray(skyPos);gl.vertexAttribPointer(skyPos,2,gl.FLOAT,false,8,0);gl.uniform1f(skyDay,daylight);gl.uniform1f(skyTime,elapsed);const aspect=canvas.width/canvas.height,f=perspective(aspect)[5],forward=norm(target.map((v,k)=>v-eye[k])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);gl.uniform1f(skyWet,wetness);gl.uniform1f(skyDusk,dusk);gl.uniform3fv(skyForward,new Float32Array(forward));gl.uniform3fv(skyRight,new Float32Array(right));gl.uniform3fv(skyUp,new Float32Array(up));gl.uniform2f(skyLens,aspect/f,1/f);gl.uniform3fv(skySun,new Float32Array(sunDir));gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(skyPos);gl.enable(gl.DEPTH_TEST);gl.useProgram(pr)}
gl.uniform1f(uDay,daylight);gl.uniform1f(uRain,wetness);gl.uniform1f(uDusk,dusk);gl.uniform3fv(uSunDir,new Float32Array(sunDir));
gl.uniformMatrix4fv(uVP,false,new Float32Array(multiply(perspective(canvas.width/canvas.height),view(eye,target))));
gl.uniform3fv(uEye,new Float32Array(eye));
gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,48,0);gl.enableVertexAttribArray(aCol);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,48,12);gl.enableVertexAttribArray(aMat);gl.vertexAttribPointer(aMat,1,gl.FLOAT,false,48,24);gl.enableVertexAttribArray(aNorm);gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,48,28);gl.enableVertexAttribArray(aSurface);gl.vertexAttribPointer(aSurface,2,gl.FLOAT,false,48,40);
bootStage('WebGL / город');const chunks=visibleStaticChunks(eye,target,canvas.width/canvas.height);renderStats.visibleChunks=chunks.length;renderStats.visibleTriangles=0;
for(const c of chunks){gl.drawArrays(gl.TRIANGLES,c.first,c.count);renderStats.visibleTriangles+=c.count/3}drawGroundDecals()}
bootStage('Геометрия объектов');let dyn=[];
for(let o of signals)if(Math.hypot(o.x-p.x,o.z-p.z)<95){
 const color=signalColor(o.ix,o.iz,o.axis),colors=['#723a39','#77623a','#31553b'];
 const active=['red','yellow','green'].indexOf(color);colors[active]=['#f16758','#f7cb55','#5be192'][active];
 for(let i=0;i<3;i++){let xx=o.x+(o.axis==='x'?o.side*.205:0),zz=o.z+(o.axis==='z'?o.side*.205:0);box(dyn,xx,3.60-i*.34,zz,.25,.24,.055,colors[i],o.a)}
}
for(let i=0;i<14;i++){const angle=i*Math.PI*2/14,cy=(elapsed*.8+i*.031)%1;let r=1.3*(.24+cy*.9),y=1.8+Math.sin(cy*Math.PI)*1.5-cy*.25;box(dyn,Math.cos(angle)*r,y,Math.sin(angle)*r,.045,.19,.045,'#9bdde7',angle)}
for(let t of skidMarks)if(Math.hypot(t.x-p.x,t.z-p.z)<75)box(dyn,t.x,.188,t.z,.105,.018,t.len,'#333b42',t.a);
for(let o of props)if(o.alive&&Math.hypot(o.x-p.x,o.z-p.z)<110){
if(o.type==='lamp'){
box(dyn,o.x,2.5,o.z,.23,5,.23,'#68716f');
box(dyn,o.x+.4,5,o.z,1.15,.22,.28,'#767e7a');
box(dyn,o.x+.83,4.87,o.z,.43,.13,.55,'#e1ddc2')
}else{
box(dyn,o.x,.6,o.z,3.8,.12,.17,'#777e75');
box(dyn,o.x,1.25,o.z,3.8,.12,.17,'#777e75');
for(let i=-1;i<=1;i++)box(dyn,o.x+i*1.5,.65,o.z,.11,1.3,.14,'#555f57');
}
}
for(let d of debris){if(d.type==='door'){let q={x:d.x,z:d.z,a:d.a};beveled(dyn,q,0,d.y,0,.12,.77,1.52,d.col,.85,.86);box(dyn,d.x,d.y+.45,d.z,.095,.35,1.42,'#354d60',d.a)}else box(dyn,d.x,d.y,d.z,.18,.18,.6,d.col,d.a)}
cars.forEach(c=>{drawCar(dyn,c);const o=c.officer;if(o&&Math.hypot(o.x-p.x,o.z-p.z)<95&&(o.exitAge>.24)&&(o.seatAge===undefined||o.seatAge<.79)){drawPerson(dyn,o,o.active||o.pose==='seatExit');if(!o.down&&(o.pose==='aim'||o.pose==='reload')){local(dyn,o,.09,o.pose==='reload'?1.03:1.22,o.pose==='reload'?.39:.66,.10,.12,.27,'#30353a');if(o.shotFlash>0)local(dyn,o,.09,1.22,.84,.14,.14,.14,'#f8deb4')}}});
for(let o of peds)if(Math.hypot(o.x-p.x,o.z-p.z)<95&&(!o.eviction||transition?.age/transition?.duration>.43))drawPerson(dyn,o,o.active||o.eviction);
if(equipped&&!driving&&!transition){const w=weaponSpec(),long=w.id!=='pistol',loading=reloadIndex>=0,Y=loading?1.05:1.22,L=long?(w.id==='shotgun'?.75:.60):.29,Z=loading?.43:.62;
 local(dyn,p,.10,Y,Z+L*.1,.105,.115,L,'#30353a');
 local(dyn,p,.10,Y-.07,Z-L*.15,.105,.16,.13,'#54555a');
 if(long){local(dyn,p,.10,Y-.025,Z-L*.54,.12,.17,.22,'#615f58');if(w.id==='automatic')local(dyn,p,.10,Y-.16,Z,.08,.23,.14,'#32383a')}
 if(elapsed-lastShotAt<.07)local(dyn,p,.10,Y,Z+L*.69,.16,.16,.18,'#ffdb8d')
}
if(arrestScene){if(!driving||arrestScene.age>.18)drawPerson(dyn,p,false)}else if(transition){const f=transition.age/transition.duration;if(transition.type==='exit'?f>.17:f<(transition.evict?.94:.87))drawPerson(dyn,p,true)}else if(!driving)drawPerson(dyn,p,(p.walkSpeedActual||0)>.14);
for(let n of contacts)if(Math.hypot(n.x-p.x,n.z-p.z)<90){
 drawPerson(dyn,{...n,skin:'#d6ae88',walk:0},false);
 mesh(dyn,n.x,2.25+Math.sin(elapsed*2)*.10,n.z,.46,.60,.46,'#71cbe9',elapsed*.4,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]);
}
for(let i=0;i<12;i++){let a=i*Math.PI/6;box(dyn,clinic.x+Math.sin(a)*3,.25,clinic.z+Math.cos(a)*3,1.15,.06,.20,'#eb827b',a+Math.PI/2)}
if(rival&&rival.racer)mesh(dyn,rival.x,2.55,rival.z,.60,.76,.60,'#fb825a',elapsed,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]);
const customRoute=job==='free'&&waypoint, dest=customRoute||jobTarget();
if(job==='parking'){for(let side of [-1,1]){box(dyn,dest.x+side*1.8,.205,dest.z,.12,.038,6.6,'#efca69');box(dyn,dest.x,.207,dest.z+side*3.3,3.7,.038,.12,'#efca69')}}
if(job==='taxi'&&jobStage===0){const wait={x:dest.x+3.1,z:dest.z,a:Math.PI*.25,col:'#e0bd79',skin:'#d6ae88'};drawPerson(dyn,wait,false)}
if(job!=='free'){const walkingTarget=job==='night'&&(jobStage===1||jobStage===3),radius=walkingTarget?1.55:3.2,markerColor=walkingTarget?'#ffe297':'#f9cb5b';
for(let i=0;i<20;i++){let ang=i*Math.PI/10,xx=dest.x+Math.sin(ang)*radius,zz=dest.z+Math.cos(ang)*radius;box(dyn,xx,.23,zz,radius*.32,.055,.16,markerColor,ang+Math.PI/2)}
const pulse=.14*Math.sin(elapsed*3.1),sz=walkingTarget?.60:.92;
mesh(dyn,dest.x,1.05+pulse,dest.z,sz,sz*1.52,sz,'#efca69',elapsed*.8,[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]],null,false);
}
if(job==='night'&&jobStage>=2&&!driving&&!transition){
 const cs=Math.cos(p.a),sn=Math.sin(p.a),x=p.x-sn*.245,z=p.z-cs*.245;
 ringsMesh(dyn,x,1.05,z,.46,.54,.27,'#c98e3f',p.a,[[-1,.72],[-.65,1],[.55,1],[1,.65]],10);
 local(dyn,p,0,1.15,-.39,.31,.06,.025,'#f4cc7c');
}

for(let i=0;i<12;i++){let a=i*Math.PI/6;box(dyn,garage.x+Math.sin(a)*4,.25,garage.z+Math.cos(a)*4,1.6,.1,.25,'#63d6a0',a+Math.PI/2);box(dyn,station.x+Math.sin(a)*4,.25,station.z+Math.cos(a)*4,1.6,.1,.25,'#68c3f1',a+Math.PI/2)}
bootStage(fallback?'Canvas2D / город':'WebGL / объекты');if(fallback)renderSoftware(eye,target,dyn);
else{
 gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dyn),gl.DYNAMIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuf);gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,48,0);gl.enableVertexAttribArray(aCol);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,48,12);gl.enableVertexAttribArray(aMat);gl.vertexAttribPointer(aMat,1,gl.FLOAT,false,48,24);gl.enableVertexAttribArray(aNorm);gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,48,28);gl.enableVertexAttribArray(aSurface);gl.vertexAttribPointer(aSurface,2,gl.FLOAT,false,48,40);gl.drawArrays(gl.TRIANGLES,0,dyn.length/12);
}

renderFX(eye,target);
m.setTransform(2,0,0,2,0,0);m.clearRect(0,0,164,164);m.fillStyle='#294c59';m.fillRect(0,0,164,164);
m.save();m.translate(82,82);const big=map.classList?.contains?.('big');m.scale(big?.174:.68,big?.174:.68);if(!big)m.translate(-p.x,-p.z);for(const poly of islandPolys){m.fillStyle='#485c52';m.beginPath();poly.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));m.closePath();m.fill()}for(const [pts,loop] of [...outerLoops.map(p=>[p,true]),...links.map(p=>[p,false])]){m.strokeStyle='#abb4ac';m.lineWidth=15;m.beginPath();pts.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));if(loop)m.closePath();m.stroke()}
m.fillStyle='#abb4ac';for(let r of roads){m.fillRect(r-11,-151,22,302);m.fillRect(-151,r-11,302,22)}for(let pts of cityCurves){m.strokeStyle='#abb4ac';m.lineWidth=22;m.beginPath();pts.forEach((v,i)=>i?m.lineTo(...v):m.moveTo(...v));m.stroke()}
m.fillStyle='#293b39';for(let b of buildings)m.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
if((job!=='free'||customRoute)&&typeof m.stroke==='function'){
 const path=guidancePath(p,dest,!driving);m.strokeStyle='#edc56aa8';m.lineWidth=big?10:4;m.lineJoin='round';m.lineCap='round';m.setLineDash?.(!driving?[4,4]:[7,4]);m.beginPath();for(let i=0;i<path.length;i++)i?m.lineTo(...path[i]):m.moveTo(...path[i]);m.stroke();m.setLineDash?.([]);
}
for(let c of cars){m.fillStyle=c===driving?'#ffffff':c.cop?(c.pursuit?'#f06f65':'#70a6ed'):c.racer?'#f78a5c':c.recovery?'#e7c56e':c.ai?'#bdaa7d':'#7b9ca1';m.beginPath();m.arc(c.x,c.z,3.3,0,7);m.fill()}
if(wanted&&searching&&lastSeen){m.fillStyle='#f0bd5729';m.beginPath();m.arc(lastSeen.x,lastSeen.z,24,0,Math.PI*2);m.fill()}if(job!=='free'||customRoute){m.fillStyle=customRoute?'#ffb254':'#edc56a';m.beginPath();m.arc(dest.x,dest.z,7,0,Math.PI*2);m.fill();}
m.fillStyle='#70d9aa';m.beginPath();m.arc(garage.x,garage.z,6,0,Math.PI*2);m.fill();m.fillStyle='#69c7f5';m.beginPath();m.arc(station.x,station.z,6,0,Math.PI*2);m.fill();m.fillStyle='#83a5ff';m.beginPath();m.arc(precinct.x,precinct.z,5.5,0,Math.PI*2);m.fill();m.fillStyle='#e8817e';m.beginPath();m.arc(clinic.x,clinic.z,5.5,0,Math.PI*2);m.fill();for(let n of contacts){m.fillStyle='#73cde8';m.fillRect(n.x-2.6,n.z-2.6,5.2,5.2)}
for(let o of peds){m.fillStyle='#cfb798';m.fillRect(o.x-1,o.z-1,2,2)}if(big){m.font='bold 20px system-ui';m.textAlign='center';m.fillStyle='#f2f2e7';m.fillText?.('ХОЛМЫ',-320,-180);m.fillText?.('ЦЕНТР',0,-180);m.fillText?.('ПОРТ',310,-120)}
m.translate(p.x,p.z);m.rotate(-p.a);if(big)m.scale(3.2,3.2);m.strokeStyle='#12211f';m.lineWidth=big?8:3;m.fillStyle='#fcffef';m.beginPath();m.moveTo(0,8);m.lineTo(-5,-5);m.lineTo(5,-5);m.closePath();m.stroke();m.fill();m.restore();
let hp=driving?driving.hp:100;
root.querySelector('.control').hidden=!driving&&!transition;root.querySelector('.foot-control').hidden=!!driving||!!transition;const kmh=driving?Math.round(Math.abs(driving.s)*3.6):0;root.querySelector('.hud')?.classList?.toggle('onfoot',!driving&&!transition);root.querySelector('.speed').textContent=kmh;root.querySelector('.instruments').classList.toggle('limited',speedLimit);root.querySelector('.gear').textContent=driving?(driving.s<-.5?'R':kmh>1?'D'+Math.max(1,driving.gear||1):'N'):'·';root.querySelector('.speedbar i').style.width=Math.min(100,kmh/155*100)+'%';
root.querySelector('.health').style.width=hp+'%';
root.querySelector('.health').style.background=hp>50?'#82cf99':hp>20?'#dfb661':'#de6a65';
root.querySelector('.status').textContent=driving?profile(driving).name+': '+hp+'%':equipped?'Патроны: '+ammo:'Пешком';
root.querySelector('.money').textContent='₽ '+money;const fuel=driving?Math.round(driving.fuel??100):0;root.querySelector('.fuel-label').textContent=driving?fuel+'%':'—';root.querySelector('.fuelbar i').style.width=fuel+'%';root.querySelector('.fuelbar i').style.background=fuel<12?'#ed9571':'#79b9e8';root.querySelector('.refuel').setAttribute?.('data-mode',driving?'fuel':equipped?'armed':'weapon');root.querySelector('.refuel').textContent=driving?(Math.hypot(p.x-station.x,p.z-station.z)<11?'Заправить':'АЗС'):(equipped?'Убрать · '+ammo:'Оружие');if(fireButton)fireButton.hidden=!equipped||!!driving||!!transition;if(aimButton){aimButton.hidden=!equipped||!!driving||!!transition;aimButton.setAttribute?.('aria-pressed',String(aiming))}const reticle=root.querySelector('.reticle');if(reticle)reticle.hidden=!(equipped&&aiming&&!driving&&!transition);
const bearing=turn(!driving&&walkYaw!==null?(cameraState?.a??walkYaw):p.a,Math.atan2(dest.x-p.x,dest.z-p.z)),nav=Math.abs(bearing)>2.35?'↓':bearing>.36?'←':bearing<-.36?'→':'↑';
root.querySelector('.mission').hidden=job==='free'&&!customRoute;root.querySelector('.mission').textContent=customRoute?nav+'  '+Math.round(Math.hypot(p.x-dest.x,p.z-dest.z))+' м':job==='free'?'':nav+' '+jobLabel()+' · '+Math.round(Math.hypot(p.x-dest.x,p.z-dest.z))+' м'+(job==='race'&&jobStage?' · '+Math.ceil(raceTime)+' с':job==='duel'&&jobStage?' · '+Math.ceil(duelTime)+' с':'');
updateContextHUD();root.querySelector('.repair').textContent=!driving?(Math.hypot(p.x-clinic.x,p.z-clinic.z)<6?'Лечение':getContact()?'Разговор':'Действие'):Math.hypot(p.x-garage.x,p.z-garage.z)<12?'В гараж':'Гараж';root.querySelector('.life-text').textContent=Math.round(playerHP);root.querySelector('.lifebar i').style.width=playerHP+'%';root.querySelector('.energy-text').textContent='Бег '+Math.round(stamina)+'%';root.querySelector('.energybar i').style.width=stamina+'%';root.querySelector('.clock').textContent=fmtClock()+(rain?' · 🌧':'');root.querySelector('.wanted').hidden=!wanted;root.querySelector('.wanted').textContent='★'.repeat(wanted);const searchHud=root.querySelector('.search-state');searchHud.hidden=!wanted;searchHud.textContent=searching?'ИЩУТ · '+Math.max(0,Math.ceil(10-escape))+' с':'ПОГОНЯ';searchHud.classList?.toggle('searching',searching);

}
bootStage('Создание мира');reset();let last=0,lastRender=-100,frameCount=0;
function frame(now){
 try{
  const dt=last?Math.min(.08,(now-last)/1000):.016;last=now;
  const begin=typeof performance!=='undefined'?performance.now():0,n=Math.max(1,Math.ceil(dt/.025));
  bootStage('Обновление мира');for(let i=0;i<n;i++)update(dt/n);
  if(!fallback||now-lastRender>(qualityMode==='eco'?40:30)){
   render();lastRender=now;frameCount++;
   if(!fallback&&(frameCount<=3||frameCount%180===0)&&typeof gl.getError==='function'){
    const err=gl.getError();if(typeof err==='number'&&err!==0&&err!==gl.CONTEXT_LOST_WEBGL){
     console.warn('3D runtime error',err);
     if(!reloadSoftware())bootFail('WebGL',new Error('Код ошибки '+err));return
    }
   }
   window.__r17Boot?.ready(fallback?'Совместимый 3D':'WebGL',frameCount);
   if(begin&&qualityMode==='auto'){
    const cost=performance.now()-begin;renderStats.frameMs=renderStats.frameMs*.85+cost*.15;
    slowFrames=clamp(slowFrames+(cost>34?2:cost<17?-1:0),0,100);
    if(slowFrames>30){adaptiveScale=Math.max(.72,adaptiveScale-.025);slowFrames=18}else if(slowFrames===0&&cost<15)adaptiveScale=Math.min(1,adaptiveScale+.003)
   }
  }
  requestAnimationFrame(frame);
 }catch(error){console.error('Frame failed',error);if(!fallback&&frameCount===0&&requestedMode!=='webgl'&&reloadSoftware())return;bootFail('Игровой кадр',error)}
}
requestAnimationFrame(frame);
}catch(error){if(window.__r17Boot)window.__r17Boot.fail('Запуск игры',error);else throw error}
})();
