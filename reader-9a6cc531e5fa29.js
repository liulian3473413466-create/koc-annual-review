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
  const edition = {"gzip":"pack/6be03d631daeb36f9e1695.bin","plain":"pack/85637972d646891d52b1e9.bin","images":{"e8d86c2e30821a45":"pack/cfe6c17b649974d70d2b6e.bin","d1314e2599746ffb":"pack/c574d775f43b7b95ca6c64.bin","8995841ca8d37424":"pack/d15e900eda5feaf6e5402b.bin","64f8c9475e8ed40a":"pack/ee67f8e52dc248a5c3b82c.bin","8333a382acca77aa":"pack/d1042f06eb7e57d9200c08.bin","38bc16afedc669d7":"pack/a52ac7b6a92b062c0751c2.bin","7a2ecd8e3c57feda":"pack/b432795f532b9040d5862d.bin","6870e9e24364d429":"pack/a5f325761b0236086b67e4.bin","217a0577c87b7481":"pack/fe129658cf0af329d61d65.bin","c995478f585564ec":"pack/91aa4c1732e55f40cac3ec.bin","9bfa898dc7b0fedb":"pack/51c99d52e2ff0ad548692a.bin","37ffea0214776e2d":"pack/c42235010819bae7e33d64.bin","bb52c855b5d1c1ef":"pack/f759e5f71cd6ee02903210.bin","c038d4a86210d40e":"pack/630edb4b6b41a371dd2d91.bin","4f8fa07e643eab61":"pack/234e13059b21c5d0b3b09a.bin","e552e82076a96947":"pack/c69be6eabc1a0af31f7a58.bin","82f9684d1907a135":"pack/45686ec1984e90be775865.bin","8a26c7e7b00f9c86":"pack/21a471073fc0a0e5d680c2.bin","5b08302cb46ab75b":"pack/4bf6ece5de1415f3856714.bin"}};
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
    return {key:p.get('k') || '', slide:slides.has(p.get('s')) ? p.get('s') : 'cover'};
  }
  function showGate(message, canRetry=false) {
    frame.hidden = true; gate.hidden = false;
    title.textContent = '打开现场演示'; status.textContent = message;
    form.hidden = false; retry.hidden = !canRetry;
  }
  function address(key, slide) {
    const hash = new URLSearchParams({k:key});
    if (slide !== 'cover') hash.set('s',slide);
    return '#' + hash.toString();
  }
  async function openRoute() {
    const {key,slide} = readRoute(location.hash);
    const request = ++currentRequest;
    if (!/^[A-Za-z0-9_-]{43}$/.test(key)) {
      activeKey=''; stopImages(); frame.removeAttribute('srcdoc');
      showGate('请使用包含访问标记的完整分享链接。也可以把链接粘贴在下方。');
      return;
    }
    if (activeKey === key && frame.hasAttribute('srcdoc')) {
      frame.contentWindow.postMessage({type:'deck:navigate',slide},location.origin);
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
      assetSession={key:handle,urls:[],pending:new Map(),observer:null};
      frame.srcdoc=new TextDecoder().decode(clear);
    } catch {
      if(request===currentRequest)showGate('这条链接未能打开演示。请重新粘贴完整分享链接。');
    }
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==frame.contentWindow || !activeKey || !e.data) return;
    if(e.data.type==='deck:ready') {
      frame.hidden=false;gate.hidden=true;frame.focus();watchImages();
    } else if(e.data.type==='deck:slide' && slides.has(e.data.slide)) {
      history.replaceState(null,'',address(activeKey,e.data.slide));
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
    input.value=''; history.replaceState(null,'',address(route.key,route.slide));openRoute();
  });
  retry.addEventListener('click',openRoute);
  window.addEventListener('hashchange',openRoute);
  openRoute();
})();
