import {Matrix4} from 'three';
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
  [x-.61,x+.65,z-.68,z+.68]
 ]);
}
