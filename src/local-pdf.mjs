const database = new Promise((resolve,reject) => {
  const request = indexedDB.open('arphysics-library',1);
  request.onupgradeneeded = () => request.result.createObjectStore('volumes');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('Library upgrade is blocked'));
});

async function storedPdf(volume,file){
  const db = await database;
  return new Promise((resolve,reject) => {
    const tx = db.transaction('volumes',file?'readwrite':'readonly');
    const store = tx.objectStore('volumes');
    const request = file?store.put(file,volume):store.get(volume);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

export function connectPdf(picker){
  const {pdfVolume:volume} = picker.dataset;
  const input = picker.querySelector('input');
  const status = picker.querySelector('.pdf-status');
  const links = [...document.querySelectorAll(`[href="#${picker.id}"][data-pdf-page]`),
    ...picker.querySelectorAll('[data-pdf-page]')];
  let objectUrl;
  let selected = false;

  function show(file){
    if(objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    for(const link of links){
      link.href = objectUrl+'#page='+link.dataset.pdfPage;
      link.target = '_blank';
      link.rel = 'noopener';
      link.hidden = false;
    }
    status.textContent = 'Подключён PDF: '+file.name;
  }

  function openPicker(){
    picker.open = true;
    input.focus();
  }

  for(const link of links){
    link.addEventListener('click',event=>{
      if(objectUrl) return;
      event.preventDefault();
      openPicker();
    });
  }
  if(location.hash==='#'+picker.id) openPicker();

  storedPdf(volume).then(file=>{
    if(file&&!selected) show(file);
  }).catch(()=>{});

  input.addEventListener('change',async ()=>{
    const file = input.files[0];
    if(!file) return;
    try {
      const signature = await file.slice(0,5).text();
      if(input.files[0]!==file) return;
      if(signature!=='%PDF-'){
        status.textContent = 'Выберите файл в формате PDF.';
        return;
      }
      selected = true;
      show(file);
      try {
        await storedPdf(volume,file);
      } catch {
        if(input.files[0]===file) status.textContent += '. Браузер не сохранил файл для других страниц.';
      }
    } catch {
      if(input.files[0]===file) status.textContent = 'Не удалось прочитать файл. Выберите его ещё раз.';
    }
  });
}
