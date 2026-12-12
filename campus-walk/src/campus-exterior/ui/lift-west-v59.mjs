import {Matrix4} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

// Centre of the sill (+Z points out into the lobby). The existing call
// buttons and tactile pads stay on the wall and floor on all four landings.
export const westStops=[
 {id:'h6-main',floor:'6h-1f',x:-82.09703,y:12.73,z:-112.98201,yaw:1.3476211,width:1.3,height:2.145,depth:1.85,glass:false,callSide:0},
 {id:'h8-hall',floor:'inside8f1',x:-99.79057,y:-0.75,z:-78.75757,yaw:1.3439035,width:0.98,height:2.135,depth:1.602,glass:false,callSide:0},
 {id:'h8-upper',floor:'inside8f4',x:-91.62629,y:12.54,z:-35.92172,yaw:1.3736439,width:0.98,height:2.12,depth:1.604,glass:false,callSide:0},
 {id:'h8-wc',floor:'inside8f1',x:-100.26393,y:-0.75,z:-34.52025,yaw:1.3439035,width:0.98,height:2.135,depth:1.602,glass:false,callSide:0}
];

export function fitWestLifts(model){
 const six=model.getObjectByName('DMU_FLOOR_6h-1f');
 const {x,y,z,yaw,width,height}=westStops[0];
 const local=new Matrix4().makeRotationY(yaw).setPosition(x,y,z).invert();
 // The two H6 doors and the handrail are part of the same steel batch as
 // the P.S. cupboards. Crop both the interior and flight copies locally.
 for(const name of ['geometry_82_4','H6 exterior geometry_82_4','geometry_175_4','geometry_116_3','geometry_117_3','geometry_118_3']){
  const o=six.getObjectByName(name);
  const {geometry}=trimVolumes({geometry:o.geometry,matrixWorld:local.clone().multiply(o.matrixWorld)},[
   [-width/2,width/2,0,height,-.13,.07],[-.98,.98,.002,height,-1.95,-.13]
  ]);
  if(geometry)o.geometry=geometry;
 }
 // Hall 8 uses the same surveyed cabin twice on 1F. Keep its jambs,
 // pocket walls and lift controls. Replace the old panels and cabin fittings.
 const lobby=model.getObjectByName('DMU_FLOOR_inside8f1');
 for(let i=0;i<2;i++){
  for(const j of [0,1])lobby.getObjectByName('Door_h8_lift_'+i+'_'+j).removeFromParent();
  const prefix=i?'Survey copy ':'';
  for(const n of [385,386,388,389,391,392,393,394,395])
   lobby.getObjectByName(prefix+'geometry_'+n+'_1').removeFromParent();
  for(let n=854;n<=863;n++)
   lobby.getObjectByName((i?prefix:'geometry_')+n).removeFromParent();
 }
 const upper=model.getObjectByName('DMU_FLOOR_inside8f4');
 for(const k of ['23_8','24_9','25_9','27_8','29_7','30_8','31_8','32_8','33_7'])
  upper.getObjectByName('geometry_'+k).removeFromParent();
}
