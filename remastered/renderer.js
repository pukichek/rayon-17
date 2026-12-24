import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const assetRoot='https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/';
const clamp=T.MathUtils.clamp;
const linear=Float32Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,i/255,i/255),T.SRGBColorSpace).r);
const matIndex=m=>m===1?1:m===11?2:m===3?3:m===4?4:m===8?5:m===12?6:m===9?7:0;

// Convert the original world triangles to one reusable interleaved buffer per batch.
function batch(scene,materials,dynamic=false){
 let mesh,buffer,capacity=0;
 const counts=new Uint32Array(8),next=new Uint32Array(8);
 return function upload(src){
  if(src.length%36)throw Error('Incomplete triangle');
  counts.fill(0);
  for(let i=0;i<src.length;i+=36)if(src[i+6]!==7)counts[matIndex(src[i+6])]+=3;
  let total=0;for(let i=0;i<8;i++){next[i]=total;total+=counts[i]}
  if(!total){if(mesh)mesh.visible=false;return}
  if(capacity<total){
   if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
   capacity=dynamic?Math.ceil(total*1.25):total;
   buffer=new T.InterleavedBuffer(new Float32Array(capacity*11),11);
   if(dynamic)buffer.setUsage(T.DynamicDrawUsage);
   const g=new T.BufferGeometry();
   for(const [name,n,offset] of [['position',3,0],['normal',3,3],['color',3,6],['uv',2,9]])g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,offset));
   mesh=new T.Mesh(g,materials);mesh.receiveShadow=mesh.castShadow=true;mesh.frustumCulled=false;scene.add(mesh);
  }
  mesh.visible=true;const g=mesh.geometry,dst=buffer.array;g.clearGroups();g.setDrawRange(0,total);
  for(let i=0;i<8;i++)if(counts[i])g.addGroup(next[i],counts[i],i);
  for(let i=0;i<src.length;i+=36){
   const code=src[i+6];if(code===7)continue;
   const slot=matIndex(code),base=next[slot];next[slot]+=3;
   const ax=src[i+12]-src[i],ay=src[i+13]-src[i+1],az=src[i+14]-src[i+2];
   const bx=src[i+24]-src[i],by=src[i+25]-src[i+1],bz=src[i+26]-src[i+2];
   const flip=(ay*bz-az*by)*src[i+7]+(az*bx-ax*bz)*src[i+8]+(ax*by-ay*bx)*src[i+9]<0;
   for(let j=0;j<3;j++){
    const a=i+12*(flip&&j?3-j:j),b=(base+j)*11;
    const x=src[a],y=src[a+1],z=src[a+2];
    for(let k=0;k<3;k++){
     dst[b+k]=src[a+k];dst[b+3+k]=src[a+7+k];
     const tone=linear[clamp(Math.round(src[a+3+k]*255),0,255)];
     dst[b+6+k]=slot===1?.60:slot===2?.82:slot===3?.65:tone;
    }
    const wall=slot===2;
    dst[b+9]=wall?(Math.abs(src[a+7])>.5?z:x)/3:x/(slot===3?4:3.2);
    dst[b+10]=wall?y/3:z/(slot===3?4:3.2);
   }
  }
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,total*11);buffer.needsUpdate=true;
 }
}

function fit(obj,axis,size){
 const box=new T.Box3().setFromObject(obj),dim=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const group=new T.Group();group.add(obj);obj.position.x-=center.x;obj.position.y-=box.min.y;obj.position.z-=center.z;
 group.scale.setScalar(size/dim[axis]);return group
}

