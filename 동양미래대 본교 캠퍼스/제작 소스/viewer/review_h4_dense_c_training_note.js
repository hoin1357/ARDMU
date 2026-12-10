// V25 00:01.267–00:02.500: a small stationary plate on the white corridor
// wall between the existing south blue cabinet end and the grey door.
// No logo, designation of authority, guessed fine print, new room or collision.
import {createPlanSigns} from './plan_geometry_signs.js';
export const hall4TrainingPlateCSpec=Object.freeze({
 id:'estimate/h4-1f-south-west-training-plate',floor:'4h-1f',wall:29,locker:11,door:13,
 u:9.4104, v:8.350, base:1.399, w:.284, h:.202, thickness:.003,
 text:['TRAINING','CENTER']
});
export function buildHall4TrainingPlateC(T,d){
 const s=hall4TrainingPlateCSpec,w=d?.walls?.[s.wall],q=d?.furniture?.[s.locker],j=d?.doors?.[s.door];
 if(d?.id!==s.floor||w?.kind!=='int'||w.x1!==9.35||w.x2!==9.35||w.y2!==8.6||
    q?.kind!=='locker'||q.x!==9.65||q.y!==5.4||q.d!==5.5||j?.x!==9.35||j.y!==9.2||j.w!==1.2||j.orient!=='V')return null;
 const group=new T.Group();group.name=s.id;group.userData={estimate:true,campus_plan_floor:s.floor,reviewId:s.id,contact:false,
   registration:'V25 existing corridor wall 29, locker 11 and door 13; plate size/position estimated'};
 const pos=[],col=[],idx=[],paint=new Map(),t=s.thickness;
 function P(x,y,z){return [s.u+z,s.base+s.h*y,-(s.v+s.w*(x-.5))];}
 function quad(k,a,b,c,d){
   if(!paint.has(k))paint.set(k,new T.Color(k));const shade=paint.get(k),start=pos.length/3;
   for(const p of [a,b,c,d]){pos.push(...P(...p));col.push(shade.r,shade.g,shade.b);}idx.push(start,start+1,start+2,start,start+2,start+3);
 }
 const navy='#252848',pale='#d8d5cb',edge='#838381',white='#dddfdc',low='#989993';
 function face(k,l,r,b,top,z){quad(k,[l,b,z],[r,b,z],[r,top,z],[l,top,z]);}
 // One clipped-thickness plate. Its back is against the retained white wall.
 face(pale,0,1,0,1,t);face(navy,0,1,.316,1,t+.00014);
 face(edge,0,1,0,.012,t+.00014);
 quad(edge,[0,1,0],[1,1,0],[1,1,t],[0,1,t]);
 quad(edge,[1,0,0],[0,0,0],[0,0,t],[1,0,t]);
 quad(edge,[0,0,0],[0,1,0],[0,1,t],[0,0,t]);
 quad(edge,[1,1,0],[1,0,0],[1,0,t],[1,1,t]);
 // A plain circle stands in for the untranscribed light round mark. No logo or seal reproduced.
 const ring=(rx,ry,lw,lh)=>{
   const loc=(a,x,y)=>[.193+Math.cos(a)*x,.647+Math.sin(a)*y,t+.00033];
   for(let i=0;i<36;i++){const a=i*2*Math.PI/36,b=(i+1)*2*Math.PI/36;
     quad(white,loc(a,rx-lw,ry-lh),loc(a,rx,ry),loc(b,rx,ry),loc(b,rx-lw,ry-lh));}
 };
 ring(.121,.170,.009,.0126);
 // Only the coarse position of the observed pale lower field and two small tonal groups:
 // no fabricated readable footer text, logo, accreditation level or organisation.
 face('#526383',.129,.193,.153,.238,t+.00033);
 face(low,.384,.751,.196,.207,t+.00033);face(low,.384,.727,.124,.133,t+.00033);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.04,roughness:.80});m.name='Hall 4 training plate';const plaque=new T.Mesh(g,m);plaque.name=s.id+'/plate';group.add(plaque);
 const lettering=createPlanSigns(T,group);
 const line=(txt,cy,width)=>lettering(txt,s.u+t+.00016,s.v+.124*s.w,s.base+cy*s.h,width*s.w,.159*s.h,0,null,'#e6e5dd');
 line('TRAINING',.585,.586);line('CENTER',.408,.563);
 const ink=lettering.finish();if(!ink)throw Error('No printed geometry for the Hall 4 training plate');
 ink.name=s.id+'/printed-words';return group;
}
