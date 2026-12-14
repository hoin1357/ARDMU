import {Matrix4,Vector3} from 'three';
import {grid,h8,room} from './survey-fit-v49.mjs';

// P69, P80 and V12 191–193 place the notice pier out in the open,
// just inside the Subway end of the CU aisle. Distances are estimates.
const x=-1.52,z=-5.04;
export function fitCuPier(model){
 const pier=room(model,'inside8f1',h8);
 // Square the skewed export against the shopfront. Move both storeys
 // and the mounted evacuation diagram in the same local frame.
 const move=new Matrix4().makeTranslation(x,0,z)
  .multiply(new Matrix4().makeScale(1.59,5.9/(5.87-.012),.74))
  .multiply(new Matrix4().makeRotationY(Math.atan2(.291,1.08)))
  .multiply(new Matrix4().makeTranslation(2.8445,-.012,7.32));
 pier.part(['197_5','411_1','198_5','199_5','200_4','201_5','202_4','272_3','342_2'].map(k=>'geometry_'+k),move);
}

export function walkCuPier(data){
 grid(data,'inside8f1',h8,[
  // Keep the roped-off sculpture beside the LED clear of walkers.
  [-2.94,-2.02,-8.35,-6.24,true],[-3.55,-2.02,-7.18,-6.24,true],
  [x-.61,x+.65,z-.68,z+.68],
  // Clear the old display-only grids. Keep both service counters,
  // the glazed partitions and the furniture out of the walking aisles.
  [-18.48,-3.72,-4.52,.07],
  [-17.85,-4.27,-4.06,.44,true],[-4.38,-3.3,-1.78,-.75,true],
  [-16.52,-4.76,-.57,.55],[-16.11,-4.73,-4.13,-3.03],
  ...[-6.12,-8.3,-10.48,-12.66,-14.84].map(u=>[u-1.08,u+1.08,-2.64,-1.55]),
  [-14.58,-4.5,-9.46,-6.3],
  [-14.16,-4.86,-9.08,-6.83,true],
  [-5.78,-5.26,-7.62,-5.85,true],
  [-14.58,-10.39,-9.46,-8.63],[-14.58,-10.46,-7.8,-6.54],
  [-9.98,-6.5,-8.61,-7.29],[-6.14,-4.56,-9.39,-7.43]
 ]);
 const m=new Matrix4().makeRotationY(-h8[3]*Math.PI/180),offset=new Vector3(...h8);
 const point=(x,z)=>new Vector3(x,0,z).applyMatrix4(m).add(offset).toArray();
 data.doors.push(
  {id:'h8-subway',floor:'inside8f1',interiorOnly:true,label:'8호관 서브웨이',
   leaves:[-.50,-2.04].map((z,i)=>({node:'Door_h8_subway_'+i,hinge:point(-3.97,z),
    end:point(-3.97,-1.27),top:h8[1]+2.225,angle:(i?-1:1)*Math.PI/2}))},
  {id:'h8-cu',floor:'inside8f1',interiorOnly:true,label:'8호관 CU',
   leaves:[{node:'Door_h8_cu',hinge:point(-6.035,-6.53),end:point(-5.005,-6.53),
    top:h8[1]+2.175,slide:new Vector3(-1.04,0,-.092).applyMatrix4(m).toArray()}]}
 );
}
