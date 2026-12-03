import assert from 'node:assert/strict';
import test from 'node:test';
import {models} from './models.mjs';

const get=id=>models.find(model=>model.id===id);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`);

const cases=[
  ['force-work',[2,6,4],0,[16]],
  ['force-work',[-2,6,4],1,[8]],
  ['piston',[300,2],0,[8.314*300*Math.log(2),0,8.314*300*Math.log(2)]],
  ['piston',[300,1.5],1,[1247.1,1870.65,3117.75]],
  ['piston',[300,2],2,[0,3741.3,3741.3]],
  ['collision',[2,3,5,1],0,[-1,4,10,0]],
  ['collision',[2,3,5,0],0,[2,2,10,15]],
  ['center',[2,2,2,-2],0,[0]],
  ['fall',[2,10],0,[196.2,Math.sqrt(196.2)]],
  ['newton-law',[10,2],0,[5,62.5]],
  ['trip',[10,5,5],0,[150,6]],
  ['motion-graphs',[4,-2],1,[-5,-6]],
  ['circular-motion',[4,2,1],0,[8,16]],
  ['projectile',[9.81,45],0,[9.81,2.4525,Math.sqrt(2)]],
  ['train',[8,-2],0,[6]],
];
for(const [id,inputs,mode,expected] of cases){
  test(`${id} / режим ${mode} / ${inputs.join(', ')}`,()=>{
    const values=get(id).run(inputs,mode).results.map(([,value])=>value);
    assert.equal(values.length,expected.length);
    expected.forEach((value,index)=>near(values[index],value));
  });
}

for(const model of models){
  for(const mode of (model.choices??['']).keys()){
    test(`${model.id}: начальный, промежуточный и конечный кадры режима ${mode}`,()=>{
      const experiment=model.run(model.controls.map(control=>control.value),mode);
      const first=experiment.frame(0);
      const middle=experiment.frame(0.4);
      const last=experiment.frame(1);
      for(const frame of [first,middle,last]){
        assert.equal(frame.markers.length,experiment.series.length);
        assert.ok(frame.markers.flat().every(Number.isFinite));
        assert.ok(frame.measurements.every(([,value])=>Number.isFinite(value)));
      }
      assert.notDeepEqual(middle.markers,first.markers);
      for(const [i,series] of experiment.series.entries()){
        if(experiment.equal) continue;
        first.markers[i].forEach((value,axis)=>near(value,series.points[0][axis]));
        last.markers[i].forEach((value,axis)=>near(value,series.points.at(-1)[axis]));
      }
    });
  }
}

test('при падении с начальной скоростью высота уменьшается, а полная энергия сохраняется',()=>{
  const experiment=get('fall').run([2,10,3]);
  const initial=experiment.frame(0);
  const middle=experiment.frame(0.5);
  const end=experiment.frame(1);
  assert.equal(initial.altitude,1);
  assert.ok(middle.altitude<1&&middle.altitude>0);
  assert.equal(end.altitude,0);
  for(const frame of [initial,middle,end]){
    near(frame.markers[0][1]+frame.markers[1][1],205.2);
  }
});

test('на остановке путь постоянен, а скорость равна нулю',()=>{
  const {frame}=get('trip').run([10,5,5]);
  assert.deepEqual(frame(0.5).markers,[[12.5,100]]);
  assert.deepEqual(frame(0.5).measurements[2],['Скорость',0,'м/с']);
});

test('в моделях трения и рычага меняется знак или режим у физического порога',()=>{
  const friction=get('friction-block').run([2,0.4,30]).frame;
  near(friction(0.1).measurements[3][1],0);
  near(friction(1).measurements[3][1],(30-0.8*0.4*2*9.81)/2);
  near(get('lever').run([4,5,1]).frame(0.4).markers[0][1],0);
});

test('работа тяжести сохраняется при смене нуля, а сила меняет знак в минимуме энергии',()=>{
  const a=get('gravitational-energy').run([2,5,0]).frame(1);
  const b=get('gravitational-energy').run([2,5,3]).frame(1);
  near(a.measurements[3][1],b.measurements[3][1]);
  near(b.markers[1][1],39.24);
  const spring=get('force-from-potential').run([40,25]).frame;
  near(spring(0).measurements[2][1],10);
  near(spring(1).measurements[2][1],-10);
});

test('электрические модели дают ожидаемые контрольные значения',()=>{
  const dipole=get('two-charges').run([5,30,-1],1).frame(0.5);
  near(dipole.markers[0][1],0);
  assert.ok(dipole.measurements[2][1]>0);
  const circuit=get('resistor-circuit');
  near(circuit.run([30,60,12]).frame(1).markers[0][1],400/3);
  near(circuit.run([30,60,12],1).frame(1).markers[0][1],600);
  const energies=get('lc-circuit').run([5,10,12]).frame(0.2).markers;
  near(energies[0][1]+energies[1][1],energies[2][1]);
});

test('оптические модели воспроизводят центр интерференционной картины и минимум щели',()=>{
  near(get('young').run([550,1,0.4]).frame(0.5).markers[0][1],1);
  const slit=get('single-slit').run([550,0.2,1]).frame;
  near(slit((10+2.75)/20).markers[0][1],0);
});

test('современная физика: карно, замедление времени и полураспад',()=>{
  near(get('carnot-engine').run([300,750,500]).frame(1).markers[0][1],60);
  near(get('spacetime-events').run([0.6,5]).frame(1).measurements[1][1],4);
  near(get('radioactive-decay').run([800,3]).frame(0.25).markers[0][1],400);
  near(get('radioactive-decay').run([800,3]).frame(1).markers[0][1],50);
});
