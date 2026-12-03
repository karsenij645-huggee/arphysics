import {models} from './models.mjs';

const reading = document.body.dataset.reading;
try {
  if (reading) localStorage.setItem('arphysics-reading',reading);
  const resume = document.querySelector('[data-resume]');
  const last = localStorage.getItem('arphysics-reading');
  if (resume && last && /^(topics\/[a-z-]+|paragraphs\/v[123]-\d+)\/$/.test(last)) resume.href=last;
} catch {
  // The catalog link still works when storage is unavailable.
}

function openLinkedSection() {
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('.sections details')) target.open=true;
}
openLinkedSection();
window.addEventListener('hashchange',openLinkedSection);

const format = new Intl.NumberFormat('ru',{maximumFractionDigits:2});
const colors=['#146852','#aa482d','#5149a8'];
const ns='http://www.w3.org/2000/svg';

function plot(svg, model) {
  svg.replaceChildren();
  const w=520,h=260,left=66,right=20,top=24,bottom=58;
  const points=model.series.flatMap(series=>series.points);
  const [minX,maxX]=[Math.min(0,...points.map(p=>p[0])),Math.max(0,...points.map(p=>p[0]))];
  const [minY,maxY]=model.yBounds??[Math.min(0,...points.map(p=>p[1])),Math.max(0,...points.map(p=>p[1]))];
  const sx=(w-left-right)/(maxX-minX||1), sy=(h-top-bottom)/(maxY-minY||1);
  const scaleX=model.equal?Math.min(sx,sy):sx;
  const scaleY=model.equal?Math.min(sx,sy):sy;
  const x=value=>left+(value-minX)*scaleX;
  const y=value=>h-bottom-(value-minY)*scaleY;
  function draw(tag, attributes, content) {
    const element=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attributes)) element.setAttribute(name,value);
    if(content) element.textContent=content;
    svg.append(element);
  }
  for(let i=0;i<=4;i++){
    const xValue=minX+(maxX-minX||1)*i/4, yValue=minY+(maxY-minY||1)*i/4;
    const gridX=left+(w-left-right)*i/4, gridY=h-bottom-(h-top-bottom)*i/4;
    draw('path',{d:`M${gridX} ${top}V${h-bottom} M${left} ${gridY}H${w-right}`,stroke:'#dce7e2'});
    if(!model.equal){
      draw('text',{x:gridX,y:h-bottom+19,'text-anchor':'middle'},format.format(xValue));
      draw('text',{x:left-9,y:gridY+4,'text-anchor':'end'},format.format(yValue));
    }
  }
  draw('path',{d:`M${left} ${y(0)}H${w-right} M${x(0)} ${top}V${h-bottom}`,stroke:'#82988d'});
  draw('text',{x:left,y:15},model.y);
  draw('text',{x:w-right,y:h-10,'text-anchor':'end'},model.x);
  model.series.forEach(({points},i)=>{
    const path=points.map(([a,b])=>`${x(a)},${y(b)}`).join(' ');
    if(model.shade) draw('polygon',{points:`${x(points[0][0])},${y(0)} ${path} ${x(points.at(-1)[0])},${y(0)}`,fill:'#d1eadd'});
    if(points.length===1) draw('circle',{cx:x(points[0][0]),cy:y(points[0][1]),r:6,fill:colors[i]});
    else draw('polyline',{points:path,fill:'none',stroke:colors[i],'stroke-width':3});
  });
}

for(const block of document.querySelectorAll('[data-model]')){
  const model=models.find(item=>item.id===block.dataset.model);
  const inputs=[...block.querySelectorAll('input')];
  const mode=block.querySelector('select');
  function update(){
    const choice=Number(mode?.value||0);
    inputs.forEach((input,i)=>{
      const unit=model.id==='force-work'&&i===2?(choice?'с':'м'):model.controls[i].unit;
      block.querySelector(`output[for="${input.id}"]`).textContent=`${format.format(input.value)} ${unit}`.trim();
    });
    const result=model.run(inputs.map(input=>Number(input.value)),choice);
    plot(block.querySelector('svg'),result);
    const legend=block.querySelector('.legend');
    legend.replaceChildren(...result.series.map(({label},i)=>{
      const item=document.createElement('li');
      item.style.setProperty('--series',colors[i]);
      item.textContent=label;
      return item;
    }));
    block.querySelector('.results').replaceChildren(...result.results.map(([label,value,unit])=>{
      const item=document.createElement('li');
      item.textContent=`${label} · ${format.format(value)} ${unit}`;
      return item;
    }));
    if(result.piston){
      block.querySelectorAll('.piston').forEach((piston,i)=>{
        const volume=i?result.piston.after:result.piston.before;
        piston.style.setProperty('--volume',`${volume/40*100}%`);
        piston.querySelector('span').textContent=`${format.format(volume)} л`;
      });
    }
  }
  block.addEventListener('input',update);
  update();
}

for(const picker of document.querySelectorAll('.pdf-picker')){
  const input=picker.querySelector('input');
  const link=picker.querySelector('a');
  const status=picker.querySelector('.pdf-status');
  let objectUrl;
  input.addEventListener('change',async ()=>{
    if(objectUrl) URL.revokeObjectURL(objectUrl);
    link.hidden=true;
    const file=input.files[0];
    if(!file) return;
    const signature=await file.slice(0,5).text();
    if(input.files[0]!==file) return;
    if(signature!=='%PDF-'){
      status.textContent='Выберите файл PDF.';
      return;
    }
    objectUrl=URL.createObjectURL(file);
    link.href=objectUrl+'#page='+picker.dataset.pdfPage;
    link.hidden=false;
    status.textContent='Выбран файл: '+file.name;
  });
}
