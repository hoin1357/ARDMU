import {Float32BufferAttribute,Matrix4,Vector3} from 'three';

// V14 2–5 s: enter along the planter, with glass study rooms on the right.
// V26 22–46 s: approach past the bench, turn at D-Study, pass the stairs
// and vending recess, then turn again into the aisle beside the chairs.
export function fitStudy({part,node,cut,box},windowGlass){
 const key=id=>'geometry_'+id;
 // The export groups the glass, posts, skirtings and seats by material.
 // Move the matching joints together without displacing the other rooms.
 function adjust(ids,inside,change){
  for(const id of ids){
   const o=node(key(id)),g=o.geometry.clone(),p=g.attributes.position;
   const inv=o.matrixWorld.clone().invert(),v=new Vector3();
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    if(!inside(v.x,v.z))continue;
    change(v);v.applyMatrix4(inv);
    p.setXYZ(i,v.x,v.y,v.z);
   }
   g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
  }
 }
 const move=(ids,inside,dx,dz)=>adjust(ids,inside,v=>{v.x+=dx;v.z+=dz;});
 // V02 00:14–20. Keep the planting low beside the entrance. These two
 // canopies belong to the raised bed subsequently positioned by fitHall1.
 adjust(['82_6','83_6','170_6'],(x,z)=>x>36.2&&z>1.14&&z<3.05,v=>{
  v.z=2.09+(v.z-2.09)*.55;
  v.y=.21+(v.y-.72)*.33+.029*Math.sin(19*v.x)*Math.cos(v.z*21);
 });
 // The long pulls move with the glass on both sides of each door.
 adjust(['8_10','10_9'],(x,z)=>Math.abs(x-34.43)>.09&&Math.abs(x-34.43)<.14&&Math.abs(z-1.24)>.02,
  v=>{v.y=v.y<1?.354:1.592;});
 // V02 00:15. The table supports splay towards the floor. Keep the
 // feet clear of the aisle, inside the width of each top.
 adjust(['94_7'],(x,z)=>x>15.78&&x<30.68&&z>2.15&&z<2.73,v=>{
  const mid=16.23+2.8*Math.round((v.x-16.23)/2.8);
  v.x+=Math.sign(v.x-mid)*(v.y>.5?-.156:.095);
 });
 // V14 0:03–0:07. Leave a route round both ends of the planting, clear
 // of the bin, the first counter chair and the handles on the glazing.
 const bed=new Matrix4().makeTranslation(16.27,0,-13.10)
  .multiply(new Matrix4().makeScale(.62,1,.58))
  .multiply(new Matrix4().makeTranslation(-15.73,0,13.73));
 part(['124_4','125_5','126_6','127_6'].map(key),bed);
 // The canopy finishes roughly one third of the planter height above its rim.
 const foliage=bed.clone().multiply(new Matrix4().makeTranslation(0,.34*.97,0)).multiply(new Matrix4().makeScale(1,.66,1));
 part(['128_6','129_6','130_6','131_6','132_5','133_6','134_6','135_6'].map(key),foliage);
 part(['136_6','137_6'].map(key),new Matrix4().makeTranslation(14.67,0,.46)
  .multiply(new Matrix4().makeScale(.64,1,1)).multiply(new Matrix4().makeTranslation(-14.72,0,0)));
 move(['142_5','144_6'],(x,z)=>x>16&&x<20.5&&z>-12.35&&z<-11.8,0,.19);
 // Move the four reading tables one grid cell off the west windows.
 // Tuck the chairs at the side counter in to retain the end passage.
 move(['94_7','142_5','143_5','144_6'],(x,z)=>x>15.78&&x<20.68&&z>-12.4&&z<-1.33,.24,0);
 move(['142_5','144_6'],(x,z)=>x>21&&x<21.6&&z>-13.38&&z<-10.6,.22,0);
 // Shift the aisle-side jamb, including its liner, rail and lintel.
 move(['187_6','191_6','192_6','94_7'],(x,z)=>x>22.26&&x<22.6&&z>-14.1&&z<-13.8,0,.48);
 move(['143_5'],(x,z)=>x>21.58&&x<22.34&&Math.abs(z+13.46)<.01,0,.10);
 move(['138_6','139_6','140_6'],(x,z)=>x>21.94&&x<22.3&&z>-15.53&&z<-15.2,.54,-.75);

 // The grey service panel still faces the aisle. Recess its wall so
 // the accessible turn to the right fits beside the first study room.
 for(const id of ['97_7','100_6','94_7'])cut(key(id),[14.46,15.71,-.04,2.41,-15.77,-15.55]);
 for(const id of ['96_6','98_7'])cut(key(id),[14.39,14.67,-.04,2.41,-17.07,-14.09]);
 part(['171_6','172_5','173_6','174_6'].map(key),new Matrix4().makeTranslation(-.53,0,0));
 move(['94_7','141_6','142_5'],(x,z)=>x>15.3&&x<17.05&&z>-17.9&&z<-16,.55,0);
 const wood=key('187_6'),wall=key('96_6'),trim=key('94_7');
 // Continue the same floor around the planter and under the reading tables.
 const deck=key('143_5');
 box(deck,14.06,14.60,-15.56,-14.09,-.01,.003);
 box(deck,14.60,22.43,-15.655,-7.48,-.01,.003);
 box(deck,14.63,33.93,-7.48,1.24,-.01,.003);
 box(wall,13.94,14.06,-15.56,-14.04,0,2.45);
 box(wall,14.06,14.59,-14.09,-14.04,0,2.41);
 box(wall,13.94,14.59,-15.56,-14.04,2.41,2.49);
 box(key('98_7'),14.06,14.075,-15.56,-14.09,0,.11);
 box(wood,15.70,15.79,-18.11,-15.62,0,2.98);
 box(wall,14.45,15.76,-17.19,-17.07,0,2.99);
 // Return through an open jamb, with an offset screen rather than
 // a direct sightline inside. The depth beyond the threshold is inferred.
 box(wall,13.28,13.96,-15.56,-15.46,0,3.04);
 box(wall,13.28,13.38,-15.46,-14.89,0,3.04);
 box(wall,14.06,14.60,-15.59,-15.51,2.36,2.44);
 box(trim,14.44,14.61,-17.10,-17.035,0,2.42);
 box(trim,14.055,14.105,-15.585,-15.51,0,2.42);
 box(trim,14.055,15.71,-15.695,-15.51,2.36,2.44);
 box(trim,15.65,15.71,-15.695,-15.51,0,2.42);
 box(wall,11.46,11.58,-16.89,-14.92,0,3.04);
 box(key('98_7'),11.58,11.60,-16.89,-14.92,0,.11);
 box(key('98_7'),14.59,15.70,-17.07,-17.05,0,.11);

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
 // Move the counter legs first. They share a batch with the mullions,
 // which would fall into the counter selection after their own move.
 const counter=(x,z)=>x>23.1&&x<33.12&&z>-8.32&&z<-7.08;
 move(['94_7','143_5'],counter,0,.89);
 move(['142_5','144_6'],counter,0,.77);
 move(['94_7'],(x,z)=>x>22.36&&x<33.98&&z>-8.56&&z<-8.36,0,.98);
 move(['92_7','93_7'],(x,z)=>Math.abs(z+8.46)<.01,0,.98);
 // The swivel chairs at the stair and the three perpendicular tables
 // share four material batches. Move each entire seat, including wheels.
 const seats=['145_6','146_5','147_6','148_6'];
 move(seats,(x,z)=>x>29.9&&x<33.2&&z>-10.05&&z<-9,0,-.17);
 adjust(seats,(x,z)=>x>23.9&&x<32.6&&z>-6.16&&z<-1.36,v=>{
  const table=25.03+3.2*Math.round((v.x-25.03)/3.2);
  v.x+=Math.sign(table-v.x)*.18;
 });
 const clear=windowGlass(node(key('97_7'))),blue=clear.clone();
 // V14 00:11–13, V26 00:42–45. Fade the blue privacy film towards
 // eye level using the existing panels and no extra texture or mesh.
 blue.name='D-Study privacy film';blue.vertexColors=true;
 blue.color.setHex(0xffffff);blue.opacity=1;
 cut(key('97_7'),[22.39,33.97,.03,3,-14.07,-8.41]);
 for(const [x,X,z,Z] of [[22.42,22.44,-13.56,-7.48],[22.44,33.93,-7.49,-7.47]]){
  const film=box(blue,x,X,z,Z,.07,1.53),p=film.geometry.attributes.position,colors=[];
  for(let i=0;i<p.count;i++)colors.push(...(p.getY(i)<0?[.009,.019,.091,.97]:[.32,.47,.66,.2]));
  film.geometry.setAttribute('color',new Float32BufferAttribute(colors,4));
  film.userData.dmuGlass=true;
  box(clear,x,X,z,Z,1.53,2.96);
 }
 box(wall,33.88,33.99,-8.47,-7.45,0,3.02);
 for(const id of ['96_6','98_7'])cut(key(id),[22.52,22.84,-.04,3.08,-10.66,-9.85]);
 box(wall,22.475,22.52,-10.63,-9.88,0,3.05);

 // V26 00:53–57. The wall beside the exit belongs to an office. Replace
 // only this run of glazing and keep the terrace doors and H1 path clear.
 for(const k of [trim,key('97_7')])cut(k,[35.68,35.78,-.02,3.07,-9.54,1.16]);
 box(wall,36.735,36.81,-9.55,1.15,0,3.05);
 box(wall,35.59,36.735,-9.55,-9.48,0,3.05);
 box(wall,35.59,35.73,-9.55,-7.92,0,3.05);
 box(wall,35.59,35.73,-2.12,1.15,0,3.05);
 box(wall,35.59,35.73,-7.92,-2.12,2.43,3.05);
 box(clear,35.606,35.618,-7.91,-2.13,.91,2.43);
 const frost=clear.clone();
 // Preserve the lower film when glassCentre finishes the clear panes.
 frost.name='Office privacy film';frost.color.setHex(0xd0dfdb);frost.opacity=.68;
 box(frost,35.606,35.618,-7.91,-2.13,.045,.91).userData.dmuGlass=true;

 // Keep the stair and lift landings fixed. Break the bench opposite
 // the lift and end its return before the entrance gates.
 for(const [id,y,Y] of [['196_6',.008,.39],['197_6',.39,.455]]){
  node(key(id)).visible=false;
  box(key(id),24.83,28.40,-15.007,-14.581,y,Y);
  box(key(id),31.96,33.68,-15.007,-14.581,y,Y);
  box(key(id),33.68,34.01,-15.007,-13.91,y,Y);
 }
}

