import {cp,mkdir,readdir,readFile,rm,writeFile,access} from 'node:fs/promises';
import {resolve,posix} from 'node:path';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import {parse} from 'parse5';
import {books,paragraphs,sections,topics} from '../content/catalog.mjs';
import {lectures,lectureMatches} from '../content/lectures.mjs';
import {indexLectures,renderLectures} from './lectures.mjs';
import {methods} from '../content/methods.mjs';
import {models} from '../src/models.mjs';

const dist='dist';
const files=new Map();
const md=new MarkdownIt();
const escape=md.utils.escapeHtml;
const topicUrl=id=>`topics/${id}/`;
const paraUrl=id=>`paragraphs/${id}/`;
const volumeUrl=volume=>`books/butikov/v${volume}/`;
const readerUrl=volume=>`reader/v${volume}/`;
const paragraphMap=new Map(paragraphs.map(p=>[p.id,p]));
const topicIds=new Set(topics.map(t=>t.id));
const byParagraph=new Map(paragraphs.map(p=>[p.id,topics.filter(t=>t.refs.includes(p.id))]));
const related=(id,base)=>byParagraph.get(id).map(t=>`<a href="${base+topicUrl(t.id)}">${escape(t.title)}</a>`).join(', ');
const paraTitle=p=>`§ ${p.number}${p.title?' · '+p.title:''}`;
const notes=new Map();
const lectureIndex=indexLectures(lectures,lectureMatches,paragraphs);

function math(source){
  const expressions=[];
  const markup=source.replace(/(\$\$)([\s\S]+?)\$\$|(?<!\\)\$([^\n$]+)\$/g,(_,display,block,inline)=>{
    const id=expressions.push(katex.renderToString((block??inline).trim(),{displayMode:Boolean(display),throwOnError:true,strict:'error'}))-1;
    return display?`\n\nARPHYSICSMATH${id}END\n\n`:`ARPHYSICSMATH${id}END`;
  });
  if (/(?<!\\)\$/.test(markup)) throw new Error('Незакрытая формула');
  return md.render(markup).replace(/<p>ARPHYSICSMATH(\d+)END<\/p>|ARPHYSICSMATH(\d+)END/g,(_,block,inline)=>
    block===undefined?expressions[inline]:`<div class="math-scroll" tabindex="0">${expressions[block]}</div>`);
}

function unique(values,label){
  if(new Set(values).size!==values.length) throw new Error(`Дубли: ${label}`);
}
unique(paragraphs.map(p=>p.id),'параграфы');
unique([...sections,...topics].map(t=>t.id),'темы');
unique(methods.map(m=>m.id),'методы');
unique(models.map(m=>m.id),'модели');
for(const [i,expected] of [50,37,40].entries()){
  const numbers=paragraphs.filter(p=>p.volume===i+1).map(p=>p.number).sort((a,b)=>a-b);
  if(numbers.length!==expected||numbers.some((p,index)=>p!==index+1)) throw new Error(`Нумерация тома ${i+1}`);
}
for(const p of paragraphs){
  const book=books[p.volume-1];
  if(!book||!p.title||!Number.isInteger(p.printPage)||!Number.isInteger(p.pdfPage)||
    p.pdfPage<1||p.pdfPage>book.pdfPages||p.printPage!==p.pdfPage+book.printOffset){
    throw new Error(`Неверная пагинация: ${p.id}`);
  }
}
if(models.length!==40) throw new Error('Каталог должен содержать 40 моделей');
for(const topic of topics){
  unique(topic.refs,topic.id);
  if(topic.refs.some(id=>!paragraphMap.has(id))) throw new Error(`Неверный параграф в теме ${topic.id}`);
}
for(const entry of [...methods,...models]){
  if(!entry.topics.length||entry.topics.some(id=>!topicIds.has(id))) throw new Error(`Неверная тема в записи ${entry.id}`);
}
for(const filename of await readdir('content/notes')){
  if(!filename.endsWith('.md')) continue;
  const id=filename.slice(0,-3);
  if(!paragraphMap.has(id)||!byParagraph.get(id).length) throw new Error(`Конспект без параграфа или темы: ${id}`);
  const source=await readFile(`content/notes/${filename}`,'utf8');
  if(!source.trim()) throw new Error(`Пустой материал: ${id}`);
  let html;
  try {html=math(source);} catch(error){throw new Error(`${filename}: ${error.message}`);}
  notes.set(id,html);
}

