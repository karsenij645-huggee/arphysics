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
  ['gravitational-energy',[2,5,0],0,[98.1,-98.1,98.1]],
  ['gravitational-energy',[2,5,7],0,[-39.24,-98.1,98.1]],
  ['gravitational-energy',[5,0,0],0,[0,0,0]],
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
