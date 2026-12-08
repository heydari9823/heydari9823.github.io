import * as T from './robot3d-three.js';

export function makeCyborg(canvas,mobile){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!mobile,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.27;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
 camera.position.set(0,0,1800);
 scene.add(new T.HemisphereLight('#ddecfd','#0a2031',2.45));
 for(const [x,y,z,color,intensity] of [[4,7,9,'#effcff',3],[-5,1,7,'#aad7ff',1.8],[-4,3,-5,'#4fffe5',2.8],[5,-4,4,'#ffe0ae',.65]]){
  const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
 }
 const metal=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const panel=metal('#a6bccf',.57,.28),lightMetal=metal('#d7e4f0',.63,.18),trim=metal('#5a7c92',.63,.33),dark=metal('#122334',.45,.40),bronze=metal('#e6a557',.57,.27);
 const glow=new T.MeshStandardMaterial({color:'#3dcabf',emissive:'#41ffe1',emissiveIntensity:2,roughness:.27,metalness:.20});
 const face=new T.Group();scene.add(face);
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(parent,g,m,x=0,y=0,z=0){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;}
 function profile(th,y,bias=0){
  const shape=Math.sqrt(Math.max(.12,1-(y/1.26)**2))*(y<-.22?.88:1);
  return V(Math.sin(th)*shape*(1+bias),y,Math.cos(th)*shape*(.70+bias));
 }
 function shell(a,b,low,high,m,margin=0){
  const points=[],idx=[];const rows=10,cols=16;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const jv=j/cols,iv=i/rows;
   const shift=Math.sin(iv*Math.PI)*.07;
   const p=profile(a+(b-a)*jv+shift*(1-jv),low+(high-low)*iv+Math.sin(jv*Math.PI)*.08,margin);
   points.push(p.x,p.y,p.z);
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const k=i*(cols+1)+j;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.computeVertexNormals();
  mesh(face,geo,m);
 }
 function wire(parent,pts,r,m){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,r,7,false),m);}
 shell(-1.78,-.19,-.83,1.08,dark,.009);
 shell(-1.65,-.16,.52,1.12,panel,.041);shell(-1.65,-.52,.24,.50,lightMetal,.067);
 shell(-1.61,-.39,-.08,.24,dark,.072);shell(-1.48,-.17,-.47,-.073,panel,.078);
 shell(-1.31,-.27,-.78,-.50,trim,.048);
 const visor=mesh(face,new T.SphereGeometry(.112,16,10),glow,-.50,.22,.657);visor.scale.set(1.42,.51,.34);
 const iris=mesh(face,new T.SphereGeometry(.040,12,8),lightMetal,-.50,.219,.700);iris.scale.set(1.32,.82,.39);
 wire(face,[profile(-1.39,.22,.092),profile(-1.19,.25,.095),profile(-.95,.28,.099)],.018,glow);
 wire(face,[profile(-1.45,-.58,.08),profile(-1.12,-.66,.08),profile(-.83,-.65,.08)],.025,lightMetal);
 const ear=mesh(face,new T.TorusGeometry(.146,.037,10,26),lightMetal,-.93,.11,.21);ear.rotation.y=-1.24;
 const earLit=mesh(face,new T.TorusGeometry(.073,.021,7,19),glow,-.96,.11,.21);earLit.rotation.y=-1.24;
 for(const [th,y] of [[-1.42,.69],[-.65,.85],[-1.28,-.35],[-.54,-.48]]){
  const b=profile(th,y,.11);const bolt=mesh(face,new T.SphereGeometry(.037,9,7),bronze,b.x,b.y,b.z);bolt.scale.z=.53;
 }
 const sphere=new T.SphereGeometry(1,18,12);
 const elbow=new T.Group(),shoulder=new T.Group(),wrist=new T.Group();
 for(const [g,r] of [[shoulder,1],[elbow,.83],[wrist,.67]]){
  scene.add(g);
  mesh(g,sphere,dark).scale.set(.99*r,.89*r,.77*r);
  const a=mesh(g,new T.TorusGeometry(.68*r,.112*r,10,22),lightMetal,0,0,.60*r);a.rotation.z=Math.PI*.24;
  mesh(g,new T.CylinderGeometry(.38*r,.38*r,.22,14),trim,0,0,.62*r).rotation.x=Math.PI/2;
  mesh(g,new T.TorusGeometry(.23*r,.05*r,7,16),glow,0,0,.76*r);
 }
 function segment(radius){
  const g=new T.Group();scene.add(g);
  mesh(g,new T.CylinderGeometry(radius*.76,radius,1,14,1),dark);
  mesh(g,new T.CylinderGeometry(radius*.80,radius*.98,.75,12,1),panel,0,-.045,0);
  mesh(g,new T.BoxGeometry(radius*.83,.63,radius*.48),trim,0,-.04,radius*.83);
  mesh(g,new T.BoxGeometry(radius*.30,.50,radius*.16),lightMetal,-radius*.09,-.04,radius*1.12);
  for(const yy of [-.227,-.105,.015])mesh(g,new T.BoxGeometry(radius*.95,.031,radius*.103),glow,0,yy,radius*1.165);
  for(const x of [-.45,.45])mesh(g,new T.BoxGeometry(radius*.15,.49,radius*.22),bronze,x*radius,-.023,radius*.99);
  return g;
 }
 const arm=segment(.19),fore=segment(.145);
 const shoulderArmor=new T.Group();scene.add(shoulderArmor);
 const plate=mesh(shoulderArmor,sphere,panel);plate.scale.set(.36,.20,.21);plate.rotation.z=.27;
 const cover=mesh(shoulderArmor,sphere,dark,-.03,-.055,.084);cover.scale.set(.30,.11,.18);cover.rotation.z=.27;
 wire(shoulderArmor,[V(-.27,-.03,.14),V(-.15,.016,.205),V(.046,.060,.218),V(.208,.083,.162)],.019,glow);
 const hand=new T.Group();scene.add(hand);
 mesh(hand,sphere,panel).scale.set(.090,.127,.072);
 for(const x of [-.051,0,.050]){const digit=mesh(hand,sphere,trim,x,.11,.011);digit.scale.set(.022,.058,.027);}
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const d=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
 const UP=V(0,1,0),delta=V(0,0,0),a=V(0,0,0),b=V(0,0,0),quat=new T.Quaternion();
 const mouthYaw={yaw:0,roll:0,n:0};
 let width=0,height=0,painted=false;
 function fill(v,p,z=0){return v.set(p.x-width/2,height/2-p.y,clamp(-(p.z||0)*.62,-170,170)+z);}
 function place(o,p,scale,z=0){o.visible=Boolean(p);if(p){fill(o.position,p,z);o.scale.setScalar(scale);}}
 function limb(o,one,two,scale,z=0){
  o.visible=Boolean(one&&two&&d(one,two)>2);
  if(!o.visible)return;
  fill(a,one,z);fill(b,two,z);delta.copy(b).sub(a);
  const length=delta.length();if(length<.1){o.visible=false;return;}
  o.position.copy(a).lerp(b,.5);quat.setFromUnitVectors(UP,delta.normalize());o.quaternion.copy(quat);
  o.scale.set(scale,length,scale);
 }
 function clear(){renderer.clear();painted=false;}
 function render(p,w,h){
  if(w<2||h<2)return false;
  const rw=Math.round(w),rh=Math.round(h);
  if(width!==rw||height!==rh){
   [width,height]=[rw,rh];renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.27:1.75));
   renderer.setSize(width,height,false);
   camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
  }
  const n=p[0],leftEye=p[2],rightEye=p[5],leftEar=p[7],rightEar=p[8],one=p[11],two=p[13],three=p[15];
  const shoulders=d(one,p[12]),torso=d(one,p[23]);
  const armSize=clamp(Math.max(32,shoulders*.84,torso*.67),27,Math.min(width,height)*.53);
  limb(arm,one,two,armSize,5);limb(fore,two,three,armSize,5);
  place(shoulder,one,armSize*.15,8);place(shoulderArmor,one,armSize,5);place(elbow,two,armSize*.13,6);place(wrist,three,armSize*.11,7);
  hand.visible=Boolean(two&&three&&d(two,three)>4);
  if(hand.visible){
   fill(a,two,6);fill(b,three,6);delta.copy(b).sub(a).normalize();
   hand.position.copy(b).addScaledVector(delta,armSize*.087);hand.quaternion.setFromUnitVectors(UP,delta);
   hand.scale.setScalar(armSize);
  }
  face.visible=Boolean(n&&(leftEye||leftEar));
  if(face.visible){
   const earSpan=d(leftEar,rightEar),eyeSpan=d(leftEye,rightEye);
   const patch=clamp(Math.max(eyeSpan*.89,earSpan*.51,shoulders*.31),10,Math.min(width*.13,89));
   const eyeCenter=leftEye&&rightEye?{x:(leftEye.x+rightEye.x)/2,y:(leftEye.y+rightEye.y)/2}:null;
   const earCenter=leftEar&&rightEar?{x:(leftEar.x+rightEar.x)/2}:null;
   const yaw=eyeCenter?clamp((n.x-eyeCenter.x)/Math.max(9,eyeSpan)*1.75+(earCenter?(n.x-earCenter.x)/Math.max(10,earSpan)*.44:0),-1.19,1.19):
    leftEar&&rightEar?clamp(((rightEar.z||0)-(leftEar.z||0))/Math.max(10,earSpan)*.69,-.8,.8):0;
   const roll=leftEye&&rightEye?clamp(Math.atan2(leftEye.y-rightEye.y,Math.max(8,Math.abs(leftEye.x-rightEye.x))),-.64,.64):0;
   mouthYaw.yaw+=(yaw-mouthYaw.yaw)*(painted?.54:1);mouthYaw.roll+=(roll-mouthYaw.roll)*(painted?.52:1);
   fill(face.position,n,12);face.position.y+=patch*.064;
   // Pose-adjusted local shell rotates in 3D without pulling the shoulder or arm.
   face.rotation.set(0,mouthYaw.yaw,mouthYaw.roll,'YXZ');
   face.scale.setScalar(patch);
  }
  renderer.clear();renderer.render(scene,camera);painted=true;
  return Boolean(face.visible||one||two||three);
 }
 return {render,clear,dispose(){renderer.dispose();}};
}
