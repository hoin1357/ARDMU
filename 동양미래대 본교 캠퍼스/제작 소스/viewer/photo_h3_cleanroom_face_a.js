// Hall 3 / doors[30], original still #21: print on the existing fixed right
// leaf. Rectified relative placement only (slot top and lever level); no holes,
// door hardware, dimensions, opening policy or walls are changed.
// Small glyph contours: Noto Sans CJK KR Bold, © 2014–2021 Adobe (OFL 1.1).
// Licence: docs/interior-review/third-party-notices-hall4.md.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';

export const h3CleanroomPrintAId='h3-109-3-right-leaf-print';
const glyph={"반":[236,[[[51,197,51,164,98,164,98,197,131,197,131,77,17,77,17,197],[51,104,98,104,98,137,51,137]],[[197,214,197,148,228,148,228,120,197,120,197,40,163,40,163,214]],[[78,57,78,9,205,9,205,-19,44,-19,44,57]]]],"도":[236,[[[200,198,200,171,69,171,69,109,202,109,202,81,134,81,134,32,225,32,225,4,10,4,10,32,101,32,101,81,36,81,36,198]]]],"체":[236,[[[214,215,214,-23,182,-23,182,215]],[[165,211,165,-12,134,-12,134,97,107,97,107,125,134,125,134,211]],[[84,207,84,175,121,175,121,147,84,147,84,142,85,125,89,107,94,91,103,76,115,63,130,53,111,27,102,34,93,41,85,49,79,59,73,69,68,80,64,68,58,56,52,46,44,37,35,29,25,22,6,47,21,59,33,73,42,89,47,106,51,124,52,142,52,147,15,147,15,175,52,175,52,207]]]],"클":[236,[[[162,123,162,127,163,130,163,133,164,136,164,139,165,143,34,137,30,163,166,166,166,180,37,180,37,206,200,206,200,185,200,176,200,166,199,156,199,146,198,135,196,123,224,123,224,97,11,97,11,123]],[[34,44,168,44,168,57,34,57,34,83,201,83,201,20,68,20,68,6,209,6,209,-20,34,-20,34,6]]]],"린":[236,[[[207,214,207,40,173,40,173,214]],[[83,54,83,9,213,9,213,-19,49,-19,49,54]],[[132,199,132,123,56,123,56,97,76,97,94,98,110,99,125,100,140,102,154,104,157,77,141,75,124,72,107,71,88,70,67,70,43,70,23,70,23,148,98,148,98,172,22,172,22,199]]]],"룸":[236,[[[101,54,101,69,10,69,10,96,225,96,225,69,135,69,135,54,200,54,200,-20,37,-20,37,54],[71,27,71,7,167,7,167,27]],[[37,171,165,171,165,184,37,184,37,210,199,210,199,147,71,147,71,134,204,134,204,108,37,108,37,134]]]]};
const main=[.526,.491,.548,.530,.512,.529,.502,.543,.492,.542,.477,.522,.460,.535,.452,.492,.437];
const lower=[[.154,.382,.260],[.478,.260,.178]];
export function createH3CleanroomPrintA(T,drawing) {
  if(drawing.id!=='3h-1f')return null;
  const d=drawing.doors?.[30],near=(x,y)=>Math.abs(x-y)<=.009;
  if(!d||d.sealed||d.access||d.orient!=='H'||d.kind!=='double'||d.source!=='photo'||
      !near(d.x,94.70)||!near(d.y,13.70)||!near(d.w,2.38))return null;
  const g=new T.Group();
  const meta={reviewId:h3CleanroomPrintAId,campus_plan_floor:drawing.id,estimate:true,
    label:'109-3 반도체클린룸 · 오른쪽 문 표면 인쇄',
    observed:'기존 문짝 위 굵은 제목, 본문과 하단 소문자 묶음.',
    estimated:'원본 #21의 문짝 기준 부분 평면 보정. 본문은 판독하지 않고 인쇄 외곽만 표현.'};
  g.name='estimate/'+h3CleanroomPrintAId; Object.assign(g.userData,meta);
  const shades={body:'#c5d6e9',small:'#bdcfe3'};
  const materials=Object.fromEntries(Object.entries(shades).map(([k,color])=>{
    const m=new T.MeshStandardMaterial({color,roughness:.84});
    m.name=h3CleanroomPrintAId+'/'+k;
    return [k,m];
  }));
  const b=createPlanShapes(T,g,key=>materials[key],drawing.id);
  const left=d.x+.436,y=d.y-.032;
  // Unreadable paragraphs are non-linguistic ink segments, not invented text.
  const row=(key,z,w,h,i)=>{
    const widths=[.31+(i%3)*.062,.35-(i%3)*.031,.34-(i%3)*.031];
    const gap=.0048,inkWidth=w-2*gap;
    let x=left;
    for(const frac of widths){
      const r=x+inkWidth*frac;
      b.face(key,[[x,y,z],[r,y,z],[r,y,z+h],[x,y,z+h]]);
      x=r+gap;
    }
  };
  for(const [i,w] of main.entries())row('body',1.732-i*.0317,w,.0105,i);
  for(const [j,group] of lower.entries())for(const [i,w] of group.entries())
    row('small',1.173-j*.077-i*.020,w,.0075,i+j);
  b.finish();
  const s=createPlanSigns(T,g);
  s('반도체 클린룸',left+.143,y+.001,1.771,.364,.045,270,null,'#e0e9f4',0,glyph);
  const title=s.finish();
  for(const o of g.children){
    o.name=h3CleanroomPrintAId+'/'+(o===title?'title':o.material.name.split('/').at(-1));
    Object.assign(o.userData,meta);
  }
  return g;
}
