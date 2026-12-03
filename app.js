import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
pdfjsLib.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
var BOOKS=[];
var ZMIN=0.6,ZMAX=4;
function $(s){return document.querySelector(s)}
function ls(k,d){try{var v=localStorage.getItem('mf_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}
function ss(k,v){try{localStorage.setItem('mf_'+k,JSON.stringify(v))}catch(e){}}
var tt;function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2600)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var IMPS=[];
function imports(){return IMPS}
function idb(){return new Promise(function(res,rej){var r=indexedDB.open('malafati',1);r.onupgradeneeded=function(){r.result.createObjectStore('files')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function idbTx(db,mode,fn){return new Promise(function(res,rej){var t=db.transaction('files',mode),s=t.objectStore('files'),out=fn(s);t.oncomplete=function(){res(out&&out.result!==undefined?out.result:out)};t.onerror=function(){rej(t.error)}})}
function idbList(){return idb().then(function(db){return new Promise(function(res,rej){var out=[],c=db.transaction('files').objectStore('files').openCursor();c.onsuccess=function(){if(c.result){out.push(c.result.value);c.result.continue()}else res(out)};c.onerror=function(){rej(c.error)}})})}
function idbPut(v){return idb().then(function(db){return idbTx(db,'readwrite',function(s){return s.put(v,v.name)})})}
function idbDel(name){return idb().then(function(db){return idbTx(db,'readwrite',function(s){return s.delete(name)})})}
function idbGet(name){return idb().then(function(db){return new Promise(function(res,rej){var g=db.transaction('files').objectStore('files').get(name);g.onsuccess=function(){res(g.result)};g.onerror=function(){rej(g.error)}})})}

function renderShelf(){
 var h='<div class="top"><h1>ملفاتي</h1></div><div class="wrap">';
 h+='<div class="notice">أضف ملفات PDF من جهازك؛ تُحفظ في متصفحك ولا تُرفع إلى أي خادم.</div>';
 var im=imports();
 if(im.length){
  h+='<h2>ملفات أضفتها</h2>';
  im.forEach(function(f){
   var p=ls('pos_imp_'+f.name,1);
   h+='<button class="file" data-i="'+esc(f.name)+'"><span class="ic">📄</span><span class="n">'+esc(f.title)+'<small>ملف PDF</small></span>'+(p>1?'<span class="pg">متابعة من ص '+p+'</span>':'')+'<span class="rm" data-rm="'+esc(f.name)+'">حذف</span></button>';
  });
 }else{
  h+='<div class="notice" style="text-align:center">لا توجد ملفات بعد. أضف أول ملف PDF من الزر بالأسفل.</div>';
 }
 h+='<button class="add" id="addb">＋ إضافة ملف PDF من جهازك</button>';
 h+='<input type="file" id="fpick" accept="application/pdf,.pdf" style="display:none">';
 h+='<div class="credit">إعداد: بهي الدين</div></div>';
 $('#app').innerHTML=h;
 document.querySelectorAll('[data-i]').forEach(function(e){e.onclick=function(ev){
  if(ev.target.getAttribute&&ev.target.getAttribute('data-rm'))return;
  openImp(e.getAttribute('data-i'))}});
 document.querySelectorAll('[data-rm]').forEach(function(e){e.onclick=function(ev){ev.stopPropagation();var n=e.getAttribute('data-rm');if(confirm('حذف «'+n.replace(/\.pdf$/i,'')+'» من المكتبة؟')){idbDel(n).then(function(){IMPS=IMPS.filter(function(x){return x.name!==n});renderShelf()})}}});
 $('#addb').onclick=function(){$('#fpick').click()};
 $('#fpick').addEventListener('change',function(e){
  var f=e.target.files[0];e.target.value='';if(!f)return;
  var name=f.name.replace(/[\\/:*?"<>|]/g,'_');
  if(!/\.pdf$/i.test(name))name+='.pdf';
  var base=name.replace(/\.pdf$/i,''),n2=name,i=2;
  while(IMPS.some(function(x){return x.name===n2})){n2=base+'-'+i+'.pdf';i++}
  idbPut({name:n2,title:n2.replace(/\.pdf$/i,''),blob:f}).then(function(){
   IMPS.push({name:n2,title:n2.replace(/\.pdf$/i,'')});renderShelf();toast('تمت إضافة الملف');
  }).catch(function(){toast('تعذرت إضافة الملف')});
 });
}

/* ---------- reader (jawhar style) ---------- */
var curDoc=null,curId=null,curTitle='',zoom=1,curPage=1,io=null,saveT=null,viewerEl=null;
function openImp(name){
 openReader('imp_'+name,name.replace(/\.pdf$/i,''),'ملفك المضاف',async function(){
  var v=await idbGet(name);
  if(!v||!v.blob)throw new Error('not found in storage: '+name);
  var buf=await v.blob.arrayBuffer();
  return new Uint8Array(buf);
 });
}
async function openReader(id,title,sub,getData){
 curId=id;curTitle=title;
 var v=document.createElement('div');v.id='viewer';viewerEl=v;
 v.innerHTML='<div class="vt"><button id="vx" aria-label="إغلاق">✕</button><button id="vd" aria-label="الوضع الليلي" title="الوضع الليلي">🌙</button><button id="vs" aria-label="وضع القراءة" title="وضع القراءة">📖</button><button id="vf" aria-label="ملء الشاشة" title="ملء الشاشة"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><div class="tt">'+esc(title)+'<small>'+esc(sub||'')+'</small></div></div>'
 +'<div id="pages"><div id="pgin"><div class="vload">جارٍ التحميل…</div></div></div>'
 +'<div class="vb"><span class="hint">اسحب بإصبعين للتكبير والتصغير</span><span class="sp"></span><button id="vn" aria-label="التالي">‹</button><span class="pgi"><input id="vi" type="number" min="1" inputmode="numeric" value="1"><span id="vt2">/ …</span></span><button id="vv" aria-label="السابق">›</button></div>';
 document.body.appendChild(v);
 history.pushState({r:1},'');
 if(ls('dark',false))v.classList.add('dark');
 if(ls('sepia',false)&&!v.classList.contains('dark'))v.classList.add('sepia');
 $('#vs').onclick=function(){v.classList.toggle('sepia');var on=v.classList.contains('sepia');if(on){v.classList.remove('dark');ss('dark',false)}ss('sepia',on);toast(on?'وضع القراءة: لون ورقي مريح للعين':'تم إيقاف وضع القراءة')};
 $('#vd').onclick=function(){v.classList.toggle('dark');v.classList.remove('sepia');ss('sepia',false);ss('dark',v.classList.contains('dark'))};
 var fsOn=async function(){v.classList.add('immersive');try{var el=document.documentElement;var rf=el.requestFullscreen||el.webkitRequestFullscreen;if(rf)await rf.call(el)}catch(e){}};
 var fsOff=function(){v.classList.remove('immersive');try{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}}catch(e){}};
 $('#vf').onclick=function(){v.classList.contains('immersive')?fsOff():fsOn()};
 $('#vx').onclick=function(){history.back()};
 v._fsOff=fsOff;
 var xb=document.createElement('button');xb.id='vfx';xb.textContent='✕ خروج من ملء الشاشة';xb.onclick=fsOff;v.appendChild(xb);
 try{
  var buf=await getData();
  curDoc=await pdfjsLib.getDocument({data:buf}).promise;
  zoom=ls('zoom',1);curPage=1;await layoutPages();
  $('#vt2').textContent='/ '+curDoc.numPages;$('#vi').max=curDoc.numPages;
  $('#vn').onclick=function(){gotoPage(curPage+1)};
  $('#vv').onclick=function(){gotoPage(curPage-1)};
  $('#vi').onchange=function(e){gotoPage(parseInt(e.target.value)||1)};
  var box=$('#pages');
  box.addEventListener('scroll',function(){var h=pageH();if(!h)return;var n=Math.min(curDoc.numPages,Math.max(1,Math.floor((box.scrollTop+box.clientHeight/3-8)/h)+1));if(n!==curPage){curPage=n;$('#vi').value=n;saveSoon()}},{passive:true});
  pinch(box);
  var sp=ls('pos_'+id,1);if(sp>1&&sp<=curDoc.numPages){gotoPage(sp);toast('رجعت لآخر صفحة قرأتها: '+sp)}
 }catch(e){
  var m=String(e&&e.message||e||'خطأ غير معروف');
  $('#pgin').innerHTML='<div class="vload">تعذر فتح الملف<br><small dir="ltr" style="opacity:.75;font-size:12px;word-break:break-all">'+esc(m)+'</small></div>';
 }
}
function closeReader(){
 var v=viewerEl;if(!v)return;
 saveNow();v._fsOff&&v._fsOff();
 io&&io.disconnect();curDoc&&curDoc.destroy();curDoc=null;
 v.remove();viewerEl=null;
 renderShelf();
}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(saveNow,600)}
function saveNow(){clearTimeout(saveT);if(curId&&curDoc)ss('pos_'+curId,curPage)}
function pageH(){var p=document.querySelector('#pgin .pg');return p?p.offsetHeight+10:0}
function gotoPage(n){if(!curDoc)return;n=Math.min(curDoc.numPages,Math.max(1,n));curPage=n;$('#vi').value=n;$('#pages').scrollTop=(n-1)*pageH()}
async function setZoom(z,an){
 z=Math.min(ZMAX,Math.max(ZMIN,z));if(Math.abs(z-1)<.08)z=1;if(Math.abs(z-zoom)<.001||!curDoc)return;
 var box=$('#pages');var r=z/zoom;
 var cx=an?an.cx:box.clientWidth/2,cy=an?an.cy:box.clientHeight/2;
 var x0=box.scrollLeft+cx,y0=box.scrollTop+cy;
 var h=pageH();var frac=h?(y0/h):0;
 zoom=z;ss('zoom',z);await layoutPages();
 box.scrollLeft=x0*r-cx;box.scrollTop=frac*pageH()-cy;
}
async function layoutPages(){
 var box=$('#pages');var doc=curDoc;if(!doc)return;
 io&&io.disconnect();var inn=$('#pgin');inn.innerHTML='';
 var p1=await doc.getPage(1);var vp1=p1.getViewport({scale:1});var baseRatio=vp1.height/vp1.width;
 var fit=Math.min(box.clientWidth-12,980);
 var W=fit*zoom,H=W*baseRatio;
 inn.style.width=(W+12>box.clientWidth+1)?(W+12)+'px':'100%';
 io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){renderPage(e.target,doc)}else{var c=e.target.querySelector('canvas');if(c)c.remove();e.target.dataset.r=''}})},{root:box,rootMargin:'1500px 0px'});
 for(var i=1;i<=doc.numPages;i++){
  var d=document.createElement('div');d.className='pg';d.dataset.n=i;d.style.width=W+'px';d.style.height=H+'px';
  d.innerHTML='<span class="pgn">'+i+'</span>';inn.appendChild(d);io.observe(d);
 }
}
async function renderPage(el,doc){
 if(el.dataset.r)return;el.dataset.r='1';
 try{
  var p=await doc.getPage(+el.dataset.n);var W=parseFloat(el.style.width);
  var base=p.getViewport({scale:1});var dpr=Math.min(Math.max(window.devicePixelRatio||1,1.5),2.5);
  var vp=p.getViewport({scale:W/base.width*dpr});
  var c=document.createElement('canvas');c.setAttribute('dir','ltr');c.width=vp.width;c.height=vp.height;
  await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  if(doc===curDoc&&el.dataset.r)el.prepend(c);
 }catch(e){el.dataset.r=''}
}
function pinch(box){
 var d0=0,z0=1,sc=1,an=null,lastTap=0,lx=0,ly=0;
 var inn=function(){return $('#pgin')};
 var dist=function(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)};
 var anchor=function(x,y){var b=box.getBoundingClientRect();return {cx:x-b.left,cy:y-b.top}};
 box.addEventListener('touchstart',function(e){
  if(e.touches.length===2){
   d0=dist(e.touches);z0=zoom;sc=1;
   an=anchor((e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2);
   inn().style.transformOrigin=(box.scrollLeft+an.cx)+'px '+(box.scrollTop+an.cy)+'px';
   inn().style.willChange='transform';
  }
 },{passive:true});
 box.addEventListener('touchmove',function(e){
  if(e.touches.length===2&&d0){e.preventDefault();sc=Math.min(ZMAX/z0,Math.max(ZMIN/z0,dist(e.touches)/d0));inn().style.transform='scale('+sc+')'}
 },{passive:false});
 box.addEventListener('touchend',function(e){
  if(d0&&e.touches.length<2){var z=z0*sc;d0=0;inn().style.transform='';inn().style.willChange='';setZoom(z,an);lastTap=0;return}
  if(e.touches.length===0&&e.changedTouches.length===1){
   var t=e.changedTouches[0],now=Date.now();
   if(now-lastTap<300&&Math.hypot(t.clientX-lx,t.clientY-ly)<30){setZoom(zoom>1.05?1:2.2,anchor(t.clientX,t.clientY));lastTap=0}
   else{lastTap=now;lx=t.clientX;ly=t.clientY}
  }
 },{passive:true});
 box.addEventListener('wheel',function(e){if(e.ctrlKey){e.preventDefault();setZoom(zoom*(e.deltaY<0?1.15:1/1.15),anchor(e.clientX,e.clientY))}},{passive:false});
}
window.onpopstate=function(){if(viewerEl)closeReader()};
document.addEventListener('keydown',function(e){if(!viewerEl)return;if(e.key==='ArrowLeft')gotoPage(curPage+1);if(e.key==='ArrowRight')gotoPage(curPage-1)});
idbList().then(function(l){IMPS=l||[];renderShelf()}).catch(function(){renderShelf()});
