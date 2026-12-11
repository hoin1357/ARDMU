import fs from 'node:fs';import{gunzipSync}from'node:zlib';import{createReviewWalk}from'./ui/walk-navigation.js';
const p=JSON.parse(gunzipSync(fs.readFileSync(new URL('../../dist/campus/walk.bin',import.meta.url)))), nav=createReviewWalk(p);
const badGate=nav.sample({r:'route',y:18.54},-134.62,-140.43), badOutside=nav.sample({r:'base',y:12},1000,1000);
if(badGate!==null||badOutside!==null||Object.keys(nav.starts).some(k=>!nav.spawn(k)))throw Error('Missing boundary safety or start');
let count=0;
for(const step of [.053,.07,.09,.113])for(const lane of p.route.network){const sp=lane.p[0],player={r:'route',x:sp[0],y:sp[1],z:sp[2]};for(let j=1;j<lane.p.length;j++){
 const [a,b]=[lane.p[j-1],lane.p[j]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/step));
 for(let i=1;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[2]+(b[2]-a[2])*i/n;
 if(!nav.advance(player,x-player.x,z-player.z,false))throw Error('walk segment discontinued '+[step,x,z]);count++;}
}}
console.log({verifiedSteps:count,verifiedStarts:Object.keys(nav.starts).length,closedGateBlocked:badGate===null,outsideMapBlocked:badOutside===null});