function page(path,title,render,{reading=false}={}){
  const base='../'.repeat(path.split('/').filter(Boolean).length);
  files.set(path+`index.html`,`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · Физика</title>
<link rel="stylesheet" href="${base}assets/katex/katex.min.css"><link rel="stylesheet" href="${base}assets/site.css"><script type="module" src="${base}assets/client.mjs"></script></head>
<body${reading?` data-reading="${path}"`:''}><a class="skip" href="#main">К содержанию</a>
<header class="site-header"><div class="wrap header-inner"><a class="brand" href="${base||'./'}"><span class="brand-mark">ƒ</span> Физика</a>
<nav aria-label="Основное меню"><a href="${base}books/">Учебники</a><a href="${base}topics/">Темы физики</a></nav></div></header>
<main id="main" class="wrap">${render(base)}</main>
<footer><div class="wrap">Arsenii <span>Учебный сайт по физике</span></div></footer></body></html>`);
}
const crumb=(href,label)=>`<p class="breadcrumb"><a href="${href}">← ${escape(label)}</a></p>`;
const eyebrow=text=>`<p class="eyebrow">${text}</p>`;
const bookInfo=(book,index,base)=>`<a class="volume-card" href="${base+volumeUrl(index+1)}">${eyebrow('Том '+(index+1))}<strong>${escape(book.title)}</strong><span>${book.count} параграфов →</span></a>`;

page('','Учебный сайт',base=>`<section class="hero"><div>${eyebrow('Arsenii / Учебный проект')}<h1>Физика<span>.</span></h1>
<p>Изучайте физику по темам и учебникам. Меняйте параметры в моделях и смотрите, как ведут себя формулы.</p>
<a class="button" data-resume href="${base}topics/">Продолжить изучение <span aria-hidden="true">↗</span></a></div>
<div class="hero-visual" aria-hidden="true"><svg viewBox="0 0 410 285"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#c3d5ca"/></pattern></defs><rect width="410" height="285" fill="url(#grid)"/><path d="M37 232H371M57 40V247" stroke="#708d7e"/><path d="M57 232 Q191 -118 347 232" fill="none" stroke="#2c755b" stroke-width="4"/><path d="M57 232 Q191 -118 347 232L57 232" fill="#93c6ac" fill-opacity=".24"/><path d="M196 57V232" stroke="#708d7e" stroke-dasharray="4 6"/><circle cx="196" cy="57" r="7" fill="#aa482d"/><text x="362" y="253">x</text><text x="38" y="47">y</text></svg></div></section>
<div class="home-grid"><a class="entry" href="books/"><span class="icon" aria-hidden="true">▤</span><h2>Учебники</h2><p>Три тома Бутикова. Авторы, оглавления и переходы к темам.</p><span>Открыть учебники →</span></a>
<a class="entry" href="topics/"><span class="icon" aria-hidden="true">∿</span><h2>Темы физики</h2><p>Семь разделов, интерактивные графики и олимпиадные методы.</p><span>Открыть темы →</span></a></div>
<section class="start"><h2>Попробуйте модели</h2><div class="quick"><a href="${topicUrl('work')}#force-work">Работа силы по графику →</a><a href="${topicUrl('isoprocesses')}#piston">Газ под поршнем →</a><a href="simulations/">Все симуляции →</a></div></section>`);

page('books/','Учебники',base=>`<h1>Учебники</h1><details class="book-group"><summary><span>Бутиков</span><small>3 тома</small></summary>
<div class="volume-grid">${books.map((b,i)=>bookInfo(b,i,base)).join('')}</div></details>`);

