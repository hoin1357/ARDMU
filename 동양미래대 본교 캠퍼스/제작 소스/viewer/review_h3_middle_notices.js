// A face-only replacement for the duplicated LAYERS graphic on the door-side of the two registered boards.
// The other LAYERS (v7.75) and the independent added board (v9.65) are intentionally outside this face.
const id='h3-middle-notice-faces',floor='3h-1f',u=47.220,y=5.55,w=1.028,b=.878,h=1.284;
export const hall3MiddleNoticesReviewItems=[[id,floor,'광장 현관 · 가운데 게시판 공지 다섯 장',[u,y,1.48],[48.89,6.45,208],'원본 16번 가운데 게시판의 배치. 종이 크기와 색 경계만 따라 만들고 인쇄 문구·QR은 재현하지 않음. 바로 옆의 실제 LAYERS 포스터와 별개.']];
export function buildH3MiddleNotices(T,d){
 if(d?.id!==floor||!d.doors?.some(q=>q.orient==='H'&&q.y===3&&Math.abs(q.x-48.76)<.02))return null;
 const g=new T.Group();g.name='estimate/'+id;const meta={estimate:true,reviewId:id,campus_plan_floor:floor};Object.assign(g.userData,meta);
 const P=[],C=[],I=[],color=new T.Color();function quad(x0,x1,t0,t1,depth,shade,offsets=[0,0,0,0]){
   const a=P.length/3;color.setHex(shade);
   for(const [i,[s,t]]of [[x0,t0],[x1,t0],[x1,t1],[x0,t1]].entries()){
     P.push(u+depth+offsets[i],b+h*(1-t),-(y+(s-.5)*w));C.push(color.r,color.g,color.b);
   }
   I.push(a,a+3,a+1,a+1,a+3,a+2);
 }
 // GLB's archived printed strokes reach u47.21669. This new face sits in front of those alone.
 quad(0,1,0,1,0,0xa2b4b0);
 quad(.004,.996,.004,.068,.0013,0x34466d);
 function sheet(x0,x1,z0,z1,d,col,bend){
    quad(x0,x1,z0,z1,d,col,[.001,.0008,bend,bend*.6]);
 }
 sheet(.262,.447,.265,.518,.0018,0xdfdfd6,.003);
 sheet(.465,.643,.246,.506,.0021,0xe8e7da,.002);
 sheet(.650,.911,.244,.613,.0018,0x839bc7,.004);
 sheet(.013,.318,.502,.980,.0022,0xdcd8c9,.001);
 sheet(.213,.668,.502,.983,.0080,0x42424a,.005);
 // Neutral nonlinguistic slugs keep each outline legible; no image, brand, QR or real printed copy is used.
 quad(.275,.429,.280,.310,.0069,0x45475b);
 quad(.487,.619,.273,.280,.0057,0x91948c);
 quad(.690,.856,.353,.371,.0080,0x506287);
 quad(.051,.217,.637,.652,.0068,0xb49a81);
 quad(.267,.559,.548,.560,.015,0xb9b9ba);
 for(const v of [.628,.727,.817,.914])quad(.300,.595,v,v+.004,.017,0x888a91);
 const z=new T.BufferGeometry();z.setAttribute('position',new T.Float32BufferAttribute(P,3));z.setAttribute('color',new T.Float32BufferAttribute(C,3));z.setIndex(I);z.computeVertexNormals();z.computeBoundingBox();
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});m.name='H3/middle-board/printed-paper-silhouettes';
 const mesh=new T.Mesh(z,m);mesh.name=id+'/face-only';Object.assign(mesh.userData,meta);mesh.receiveShadow=true;g.add(mesh);return g;
}
