// Model-derived, per-building totals. Different surfaces of one building can
// have different evidence. The readout counts each building once.
const keys=['actual','derived','estimated','missing'];
export function normalizeNeighborhoodCoverage(input){
  if(!input||!Number.isSafeInteger(input.total)||input.total<1)return null;
  const o={total:input.total};
  for(const k of keys){const n=input[k];if(!Number.isSafeInteger(n)||n<0)return null;o[k]=n;}
  return keys.reduce((n,k)=>n+o[k],0)===o.total?o:null;
}
export function bindNeighborhoodLegend({showExterior}){
  const root=document.getElementById('neighborhoodLegend');
  if(!root)return{setCoverage(){}};
  const summary=root.querySelector('summary'),count=root.querySelector('#neighborhoodCount');
  const go=root.querySelector('#showNeighborhood'),readout=root.querySelector('#neighborhoodCounts'),problem=root.querySelector('#neighborhoodCountsUnavailable');
  const rows=new Map(keys.map(k=>[k,root.querySelector('[data-coverage='+k+']')]));
  const fmt=new Intl.NumberFormat('ko-KR');
  go.addEventListener('click',()=>{showExterior();root.open=false;summary.focus({preventScroll:true});});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.open){e.stopPropagation();root.open=false;summary.focus({preventScroll:true});}});
  function setCoverage(payload){
    const data=normalizeNeighborhoodCoverage(payload);
    root.hidden=false;readout.hidden=!data;problem.hidden=!!data;
    for(const k of ['total',...keys])delete root.dataset[k];
    if(!data){count.textContent='';return;}
    count.textContent=' · '+fmt.format(data.total)+'동';
    for(const k of ['total',...keys])root.dataset[k]=String(data[k]);
    for(const [k,row] of rows){
      row.hidden=k==='missing'&&data[k]===0;
      const value=row.querySelector('data');value.value=String(data[k]);value.textContent=fmt.format(data[k])+'동';
    }
  }
  return {setCoverage};
}
