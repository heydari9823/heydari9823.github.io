(() => {
 const stage=document.querySelector('#stage');
const extras=[
  ['Cursor','#e3edf8','<path fill="currentColor" d="M4 3l16 9-7 9-2-8-7-10zm3 3l6 6 4-.2-10-5.8z"/>'],
  ['DeepSeek','#77a9ff','<path fill="currentColor" d="M2 14c3 2 4-5 10-5 2 0 3 2 5 1l4-3c1 3-.1 5-2 6-1 5-4 7-8 7-4 0-7-2-9-6z"/><circle cx="13" cy="12" r="1" fill="#122346"/>'],
  ['TypeScript','#4d9dff','<rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor"/><text x="5" y="16" fill="white" font-size="9" font-family="sans-serif" font-weight="800">TS</text>'],
  ['Docker','#6cc8ff','<path fill="currentColor" d="M1 12h3V9h3v3h1V9h3v3h1V9h3v3h3c0-2 2-3 3-3v2l2 1-2 2h-3c-1 4-4 6-10 6-4 0-6-3-7-8zM8 5h3v3H8zm4 0h3v3h-3z"/>'],
  ['Node.js','#84d58a','<path d="M12 2l9 5v10l-9 5-9-5V7z" fill="none" stroke="currentColor" stroke-width="2"/><text x="6" y="15" fill="currentColor" font-size="8" font-family="sans-serif" font-weight="800">JS</text>'],
  ['React','#79e2ff','<g fill="none" stroke="currentColor" stroke-width="1.25"><ellipse cx="12" cy="12" rx="10" ry="3.8"/><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(120 12 12)"/></g><circle cx="12" cy="12" r="1.7" fill="currentColor"/>']
 ];
 for(const [name,color,mark] of extras){const button=document.createElement('button');button.className='tile extra';button.type='button';button.dataset.label=name;button.setAttribute('aria-grabbed','false');button.innerHTML='<span class="skin"><span class="icon" style="color:'+color+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+mark+'</svg></span><b>'+name+'</b></span>';stage.append(button)}
 const ropeCanvas=document.createElement('canvas');ropeCanvas.className='orbit-tethers';ropeCanvas.setAttribute('aria-hidden','true');stage.prepend(ropeCanvas);
 const pen=ropeCanvas.getContext('2d');const title=stage.querySelector('#profile-name');let ax=0,ay=0,arx=80,ary=20,foot=0,dpr=1,glyphs=[];
 function fitRopes(){dpr=Math.min(devicePixelRatio||1,mobile.matches?1.5:1.75);ropeCanvas.width=Math.round(w*dpr);ropeCanvas.height=Math.round(h*dpr);if(pen)pen.setTransform(dpr,0,0,dpr,0,0);const a=stage.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(title);const b=r.getBoundingClientRect();ax=b.left+b.width*.5-a.left;ay=b.top+b.height*.54-a.top;arx=Math.min(w*.43,b.width*.52);ary=b.height*.6;foot=stage.querySelector("#profile-role").getBoundingClientRect().bottom-a.top+6;glyphs=[];const n=title.firstChild;if(n&&n.nodeType===3){let i=0;for(const c of n.textContent){const j=i+c.length;if(c.trim()){r.setStart(n,i);r.setEnd(n,j);const g=r.getBoundingClientRect();if(g.width)glyphs.push({x:g.left+g.width*.5-a.left,y:g.top+g.height*.52-a.top,w:g.width,h:g.height});}i=j;}}}
 function detach(s,vx,vy){const max=mobile.matches?760:1350,m=Math.hypot(vx,vy)||1,cap=Math.min(1,max/m);s.free={x:s.x,y:s.y,vx:vx*cap,vy:vy*cap,a:m>8?Math.atan2(vy,vx):s.seed,drop:.44};s.hitX=s.hitY=s.returnX=s.returnY=s.vx=s.vy=0;}
 function wander(s,dt){
  const f=s.free;if(!f||reduced.matches)return null;
  if(dt&&!s.key&&!(gesture?.moved&&gesture.s===s)){
   f.a+=dt*.32*Math.sin(t*.7+s.seed);const speed=mobile.matches?16:26,d=Math.exp(-2.35*dt);
   f.vx=f.vx*d+speed*Math.cos(f.a)*(1-d);f.vy=f.vy*d+speed*Math.sin(f.a)*(1-d)+dt*110*(f.drop/.44);f.drop=Math.max(0,f.drop-dt);
   const dy=f.y-ay;
   if(Math.abs(f.x-ax)<arx+12&&Math.abs(dy)<ary+27){f.vy+=(dy<0?-1:1)*dt*100;f.a=Math.atan2(f.vy,f.vx)}
   f.x+=f.vx*dt;f.y+=f.vy*dt;
   const loY=s.padY,hiY=h-s.padY;
   if(f.x<s.padX||f.x>w-s.padX){f.x=clamp(f.x,s.padX,w-s.padX);f.vx*=-.67;f.a=Math.PI-f.a}
   if(f.y<loY||f.y>hiY){f.y=clamp(f.y,loY,hiY);f.vy*=-.67;f.a=-f.a}
  }
  return {x:f.x,y:f.y,scale:1,rot:1.75*Math.sin(t+s.seed)}
 }
 if('MutationObserver' in window)new MutationObserver(()=>{fitRopes();paint()}).observe(title,{childList:true,characterData:true,subtree:true});
 function ropes(){
  if(!pen)return;pen.clearRect(0,0,w,h);pen.lineCap='round';
  for(const s of states){
   const tx=s.x+(s.ropeX||0),ty=s.y+(s.ropeY||0),dx=tx-ax,dy=ty-ay,L=Math.hypot(dx,dy);if(L<35)continue;
   const q=1/(Math.hypot(dx/arx,dy/ary)||1),ux=dx/L,uy=dy/L;
   let sx=ax+dx*q,sy=ay+dy*q;const ex=tx-ux*10,ey=ty-uy*10;/* letter-anchor-v14 */if(glyphs.length){const target=ax+Math.max(-1,Math.min(1,dx/(w*.42)))*arx;let best=glyphs[0],dist=Infinity;for(const g of glyphs){const z=Math.abs(g.x-target)+Math.abs(g.y-ay)*.23;if(z<dist){best=g;dist=z}}const side=clamp(dy/Math.max(20,best.h),-1,1);const xx=best.x+ux*best.w*.09,yy=best.y+side*best.h*.29;s.anchorX=s.anchorX==null||reduced.matches?xx:mix(s.anchorX,xx,.27);s.anchorY=s.anchorY==null||reduced.matches?yy:mix(s.anchorY,yy,.27);sx=s.anchorX;sy=s.anchorY;}
   if(q>.83)continue;
   const held=gesture?.moved&&gesture.s===s,vel=held?(gesture.dx||0)*-uy+(gesture.dy||0)*ux:(s.free?.vx||0)*-uy+(s.free?.vy||0)*ux;
   const tension=Math.min(1,L/(Math.min(w,h)*.61)),span=Math.min(14,L*.10)*(1-.72*tension);
   const swing=clamp(vel*.031,-13,13)+span*Math.sin(s.seed+t*2.15)*.64;
   const sag=Math.min(35,L*.17)*Math.pow(1-tension*.9,1.35)*(held?.63:1.15);const gx=-ux*uy*sag,gy=ux*ux*sag;
   pen.beginPath();pen.moveTo(sx,sy);pen.bezierCurveTo(mix(sx,ex,.30)-uy*swing+gx,mix(sy,ey,.30)+ux*swing+gy,mix(sx,ex,.70)-uy*swing*.72+gx,mix(sy,ey,.70)+ux*swing*.72+gy,ex,ey);
   /* orbit-braided-v12 */pen.lineWidth=held?5:3.5;pen.strokeStyle='#10182d';pen.stroke();
   pen.lineWidth=held?2.9:2.05;pen.strokeStyle=held?'#e7f2ff':['#819feded','#89cdddde','#b5a2e8e5','#d0b48ae9'][s.i%4];pen.stroke();pen.lineCap='butt';pen.setLineDash([1.2,3.8]);pen.lineWidth=held?1.25:.9;pen.strokeStyle=held?'#fff':'#c6def9d9';pen.stroke();pen.setLineDash([]);pen.lineCap='round';if(held||L>48){pen.beginPath();pen.arc(sx,sy,held?2:.92,0,tau);pen.fillStyle=held?'#ebf3ff':'#c3d6f1c0';pen.fill();}
  }
 }
 const el=[...stage.querySelectorAll('.tile')],live=document.querySelector('#feedback');
 const mobile=matchMedia('(max-width: 770px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), mix=(a,b,t)=>a+(b-a)*t;
 const rand=()=>Math.random(),spin=rand()<.5?-1:1;
 const ring=[[0,0],[1,0],[2,0],[2,1],[1,1],[1,2],[2,2],[2,3],[1,3],[1,4],[2,4],[2,5],[1,5],[0,5],[0,4],[0,3],[0,2],[0,1]];
 const mobileOffset=Math.floor(rand()*ring.length), mobileSpin=rand()<.5?-1:1;
 const jitter=(v,n)=>(v%n+n)%n;
 const states=el.map((el,i)=>({el,i,x:0,y:0,padX:0,padY:0,returnX:0,returnY:0,hitX:0,hitY:0,vx:0,vy:0,twist:0,hitAt:-1e9,air:0,key:null,seed:rand()*tau,speed:(.58+rand()*.95)*(rand()<.5?-1:1),bend:.6+rand()*.4}));
 let w=0,h=0,last=0,frame=0,t=0,gesture=null,near=true;
 let mobileLoop=[],mobileLength=0;
 function buildMobileLoop(){mobileLoop=[];mobileLength=0;const cx=w*.5,cy=h*.50,rx=w*.375,ry=h*.41;let before=null;for(let i=0;i<=144;i++){const a=i*tau/144,c=Math.cos(a),q=Math.sin(a),x=cx+rx*Math.sign(c)*Math.pow(Math.abs(c),.66),y=cy+ry*Math.sign(q)*Math.pow(Math.abs(q),.66);if(before)mobileLength+=Math.hypot(x-before.x,y-before.y);before={x,y,d:mobileLength};mobileLoop.push(before)}}
 function loopPoint(d){const target=jitter(d,1)*mobileLength;let lo=0,hi=mobileLoop.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(mobileLoop[m].d<target)lo=m;else hi=m}const a=mobileLoop[lo],b=mobileLoop[hi],f=(target-a.d)/(b.d-a.d||1);return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)}}
 
 function path(s){
  const u=t*s.speed+s.seed;
  if(mobile.matches){
   const p=loopPoint((s.i+mobileOffset)/states.length+mobileSpin*t*.014+Math.sin(u*.32)*.0015);
   return {x:p.x,y:p.y,scale:1+.018*Math.sin(u),rot:1.3*Math.cos(u)};
  }
  const a=spin*(t*.067+Math.sin(t*.056)*.085)+(s.i*tau/states.length)-2.58+.038*Math.sin(u*.39);
  const x=w*.5+(w*.372+9*Math.sin(u*.64))*Math.cos(a)+7*Math.cos(u);
  const y=h*.485+(h*.333+8*Math.cos(u*.56))*Math.sin(a)-h*.039*Math.cos(a)+5*Math.sin(u);
  return {x,y,scale:1+.08*Math.sin(a),rot:-Math.cos(a)*(6+Math.sin(a)*3)+1.2*Math.sin(u)};
 }
 function paint(dt=0){
  if(!w||!h)return;
  for(const s of states){
   if(dt){
    const d=Math.exp(-7.3*dt);
    s.returnX*=d;s.returnY*=d;
    s.air=Math.max(0,s.air-dt);
    const k=s.air>0?0:36,q=Math.exp(-(s.air>0?1.8:5.8)*dt);
    s.vx=(s.vx-k*s.hitX*dt)*q;s.vy=(s.vy-k*s.hitY*dt)*q;
    s.hitX+=s.vx*dt;s.hitY+=s.vy*dt;s.twist*=Math.exp(-4.9*dt);
    if(Math.abs(s.hitX)+Math.abs(s.hitY)+Math.abs(s.vx)+Math.abs(s.vy)<.7)s.el.removeAttribute('data-bumped');
   }
   const p=wander(s,dt)||path(s),drag=gesture?.moved&&gesture.s===s?gesture:null;
   if(dt&&s.el.hasAttribute('data-bumped')&&!drag&&!s.key){
    const rawX=p.x+s.hitX+s.returnX,rawY=p.y+s.hitY+s.returnY;
    if((rawX<s.padX&&s.vx<0)||(rawX>w-s.padX&&s.vx>0)){s.hitX=clamp(rawX,s.padX,w-s.padX)-p.x-s.returnX;s.vx*=-.42;s.air=Math.min(s.air,.24);}
    const low=Math.max(s.padY,mobile.matches?h*.29+s.padY:h*.075+s.padY), high=h-s.padY;
    if((rawY<low&&s.vy<0)||(rawY>high&&s.vy>0)){s.hitY=clamp(rawY,low,high)-p.y-s.returnY;s.vy*=-.42;s.air=Math.min(s.air,.24);}
   }
   const cx=s.key?.x??(drag?drag.x-gesture.offsetX:p.x+s.returnX+s.hitX);
   const cy=s.key?.y??(drag?drag.y-gesture.offsetY:p.y+s.returnY+s.hitY);
   s.x=clamp(cx,s.padX,w-s.padX);s.y=clamp(cy,s.padY,h-s.padY);
   const scale=drag?1.06:p.scale,rot=drag?0:p.rot;
   s.el.style.zIndex=drag||s.key?'30':String(4+Math.round((p.scale-.88)*30));
   s.el.style.transform='translate3d('+s.x.toFixed(2)+'px,'+s.y.toFixed(2)+'px,0) translate(-50%,-50%) perspective(510px) rotateY('+rot.toFixed(2)+'deg) rotateZ('+(drag?0:s.twist).toFixed(2)+'deg) scale('+scale.toFixed(4)+')';
   s.el.classList.add('ready');
  }
  ropes();
 }
 function size(){w=stage.clientWidth;h=stage.clientHeight;buildMobileLoop();for(const s of states){s.padX=s.el.offsetWidth*.54;s.padY=s.el.offsetHeight*.54;const b=s.el.getBoundingClientRect(),i=s.el.querySelector(".icon").getBoundingClientRect();s.ropeX=i.left+i.width*.5-b.left-b.width*.5;s.ropeY=i.top+i.height*.5-b.top-b.height*.5}fitRopes();paint()}
 function run(){if(!frame&&!document.hidden&&near&&!reduced.matches){last=0;frame=requestAnimationFrame(tick)}}
 function tick(now){frame=0;if(!near||document.hidden){last=0;return;}
  {const dt=last?Math.min(.035,(now-last)/1000):1/60;last=now;if(!reduced.matches)t+=dt;paint(dt)}
  if(!reduced.matches)frame=requestAnimationFrame(tick)
 }
 function point(e){const b=stage.getBoundingClientRect();return{x:clamp(e.clientX-b.left,0,w),y:clamp(e.clientY-b.top,0,h)}}
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||gesture)return;
  const s=states.find(s=>s.el===e.target.closest('.tile'));if(!s)return;
  const p=point(e),holder=s.el;
  gesture={id:e.pointerId,s,holder,x:p.x,y:p.y,startX:p.x,startY:p.y,offsetX:s?p.x-s.x:0,offsetY:p.y-s.y,distance:0,moved:false,lastX:p.x,lastY:p.y,lastTs:e.timeStamp,speed:0};
  if(s)s.el.setAttribute('aria-grabbed','true');
  holder.setPointerCapture(e.pointerId);run();
 });
 stage.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return;
  const p=point(e), elapsed=clamp(e.timeStamp-gesture.lastTs,8,66)/1000;
  const speed=Math.hypot(p.x-gesture.lastX,p.y-gesture.lastY)/elapsed;
  gesture.dx=(p.x-gesture.lastX)/elapsed;gesture.dy=(p.y-gesture.lastY)/elapsed;
  gesture.speed=clamp(gesture.speed*.22+speed*.78,0,3200);
  gesture.lastX=p.x;gesture.lastY=p.y;gesture.lastTs=e.timeStamp;
  gesture.x=p.x;gesture.y=p.y;gesture.distance=Math.hypot(p.x-gesture.startX,p.y-gesture.startY);
  if(!gesture.moved&&gesture.distance>6){gesture.moved=true;const a=gesture.s;a.vx=a.vy=a.hitX=a.hitY=a.twist=a.air=0;a.el.removeAttribute('data-bumped');}
  if(gesture.moved){scatter(gesture,p);paint();run()}
 },{passive:true});
 function scatter(g,p){
  if(!g.s||reduced.matches)return;
  const a=g.s,startX=a.x,startY=a.y;
  const endX=clamp(p.x-g.offsetX,a.padX,w-a.padX),endY=clamp(p.y-g.offsetY,a.padY,h-a.padY);
  const mx=endX-startX,my=endY-startY,movement=Math.hypot(mx,my);
  if(movement<1.6||g.speed<32)return;
  const now=performance.now();
  for(const s of states){
   if(s===a||s.key||now-s.hitAt<290)continue;
   const rx=(a.padX+s.padX)*.87,ry=(a.padY+s.padY)*.89;
   const x0=(startX-s.x)/rx,y0=(startY-s.y)/ry,dx=mx/rx,dy=my/ry;
   const f=clamp(-(x0*dx+y0*dy)/(dx*dx+dy*dy||1),0,1);
   if(Math.hypot(x0+dx*f,y0+dy*f)>1)continue;
   let nx=s.x-(startX+mx*f),ny=s.y-(startY+my*f);
   const n=Math.hypot(nx,ny);
   if(n<2){nx=mx/movement;ny=my/movement}else{nx/=n;ny/=n}
   if(nx*mx+ny*my<0&&f<.04)continue;
   const k=clamp(g.speed*(mobile.matches?.64:.81),38,mobile.matches?850:1750);
   if(s.x<1.8*s.padX&&nx<0)nx*=-.72;
   if(s.x>w-1.8*s.padX&&nx>0)nx*=-.72;
   if(s.y<h*.34&&ny<0)ny*=-.72;
   if(s.y>h-1.6*s.padY&&ny>0)ny*=-.72;
   detach(s,k*nx,k*ny);
   s.air=.19+Math.min(.53,g.speed/3100);
   s.twist=clamp((-ny*10+nx*7)*Math.min(1,g.speed/420),-13,13);
   s.hitAt=now;s.el.setAttribute('data-bumped','true');
  }
 }
 function end(e){
  if(gesture?.id!==e.pointerId)return;
  if(gesture.s){const s=gesture.s;s.el.setAttribute('aria-grabbed','false');if(gesture.moved){live.textContent=s.el.dataset.label;if(!reduced.matches){detach(s,gesture.dx*.33||0,gesture.dy*.33||0);}}}
  gesture=null;paint();run()
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(evt,end);
 for(const s of states){
  function done(){if(!reduced.matches&&s.key)detach(s,0,0);s.key=null;s.el.setAttribute('aria-grabbed','false');paint()}
  s.el.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();if(s.key){done();return;}s.key={x:s.x,y:s.y};s.el.setAttribute('aria-grabbed','true');live.textContent=s.el.dataset.label;paint();return}
   if(!s.key)return;
   if(e.key==='Escape'){done();return}
   const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(!d)return;e.preventDefault();
   s.key.x=clamp(s.key.x+d[0],s.padX,w-s.padX);s.key.y=clamp(s.key.y+d[1],s.padY,h-s.padY);paint()
  });
  s.el.addEventListener('blur',()=>{if(s.key)done()});
 }
 document.addEventListener('visibilitychange',run);
 reduced.addEventListener('change',()=>{if(reduced.matches){for(const s of states){s.vx=s.vy=s.hitX=s.hitY=s.returnX=s.returnY=s.twist=s.air=0;s.el.removeAttribute('data-bumped');}paint()}else run()});
 mobile.addEventListener('change',size);
 if('IntersectionObserver' in window)new IntersectionObserver(items=>{near=items[0].isIntersecting;run()},{rootMargin:'60px'}).observe(stage);
 if('ResizeObserver'in window)new ResizeObserver(size).observe(stage);else addEventListener('resize',size,{passive:true});
 size();run();
})();
