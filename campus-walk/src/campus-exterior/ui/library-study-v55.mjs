import {Matrix4,Vector3} from 'three';

// V14 2–5 s: enter along the planter, with glass study rooms on the right.
// V26 22–46 s: approach past the bench, turn at D-Study, pass the stairs
// and vending recess, then turn again into the aisle beside the chairs.
export function fitStudy({part,node,cut,box},windowGlass){
 const key=id=>'geometry_'+id;
 // The export groups the glass, posts, skirtings and seats by material.
 // Move the matching joints together without displacing the other rooms.
 function move(ids,inside,dx,dz){
  for(const id of ids){
   const o=node(key(id)),g=o.geometry.clone(),p=g.attributes.position;
   const inv=o.matrixWorld.clone().invert(),v=new Vector3();
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    if(!inside(v.x,v.z))continue;
    v.x+=dx;v.z+=dz;v.applyMatrix4(inv);
    p.setXYZ(i,v.x,v.y,v.z);
   }
   g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
  }
 }
 // Keep the back of the planter clear of the wall desk. Leave more space
 // at its leading end for the turn through the timber-framed entrance.
 const bed=new Matrix4().makeTranslation(15.89,0,-13.54)
  .multiply(new Matrix4().makeScale(.91,1,.68))
  .multiply(new Matrix4().makeTranslation(-15.73,0,13.73));
 part(['124_4','125_5','126_6','127_6','128_6','129_6','130_6','131_6','132_5','133_6','134_6','135_6'].map(key),bed);
 part(['136_6','137_6'].map(key),new Matrix4().makeTranslation(0,0,.36));
 move(['138_6','139_6','140_6'],(x,z)=>x>21.94&&x<22.3&&z>-15.53&&z<-15.2,.54,-.75);

 // V14 4 s: the grey service panel faces the aisle. The WC approach
 // turns right just before it. The unseen return depth is estimated.
 for(const id of ['97_7','100_6','94_7'])cut(key(id),[14.46,15.71,-.04,2.41,-15.77,-15.55]);
 for(const id of ['96_6','98_7'])cut(key(id),[14.39,14.67,-.04,2.41,-17.07,-15.54]);
 move(['94_7','141_6','142_5'],(x,z)=>x>15.3&&x<17.05&&z>-17.9&&z<-16,.55,0);
 const wood=key('187_6'),wall=key('96_6'),trim=key('94_7');
 box(key('143_5'),14.60,22.43,-15.61,-13.53,-.01,.003);
 box(wood,15.70,15.79,-18.11,-15.62,0,2.98);
 box(wall,14.45,15.76,-17.19,-17.07,0,2.99);
 box(trim,14.45,14.61,-17.10,-17.045,0,2.42);
 box(trim,14.45,14.61,-15.56,-15.51,0,2.42);
 box(trim,14.45,14.61,-17.10,-15.51,2.39,2.44);
 box(key('112_6'),14.60,14.77,-16.96,-15.63,0,.009);

 // Preserve the stair pitches, elevator and both landing levels. Recess
 // the tiled wall across from the blue bench, returning it at the lift.
 move(['96_6','98_7','94_7','103_7'],(x,z)=>x>22.38&&x<29.32&&z>-16.40&&z<-16.13,0,-.91);
 box(wall,29.16,29.28,-17.13,-16.19,0,3.05);
 box(key('98_7'),29.15,29.29,-17.13,-16.19,0,.11);
 // Trim both ends of each tread back into the blue wall. They previously
 // protruded through the cladding above the bench and the study seats.
 move(['106_5'],(x,z)=>x>24.6&&x<29.6&&Math.abs(z+14.60)<.01,0,.06);
 move(['106_5'],(x,z)=>x>24.6&&x<29.6&&Math.abs(z+12.94)<.01,0,-.06);
 move(['106_5'],(x,z)=>x>29.4&&x<33.8&&Math.abs(z+10.31)<.01,0,-.136);
 // Turn the glass corner behind the stair post. Keep the chair backs
 // clear of the walk line all the way to the far end of the long desk.
 move(['94_7'],(x,z)=>x>22.36&&x<33.98&&z>-8.56&&z<-8.36,0,.76);
 const clear=windowGlass(node(key('97_7'))),blue=key('196_6');
 cut(key('97_7'),[22.39,33.97,.03,3,-14.07,-8.41]);
 for(const [x,X,z,Z] of [[22.42,22.44,-14.04,-7.70],[22.44,33.93,-7.71,-7.69]]){
  box(blue,x,X,z,Z,.07,.87);
  box(clear,x,X,z,Z,.87,2.96);
 }
 move(['94_7','142_5','143_5','144_6'],(x,z)=>x>23.1&&x<33.12&&z>-8.32&&z<-7.08,0,.67);
 box(wall,33.88,33.99,-8.47,-7.67,0,3.02);
 for(const id of ['96_6','98_7'])cut(key(id),[22.52,22.84,-.04,3.08,-10.66,-9.85]);
 box(wall,22.475,22.52,-10.63,-9.88,0,3.05);
}

// Same metre frame as the model. Preserve the stepped cells themselves.
export const studyWalk=[
 [14.88,22.09,-15.30,-14.25,true],
 [14.88,21.42,-14.24,-13.29,false],
 [21.43,22.12,-14.26,-13.86,true],
 [21.94,22.90,-15.10,-14.31,true],
 [14.89,15.43,-16.78,-15.24,true],
 [13.57,15.42,-16.76,-15.85,true],
 [15.48,17.62,-17.96,-15.93,false],
 [22.82,28.93,-16.81,-15.31,true],
 [22.82,23.04,-16.29,-15.74,false],
 [22.82,24.37,-15.39,-8.01,true],
 [22.22,34.13,-8.01,-7.44,false],
 [23.00,33.29,-7.52,-6.18,false],
 [24.33,29.26,-9.49,-7.99,true],
 [29.22,33.60,-9.16,-7.99,true],
 [33.60,34.73,-9.16,-8.68,true]
];
