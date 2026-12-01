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
  const edition = {"gzip":"pack/76e83ec97a6d5452493077.bin","plain":"pack/bfcf99f2db00b6543967e1.bin","images":{"e8d86c2e30821a45":"pack/cfe6c17b649974d70d2b6e.bin","d1314e2599746ffb":"pack/c574d775f43b7b95ca6c64.bin","8995841ca8d37424":"pack/d15e900eda5feaf6e5402b.bin","64f8c9475e8ed40a":"pack/ee67f8e52dc248a5c3b82c.bin","8333a382acca77aa":"pack/d1042f06eb7e57d9200c08.bin","38bc16afedc669d7":"pack/a52ac7b6a92b062c0751c2.bin","7a2ecd8e3c57feda":"pack/b432795f532b9040d5862d.bin","6870e9e24364d429":"pack/a5f325761b0236086b67e4.bin","217a0577c87b7481":"pack/fe129658cf0af329d61d65.bin","c995478f585564ec":"pack/91aa4c1732e55f40cac3ec.bin","9bfa898dc7b0fedb":"pack/51c99d52e2ff0ad548692a.bin","37ffea0214776e2d":"pack/c42235010819bae7e33d64.bin","070ae336003b333e":"pack/b39ff7045d2a2816e9237b.bin","920045658d18a6f9":"pack/aad4210b1ca75ec0e31cb1.bin","f6260e735b05fe1a":"pack/d1741cb3909507fb78e0b4.bin","765369bf14549ff6":"pack/55dff5dd05f3b9ca0d7d20.bin","299de41b7992b75e":"pack/fce079f2d223b7c376ef55.bin","a765e289ed0f94fc":"pack/704425b4dc68c5b3c2daee.bin","221302953f501db4":"pack/aae4263a486ead735b0125.bin","a36db3ff4a4a4993":"pack/ec1d8b8ff062941e54dbae.bin","cb5c660867542965":"pack/236a546ee8d58753f41999.bin","bd224b17f5cc50a4":"pack/a9151792b666cea35fec99.bin","fb6460d4e33f1b95":"pack/8ff9175264b5c72406da01.bin"},"originals":{"feedback":{"file":"pack/830bfc17228f25b18c14b4.bin","mime":"image/png"},"advice":{"file":"pack/ba6c50fa7cf47073ea2faf.bin","mime":"image/png"},"work":{"file":"pack/19013f253a2a898a1dd9b3.bin","mime":"image/png"},"reply":{"file":"pack/fd85e8433ebd07b96755a4.bin","mime":"image/png"}},"document":{"file":"pack/63df6391936e738085956f.bin","mime":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},"preload":{"file":"pack/a371b50da02be2c58bc14c.bin","bytes":4300899,"images":27}};
  let activeKey = '', currentRequest = 0;
  let assetSession = null;
  const meter=document.createElement('progress');
  meter.id='load-progress';meter.max=100;meter.value=0;meter.hidden=true;
  meter.setAttribute('aria-label','准备演示进度');
  status.after(meter);
  function stopImages(){
    if(!assetSession)return;
    assetSession.urls.forEach(url=>URL.revokeObjectURL(url));assetSession=null;
  }
  async function getBytes(file,progress){
    const response=await fetch(file,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('File unavailable');
    if(!response.body||!progress)return new Uint8Array(await response.arrayBuffer());
    const reader=response.body.getReader(),blocks=[];
    let length=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      length+=value.length;blocks.push(value);progress(length);
    }
    const data=new Uint8Array(length);let offset=0;
    for(const block of blocks){data.set(block,offset);offset+=block.length;}
    return data;
  }
  const unlock=(key,bytes)=>crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
  function attached(source){
    return Boolean(assetSession && activeKey && source===frame.contentWindow && readRoute(location.hash).key===activeKey);
  }
  function attachment(source,id){
    if(!attached(source)||!assetSession.media.has(id))return Promise.reject(Error('Attachment unavailable'));
    return Promise.resolve(assetSession.media.get(id));
  }
  window.getOriginalEvidence=(name,source)=>attachment(source,'original-'+name);
  window.getSpeakingDocument=source=>attachment(source,'document');
  function showProgress(request,value,message){
    if(request!==currentRequest)return;
    meter.hidden=false;meter.value=value;
    if(status.textContent!==message)status.textContent=message;
  }
  async function unpackMedia(key,bytes,request){
    const session={media:new Map(),ids:new Map(),urls:[],decoded:[]};
    try{
      const clear=await unlock(key,bytes);
      const header=new DataView(clear).getUint32(0);
      const table=JSON.parse(new TextDecoder().decode(new Uint8Array(clear,4,header)));
      let offset=header+4,done=0;
      const jobs=[];
      for(const [id,n,mime] of table){
        if(!Number.isSafeInteger(n)||n<=0||offset+n>clear.byteLength||session.media.has(id))throw Error('Invalid media');
        const url=URL.createObjectURL(new Blob([new Uint8Array(clear,offset,n)],{type:mime}));
        offset+=n;session.urls.push(url);session.media.set(id,url);session.ids.set(url,id);
        if(mime.startsWith('image/'))jobs.push(url);
      }
      if(offset!==clear.byteLength||jobs.length!==edition.preload.images||!session.media.has('document'))throw Error('Incomplete media');
      for(const id of Object.keys(edition.images))if(!session.media.has(id))throw Error('Missing image');
      for(const id of Object.keys(edition.originals))if(!session.media.has('original-'+id))throw Error('Missing original');
      let cursor=0;
      async function decode(){
        while(cursor<jobs.length){
          const im=new Image();im.src=jobs[cursor++];await im.decode();session.decoded.push(im);
          if(request!==currentRequest)throw Error('Superseded');
          done++;showProgress(request,85+14*done/jobs.length,'正在准备高清画面　'+done+' / '+jobs.length);
        }
      }
      await Promise.all(Array.from({length:4},decode));
      return session;
    }catch(error){session.urls.forEach(url=>URL.revokeObjectURL(url));throw error;}
  }
  function readRoute(hash) {
    const p = new URLSearchParams(hash.replace(/^#/, ''));
    const slide=slides.has(p.get('s'))?p.get('s'):'cover';
    const notes=p.get('view')==='script';
    const mode=notes?'':allowedMode(slide,p.get('mode'));
    return {key:p.get('k') || '',slide,notes,mode,station:mode==='3d'?stationNumber(p.get('step')):0};
  }
  function allowedMode(slide,mode) {
    return (slide==='talk' && mode==='3d') || (slide==='audit' && mode==='audit3d') ? mode : '';
  }
  function stationNumber(step) {
    return /^[1-4]$/.test(String(step)) ? Number(step)-1 : 0;
  }
  function showGate(message, canRetry=false) {
    frame.hidden = true; gate.hidden = false;meter.hidden=true;
    title.textContent = '打开现场演示'; status.textContent = message;
    form.hidden = false; retry.hidden = !canRetry;
  }
  function address(key, slide, notes=false, mode='', station=0) {
    const hash = new URLSearchParams({k:key});
    if (slide !== 'cover') hash.set('s',slide);
    if(notes)hash.set('view','script');
    else if(allowedMode(slide,mode)){
      hash.set('mode',mode);
      if(mode==='3d' && station>0 && station<=3)hash.set('step',String(station+1));
    }
    return '#' + hash.toString();
  }
  window.recordDeckSlide=(source,slide)=>{
    if(!attached(source)||!slides.has(slide))return;
    const route=readRoute(location.hash);
    history.replaceState(null,'',address(activeKey,slide,route.notes,slide===route.slide?route.mode:'',route.station));
  };
  window.recordNotesView=(source,visible)=>{
    if(!attached(source))return;
    const route=readRoute(location.hash);
    if(!visible&&!route.notes)return;
    history.replaceState(null,'',address(activeKey,route.slide,visible));
  };
  window.recordImmersiveView=(source,mode,station=0,owner)=>{
    if(!attached(source))return;
    const route=readRoute(location.hash);
    if(route.notes || (owner && owner!==route.slide) || (mode && !allowedMode(route.slide,mode)))return;
    history.replaceState(null,'',address(activeKey,route.slide,false,mode,station));
  };
  async function openRoute() {
    const {key,slide,notes,mode,station} = readRoute(location.hash);
    const request = ++currentRequest;
    if (!/^[A-Za-z0-9_-]{43}$/.test(key)) {
      activeKey=''; stopImages(); frame.removeAttribute('srcdoc');
      showGate('请使用包含访问标记的完整分享链接。也可以把链接粘贴在下方。');
      return;
    }
    if (activeKey === key && frame.hasAttribute('srcdoc')) {
      frame.contentWindow.postMessage({type:'deck:navigate',slide,notes,mode,station},location.origin);
      return;
    }
    activeKey=''; stopImages(); frame.hidden=true; gate.hidden=false;
    frame.removeAttribute('srcdoc');
    title.textContent='正在准备演示';form.hidden=true;retry.hidden=true;
    showProgress(request,0,'正在载入演示和全部原图…');
    let session;
    try{
      if(!crypto.subtle)throw Error('This page requires HTTPS');
      const raw=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),ch=>ch.charCodeAt(0));
      const handle=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      const [stageBytes,assets]=await Promise.all([
        getBytes(typeof DecompressionStream==='function'?edition.gzip:edition.plain),
        getBytes(edition.preload.file,loaded=>{
          const pct=Math.min(84,Math.floor(84*loaded/edition.preload.bytes));
          showProgress(request,pct,'正在载入演示和全部原图　'+Math.min(100,Math.floor(100*loaded/edition.preload.bytes))+'%');
        })
      ]);
      if(request!==currentRequest)return;
      let clear=await unlock(handle,stageBytes);
      if(typeof DecompressionStream==='function'){
        const stream=new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'));
        clear=await new Response(stream).arrayBuffer();
      }
      session=await unpackMedia(handle,assets,request);
      if(request!==currentRequest){session.urls.forEach(url=>URL.revokeObjectURL(url));return;}
      const route=readRoute(location.hash);
      const markup=new TextDecoder().decode(clear).replace(/data:image\/webp;base64,[A-Za-z0-9+/=]+#art-([0-9a-f]+)/g,(_,id)=>{
        const url=session.media.get(id);
        if(!url)throw Error('Missing image');
        return url;
      });
      assetSession=session;activeKey=key;
      frame.dataset.start=route.slide;frame.dataset.notes=route.notes?'1':'0';
      frame.dataset.mode=route.mode;frame.dataset.station=String(route.station);
      frame.srcdoc=markup;
    }catch{
      if(request!==currentRequest)return;
      if(session && session!==assetSession)session.urls.forEach(url=>URL.revokeObjectURL(url));
      stopImages();activeKey='';showGate('演示资料尚未全部就绪。请检查网络和分享链接，再重新载入。',true);
    }
  }
  window.addEventListener('message',async e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow||!activeKey||e.data?.type!=='deck:ready')return;
    const session=assetSession;
    try{
      const pictures=Array.from(frame.contentDocument.images).filter(img=>session.ids.has(img.src));
      await Promise.all(pictures.map(async img=>{
        const id=session.ids.get(img.src);await img.decode();img.dataset.art=id;img.dataset.artReady='true';
      }));
      if(session!==assetSession)return;
      meter.value=100;frame.hidden=false;gate.hidden=true;frame.focus();
    }catch{if(session===assetSession){stopImages();activeKey='';showGate('画面未全部准备好，请重新载入。',true);}}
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
    input.value=''; history.replaceState(null,'',address(route.key,route.slide,route.notes,route.mode,route.station));openRoute();
  });
  retry.addEventListener('click',openRoute);
  window.addEventListener('hashchange',openRoute);
  openRoute();
})();