export function createDistrict(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.17,350);
 const hemi=new T.HemisphereLight(0xdce9ff,0xa18b76),sun=new T.DirectionalLight();
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:155});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00032;sun.shadow.normalBias=.045;
 scene.add(hemi,sun,sun.target);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
 scene.fog=new T.FogExp2(0xaabdc9,.007);
 const standard=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide,...o});
 const mats=[standard(),standard({color:0x57595b}),standard({color:0xb38570}),standard({color:0x788352}),standard({metalness:.4,roughness:.18}),standard({metalness:.52,roughness:.28}),standard({emissive:0xffbc70}),standard({roughness:1})];
 const fixed=batch(scene,mats),moving=batch(scene,mats,true);
 const sky=new T.Mesh(new T.SphereGeometry(290,32,20),new T.ShaderMaterial({
  uniforms:{horizon:{value:scene.fog.color},zenith:{value:new T.Color()},sunVec:{value:new T.Vector3()},light:{value:1}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith,sunVec;uniform float light;
  void main(){vec3 d=normalize(dir);float s=max(dot(d,sunVec),0.);
  vec3 col=mix(horizon,zenith,pow(max(d.y,0.),.55))+light*vec3(1.,.72,.4)*(.38*pow(s,14.)+4.*smoothstep(.9996,.9999,s));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 }));sky.renderOrder=-10;scene.add(sky);
 const beam=new T.ConeGeometry(3.2,15,24,1,true).translate(0,-7.5,0).rotateX(-Math.PI/2);
 const lamps=[-1,1].map(side=>{
  const lamp=new T.SpotLight(0xffe6bf,0,35,.29,.6,1.7);
  const volume=new T.Mesh(beam,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,uniforms:{strength:{value:0}},
   vertexShader:'varying float dist; void main(){dist=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float dist;uniform float strength;void main(){float t=clamp(dist/15.,0.,1.);float scatter=(1.-exp(-t*3.))*exp(-t*3.8)*(1.-smoothstep(.68,1.,t));gl_FragColor=vec4(1.,.84,.58,scatter*strength);}'
  }));scene.add(lamp,lamp.target,volume);return {side,lamp,volume}
 });
 const loader=new GLTFLoader(),textures=new T.TextureLoader(),fleet=new Map(),people=[];
 let world,prev=0,dt=0,count=0,rig,loaded=false,maps=0,width=0,height=0;
 function install(name,gltf){
  const concept=name==='CarConcept',model=gltf.scene,group=concept?fit(model,'z',4.72):model;
  const wheels=[],doors=[],paint=new Set();
  model.traverse(o=>{
   if(/^Wheel(Front|Rear)[LR]$/.test(o.name))wheels.push([o,o.quaternion.clone(),o.name.includes('Front')]);
   if(/^BodyDoor[LR]Color1$/.test(o.name))doors.push([o,o.quaternion.clone(),o.name.includes('DoorL')?1:-1]);
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   const m=o.material;
   if(m.transmission>0){m.transmission=0;m.transparent=true;m.opacity=.49;m.depthWrite=false}
   if(m.name==='Paint'||m.name.startsWith('Paint 1'))paint.add(m);
  });
  group.visible=false;scene.add(group);fleet.set(name,{group,wheels,doors,paint,concept});
 }
 async function remote(name){
  const path=name+'/glTF-Binary/'+name+'.glb';
  try{return await loader.loadAsync(assetRoot+path)}
  catch{return loader.loadAsync('https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@6927e3f720516e33929f0361d564a2c075f4b3d2/Models/'+path)}
 }
 async function materials(){
  for(const [kind,field] of [['diff','map'],['nor_gl','normalMap'],['rough','roughnessMap']]){
   for(const [slot,id] of [[1,'asphalt_02'],[2,'brick_wall_001'],[3,'grass_path_2']]){
    if(slot===3&&kind==='rough')continue;
    try{
     const t=await textures.loadAsync('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+id+'/'+id+'_'+kind+'_1k.jpg');
     t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;
     if(field==='map'){t.colorSpace=T.SRGBColorSpace;mats[slot].color.set(0xffffff)}
     if(field==='normalMap')mats[slot].normalScale.setScalar(.52);
     mats[slot][field]=t;mats[slot].needsUpdate=true;maps++;
    }catch(error){console.warn(id,kind,error)}
   }
  }
 }
 function load(){
  for(const name of ['compact','wagon'])loader.loadAsync('./remastered/'+name+'.glb').then(g=>install(name,g)).catch(console.warn);
  remote('CarConcept').then(g=>install('CarConcept',g)).catch(console.warn);
  remote('CesiumMan').then(g=>{if(g.animations.length)rig=g}).catch(console.warn);
  materials().catch(console.warn);
 }
 function statusLine(el){
  if(el)el.textContent='Three.js · GLB '+fleet.size+'/3 · текстуры '+maps+'/8 · скелет '+(rig?'✓':'—')
 }
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1),q=new T.Quaternion();
 function vehicle(c){
  if(c.cop||c.hp<48||world.job==='shift'||!c.owned||c.front>5||c.side>5||c.rear>5)return false;
  const car=fleet.get(['compact','wagon'].includes(c.model)?c.model:'CarConcept');
  if(!car||Math.hypot(c.x-world.p.x,c.z-world.p.z)>65||(!car.concept&&c.door>.01))return false;
  const {group,wheels,doors,paint,concept}=car;
  group.visible=true;
  const terrain=world.groundHeight,dx=Math.sin(c.a),dz=Math.cos(c.a);
  group.position.set(c.x,terrain(c.x,c.z)+.09,c.z);
  group.rotation.set(-Math.atan((terrain(c.x+dx,c.z+dz)-terrain(c.x-dx,c.z-dz))*.5),c.a,Math.atan((terrain(c.x+dz,c.z-dx)-terrain(c.x-dz,c.z+dx))*.5),'YXZ');
  for(const m of paint)m.color.set(c.col);
  for(const [o,base,front] of wheels){
   o.quaternion.copy(base).premultiply(q.setFromAxisAngle(xAxis,c.spin||0));
   if(front)o.quaternion.premultiply(q.setFromAxisAngle(concept?zAxis:yAxis,c.steer||0))
  }
  for(const [o,base,side] of doors)o.quaternion.copy(base).premultiply(q.setFromAxisAngle(zAxis,-side*(c.doorSide===side?c.door||0:0)));
  return true
 }
 function walker(o,walking){
  if(!rig||o.down||o.eviction||o.police||o.pose||o.cop||count>=6||Math.hypot(o.x-world.p.x,o.z-world.p.z)>25)return false;
  const index=o===world.p?0:++count;
  if(!people[index]){
   const model=clone(rig.scene),group=fit(model,'y',1.8);
   model.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true});
   const mixer=new T.AnimationMixer(model),action=mixer.clipAction(rig.animations[0]).play();
   people[index]={group,mixer,action};scene.add(group);
  }
  const {group,mixer,action}=people[index];
  action.timeScale=walking?clamp((o.walkSpeedActual||o.v||1.7)/1.65,.63,2.4):0;
  if(!walking)action.time=action.getClip().duration*.25;
  mixer.update(dt);group.position.set(o.x,world.groundHeight(o.x,o.z)+.08,o.z);group.rotation.y=o.a;group.visible=true;
  return true
 }
 function begin(state){
  world=state;
  const {w,h,eye,target,fov,sunDir,daylight,dusk,wetness,elapsed,p,driving,groundHeight,qualityMode}=state;
  count=0;dt=clamp(elapsed-prev,0,.1);prev=elapsed;
  for(const entry of fleet.values())entry.group.visible=false;
  people.forEach(a=>a.group.visible=false);
  if(w!==width||h!==height){
   width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix()
  }
  camera.position.fromArray(eye);camera.lookAt(...target);
  sky.position.copy(camera.position);
  const u=sky.material.uniforms;
  scene.fog.color.set(0x19253b).lerp(new T.Color(0xc0d0dc),daylight**2).lerp(new T.Color(0xe59a71),dusk*.59);
  scene.fog.density=.006+.005*wetness;
  u.zenith.value.set(0x0b1224).lerp(new T.Color(0x518ec8),daylight**2).lerp(scene.fog.color,wetness*.68);
  u.sunVec.value.fromArray(sunDir);u.light.value=daylight*(1-wetness);
  scene.environmentIntensity=.14+.36*daylight;
  hemi.intensity=.44+daylight*1.1;
  sun.color.set(0xfff1dc).lerp(new T.Color(0xff994a),dusk);
  sun.intensity=3.1*daylight*(1-.65*wetness);
  sun.target.position.set(p.x,groundHeight(p.x,p.z),p.z);
  sun.position.copy(sun.target.position).addScaledVector(u.sunVec.value,78);
  renderer.shadowMap.enabled=qualityMode!=='eco';
  mats[1].roughness=.91-.64*wetness;
  for(const {lamp,volume,side} of lamps){
   const amount=driving?clamp((.76-daylight)*2,0,1):0;
   lamp.intensity=120*amount;volume.visible=amount>0;
   if(!amount)continue;
   const {x,z,a}=driving,s=Math.sin(a),c=Math.cos(a),y=groundHeight(x,z);
   lamp.position.set(x+s*2.15+c*side*.68,y+.8,z+c*2.15-s*side*.68);
   lamp.target.position.set(x+s*17+c*side*1.1,y-.28,z+c*17-s*side*1.1);
   volume.position.copy(lamp.position);volume.lookAt(lamp.target.position);volume.material.uniforms.strength.value=amount*(.22+.24*wetness);
  }
 }
 function draw(data){
  moving(data);renderer.render(scene,camera);
  if(!loaded){loaded=true;load()}
 }
 return {city:fixed,begin,walker,vehicle,draw,statusLine}
}