const sourceUrl=(path,base)=>/^https?:\/\//.test(path)?path:base+path;
function textbookHref(volume,pdfPage,base){
  return (base+readerUrl(volume))+`#page=${pdfPage}`;
}
function pdfLink(p,base){
  return `<a class="textbook-link" href="${escape(textbookHref(p.volume,p.pdfPage,base))}" aria-label="Открыть параграф в учебнике: том ${p.volume}, § ${p.number}, страница PDF ${p.pdfPage}">Открыть параграф в учебнике</a>`;
}
for (const [index,book] of books.entries()){
  const volume=index+1;
  const items=paragraphs.filter(p=>p.volume===volume);
  page(volumeUrl(volume),book.title,base=>`${crumb(base+'books/','Учебники')}${eyebrow('Том '+volume)}
  <h1>${escape(book.title)}</h1><p class="lead">${escape(book.authors)}</p>
  <p class="notice">${book.edition?escape(book.edition):'«Физика для углублённого изучения». Пагинация по предоставленной копии.'}</p>
  <p><a class="textbook-link" href="${base+readerUrl(volume)}#page=1">Читать PDF тома</a></p>
  <h2>Оглавление</h2><p>Конспекты: ${items.filter(p=>notes.has(p.id)).length} из ${items.length}</p>
  <ol class="chapter-list">${items.map(p=>`<li><div><a href="${base+paraUrl(p.id)}">${escape(paraTitle(p))}</a><small>${notes.has(p.id)?'Читать конспект':'Конспект готовится'}${p.printPage?' · печ. с. '+p.printPage+' · PDF с. '+p.pdfPage:''}</small></div><div>${pdfLink(p,base)} ${related(p.id,base)}</div></li>`).join('')}</ol>`);
  page(readerUrl(volume),book.title,base=>`${crumb(base+volumeUrl(volume),'Оглавление тома')}
  <h1>${escape(book.title)}</h1>
  <section class="textbook-viewer" data-pdf-volume="${volume}" data-pdf-pages="${book.pdfPages}" data-paragraph-starts="${items.map(p=>p.pdfPage).join(',')}">
    <p class="pdf-position"></p>
    ${book.pdf?`<p><a class="textbook-link pdf-direct" href="${escape(sourceUrl(book.pdf,base))}" target="_blank" rel="noopener">Открыть PDF-файл ↗</a></p>`:''}
    <details class="pdf-file-choice"${book.pdf?'':' open'}>
      <summary>Выбрать свой PDF тома ${volume}</summary>
      <label>Файл учебника <input type="file" accept=".pdf,application/pdf"></label>
    </details>
    <p class="pdf-status" role="status">${book.pdf?'Загружаем PDF…':'Выберите PDF этого тома. Выбор сохранится в этом браузере.'}</p>
    <noscript>Для встроенного просмотра PDF включите JavaScript.</noscript>
    <div class="pdf-sheet-list" aria-label="Страницы учебника"></div>
    <nav class="pdf-pages" aria-label="Страницы PDF" hidden>
      <a data-page-step="-1">← Читать с предыдущего начала</a>
      <a data-page-step="1">Продолжить чтение →</a>
    </nav>
  </section>
  <script type="module" src="${base}assets/textbook-viewer.mjs"></script>`);
  for(const item of items){
    page(paraUrl(item.id),paraTitle(item),base=>`${crumb(base+volumeUrl(volume),book.title)}${eyebrow('Том '+volume)}
    <h1>${escape(paraTitle(item))}</h1><p class="lead">${escape(book.authors)}</p>
    <p>${item.printPage?`Печатная с. ${item.printPage} · PDF с. ${item.pdfPage} ${pdfLink(item,base)}`:'Страницы издания пока не сверены.'}</p>
    <article class="prose">${notes.get(item.id)||'<p class="notice">Конспект появится после сверки с источником.</p>'}</article>
    ${renderLectures(lectureIndex.forParagraphs([item.id]))}
    <section><h2>Связанные темы</h2><p>${related(item.id,base)||'Тема уточняется.'}</p></section>
    <nav class="neighbors" aria-label="Соседние параграфы">
    ${items.filter(p=>p.number===item.number-1||p.number===item.number+1).map(p=>`<a href="${base+paraUrl(p.id)}">${p.number<item.number?'← ':''}§ ${p.number}${p.number>item.number?' →':''}</a>`).join('')}
    </nav>`,{reading:true});
  }
}

page('topics/','Темы физики',base=>`<h1>Темы физики</h1><p class="lead">Раскройте раздел и выберите тему.</p>
<div class="sections">${sections.map(section=>`<details id="${section.id}"><summary>${escape(section.title)}</summary><ul>
${section.topics.map(t=>`<li><a href="${base+topicUrl(t.id)}">${escape(t.title)}</a></li>`).join('')}</ul></details>`).join('')}</div>`);

