import {bodyShift as delta} from './patches/dmu-v25-h7-survey-layout.mjs';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createReviewWalk} from './ui/walk-navigation.js';
const raw=process.argv[2]||new URL('../../dist/campus/walk.bin',import.meta.url);
const p=JSON.parse(gunzipSync(fs.readFileSync(raw))), nav=createReviewWalk(p);
const assert=(v,m)=>{if(!v)throw Error(m);};
for(const k of Object.keys(nav.starts))assert(nav.spawn(k),'Missing spawn '+k);
const [hall,fork,ramp,gate,bridge,yard]=p.route.network.map(q=>q.p);
const up=nav.spawn('h67'),down=nav.spawn('h76');
const route=[
 [up.x,up.y,up.z],...hall.slice(1),...fork.slice(1,6),...ramp.slice(3),...yard.slice(1,3),
];
let count=0;
function trace(points,state,step,label){
 for(const [j,to] of points.slice(1).entries()){
  const from=points[j], N=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],to[2]-from[2])/step));
  for(let k=1;k<=N;k++){
   const x=from[0]+(to[0]-from[0])*k/N,z=from[2]+(to[2]-from[2])*k/N;
   assert(nav.advance(state,x-state.x,z-state.z,false),[label,step,k,x,z,state.y].join(' '));
   count++;
  }
 }
 return state.y;
}
for(const step of [.053,.07,.09,.113]){
 assert(trace(route,{...up},step,'6→7')>21,'wrong upper level');
 assert(trace([...route].reverse(),{...down},step,'7→6')<14,'wrong lower level');
 for(const pts of [ramp,gate,bridge,yard])for(const seq of [pts,[...pts].reverse()]){
  const [x,y,z]=seq[0];trace(seq,{x,y,z,r:'route'},step,'side lane');
 }
}
if(p.route.court){
 const entry=nav.spawn('h7entry');
 const q={...entry};
 const door=[-146.55,21.62,-161.25];
 for(const step of [.053,.07,.09,.113]){
  const outer=[down.x,down.y,down.z],turn=[-144.0,21.55,-161.25],
        front=[entry.x,entry.y,entry.z];
  let y=trace([outer,turn,front,door],{...down},step,'courtyard to door landing');
  assert(y>=21.5&&y<21.79,'unexpected front entrance step');
  trace([door,front,turn,outer],{...q,x:door[0],y,z:door[2]},step,'door landing to courtyard');
 }
 assert(nav.sample({r:'route',y:21.62},-147.26,-161.40)===null,'closed front door must block');
 const single=['v29','v30'].includes(p.provenance.model), updated=single||p.provenance.model==='v28';
 const off=updated?delta:[0,0,0];
 assert(nav.sample({r:'route',y:21.57+off[1]},-145.49+off[0],-155.93+off[2])===null,'bench A must block');
 const b=nav.sample({r:'route',y:21.56+off[1]},-144.41+off[0],-156.85+off[2]);
 assert(single?b!==null:b===null,single?'removed bench still blocks':'bench B must block');
 if(updated){
   const [x,y,z]=ramp.at(-1);
   for(const dx of [-1.45,-1.05,-.55,0,.55,1.05,1.45])assert(nav.sample({r:'route',y},x+dx,z-.046,true)!==null,'open paving outlet at ' + dx);
   const high=(a,b)=>(b[1]-a[1])/Math.hypot(b[0]-a[0],b[2]-a[2]);
   assert(ramp.slice(1).every((b,i)=>high(ramp[i],b)<.34),'steep ramp centre seam');
 }
 assert(nav.sample({r:'route',y:21.55},-146.74,-165.92)===null,'front planter must block');
} 
if(p.provenance.model==='v30'){
 const route=p.route.network.at(-1),start=nav.spawn('h7side');
 assert(start&&route.p.length>=11,'missing side route');
 for(const step of [.053,.07,.09,.113]){
   const y=trace(route.p,{...start},step,'courtyard to upper side door');
   assert(y>22.16&&y<22.27,'wrong upper side threshold height');
   const [x,,z]=route.p.at(-1);
   trace([...route.p].reverse(),{r:'route',x,y,z},step,'side door back to front courtyard');
 }
 assert(nav.sample({r:'route',y:22.21},-155.81,-147.45)===null,'side door must remain closed');
}
assert(nav.sample({r:'route',y:18.54},-134.62,-140.43)===null,'closed lower gate must block');
assert(nav.sample({r:'base',y:12},1000,1000)===null,'out of bounds movement');
console.log({bidirectionalSteps:count,verifiedStarts:Object.keys(nav.starts).length,closedLowerGateBlocked:true,preservedBase:true});
