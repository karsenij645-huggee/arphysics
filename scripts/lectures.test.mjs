import assert from 'node:assert/strict';
import test from 'node:test';
import {indexLectures,renderLectures} from './lectures.mjs';

const paragraphs=[{id:'v1-31',volume:1,number:31},{id:'v1-32',volume:1,number:32},{id:'v1-33',volume:1,number:33}];
const lectures=[{id:'example0001',title:'Тестовый <урок>',grade:10,lesson:2,duration:120},
  {id:'example0002',title:'Второй тестовый урок',grade:11}];
const matches={
  'v1-31':[{id:'example0001',focus:'Пример работы силы',start:70},{id:'example0002'}],
  'v1-32':[{id:'example0001',focus:'Другой фрагмент',start:95}]
};

test('параграф показывает видео в заданном порядке, с темой фрагмента и таймкодом',()=>{
  const index=indexLectures(lectures,matches,paragraphs);
  const html=renderLectures(index.forParagraphs(['v1-31']));
  assert.match(html,/Тестовый &lt;урок&gt;/);
  assert.ok(html.indexOf('example0001')<html.indexOf('example0002'));
  assert.match(html,/Пример работы силы/);
  assert.match(html,/Смотреть на YouTube · 1:10/);
  assert.match(html,/example0001&amp;t=70s/);
  assert.equal(renderLectures(index.forParagraphs(['v1-33'])),'');
});

test('тема объединяет повторную лекцию и показывает отдельные привязки к параграфам',()=>{
  const index=indexLectures(lectures,matches,paragraphs);
  const html=renderLectures(index.forParagraphs(['v1-31','v1-32']),{paragraphHref:id=>`../../paragraphs/${id}/`});
  assert.equal((html.match(/Тестовый &lt;урок&gt;/g)??[]).length,1);
  assert.match(html,/v1-31\//);
  assert.match(html,/v1-32\//);
  assert.match(html,/example0001&amp;t=95s/);
  assert.deepEqual(index.coverage().map(entry=>entry.status),['full','partial','unmatched']);
});

test('сборка отклоняет неизвестные параграфы, повторы и таймкоды за пределами видео',()=>{
  assert.throws(()=>indexLectures(lectures,{...matches,'v9-1':matches['v1-31']},paragraphs),/v9-1/);
  assert.throws(()=>indexLectures([...lectures,lectures[0]],matches,paragraphs),/повторная/);
  assert.throws(()=>indexLectures(lectures,{...matches,'v1-32':[{id:'example0001',start:120}]},paragraphs),/v1-32/);
});

test('класс без подтверждения не отображается',()=>{
  const videos=[{id:'example0003',title:'Урок без указанного класса',lesson:7}];
  const index=indexLectures(videos,{'v1-31':[{id:'example0003'}]},paragraphs);
  const html=renderLectures(index.forParagraphs(['v1-31']));
  assert.match(html,/<p>урок 7<\/p>/);
  assert.doesNotMatch(html,/класс ·/);
});
