// Hall 6 / V07 30.500, 31.000, 58.267, 58.500: visible facing only.
// Original fixture centers, room walls and walk collision are retained.
const id='6h-1f';
const near=(a,b)=>Math.abs(a-b)<.003;
export function h6DenseCabinet(drawing,item,s){
 if(drawing.id!==id||item.kind!=='board'||!near(item.y,9.85)||!near(item.w,.70)||!near(item.d,.22))return false;
 const first=item.name==='옥내소화전 #1'&&near(item.x,46.8);
 const second=item.name==='옥내소화전 #2 + 경종'&&near(item.x,25.2);
 if(!first&&!second)return false;
 // #1 is seen on timber immediately beside, not across, the glass bay.
 // Fit its visual face to that edge; do not change the registered plan item
 // or the separately modeled floor extinguisher. Absolute position is estimated.
 const u=first?.415:0, w=first?.374:.441,z=.47,h=.85;
 const box=(mat,x,y,b,w,d,h)=>s.box(mat,u+x,y,b,w,d,h);
 box('#777f80',0,.018,z,w,.066,h);
 box('#989d9a',0,.054,z+.025,w-.037,.012,h-.048);
 box('#a3a9a7',0,.062,z+h*.788,w-.034,.005,h*.181);
 box('#626a6a',0,.069,z+h*.785,w-.029,.004,.005);
 const disk=(x,h,r,color)=>s.beam(color,[u+x,.064,h],[u+x,.079,h],r,16);
 disk(second?-.105:0,z+h*.884,second?.028:.019,'#992a34');
 if(second){
   disk(.026,z+h*.883,.013,'#942d36');
   box('#39403f',.137,.065,z+h*.416,.052,.006,.073);
   box('#555c5c',.137,.070,z+h*.434,.038,.005,.039);
 }
 return true;
}
