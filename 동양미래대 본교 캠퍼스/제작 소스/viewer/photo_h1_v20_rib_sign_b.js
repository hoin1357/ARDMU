import outlines from './plan_geometry_sign_glyphs.js';
import {createPlanShapes} from './plan_geometry_shapes.js';
import {headquartersAtrium} from './plan_hq_stair.js';

/* Supplement glyph meshes from Noto Sans CJK KR, © Adobe. SIL OFL 1.1.
 * https://openfontlicense.org/open-font-license-official-text/ */
const extra={"<":[151,[[[10,83,10,110,141,161,141,129,87,111,48,97,48,96,87,82,141,63,141,32]]]],">":[151,[[[10,63,64,82,103,96,103,97,64,111,10,129,10,161,141,110,141,83,10,32]]]],"게":[236,[[[215,215,215,-23,182,-23,182,215]],[[113,187,113,177,113,168,112,159,111,150,110,141,108,132,106,124,132,124,132,209,164,209,164,-12,132,-12,132,97,95,97,89,85,82,74,73,64,64,54,53,44,40,35,27,27,7,50,26,63,42,76,54,90,64,106,72,122,77,140,80,159,20,159,20,187]]]],"당":[236,[[[139,72,157,69,172,64,184,57,192,48,198,37,200,25,198,13,192,3,184,-6,172,-14,157,-19,139,-22,120,-23,100,-22,82,-19,67,-14,55,-6,47,3,41,13,39,25,41,37,47,48,55,57,67,64,82,69,100,72,120,73],[108,46,97,45,89,43,82,40,77,36,74,31,73,25,74,20,77,15,82,11,89,8,97,6,108,5,120,4,132,5,142,6,150,8,157,11,162,15,165,20,166,25,165,31,162,36,157,40,150,43,142,45,132,46,120,46]],[[197,215,197,158,228,158,228,131,197,131,197,78,163,78,163,215]],[[125,199,125,171,52,171,52,117,70,117,85,118,99,119,111,119,123,121,134,123,145,125,148,98,136,95,123,93,110,92,95,91,78,90,60,90,38,90,18,90,18,199]]]],"라":[236,[[[196,215,196,125,230,125,230,97,196,97,196,-23,162,-23,162,215]],[[129,195,129,103,54,103,54,60,68,60,82,60,95,61,108,62,121,63,133,65,146,67,150,40,134,37,119,35,104,34,89,33,74,32,57,32,40,32,20,32,20,130,95,130,95,167,20,167,20,195]]]],"소":[236,[[[134,86,134,33,225,33,225,5,10,5,10,33,100,33,100,86]],[[135,201,135,184,137,170,142,155,151,142,163,130,178,120,196,112,218,106,204,78,187,82,171,88,157,95,144,104,133,114,124,125,116,137,109,125,100,114,89,104,76,95,62,88,47,82,29,78,15,106,37,112,55,120,71,130,83,142,92,156,97,170,99,184,99,201]]]],"운":[236,[[[138,209,157,206,173,200,185,193,195,184,201,173,203,161,201,149,195,138,185,129,173,122,157,116,138,113,118,112,97,113,78,116,63,122,50,129,40,138,34,149,32,161,34,173,40,184,50,193,63,200,78,206,97,209,118,210],[105,183,95,181,86,179,79,176,73,172,70,167,69,161,70,155,73,150,79,146,86,143,95,141,105,139,118,139,130,139,140,141,149,143,156,146,162,150,165,155,166,161,165,167,162,172,156,176,149,179,140,181,130,183,118,183]],[[225,99,225,72,137,72,137,31,102,31,102,72,10,72,10,99]],[[70,52,70,9,202,9,202,-19,36,-19,36,52]]]],"휴":[236,[[[138,154,156,151,171,147,183,141,192,134,197,125,199,115,197,104,192,95,183,88,171,82,156,77,138,75,118,74,97,75,79,77,64,82,52,88,44,95,38,104,36,115,38,125,44,134,52,141,64,147,79,151,97,154,118,155],[105,130,95,129,86,127,80,125,75,122,73,119,72,115,73,110,75,107,80,104,86,102,95,100,105,100,118,99,130,100,140,100,149,102,155,104,160,107,163,110,164,115,163,119,160,122,155,125,149,127,140,129,130,130,118,130]],[[225,63,225,36,176,36,176,-23,142,-23,142,36,94,36,94,-23,60,-23,60,36,10,36,10,63]],[[134,215,134,191,214,191,214,164,20,164,20,191,101,191,101,215]]]]};
const labels=['대학본부 소강당 >','< 학생휴게라운지'];
const id='hq-v20-ribbed-stair-wayfinding';
const floor='1h-4f';

function outlineText(T,text){
 const parts=[],glyphs=Array.from(text,c=>extra[c]||outlines[c]);
 if(glyphs.some(g=>!g))throw new Error('Unknown photographed glyph in '+id);
 let advance=0,low=Infinity,high=-Infinity;
 for(const [width,glyph] of glyphs){
  for(const island of glyph){
   const rings=island.map(flat=>{
    const r=[];for(let i=0;i<flat.length;i+=2){
     const y=flat[i+1];low=Math.min(low,y);high=Math.max(high,y);
     r.push(new T.Vector2(advance+flat[i],y));
    }
    return r;
   });
   const joints=rings.flat(), faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
   parts.push({joints,faces});
  }
  advance+=width;
 }
 return {parts,advance,low,high};
}

export function createHall1V20RibSign(T,drawing){
 if(drawing.id!==floor)return null;
 const atrium=headquartersAtrium(drawing), first=drawing.stairs[2];
 if(!atrium||first?.dir!=='S'||first.label!=='하부 UP'||
    Math.abs(first.x-atrium.x-2.70)>.055)return null;

 // The two-line card rests on the west face of the photographed ribbed
 // stair wall between the curved lounge opening and the first ascent.
 // Its local v and h are visual estimates; back overlaps rib tips only.
 // No etched routing, door logic, opening, collisions or new space.
 const east=atrium.x+atrium.w-.065;
 const y=first.y+first.h-.38, x=east-.059, bottom=1.455, width=.425, height=.185;
 const root=new T.Group();root.name=id;root.userData={reviewId:id,campus_plan_floor:floor,
    estimate:true, inscriptions:labels, evidence:['V20@00:15.021','V20@00:15.755','V20@00:16.022']};
 const palette={plate:new T.MeshStandardMaterial({name:id+'/plate',color:'#dddcd4',roughness:.80}),
   ink:new T.MeshStandardMaterial({name:id+'/ink',color:'#303333',roughness:.86})};
 const b=createPlanShapes(T,root,name=>palette[name],floor);
 b.box('plate',x,y,bottom,.013,width,height);
 const plotted=labels.map(t=>outlineText(T,t));
 const em=Math.min(.36/Math.max(...plotted.map(t=>t.advance)),
    .047/Math.max(...plotted.map(t=>t.high-t.low)));
 for(const [i,line] of plotted.entries()){
  const centerZ=bottom+.132-i*.073;
  const point=p=>[x-.0079,y-(p.x-line.advance/2)*em,centerZ+(p.y-(line.low+line.high)/2)*em];
  for(const part of line.parts)
   for(const face of part.faces)b.face('ink',face.map(k=>point(part.joints[k])));
 }
 b.finish();
 return root;
}
