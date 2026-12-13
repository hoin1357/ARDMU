import {details} from './detail-kit-v58.mjs';

// V06 00:09–22 and V10 00:43–51. Local +X points down the first flight.
// The two canopies have different frames but the same return and landing.
export function parkingStair(model,tools,x,h,z,angle,field){
 const {box,sign,tileGrid,finish}=details(model,null,[x,h,z,angle*180/Math.PI]);
 const stone=0xb8b7b0,edge=0x656866,rail=field?0xbfc2be:0x737b7d,wall=0xd5d4cb;
 const start=1.2,run=.29,rise=.16,n=12,end=start+n*run,mid=-n*rise,low=2*mid;
 box(stone,0,start,-1.55,1.55,-.23,0);
 tileGrid(.03,1.19,-1.5,1.5,.003,.57,.6,0x87877f);
 box(0xe3ad4c,.04,.108,-1.54,1.54,0,.006);
 box(stone,end,6.18,-1.52,1.52,mid-.17,mid);
 tileGrid(end,6.17,-1.5,1.5,mid+.002,.5,.6,0x888880);
 box(stone,start,1.41,.03,1.52,low-.24,low);
 // End the second flight at the edge of the filmed section.
 box(0x777d7b,1.18,1.22,.02,1.52,low,-.1);
 box(wall,1.2,end,-.048,.048,low-.24,mid);
 for(let i=0;i<n;i++){
  const a=start+i*run,y=-(i+1)*rise,b=end-(i+1)*run;
  box(stone,a,a+run,-1.52,0,y-.21,y);
  box(edge,a+run-.06,a+run-.022,-1.5,0,y,y+.005);
  box(stone,b,b+run,0,1.52,y+mid-.21,y+mid);
  box(edge,b+.022,b+.06,0,1.5,y+mid,y+mid+.005);
 }
 for(const [u,y] of [[start-.07,0],[end+.04,mid]])
  box(0xd4a344,u-.03,u+.03,-1.5,1.5,y,y+.006);
 box(wall,6.18,6.32,-1.62,1.62,mid-.21,.08);
 for(const w of [-1.555,1.555]){
  box(wall,0,6.32,w-.06,w+.06,low-.24,.08);
  box(stone,0,6.32,w-.082,w+.082,.08,.13);
  for(let i=0;i<=6;i++){
   const u=.18+i*1.01;
   box(rail,u-.022,u+.022,w-.022,w+.022,.13,1.11);
  }
  for(const y of [.32,.57,.82,1.07]){
   box(rail,.18,6.21,w-.022,w+.022,y,y+.038);
   if(w>0)box(rail,6.16,6.2,-1.55,1.55,y,y+.038);
  }
  if(!field)continue;
  const v=w>0?1.493:-1.493;
  for(let y=-.45;y>low;y-=.48)box(0x979992,start,6.18,v-.003,v+.003,y,y+.006);
  for(let u=start;u<6.18;u+=.78)box(0x979992,u,u+.006,v-.003,v+.003,low,.06);
 }
 for(const side of [-1,1]){
  const v=.059*side,y=side<0?0:low;
  for(let j=0;j<=4;j++){
   const a=start+j*.87,b=y+side*j*.48;
   box(rail,a-.022,a+.022,v-.022,v+.022,b-.17,b+.93);
  }
  for(const k of [.23,.46,.69,.92]){
   const c=(y+mid)/2+k,l=n*Math.hypot(run,rise)/2,u=(start+end)/2;
   box(rail,u-l,u+l,v-.019,v+.019,c-.018,c+.018).rotation.z=side*Math.atan2(rise,run);
  }
 }
 if(field){
  for(let y=-.45;y>mid;y-=.48)box(0x979992,6.174,6.18,-1.49,1.49,y,y+.006);
  for(let v=-.78;v<1;v+=.78)box(0x979992,6.174,6.18,v,v+.006,mid,.07);
  sign(6.169,-.42,0,-Math.PI/2,.245,.23,'→',0xffffff,0x254683);
 }
 finish();
 const c=Math.cos(angle),s=Math.sin(angle);
 tools.surface(x-7,x+7,z-3.4,z+3.4,h+low-.35,h+.45,(X,Z)=>{
  const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
  if(u<-.15||u>6.53||Math.abs(v)>1.82)return;
  if(Math.abs(v)>1.28||u>5.95)return null;
  if(u<0)return;
  if(u<start)return h;
  if(u>=end)return h+mid;
  if(Math.abs(v)<.28)return null;
  return h+(v<0?-rise*(1+Math.floor((u-start)/run)):mid-rise*(1+Math.floor((end-u)/run)));
 });
}
