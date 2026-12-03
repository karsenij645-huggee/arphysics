import assert from 'node:assert/strict';
import test from 'node:test';
import {readingRange} from './pdf-reading-range.mjs';
import {books,paragraphs} from '../content/catalog.mjs';

test('reading opens at the start of each paragraph and includes its shared final page',()=>{
  for(const [index,book] of books.entries()){
    const starts = paragraphs.filter(p=>p.volume===index+1).map(p=>p.pdfPage);
    for(const [i,page] of starts.entries()){
      const next = starts[i+1];
      assert.deepEqual(readingRange('#page='+page,starts,book.pdfPages),{
        start:page,end:next??book.pdfPages,previous:starts[i-1]??1,next
      });
    }
  }
});

test('reading handles the cover and out-of-range fragments',()=>{
  assert.deepEqual(readingRange('',[9,12],20),{start:1,end:9,previous:1,next:9});
  assert.deepEqual(readingRange('#page=80',[9,12],20),{start:20,end:20,previous:12,next:undefined});
});
