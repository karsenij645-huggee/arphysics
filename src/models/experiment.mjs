export const g = 9.81;
export const R = 8.314;
export const slider = (label,unit,min,max,value,step=1) => ({label,unit,min,max,value,step});
export const curve = (label,fn) => ({label,points:Array.from({length:61},(_,i)=>fn(i/60))});

export function experiment(x,y,labels,sample,{equal=false,samples=120}={}){
  const frames=Array.from({length:samples+1},(_,i)=>sample(i/samples));
  const series=labels.map((label,i)=>({label,points:frames.map(({markers})=>markers[i])}));
  return {x,y,equal,series,frame:sample,results:frames.at(-1).measurements};
}
