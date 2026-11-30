(() => {
  'use strict';
  const slides = new Set(['cover','accounts','talk','audit','library','groups','future']);
  const frame = document.getElementById('presentation');
  const gate = document.getElementById('gate');
  const title = document.getElementById('gate-title');
  const status = document.getElementById('gate-status');
  const form = document.getElementById('link-form');
  const input = document.getElementById('link-value');
  const retry = document.getElementById('retry');
  const edition = {"gzip":"pack/43b737aab79162e111dd40.bin","plain":"pack/4ba2f1526bd26211192faf.bin","images":{"e8d86c2e30821a45":"pack/cfe6c17b649974d70d2b6e.bin","d1314e2599746ffb":"pack/c574d775f43b7b95ca6c64.bin","8995841ca8d37424":"pack/d15e900eda5feaf6e5402b.bin","64f8c9475e8ed40a":"pack/ee67f8e52dc248a5c3b82c.bin","8333a382acca77aa":"pack/d1042f06eb7e57d9200c08.bin","38bc16afedc669d7":"pack/a52ac7b6a92b062c0751c2.bin","7a2ecd8e3c57feda":"pack/b432795f532b9040d5862d.bin","6870e9e24364d429":"pack/a5f325761b0236086b67e4.bin","217a0577c87b7481":"pack/fe129658cf0af329d61d65.bin","c995478f585564ec":"pack/91aa4c1732e55f40cac3ec.bin","9bfa898dc7b0fedb":"pack/51c99d52e2ff0ad548692a.bin","37ffea0214776e2d":"pack/c42235010819bae7e33d64.bin","070ae336003b333e":"pack/b39ff7045d2a2816e9237b.bin","920045658d18a6f9":"pack/aad4210b1ca75ec0e31cb1.bin","f6260e735b05fe1a":"pack/d1741cb3909507fb78e0b4.bin","765369bf14549ff6":"pack/55dff5dd05f3b9ca0d7d20.bin","299de41b7992b75e":"pack/fce079f2d223b7c376ef55.bin","a765e289ed0f94fc":"pack/704425b4dc68c5b3c2daee.bin","221302953f501db4":"pack/aae4263a486ead735b0125.bin","a36db3ff4a4a4993":"pack/ec1d8b8ff062941e54dbae.bin","cb5c660867542965":"pack/236a546ee8d58753f41999.bin","bd224b17f5cc50a4":"pack/a9151792b666cea35fec99.bin","fb6460d4e33f1b95":"pack/8ff9175264b5c72406da01.bin"},"originals":{"feedback":{"file":"pack/830bfc17228f25b18c14b4.bin","mime":"image/png"},"advice":{"file":"pack/ba6c50fa7cf47073ea2faf.bin","mime":"image/png"},"work":{"file":"pack/19013f253a2a898a1dd9b3.bin","mime":"image/png"},"reply":{"file":"pack/fd85e8433ebd07b96755a4.bin","mime":"image/png"}},"document":{"file":"pack/75bf44c7e5974d322c4244.bin","mime":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}};
  let activeKey = '', currentRequest = 0;
  let assetSession = null;
  function stopImages() {
    if(!assetSession)return;
    assetSession.observer?.disconnect();
    assetSession.urls.forEach(url=>URL.revokeObjectURL(url));
    assetSession=null;
  }
  async function getBytes(file) {
    const response=await fetch(file,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('File unavailable');
    return new Uint8Array(await response.arrayBuffer());
  }
  const unlock=(key,bytes)=>crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
  function attached(source) {
    return Boolean(assetSession && activeKey && source===frame.contentWindow && readRoute(location.hash).key===activeKey);
  }
  async function attachment(source, resource) {
    if(!attached(source) || !resource)throw Error('Attachment unavailable');
    const session=assetSession;
    if(!session.attachments.has(resource.file)){
      const pending=(async()=>{
        const buffer=await getBytes(resource.file);
        const clear=await unlock(session.key,buffer);
        if(session!==assetSession)throw Error('Presentation changed');
        const url=URL.createObjectURL(new Blob([clear],{type:resource.mime}));
        session.urls.push(url);return url;
      })();
      session.attachments.set(resource.file,pending);
      pending.catch(()=>session.attachments.delete(resource.file));
    }
    return session.attachments.get(resource.file);
  }
  window.getOriginalEvidence=(name,source)=>attachment(source, Object.hasOwn(edition.originals,name)?edition.originals[name]:null);
  window.getSpeakingDocument=source=>attachment(source,edition.document);
  function watchImages() {
    const session=assetSession, win=frame.contentWindow, doc=frame.contentDocument;
    if(!session || session.observer || !doc)return;
    const load = async img => {
      const id=img.dataset.art;
      if(!Object.hasOwn(edition.images,id)||!img.isConnected)return;
      let promise=session.pending.get(id);
      if(!promise){
        promise=(async()=>{
          let last;
          for(let i=0;i<3;i++){
            try{
              const data=await getBytes(edition.images[id]);
              const clear=await unlock(session.key,data);
              if(assetSession!==session)return null;
              const url=URL.createObjectURL(new Blob([clear],{type:'image/webp'}));
              session.urls.push(url);return url;
            }catch(e){last=e; if(i<2)await new Promise(ok=>setTimeout(ok,600*(i+1)));}
          }
          throw last;
        })();
        session.pending.set(id,promise);
      }
      try{
        const url=await promise;
        if(url && assetSession===session && img.isConnected){img.src=url;img.dataset.artReady='true';session.observer?.unobserve(img);}
      }catch{session.pending.delete(id);}
    };
    if('IntersectionObserver' in win)
      session.observer=new win.IntersectionObserver(entries=>entries.filter(e=>e.isIntersecting).forEach(e=>load(e.target)),{rootMargin:'180px'});
    doc.querySelectorAll('img').forEach(img=>{
      const match=img.getAttribute('src')?.match(/#art-([0-9a-f]+)$/);
      if(!match)return;
      img.dataset.art=match[1];
      if(session.observer)session.observer.observe(img);else load(img);
    });
  }
  function readRoute(hash) {
    const p = new URLSearchParams(hash.replace(/^#/, ''));
    return {key:p.get('k') || '', slide:slides.has(p.get('s')) ? p.get('s') : 'cover',notes:p.get('view')==='script'};
  }
  function showGate(message, canRetry=false) {
    frame.hidden = true; gate.hidden = false;
    title.textContent = '打开现场演示'; status.textContent = message;
    form.hidden = false; retry.hidden = !canRetry;
  }
  function address(key, slide, notes=false) {
    const hash = new URLSearchParams({k:key});
    if (slide !== 'cover') hash.set('s',slide);
    if(notes)hash.set('view','script');
    return '#' + hash.toString();
  }
  window.recordDeckSlide=(source,slide)=>{
    if(attached(source)&&slides.has(slide))history.replaceState(null,'',address(activeKey,slide,readRoute(location.hash).notes));
  };
  window.recordNotesView=(source,visible)=>{
    if(attached(source))history.replaceState(null,'',address(activeKey,readRoute(location.hash).slide,visible));
  };
  async function openRoute() {
    const {key,slide,notes} = readRoute(location.hash);
    const request = ++currentRequest;
    if (!/^[A-Za-z0-9_-]{43}$/.test(key)) {
      activeKey=''; stopImages(); frame.removeAttribute('srcdoc');
      showGate('请使用包含访问标记的完整分享链接。也可以把链接粘贴在下方。');
      return;
    }
    if (activeKey === key && frame.hasAttribute('srcdoc')) {
      frame.contentWindow.postMessage({type:'deck:navigate',slide,notes},location.origin);
      return;
    }
    activeKey=''; stopImages(); frame.hidden=true; gate.hidden=false;
    frame.removeAttribute('srcdoc');
    title.textContent='正在打开现场演示'; status.textContent='正在加载现场画面…'; form.hidden=true; retry.hidden=true;
    let bytes;
    try {
      bytes=await getBytes(typeof DecompressionStream==='function'?edition.gzip:edition.plain);
    } catch {
      if(request===currentRequest)showGate('演示文件暂未加载成功，请重新载入。',true);
      return;
    }
    if (request !== currentRequest) return;
    try {
      if (!crypto.subtle) { showGate('请在支持 HTTPS 的现代浏览器中打开完整链接。'); return; }
      const raw = Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),ch=>ch.charCodeAt(0));
      const handle=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      let clear=await unlock(handle,bytes);
      if(typeof DecompressionStream==='function'){
        const expanded=new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'));
        clear=await new Response(expanded).arrayBuffer();
      }
      if (request !== currentRequest) return;
      activeKey=key; frame.dataset.start=readRoute(location.hash).slide;
      frame.dataset.notes=readRoute(location.hash).notes?'1':'0';
      assetSession={key:handle,urls:[],pending:new Map(),attachments:new Map(),observer:null};
      frame.srcdoc=new TextDecoder().decode(clear);
    } catch {
      if(request===currentRequest)showGate('这条链接未能打开演示。请重新粘贴完整分享链接。');
    }
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==frame.contentWindow || !activeKey || !e.data) return;
    if(e.data.type==='deck:ready') {
      frame.hidden=false;gate.hidden=true;frame.focus();watchImages();
    }
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const value=input.value.trim();
    let supplied='';
    try {
      if (/^[\w-]{43}$/.test(value)) supplied=address(value,'cover');
      else supplied=new URL(value,location.href).hash;
    } catch {}
    const route=readRoute(supplied);
    if (!/^[\w-]{43}$/.test(route.key)) {status.textContent='链接不完整，请复制并粘贴整条分享链接。';return;}
    input.value=''; history.replaceState(null,'',address(route.key,route.slide,route.notes));openRoute();
  });
  retry.addEventListener('click',openRoute);
  window.addEventListener('hashchange',openRoute);
  openRoute();
})();
