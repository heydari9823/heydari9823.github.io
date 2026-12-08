'use strict';
const CACHE='sim-e-hava-offline-v28';
const BASE=new URL(self.registration.scope);
const FALLBACK=['sim-e-hava-offline-v26','sim-e-hava-offline-v25','sim-e-hava-offline-v24','sim-e-hava-offline-v23','sim-e-hava-offline-v22','sim-e-hava-offline-v21','sim-e-hava-offline-v20','sim-e-hava-offline-v19','sim-e-hava-offline-v18','sim-e-hava-offline-v17','sim-e-hava-offline-v16','sim-e-hava-offline-v14','sim-e-hava-offline-v13','sim-e-hava-offline-v12','sim-e-hava-offline-v11','sim-e-hava-offline-v10','sim-e-hava-offline-v9','sim-e-hava-offline-v8','sim-e-hava-offline-v7','sim-e-hava-offline-v6','sim-e-hava-offline-v5'];
const fallback=async key=>{for(const n of FALLBACK){const r=await (await caches.open(n)).match(key);if(r)return r;}};
const files=['./','./offline-button-v28.js','./mirror.html','./cyborg3d.js','./robot3d-NOTICE.txt','./robot3d-expressive.glb','./robot3d-geometry-utils.js','./robot3d-gltf-loader.js','./robot3d-rig-v26.js','./robot3d-three-LICENSE.txt','./robot3d-three.js','./pose_landmarker_lite.task','./vision_bundle.mjs','./hand_landmarker.task','./vision_wasm_internal.js','./vision_wasm_internal.wasm','./vision_wasm_nosimd_internal.js','./vision_wasm_nosimd_internal.wasm'];
const url=p=>new URL(p,BASE).href;
// Cloudflare Pages canonically serves mirror.html as /mirror. Both URLs use the same offline bytes.
const mirrorPaths=new Set([new URL('./mirror.html',BASE).pathname,new URL('./mirror',BASE).pathname]);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{
 if(e.data?.type!=='PREPARE_OFFLINE'||!e.ports?.[0])return;
 const port=e.ports[0];
 e.waitUntil((async()=>{
  try{
   const c=await caches.open(CACHE);
   for(let i=0;i<files.length;i++){
    const item=files[i], u=url(item);
    const stable=/^\.\/(?:vision_bundle\.mjs|vision_wasm_(?:nosimd_)?internal\.(?:js|wasm)|(?:hand_landmarker|pose_landmarker_lite)\.task)$/.test(item);
    const cached=stable?(await c.match(u)||await fallback(u)):null;
    const r=cached||await fetch(u,{cache:'reload',credentials:'same-origin'});
    const canonicalMirror=item==='./mirror.html'&&r.redirected&&r.url===url('./mirror');
    if(!r.ok||(r.redirected&&!canonicalMirror))throw Error('Asset not available');
    await c.put(u,canonicalMirror?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r);
    port.postMessage({done:i+1,total:files.length});
   }
   await c.put(url('./__offline_ready_v28__'),new Response('ready'));
   port.postMessage({ready:true});
  }catch{port.postMessage({error:true});}
 })());
});
self.addEventListener('fetch',e=>{
 const q=e.request, u=new URL(q.url);
 if(q.method!=='GET'||u.origin!==BASE.origin||!u.href.startsWith(BASE.href))return;
 if(q.mode==='navigate'){
  e.respondWith((async()=>{
   try{
    const r=await fetch(q,{signal:AbortSignal.timeout?.(8500)});
    if(r.ok)return r;
    if(r.status<500&&r.status!==408&&r.status!==429)return r;
   }catch{}
   const c=await caches.open(CACHE);
   const key=mirrorPaths.has(u.pathname)?url('./mirror.html'):url('./');
   return await c.match(key)||await fallback(key)||new Response('ابتدا یک‌بار برنامه را آنلاین باز و برای آفلاین ذخیره کنید.',{status:503,headers:{'Content-Type':'text/plain; charset=UTF-8'}});
  })());return;
 }
 if(['./offline-button.js','./offline-button-v6.js','./offline-button-v7.js','./offline-button-v8.js','./offline-button-v9.js','./offline-button-v10.js','./offline-button-v11.js','./offline-button-v12.js','./offline-button-v13.js','./offline-button-v14.js','./offline-button-v16.js','./offline-button-v17.js','./offline-button-v18.js','./offline-button-v19.js','./offline-button-v20.js','./offline-button-v21.js','./offline-button-v22.js','./offline-button-v23.js','./offline-button-v24.js','./offline-button-v25.js','./offline-button-v26.js','./robot3d-rig.js'].some(f=>url(f)===u.href)||files.slice(1).some(f=>url(f)===u.href)){
  e.respondWith((async()=>{
   const c=await caches.open(CACHE);
   return await c.match(q)||await fallback(q)||fetch(q);
  })());
 }
});
