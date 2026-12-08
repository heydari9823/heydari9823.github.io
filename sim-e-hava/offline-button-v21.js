'use strict';
(async()=>{
 const button=document.querySelector('#keepOffline'), status=document.querySelector('#offlineState');
 if(!button||!status||!isSecureContext||!('serviceWorker' in navigator))return;
 button.hidden=false;
 let registration;
 try{registration=await navigator.serviceWorker.register('./sw.js');}
 catch{button.hidden=true;return;}
 const mark=()=>{status.textContent='برای آفلاین ذخیره شد؛ تا وقتی داده‌های این مرورگر پاک نشوند.';button.textContent='ذخیرهٔ دوباره';};
 try{if(await (await caches.open('sim-e-hava-offline-v21')).match(new URL('./__offline_ready_v21__',location.href).href))mark();}catch{}
 button.addEventListener('click',async()=>{
  button.disabled=true; status.textContent='در حال ذخیرهٔ برنامه و مدل دوربین…';
  let timer=0, channel;
  const fail=()=>{clearTimeout(timer);channel?.port1.close();button.disabled=false;status.textContent='ذخیره کامل نشد. اینترنت را بررسی کن و دوباره بزن.';};
  try{
   const active=(await navigator.serviceWorker.ready).active||registration.active;
   if(!active)throw Error('no worker');
   channel=new MessageChannel();
   timer=setTimeout(fail,180000);
   channel.port1.onmessage=({data})=>{
    if(data.error){fail();return;}
    if(data.ready){clearTimeout(timer);channel.port1.close();button.disabled=false;mark();return;}
    if(data.done)status.textContent=`ذخیرهٔ فایل ${data.done.toLocaleString('fa-IR')} از ${data.total.toLocaleString('fa-IR')}…`;
   };
   active.postMessage({type:'PREPARE_OFFLINE'},[channel.port2]);
  }catch{fail();}
 });
})();