function simulation(model){
  return `<article class="simulation" data-model="${model.id}" id="${model.id}">
  <h3>${escape(model.title)}</h3><p>${escape(model.hint)}</p><div class="simulation-grid"><div class="controls">
  ${model.choices?`<label>Режим <select>${model.choices.map((label,i)=>`<option value="${i}">${escape(label)}</option>`).join('')}</select></label>`:''}
  ${model.controls.map(({label,min,max,step,value},i)=>{const id=`${model.id}-${i}`;return `<div><label for="${id}">${escape(label)}</label> <output for="${id}"></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;}).join('')}
  <div class="experiment-actions" hidden>
    <button type="button" data-action="start">Запустить</button>
    <button type="button" data-action="pause" disabled>Пауза</button>
    <button type="button" data-action="reset">Сбросить</button>
  </div>
  <p class="experiment-status" role="status"></p>
  </div><div class="experiment-display"><div class="experiment-graph">
    <svg class="plot" viewBox="0 0 520 260" role="img" aria-label="${escape(model.title)}"></svg>
    ${model.id==='fall'?'<div class="fall-track" aria-hidden="true"><span></span></div>':''}
  </div><ul class="legend"></ul>
  ${model.id==='piston'?'<div class="pistons"><div><div class="piston"><span></span></div>Начальный объём</div><div><div class="piston"><span></span></div>Текущий объём</div></div>':''}
  </div></div><ul class="results" aria-label="Текущие измерения"></ul>
  <details class="experiment-summary"><summary>Расчёт для конца опыта</summary><ul class="results"></ul></details>
  <noscript>Для симуляции включите JavaScript.</noscript></article>`;
}

for(const topic of topics){
  const refs=topic.refs.map(id=>paragraphMap.get(id));
  const volumes=[...new Set(refs.map(p=>p.volume))];
  const sims=models.filter(m=>m.topics.includes(topic.id));
  const videos=lectureIndex.forParagraphs(topic.refs);
  const approaches=methods.filter(m=>m.topics.includes(topic.id));
  page(topicUrl(topic.id),topic.title,base=>`${crumb(base+'topics/','Темы физики')}<h1>${escape(topic.title)}</h1>
  <nav class="toc" aria-label="На этой странице">${volumes.map(v=>`<a href="#volume-${v}">Бутиков · Том ${v}</a>`).join('')}
  ${videos.length?'<a href="#lectures">Видеолекции</a>':''}
  ${sims.length?'<a href="#simulations">Симуляции</a>':''}${approaches.length?'<a href="#methods">Олимпиадные методы</a>':''}</nav>
  ${volumes.map(v=>`<section class="author" id="volume-${v}"><h2>${escape(books[v-1].authors)}</h2>
  <p><a href="${base+volumeUrl(v)}">Том ${v}. ${escape(books[v-1].title)}</a></p>
  <ul class="refs">${refs.filter(p=>p.volume===v).map(p=>`<li><a href="${base+paraUrl(p.id)}">${escape(paraTitle(p))}</a> ${pdfLink(p,base)}</li>`).join('')}</ul>
  ${refs.filter(p=>p.volume===v&&notes.has(p.id)).map(p=>`<article class="prose"><h3>${escape(paraTitle(p))}</h3><p>${pdfLink(p,base)}</p>${notes.get(p.id)}</article>`).join('')}</section>`).join('')}
  ${renderLectures(videos,{paragraphHref:id=>base+paraUrl(id)})}
  ${sims.length?`<section id="simulations"><h2>Симуляции</h2>${sims.map(simulation).join('')}</section>`:''}
  ${approaches.length?`<section id="methods"><h2>Олимпиадные методы</h2>${approaches.map(m=>`<article id="${m.id}" class="prose method"><h3>${escape(m.title)}</h3>${math(m.text)}</article>`).join('')}</section>`:''}`,{reading:true});
}

page('simulations/','Симуляции',base=>`${crumb(base,'Главная')}<h1>Симуляции</h1>
<p class="lead">Выберите модель, задайте параметры и запустите опыт.</p>
${sections.map(section=>{
  const sectionModels=models.filter(model=>section.topics.some(topic=>topic.id===model.topics[0]));
  if(!sectionModels.length) return '';
  return `<section><h2>${escape(section.title)}</h2><ul class="plan">${sectionModels.map(model=>
    `<li><a href="${base+topicUrl(model.topics[0])}#${model.id}">${escape(model.title)}</a></li>`).join('')}</ul></section>`;
}).join('')}`);

await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
if ((await readdir('.')).includes('public')) await cp('public',dist,{recursive:true});
await cp('src',dist+'/assets',{recursive:true,filter:path=>!path.endsWith('.test.mjs')});
await cp('node_modules/katex/dist',dist+'/assets/katex',{recursive:true,filter:path=>!path.endsWith('.js')&&!path.endsWith('.mjs')});

const pdfAssets='node_modules/pdfjs-dist';
const pdfDest=dist+'/assets/pdfjs';
await mkdir(pdfDest,{recursive:true});
for(const asset of ['pdf.min.mjs','pdf.worker.min.mjs']){
  await cp(pdfAssets+'/legacy/build/'+asset,pdfDest+'/'+asset);
}
for(const asset of ['wasm','cmaps','standard_fonts','LICENSE']){
  await cp(pdfAssets+'/'+asset,pdfDest+'/'+asset,{recursive:true});
}

const pdfReaderLimits=new Map(books.map((book,index)=>[readerUrl(index+1)+'index.html',book.pdfPages]));
const ids=new Map(), links=new Map();
function walk(node,visit){
  visit(node);
  for(const child of node.childNodes||[]) walk(child,visit);
}
for(const [filename,html] of files){
  const found=[],urls=[];
  walk(parse(html),node=>{
    for(const attribute of node.attrs||[]){
      if(attribute.name==='id') found.push(attribute.value);
      if(['href','src'].includes(attribute.name)) urls.push(attribute.value);
    }
  });
  unique(found,filename);
  ids.set(filename,new Set(found));
  links.set(filename,urls);
}
for(const [filename,urls] of links){
  for(const href of urls){
    const url=new URL(href,'https://example.test/arphysics/'+filename);
    if(url.origin!=='https://example.test') continue;
    if(!url.pathname.startsWith('/arphysics/')) throw new Error(`Ссылка выходит из базового пути: ${filename}: ${href}`);
    let target=url.pathname.slice('/arphysics/'.length);
    if(!target||target.endsWith('/')) target+='index.html';
    if(files.has(target)){
      if(url.hash&&!ids.get(target).has(decodeURIComponent(url.hash.slice(1)))){
        const pdfPage=/^#page=([1-9]\d*)$/.exec(url.hash);
        if(!pdfReaderLimits.has(target)||!pdfPage||Number(pdfPage[1])>pdfReaderLimits.get(target)){
          throw new Error(`Неверный якорь: ${filename}: ${href}`);
        }
      }
    }else{
      try { await access(resolve(dist,target)); } catch { throw new Error(`Битая ссылка: ${filename}: ${href}`); }
    }
  }
}
for(const [filename,content] of files){
  await mkdir(posix.dirname(`${dist}/${filename}`),{recursive:true});
  await writeFile(`${dist}/${filename}`,content);
}
await writeFile(dist+'/.nojekyll','');
const coverage=books.map((book,index)=>{
  const items=paragraphs.filter(p=>p.volume===index+1);
  return {volume:index+1,expected:book.count,ready:items.filter(p=>notes.has(p.id)).map(p=>p.number),missing:items.filter(p=>!notes.has(p.id)).map(p=>p.number)};
});
await writeFile(dist+'/coverage.json',JSON.stringify(coverage,null,2)+'\n');
await writeFile(dist+'/lecture-coverage.json',JSON.stringify({videos:lectures.length,paragraphs:lectureIndex.coverage()},null,2)+'\n');
for(const {volume,ready,expected,missing} of coverage){
  console.log(`Том ${volume}: ${ready.length}/${expected}. Готовы: ${ready.join(', ')||'—'}. Отсутствуют: ${missing.join(', ')||'—'}`);
}
console.log(`${files.size} HTML-страниц, ${paragraphs.length} параграфов, ${models.length}/40 моделей. Ссылки и формулы проверены.`);
