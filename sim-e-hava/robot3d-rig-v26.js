import * as T from './robot3d-three.js';
import {GLTFLoader} from './robot3d-gltf-loader.js';

// MediaPipe anatomical left is reflected onto screen-left; glTF positive X is screen-right.
const SIDES=Object.freeze({
 L:Object.freeze({shoulder:12,elbow:14,wrist:16,hip:24,knee:26,ankle:28,toe:32}),
 R:Object.freeze({shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27,toe:31})
});
const CLAMP=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const SOFT=(x,width)=>Math.sign(x)*Math.max(0,Math.abs(x)-width);
function span(a,b){return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
function yawPair(a,b){return a&&b&&span(a,b)>8?Math.atan2((b.z||0)-(a.z||0),Math.max(8,Math.abs(a.x-b.x))):null;}
export function retargetAngles(p,previous=0){
 const a=p[11],b=p[12],h1=p[23],h2=p[24];
 const shoulder=yawPair(a,b),pelvis=yawPair(h1,h2);
 const torsoRoll=a&&b?Math.atan2(a.y-b.y,Math.max(12,Math.abs(a.x-b.x))):0;
 const waistRoll=h1&&h2?Math.atan2(h1.y-h2.y,Math.max(12,Math.abs(h1.x-h2.x))):null;
 let head=null;
 if(p[7]&&p[8]&&p[0]&&span(p[7],p[8])>8){
  const n=p[0],x=(p[7].x+p[8].x)/2;
  head=CLAMP(SOFT((n.x-x)/span(p[7],p[8])*2.4,.035),-1.42,1.42);
 }
 const cleanHip=pelvis===null?null:SOFT(pelvis,.13);
 const agreement=cleanHip!==null&&Math.abs(cleanHip)>.045&&shoulder!==null&&Math.sign(cleanHip)===Math.sign(shoulder);
 const fallback=shoulder===null?previous*.92:head!==null&&Math.abs(head)>.17?previous*.98:SOFT(shoulder,.22);
 const yaw=CLAMP(cleanHip===null?fallback:agreement?cleanHip*.77+SOFT(shoulder,.15)*.23:cleanHip,-1.43,1.43);
 const tilt=CLAMP(waistRoll===null?SOFT(torsoRoll,.07):SOFT(waistRoll,.07)*.77+SOFT(torsoRoll,.12)*.23,-.52,.52);
 return {yaw,head:head??yaw,tilt};
}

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
 const rigs=[],foot=[];
 for(const suffix of ['L','R']){
  const side=SIDES[suffix];
  rigs.push([side.shoulder,side.elbow,segment('UpperArm'+suffix,'LowerArm'+suffix)],
    [side.elbow,side.wrist,segment('LowerArm'+suffix,'Palm2'+suffix)],
    [side.hip,side.knee,segment('UpperLeg'+suffix,'LowerLeg'+suffix)],
    [side.knee,side.ankle,segment('LowerLeg'+suffix,'LowerLeg'+suffix+'_end')]);
  const n=get('Foot'+suffix);
  foot.push({n,end:get('LowerLeg'+suffix+'_end'),a:side.ankle,b:side.toe,q:n.quaternion.clone(),pos:n.position.clone()});
 }
 const face=get('Head'),faceRestWorld=face.getWorldQuaternion(new T.Quaternion()),torso=get('Torso_1'),torsoRest=torso.quaternion.clone();
 const faceRestScale=face.scale.clone(),faceBaseWidth=Math.max(.4,new T.Box3().setFromObject(face).getSize(new T.Vector3()).x);

 const current={x:0,y:0,s:0,yaw:0,tilt:0,head:0,headSize:1};
 let width=0,height=0,painted=false;
 const avg=(a,b)=>a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:((a.z||0)+(b.z||0))/2}:a||b;
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const len=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
 const vec=new T.Vector3(),v2=new T.Vector3(),hinge=new T.Vector3(),q=new T.Quaternion(),tmp=new T.Quaternion();
 function direction(from,to){
  return vec.set(to.x-from.x,from.y-to.y,clamp((from.z||0)-(to.z||0),-150,150)*.68).normalize();
 }
 function rotateSegment(r,from,to){
  if(!from||!to||len(from,to)<4)return r.b.quaternion.slerp(r.rest,.14);
  const target=direction(from,to);
  r.b.parent.getWorldQuaternion(tmp).invert();target.applyQuaternion(tmp);
  const old=v2.copy(r.axis).applyQuaternion(r.rest);
  if(old.dot(target)<-.997){
   hinge.set(0,0,1).applyQuaternion(r.rest);hinge.addScaledVector(old,-hinge.dot(old));
   if(hinge.lengthSq()<.001){hinge.set(0,1,0);hinge.addScaledVector(old,-hinge.dot(old));}
   q.setFromAxisAngle(hinge.normalize(),Math.PI).multiply(r.rest);
  }else q.setFromUnitVectors(old,target).multiply(r.rest);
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
  const {yaw,head,tilt}=retargetAngles(p,current.yaw);
  const ears=len(p[7],p[8]),shoulderSpan=len(a,b);
  const desiredHead=CLAMP(ears>7?ears*1.43:Math.max(shoulderSpan*.43,scale*.46),Math.min(14,scale*.44),Math.min(width*.17,scale*.79));
  const headSize=CLAMP(desiredHead/(faceBaseWidth*scale),.10,.66);
  const targets={x:anchor.x-width/2,y:height/2-anchor.y-y0*scale,s:scale,yaw,head,tilt,headSize};
  for(const k in targets)current[k]+=(targets[k]-current[k])*(painted?(k==='yaw'||k==='tilt' ? .34 : .51):1);
  root.position.set(current.x,current.y,0);root.scale.setScalar(current.s);root.rotation.set(0,current.yaw,current.tilt*.40,'YXZ');
  torso.quaternion.copy(torsoRest).multiply(q.setFromEuler(new T.Euler(0,0,current.tilt*.25,'YXZ')));
  root.updateMatrixWorld(true);
  // Build desired head rotation in world space, then cancel its parent's absolute rotation.
  face.parent.getWorldQuaternion(tmp).invert();
  q.setFromEuler(new T.Euler(0,current.head,-current.tilt*.12,'YXZ')).multiply(faceRestWorld);
  face.quaternion.copy(tmp.multiply(q));face.scale.copy(faceRestScale).multiplyScalar(current.headSize);face.updateWorldMatrix(true,false);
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
