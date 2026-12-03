import {models} from './models.mjs';

const format = new Intl.NumberFormat('ru',{maximumFractionDigits:2});
const colors=['#146852','#aa482d','#5149a8'];
const ns='http://www.w3.org/2000/svg';

function plot(svg, model) {
  svg.replaceChildren();
  const w=520,h=260,left=66,right=20,top=24,bottom=58;
  const points=model.series.flatMap(series=>series.points);
  const [minX,maxX]=[Math.min(0,...points.map(p=>p[0])),Math.max(0,...points.map(p=>p[0]))];
  const [minY,maxY]=[Math.min(0,...points.map(p=>p[1])),Math.max(0,...points.map(p=>p[1]))];
  const sx=(w-left-right)/(maxX-minX||1), sy=(h-top-bottom)/(maxY-minY||1);
  const scaleX=model.equal?Math.min(sx,sy):sx;
  const scaleY=model.equal?Math.min(sx,sy):sy;
  const xOffset=model.equal?(w-left-right-(maxX-minX)*scaleX)/2:0;
  const yOffset=model.equal?(h-top-bottom-(maxY-minY)*scaleY)/2:0;
  const x=value=>left+xOffset+(value-minX)*scaleX;
  const y=value=>h-bottom-yOffset-(value-minY)*scaleY;
  function draw(tag, attributes, content) {
    const element=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attributes)) element.setAttribute(name,value);
    if(content) element.textContent=content;
    svg.append(element);
    return element;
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
  const shaded=model.shade?draw('polygon',{fill:'#d1eadd'}):null;
  model.series.forEach(({points},i)=>{
    const path=points.map(([a,b])=>`${x(a)},${y(b)}`).join(' ');
    draw('polyline',{points:path,fill:'none',stroke:colors[i],'stroke-width':3});
  });
  const markers=model.series.map((_,i)=>draw('circle',{r:6,fill:colors[i],stroke:'#fff','stroke-width':2,'data-marker':i}));
  return (points,progress)=>{
    points.forEach(([a,b],i)=>{
      markers[i].setAttribute('cx',x(a));
      markers[i].setAttribute('cy',y(b));
    });
    if(shaded){
      const samples=model.series[0].points;
      const visible=samples.slice(0,1+Math.floor(progress*(samples.length-1)));
      const [a,b]=points[0];
      const path=visible.map(([u,v])=>`${x(u)},${y(v)}`).join(' ');
      shaded.setAttribute('points',`${x(samples[0][0])},${y(0)} ${path} ${x(a)},${y(b)} ${x(a)},${y(0)}`);
    }
  };
}

const playbackDuration=6000;

function listItems(list,count){
  const items=Array.from({length:count},()=>document.createElement('li'));
  list.replaceChildren(...items);
  return items;
}

function showMeasurements(items,measurements){
  measurements.forEach(([label,value,unit],i)=>{
    const text=`${label} · ${format.format(value)} ${unit}`.trim();
    if(items[i].textContent!==text) items[i].textContent=text;
  });
}

function mountExperiment(block,model){
  const inputs=[...block.querySelectorAll('input')];
  const outputs=[...block.querySelectorAll('output')];
  const mode=block.querySelector('select');
  const controls=block.querySelector('.experiment-actions');
  const [start,pause,reset]=controls.querySelectorAll('button');
  const status=block.querySelector('.experiment-status');
  const graph=block.querySelector('svg');
  const legend=block.querySelector('.legend');
  const live=block.querySelector('[aria-label="Текущие измерения"]');
  const summary=block.querySelector('.experiment-summary .results');
  const pistons=[...block.querySelectorAll('.piston')];
  const fallingBody=block.querySelector('.fall-track span');
  let experiment,placeMarkers,measurements;
  let state='ready', elapsed=0, previous, request;

  function setState(next){
    state=next;
    status.textContent={ready:'Готово к запуску',running:'Опыт идёт',paused:'На паузе',finished:'Опыт завершён'}[state];
    start.disabled=state==='running';
    pause.disabled=state!=='running'&&state!=='paused';
    pause.textContent=state==='paused'?'Продолжить':'Пауза';
  }

  function show(progress){
    const frame=experiment.frame(progress);
    placeMarkers(frame.markers,progress);
    showMeasurements(measurements,frame.measurements);
    if(fallingBody) fallingBody.style.bottom=`calc(8px + (100% - 32px) * ${frame.altitude})`;
    pistons.forEach((piston,i)=>{
      const volume=frame.volumes[i];
      piston.style.setProperty('--volume',`${volume/40*100}%`);
      piston.querySelector('span').textContent=`${format.format(volume)} л`;
    });
  }

  function prepare(){
    cancelAnimationFrame(request);
    elapsed=0;
    previous=undefined;
    const choice=Number(mode?.value||0);
    inputs.forEach((input,i)=>{
      const unit=model.id==='force-work'&&i===2?(choice?'с':'м'):model.controls[i].unit;
      outputs[i].textContent=`${format.format(input.value)} ${unit}`.trim();
    });
    experiment=model.run(inputs.map(input=>Number(input.value)),choice);
    placeMarkers=plot(graph,experiment);
    listItems(legend,experiment.series.length).forEach((item,i)=>{
      item.style.setProperty('--series',colors[i]);
      item.textContent=experiment.series[i].label;
    });
    measurements=listItems(live,experiment.frame(0).measurements.length);
    showMeasurements(listItems(summary,experiment.results.length),experiment.results);
    show(0);
    setState('ready');
  }

  function tick(now){
    if(previous!==undefined) elapsed=Math.min(playbackDuration,elapsed+now-previous);
    previous=now;
    show(elapsed/playbackDuration);
    if(elapsed===playbackDuration) setState('finished');
    else request=requestAnimationFrame(tick);
  }

  function resume(){
    previous=undefined;
    setState('running');
    request=requestAnimationFrame(tick);
  }

  start.addEventListener('click',()=>{
    prepare();
    resume();
  });
  pause.addEventListener('click',()=>{
    if(state==='paused') resume();
    else {
      cancelAnimationFrame(request);
      setState('paused');
    }
  });
  reset.addEventListener('click',prepare);
  block.querySelector('.controls').addEventListener('input',prepare);
  prepare();
  controls.hidden=false;
}

export function mountExperiments(){
  for(const block of document.querySelectorAll('[data-model]')){
    mountExperiment(block,models.find(model=>model.id===block.dataset.model));
  }
}
