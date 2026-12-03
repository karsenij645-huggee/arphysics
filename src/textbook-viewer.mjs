import {readingRange} from './pdf-reading-range.mjs';

const assets = new URL('./pdfjs/',import.meta.url);
const viewer = document.querySelector('.textbook-viewer');
const volume = viewer.dataset.pdfVolume;
const pages = Number(viewer.dataset.pdfPages);
const starts = viewer.dataset.paragraphStarts.split(',').map(Number);
const fileChoice = viewer.querySelector('.pdf-file-choice');
const input = fileChoice.querySelector('input');
const directLink = viewer.querySelector('.pdf-direct');
const hostedUrl = directLink?.href;
const status = viewer.querySelector('.pdf-status');
const position = viewer.querySelector('.pdf-position');
const sheets = viewer.querySelector('.pdf-sheet-list');
const navigation = viewer.querySelector('.pdf-pages');
let documentPdf;
let renderTask;
let revision = 0;
let busy = false;
let getDocument;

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

async function showPages(){
  const {start,end,previous,next} = readingRange(location.hash,starts,pages);
  position.textContent = start===end?`Страница PDF ${start} из ${pages}`:`Страницы PDF ${start}–${end} из ${pages}`;
  if(directLink) directLink.href = hostedUrl+'#page='+start;
  if(!documentPdf||busy) return true;

  const draw = ++revision;
  renderTask?.cancel();
  for(const canvas of sheets.querySelectorAll('canvas')) canvas.width = canvas.height = 0;
  sheets.replaceChildren();
  navigation.hidden = true;
  for(const [link,destination] of [[navigation.firstElementChild,start>1?previous:null],[navigation.lastElementChild,next]]){
    link.hidden = !destination;
    if(destination) link.href = '#page='+destination;
  }
  let number = start;
  try{
    for(;number<=end;number++){
      const page = await documentPdf.getPage(number);
      if(draw!==revision) return true;
      const original = page.getViewport({scale:1});
      const width = Math.min(viewer.clientWidth,900);
      // Budget memory for the whole visible range, including on high-DPI phones.
      const maxScale = Math.sqrt(12e6/(end-start+1)/(original.width*original.height));
      const scale = Math.min(maxScale,width/original.width*Math.min(devicePixelRatio||1,2));
      const viewport = page.getViewport({scale});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = width+'px';
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label',`Страница PDF ${number}`);
      renderTask = page.render({canvas,viewport});
      await renderTask.promise;
      if(draw!==revision) return true;
      sheets.append(canvas);
      page.cleanup();
    }
    navigation.hidden = false;
    return true;
  }catch{
    if(draw!==revision) return true;
    status.textContent = `Не удалось отобразить страницу ${number}. Выберите PDF этого тома ещё раз.`;
    fileChoice.open = true;
    return false;
  }
}

async function openPdf(file,remember){
  busy = true;
  ++revision;
  renderTask?.cancel();
  input.disabled = true;
  status.textContent = 'Открываем PDF…';
  let task;
  let loaded = false;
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
      status.textContent = `В файле ${pdf.numPages} страниц, а в этом издании их ${pages}. Выберите PDF нужного тома.`;
      await task.destroy();
    }else{
      await documentPdf?.destroy();
      documentPdf = pdf;
      loaded = true;
      status.textContent = file?'Подключён PDF: '+file.name:'';
    }
  }catch(error){
    await task?.destroy().catch(()=>{});
    const reason = error?.status? `Сервер вернул HTTP ${error.status}.`:
      error?.name==='InvalidPDFException'?'Файл повреждён или не является PDF.':
      error?.name==='PasswordException'?'PDF защищён паролем.':
      file?'Браузер не смог прочитать файл.':'Браузер не смог загрузить PDF с сайта.';
    status.textContent = reason+' Выберите PDF этого тома ещё раз.';
  }
  busy = false;
  const shown = loaded&&await showPages();
  if(shown&&remember){
    try{await savedFile(file);}
    catch{status.textContent += ' Браузер не сохранил файл для повторного открытия.';}
  }
  fileChoice.open = !shown;
  input.disabled = false;
  return shown;
}

window.addEventListener('hashchange',()=>{
  window.scrollTo(0,0);
  showPages();
});
showPages();
input.disabled = true;
try{
  const pdfjs = await import('./pdfjs/pdf.min.mjs');
  getDocument = pdfjs.getDocument;
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs',assets).href;
}catch{
  status.textContent = directLink?'Встроенный просмотрщик не загрузился. Откройте PDF-файл по ссылке выше.':
    'Встроенный просмотрщик не загрузился. Перезагрузите страницу и попробуйте снова.';
}
if(getDocument){
  input.addEventListener('change',()=>{
    const file = input.files[0];
    if(file){
      input.value = '';
      openPdf(file,true);
    }
  });
  const saved = await savedFile().catch(()=>null);
  if(!(saved&&await openPdf(saved,false))){
    if(hostedUrl) await openPdf();
    else if(!saved) status.textContent = 'Выберите PDF этого тома. Параграф откроется сразу после выбора.';
  }
  input.disabled = false;
}
