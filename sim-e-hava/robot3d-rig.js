import * as T from './robot3d-three.js';
import {GLTFLoader} from './robot3d-gltf-loader.js';

export async function makeRobot(canvas,mobile){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!mobile,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
 camera.position.set(0,0,1800);
 scene.add(new T.HemisphereLight('#e4faff','#283853',2.45));
 for(const [x,y,z,color,intensity] of [[4,7,9,'#fff6dd',3],[-5,1,5,'#c7e9ff',1.45],[2,4,-5,'#a8cffc',2.4]]){
  const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
 }
 let gltf;
 try{gltf=await new GLTFLoader().loadAsync(new URL('./robot3d-expressive.glb',import.meta.url).href);}
 catch(e){renderer.dispose();throw e;}
 const model=gltf.scene,root=new T.Group();scene.add(root);root.add(model);
 model.updateMatrixWorld(true);
 const all=new Map();model.traverse(n=>all.set(n.name,n));
 const get=n=>all.get(n);
 function segment(name,end){
  const b=get(name),d=get(end),rest=b.quaternion.clone();
  const axis=d.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).transformDirection(b.matrixWorld.clone().invert());
  return {b,d,rest,axis};
 }
 const rigs=[
  [11,13,segment('UpperArmL','LowerArmL')],[13,15,segment('LowerArmL','Palm2L')],
  [12,14,segment('UpperArmR','LowerArmR')],[14,16,segment('LowerArmR','Palm2R')],
  [23,25,segment('UpperLegL','LowerLegL')],[25,27,segment('LowerLegL','LowerLegL_end')],
  [24,26,segment('UpperLegR','LowerLegR')],[26,28,segment('LowerLegR','LowerLegR_end')]
 ];
 const foot=[['FootL','LowerLegL_end',27,31],['FootR','LowerLegR_end',28,32]].map(([f,end,a,b])=>{
  const n=get(f);return {n,end:get(end),a,b,q:n.quaternion.clone(),pos:n.position.clone()};
 });
 const face=get('Head'),faceRest=face.quaternion.clone(),torso=get('Torso_1'),torsoRest=torso.quaternion.clone();
 const current={x:0,y:0,s:0,yaw:0,tilt:0,head:0};
 let width=0,height=0,painted=false;
 const avg=(a,b)=>a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:((a.z||0)+(b.z||0))/2}:a||b;
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const len=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
 const vec=new T.Vector3(),v2=new T.Vector3(),q=new T.Quaternion(),tmp=new T.Quaternion();
 function direction(from,to){
  return vec.set(to.x-from.x,from.y-to.y,clamp((from.z||0)-(to.z||0),-150,150)*.68).normalize();
 }
 function rotateSegment(r,from,to){
  if(!from||!to||len(from,to)<4)return r.b.quaternion.slerp(r.rest,.14);
  const target=direction(from,to);
  r.b.parent.getWorldQuaternion(tmp).invert();target.applyQuaternion(tmp);
  const old=v2.copy(r.axis).applyQuaternion(r.rest);
  q.setFromUnitVectors(old,target).multiply(r.rest);
  r.b.quaternion.slerp(q,.58);r.b.updateWorldMatrix(true,false);
 }
 function clear(){renderer.setScissorTest(false);renderer.clear();painted=false;}
 function render(p,w,h,upper){
  if(w<2||h<2)return false;
  const rw=Math.round(w),rh=Math.round(h);
  if(width!==rw||height!==rh){
   [width,height]=[rw,rh];renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.30:1.75));
   renderer.setSize(width,height,false);
   camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
  }
  const a=p[11],b=p[12],shoulder=avg(a,b),hip=avg(p[23],p[24]);
  if(!shoulder&&!hip&&!p[0]){clear();return false;}
  const scale=clamp(Math.max(len(a,b)/1.31,len(shoulder,hip)/.91,len(p[23],p[25])/.70,len(p[24],p[26])/.70,11),7,Math.min(width,height)*.58);
  const anchor=hip||shoulder||p[0], y0=hip?1.40:shoulder?2.29:3.64;
  const yaw=a&&b?clamp(Math.atan2((a.z||0)-(b.z||0),Math.max(9,Math.abs(a.x-b.x))),-1.42,1.42):current.yaw*.82;
  const tilt=a&&b?clamp(Math.atan2(a.y-b.y,Math.abs(a.x-b.x)),-.62,.62):0;
  let head=0;
  if(p[7]&&p[8]&&p[0]){
   const ears=avg(p[7],p[8]);
   head=clamp((p[0].x-ears.x)/Math.max(9,len(p[7],p[8]))*1.50,-.92,.92);
  }
  const targets={x:anchor.x-width/2,y:height/2-anchor.y-y0*scale,s:scale,yaw,head,tilt};
  for(const k in targets)current[k]+=(targets[k]-current[k])*(painted?.54:1);
  root.position.set(current.x,current.y,0);root.scale.setScalar(current.s);root.rotation.set(0,current.yaw*.75,current.tilt*.33,'YXZ');
  torso.quaternion.copy(torsoRest).multiply(q.setFromEuler(new T.Euler(0,current.yaw*.25,current.tilt*.37,'YXZ')));
  face.quaternion.copy(faceRest).multiply(q.setFromEuler(new T.Euler(0,current.head*.72,-current.tilt*.17,'YXZ')));
  root.updateMatrixWorld(true);
  for(const [one,two,rig] of rigs)rotateSegment(rig,p[one],p[two]);
  for(const {n,end,a,b,q:rest,pos} of foot){
   if(p[a]){
    end.getWorldPosition(vec);n.position.copy(n.parent.worldToLocal(vec));
    const dx=p[b]?p[b].x-p[a].x:0,dy=p[b]?p[b].y-p[a].y:0;
    n.quaternion.copy(rest).multiply(q.setFromEuler(new T.Euler(clamp(dy*.011,-.48,.48),clamp(dx*.019,-.95,.95),0)));
   }else{n.position.copy(pos);n.quaternion.copy(rest);}
  }
  renderer.setScissorTest(false);renderer.clear();
  if(upper){
   const cutoff=clamp(Math.round(hip?.y??(shoulder?.y??height*.38)+scale*.8),1,height);
   renderer.setScissor(0,height-cutoff,width,cutoff);renderer.setScissorTest(true);
  }
  renderer.render(scene,camera);renderer.setScissorTest(false);painted=true;
  return true;
 }
 return {render,clear,dispose(){renderer.dispose();}};
}
