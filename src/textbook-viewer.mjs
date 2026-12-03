import {getDocument,GlobalWorkerOptions} from './pdfjs/pdf.min.mjs';

const assets = new URL('./pdfjs/',import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs',assets).href;

const viewer = document.querySelector('.textbook-viewer');
const volume = viewer.dataset.pdfVolume;
const pages = Number(viewer.dataset.pdfPages);
const input = viewer.querySelector('input');
const directLink = viewer.querySelector('.pdf-direct');
const hostedUrl = directLink?.href;
const status = viewer.querySelector('.pdf-status');
const position = viewer.querySelector('.pdf-position');
const canvas = viewer.querySelector('canvas');
const navigation = viewer.querySelector('.pdf-pages');
let documentPdf;
let renderTask;
let revision = 0;
let busy = false;

function library(){
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open('arphysics-library',1);
    request.onupgradeneeded = ()=>request.result.createObjectStore('volumes');
    request.onsuccess = ()=>resolve(request.result);
    request.onerror = ()=>reject(request.error);
    request.onblocked = ()=>reject(new Error('Library is blocked'));
  });
}

async function savedFile(file){
  const db = await library();
  try{
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction('volumes',file?'readwrite':'readonly');
      const store = tx.objectStore('volumes');
      const request = file?store.put(file,volume):store.get(volume);
      tx.oncomplete = ()=>resolve(request.result);
      tx.onabort = ()=>reject(tx.error);
    });
  }finally{
    db.close();
  }
}

async function showPage(){
  const draw = ++revision;
  const requested = /^#page=([1-9]\d*)$/.exec(location.hash);
  const number = Math.min(Number(requested?.[1]??1),pages);
  position.textContent = `Страница PDF ${number} из ${pages}`;
  if(directLink) directLink.href = hostedUrl+'#page='+number;
  if(!documentPdf||busy) return;
  canvas.hidden = true;
  renderTask?.cancel();
  try{
    const page = await documentPdf.getPage(number);
    if(draw!==revision) return;
    const original = page.getViewport({scale:1});
    const width = Math.min(viewer.clientWidth,900);
    const scale = width/original.width*Math.min(devicePixelRatio||1,2);
    const viewport = page.getViewport({scale});
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.width = width+'px';
    renderTask = page.render({canvas,viewport});
    await renderTask.promise;
    if(draw!==revision) return;
    canvas.setAttribute('aria-label',`Страница PDF ${number}`);
    canvas.hidden = false;
    navigation.hidden = false;
    for(const link of navigation.querySelectorAll('a')){
      const destination = number+Number(link.dataset.pageStep);
      link.hidden = destination<1||destination>pages;
      link.href = '#page='+destination;
    }
  }catch{
    if(draw===revision) status.textContent = 'Не удалось показать страницу PDF.';
  }
}

async function openPdf(file,remember){
  busy = true;
  if(input) input.disabled = true;
  status.textContent = 'Открываем PDF…';
  let task;
  try{
    task = getDocument({
      ...(file?{data:new Uint8Array(await file.arrayBuffer())}:{url:hostedUrl}),
      wasmUrl:new URL('wasm/',assets).href,
      cMapUrl:new URL('cmaps/',assets).href,
      standardFontDataUrl:new URL('standard_fonts/',assets).href,
      isEvalSupported:false
    });
    const pdf = await task.promise;
    if(pdf.numPages!==pages){
      status.textContent = `Ожидается PDF этого издания на ${pages} страниц. Выберите нужный том.`;
      await task.destroy();
      return;
    }
    const previous = documentPdf;
    documentPdf = pdf;
    if(previous){
      renderTask?.cancel();
      await previous.destroy();
    }
    status.textContent = file?'Подключён PDF: '+file.name:'';
    if(remember){
      try{await savedFile(file);}
      catch{status.textContent += '. Браузер сохранил файл только для этой вкладки.';}
    }
  }catch{
    await task?.destroy();
    status.textContent = file?'Не удалось открыть файл. Выберите PDF нужного тома.':'Не удалось загрузить учебник. Попробуйте открыть PDF-файл по ссылке выше.';
  }finally{
    busy = false;
    if(input) input.disabled = false;
    await showPage();
  }
}

window.addEventListener('hashchange',showPage);
showPage();

if(hostedUrl){
  await openPdf();
}else{
  input.addEventListener('change',()=>{
    if(input.files[0]) openPdf(input.files[0],true);
  });
  input.disabled = true;
  try{
    const file = await savedFile();
    if(file) await openPdf(file,false);
  }catch{
    status.textContent = 'Хранилище браузера недоступно. Выберите PDF для этой вкладки.';
  }finally{
    input.disabled = false;
  }
}
