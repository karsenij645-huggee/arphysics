import MarkdownIt from 'markdown-it';

const {escapeHtml}=new MarkdownIt().utils;

export function indexLectures(lectures,matches,paragraphs){
  const videos=new Map();
  const refs=new Map(paragraphs.map(paragraph=>[paragraph.id,paragraph]));
  const linked=new Set();
  for(const video of lectures){
    const {id,title,grade,lesson,duration}=video;
    if(!/^[\w-]{11}$/.test(id)||videos.has(id)||!title?.trim()||(grade!==undefined&&![9,10,11].includes(grade))||
      (lesson!==undefined&&(!Number.isInteger(lesson)||lesson<1))||
      (duration!==undefined&&(!Number.isInteger(duration)||duration<1))){
      throw new Error(`Неверная или повторная видеолекция: ${id}`);
    }
    videos.set(id,video);
  }
  for(const [paragraphId,entries] of Object.entries(matches)){
    if(!refs.has(paragraphId)||!entries.length) throw new Error(`Неверная привязка видеолекции: ${paragraphId}`);
    const seen=new Set();
    for(const {id,focus,start} of entries){
      const video=videos.get(id);
      if(!video||seen.has(id)||(focus!==undefined&&!focus.trim())||
        (start!==undefined&&(!Number.isInteger(start)||start<0||start>=(video?.duration??0)))){
        throw new Error(`Неверная привязка видеолекции: ${paragraphId} → ${id}`);
      }
      seen.add(id);
      linked.add(id);
    }
  }
  for(const id of videos.keys()){
    if(!linked.has(id)) throw new Error(`У лекции нет привязки: ${id}`);
  }
  return {
    forParagraphs(ids){
      const collected=new Map();
      for(const paragraphId of ids){
        for(const {id,focus,start} of matches[paragraphId]??[]){
          if(!collected.has(id)) collected.set(id,{...videos.get(id),matches:[]});
          collected.get(id).matches.push({paragraph:refs.get(paragraphId),focus,start});
        }
      }
      return [...collected.values()];
    },
    coverage(){
      return paragraphs.map(({id,volume,number})=>{
        const entries=matches[id]??[];
        const status=entries.some(entry=>!entry.focus)?'full':entries.length?'partial':'unmatched';
        return {volume,number,status};
      });
    }
  };
}

function watchLink(id,start,label){
  const url=new URL('https://www.youtube.com/watch');
  url.searchParams.set('v',id);
  if(start) url.searchParams.set('t',start+'s');
  return `<a href="${escapeHtml(url.href)}">${label}</a>`;
}

function timestamp(seconds){
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
}

export function renderLectures(videos,{paragraphHref}={}){
  if(!videos.length) return '';
  return `<section class="lectures" id="lectures" aria-labelledby="lectures-title">
    <h2 id="lectures-title">Видеолекции Павла Виктора</h2>
    <ol class="lecture-list">${videos.map(({id,title,grade,lesson,matches})=>{
      const start=paragraphHref?undefined:matches[0].start;
      const details=matches.map(({paragraph,focus,start})=>{
        const paragraphLink=paragraphHref?`<a href="${escapeHtml(paragraphHref(paragraph.id))}">Том ${paragraph.volume}, § ${paragraph.number}</a>`:'';
        const jump=paragraphHref&&start!==undefined?` ${watchLink(id,start,'С '+timestamp(start))}`:'';
        if(!paragraphLink&&!focus) return '';
        return `<li>${paragraphLink}${paragraphLink&&focus?' · ':''}${focus?escapeHtml(focus):''}${jump}</li>`;
      }).join('');
      const metadata=[grade?grade+' класс':'',lesson?'урок '+lesson:''].filter(Boolean).join(' · ');
      return `<li><h3>${escapeHtml(title)}</h3>${metadata?`<p>${metadata}</p>`:''}
        ${details?`<ul class="lecture-matches">${details}</ul>`:''}
        ${watchLink(id,start,'Смотреть на YouTube'+(start===undefined?'':' · '+timestamp(start)))}</li>`;
    }).join('')}</ol>
  </section>`;
}