// Each deep timber tread spans two of the short steps after the first.
const timberHeight=run=>.165+.33*Math.floor((run+.28)/.56);
// V15 00:28–34. Follow the rotated bookcase around the inner corner.
// Leave an aisle between the stacks, armchairs and window seating.
export const cafeWalk=[
 [22.77,35.93,-27.39,-21.78,true],
 [25.12,35.93,-21.82,-20.63,true],
 [28.09,31.85,-25.13,-23.39],
 [30.18,31.85,-23.42,-21.09],
 [28.02,30.27,-23.42,-21.88],
 [24.78,35.55,-27.4,-26.05],
 [25.62,26.96,-26.1,-25.26],
 [28.43,29.71,-26.1,-25.26],
 [32.47,33.83,-26.1,-25.26],
 [22.69,24.07,-25.96,-22.88],
 [34.58,36.02,-24.73,-21.86],
 [23.86,26.94,-12.51,-11.77,x=>timberHeight(26.94-x)],
 [17.72,20.8,-13.96,-13.21,x=>timberHeight(x-17.72)]
];

// Same metre frame as the model. Preserve the stepped cells themselves.
export const studyWalk=[
 // The grid pitch is 24 cm. Clear the old planter mask, then keep
 // the centre of the walker off the new bed, bin and chair backs.
 [14.27,22.92,-15.33,-12.21,false],
 [14.85,22.14,-15.31,-13.72,true],
 [15.48,16.01,-13.76,-12.27,true],
 [15.48,20.86,-12.85,-12.35,true],
 [14.85,15.47,-13.10,-12.27,true],
 [14.85,15.47,-14.02,-13.71,false],
 [20.14,20.84,-13.77,-12.21,true],
 [22.04,22.91,-15.12,-13.83,true],
 [13.74,14.82,-15.80,-13.64,false],
 [14.31,15.44,-16.79,-14.36,true],
 [11.86,15.43,-16.79,-15.86,true],
 [11.19,11.85,-17.12,-14.91,false],
 [13.11,14.06,-15.82,-14.76,false],
 [15.48,17.62,-17.96,-15.93,false],
 [22.82,28.93,-16.81,-15.31,true],
 [22.82,23.04,-16.29,-15.74,false],
 // Lift waiting area and the turn from the entrance gates.
 [28.72,31.65,-15.4,-14.86,true],
 [33.96,34.31,-13.57,-12.35,true],
 [22.82,24.37,-15.39,-7.76,true],
 [22.22,34.13,-7.75,-7.44,false],
 [23.00,33.29,-7.52,-6.18,false],
 [24.33,33.60,-9.49,-7.76,true],
 [33.60,34.73,-9.16,-8.68,true],
 // Close the extra row of cells at the two returns of the glass.
 [22.22,22.59,-8.49,-7.74,false],
 [33.70,34.17,-8.54,-7.74,false],
 // Window aisle, opposite desk ends, and the two chair aisles.
 [15.72,15.83,-12.13,-1.48,true],
 [21.01,21.13,-12.81,-10.16,true],
 ...[-11.26,-8.56,-5.56,-2.66].map(z=>[20.69,21,z-.85,z+.85,false]),
 [26.32,27.10,-6.13,-1.39,true],
 [29.44,30.22,-6.13,-1.39,true],
 // The closed office door, two orchid pots, booklet stand and antenna.
 [35.28,36.83,-9.73,1.15,false],
 [34.2,35.01,-9.45,-7.12,true],
 [35.02,35.29,-9.46,-8.08,false],
 [34.88,35.29,-6.95,-5.94,false],
 [34.89,35.29,-1.63,-.99,false]
];
