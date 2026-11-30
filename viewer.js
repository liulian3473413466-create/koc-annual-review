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
  const edition = 'edition-89cf4ac9ac70f8bc1373.bin';
  let activeKey = '', currentRequest = 0;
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
      activeKey=''; frame.removeAttribute('srcdoc');
      showGate('请使用包含访问标记的完整分享链接。也可以把链接粘贴在下方。');
      return;
    }
    if (activeKey === key && frame.hasAttribute('srcdoc')) {
      frame.contentWindow.postMessage({type:'deck:navigate',slide},location.origin);
      return;
    }
    activeKey=''; frame.hidden=true; gate.hidden=false;
    frame.removeAttribute('srcdoc');
    title.textContent='正在打开现场演示'; status.textContent='正在加载现场画面…'; form.hidden=true; retry.hidden=true;
    let bytes;
    try {
      const response = await fetch(edition,{credentials:'omit',referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error();
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch {
      if(request===currentRequest)showGate('演示文件暂未加载成功，请重新载入。',true);
      return;
    }
    if (request !== currentRequest) return;
    try {
      if (!crypto.subtle) { showGate('请在支持 HTTPS 的现代浏览器中打开完整链接。'); return; }
      const raw = Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),ch=>ch.charCodeAt(0));
      const handle=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},handle,bytes.slice(12));
      if (request !== currentRequest) return;
      activeKey=key; frame.dataset.start=readRoute(location.hash).slide;
      frame.srcdoc=new TextDecoder().decode(clear);
    } catch {
      if(request===currentRequest)showGate('这条链接未能打开演示。请重新粘贴完整分享链接。');
    }
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==frame.contentWindow || !activeKey || !e.data) return;
    if(e.data.type==='deck:ready') {
      frame.hidden=false;gate.hidden=true;frame.focus();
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
