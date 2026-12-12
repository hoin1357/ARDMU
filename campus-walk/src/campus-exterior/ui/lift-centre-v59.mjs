import {room} from './survey-fit-v49.mjs';
import {glaze} from './glass-v59.mjs';

// Measured centres of the old 1.30 m openings, on the lobby wall face.
// The two cars in Hall 1 have different spacing on the upper landing.
export const centreStops=[
 {id:'h1-1',floor:'1h-1f',x:76.97,y:0.03,z:-31.4,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2.1,glass:false},
 {id:'h1-4',floor:'1h-4f',x:70.37,y:13.5151,z:-31.3,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2,glass:false},
 {id:'lib-1',floor:'lib-1f',x:29.93,y:0.03,z:-16.2,yaw:0,width:1.30,height:2.13,depth:2.1,glass:false,callSide:1},
 {id:'lib-4',floor:'lib-4f',x:23.43,y:13.03754,z:-18.283,yaw:0,width:1.30,height:2.13,depth:2.1,glass:false,callSide:1},
 {id:'h4-1',floor:'4h-1f',x:-56.5,y:12.75,z:-87.67,yaw:Math.PI/2,width:1.30,height:2.13,depth:1.72,glass:true,frame:false,callSide:1},
 {id:'h4-6',floor:'4h-6f',x:-56.6,y:30.45,z:-86.72,yaw:Math.PI/2,width:1.30,height:2.13,depth:1.64,glass:true,frame:false,callSide:0},
 {id:'h1-1b',floor:'1h-1f',x:76.97,y:0.03,z:-34.9,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2.1,glass:false},
 {id:'h1-4b',floor:'1h-4f',x:70.37,y:13.5151,z:-34.5,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2,glass:false},
];

// The floor exports had permanent, open cars. Keep the surrounding shaft
// and remove the old floor, threshold and front returns behind the new car.
const oldCars={
 '1h-1f':['18','35','36','37','41','44'],
 '1h-4f':['42_1','80_1','81_1','85_1','88_1'],
 'lib-1f':['96_6','114_4','115_5','116_5','120_5','123_5'],
 'lib-4f':['28_11','58_7','59_7','60_8','64_8','67_8'],
 '4h-1f':[null,'85_2','86_2','87_3','92_3','93_3'],
 '4h-6f':[null,'56_4','57_4']
};

export function fitCentreLifts(model){
 for(const {floor,x,y,z,yaw,id,glass} of centreStops){
  const {remove,box,cut,node}=room(model,floor,[x,y,z,-yaw*180/Math.PI]);
  const [wall,...old]=oldCars[floor];
  if(!id.endsWith('b'))remove(...old.map(k=>'geometry_'+k));
  if(!glass){
   box('geometry_'+wall,-.65,.65,-.12,0,2.17,floor==='1h-1f'?3.52:3.05);
   if(id==='lib-1'){
    // The V26 return and its tiled reveal overlap the left car wall.
    // Leave the display case and the outer corner of the jamb intact.
    const recess=[-.96,-.63,.001,2.26,-1.05,-.076];
    for(const k of ['geometry_96_6','geometry_98_7','Survey lib-1f 37','Survey lib-1f 38','Fittings lib-1f objects'])
     cut(k,recess);
    box('geometry_96_6',-.972,-.953,-.91,-.068,0,2.26);
    box('geometry_96_6',-.972,-.65,-.08,.007,0,2.26);
   }
   continue;
  }
  // Hall 4's shaft is glazed. The old facade crosses through the cab
  // on both floors, including the duplicate used outside walk mode.
  // At 6F one mullion projects through the call landing, and a
  // crossbar extends beyond the car into the neighbouring glass bay.
  const lower=id==='h4-1',shaft=lower
   ?[-1.01,1.01,-.006,2.34,-1.94,.032]
   :[-1.01,2.57,-.01,2.36,-1.94,1.5];
  for(const mesh of model.getObjectByName('DMU_EXTERIOR').children){
   if(mesh.isMesh&&/exterior_(168_180_168|108_108_108|192_192_180|180_192_180|216_204_180|96_120_108|108_132_144)@1/.test(mesh.name))
    cut(mesh,shaft);
  }
  cut(lower?'geometry_54_3':'geometry_25_4',[-1.01,1.01,.84,.94,-1.80,-1.62]);
  if(lower){
   cut('geometry_56_3',[-1.01,1.01,.38,2.34,-2.06,-1.78]);
   // glassCentre has already separated Hall 1's windows. The remaining
   // faces in that batch wrap the two sides of this glazed lift shaft.
   const returns=model.getObjectByName('Exterior fittings · H1 library fixed pane');
   cut(returns,[-1.01,1.01,.37,2.34,-2.06,-1.99]);
   glaze(returns,.16);
   glaze(box(node('geometry_91_3').material,-1.01,1.01,-2.033,-2.018,.38,2.34),.16);
  }
 }
}
