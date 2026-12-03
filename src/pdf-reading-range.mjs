export function readingRange(hash, starts, pages){
  const requested = /^#page=([1-9]\d*)$/.exec(hash);
  const start = Math.min(Number(requested?.[1]??1),pages);
  const next = starts.find(page=>page>start);
  const previous = starts.findLast(page=>page<start)??1;
  // The first page of the next paragraph may still contain the end of this one.
  return {start,end:next??pages,previous,next};
}
