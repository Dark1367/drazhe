'use strict';
// Отдельный поток: складывает жемчуг в формы и расшифровывает картинки, чтобы страница в это время не замирала.
// main.js шлёт задания по одному. Нет такого потока в браузере, всё то же делается на странице
importScripts(...['pack','pearls','shapes'].map(f=>f+'.js'+self.location.search));
onmessage=async({data:m})=>{
  if(m.init){let ok=false;try{P.init(m.init);const a=new Field(0,0,22,24,1).draw(g=>digit(g,'7',0,22,.03)).area();ok=a>150&&a<230}catch(e){}postMessage({ok});return}
  if(m.pic){try{const r=await fetch(m.pic);if(!r.ok)throw 0;const b=await createImageBitmap(await r.blob(),m.o);postMessage({id:m.id,v:b},[b])}catch(e){postMessage({id:m.id})}return}
  let f;try{const L=m.L;L.cam=camera(L.a,L.D);P.scale(L.U);f=Shapes[m.call[0]](L,...m.call.slice(1))}catch(e){}
  postMessage({id:m.id,v:f},f?[f.x,f.y,f.z,f.c,f.zone,f.kind].map(a=>a.buffer):[])};
