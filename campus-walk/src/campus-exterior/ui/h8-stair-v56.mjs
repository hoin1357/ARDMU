import {Matrix4} from 'three';
import {grid,h8,room} from './survey-fit-v49.mjs';

// P81, V09 00:04 and V12 03:00. The thirteen central steps rise
// towards the window. Both side flights turn back over the striped bays.
const start=8.608,turn=12.248,pitch=.28,mid=1.989,upper=4.14;
const left=-5.182,railL=-3.792,railR=-1.48,right=-.19;
const shift=(x,y,z)=>new Matrix4().makeTranslation(x,y,z);
const span=(z,Z,a,b)=>shift(0,0,a).multiply(new Matrix4().makeScale(1,1,(b-a)/(Z-z))).multiply(shift(0,0,-z));
const keys=(...ids)=>ids.map(id=>'geometry_'+id);

export function fitH8Stair(model){
 const {group,box,cut,part,remove}=room(model,'inside8f1',h8);
 group.name='H8 Subway stair';
 const wall='geometry_378_1',slab='geometry_350_2';
 // Fit the lower flight between the two inner handrails, leaving
 // the established restroom wall and entrance in place.
 const lower=span(railL,-1.162,railL,railR);
 for(const y of [-.26,-.50])part(['geometry_346_2'],shift(0,y,0).multiply(lower),true);
 part(keys('343_2','344_2','345_2','346_2','351_2','352_1'),lower);
 part([slab],span(left,-1.162,left,right));
 part(keys('349_2','353_2','354_1','356_1','357_1','358_1'),span(left,railL,railR,right),true);
 part(['geometry_359_1'],span(left,railL,left,right));
 part(keys('149_5','150_5','151_5','156_5'),shift(-1.35,0,-.21));
 part(keys('153_5','154_5','155_5','332_2'),shift(-.84,.04,-.21));
 box('geometry_332_2',8.632,8.664,-2.703,-2.671,2.61,3.08);

 // The single-flight export covers the second flight with the restroom
 // ceiling. Open the well and carry the walls up to a common soffit.
 cut('overhead_382',[8.9,12.12,2.7,2.8,-.73,right+.03]);
 for(const k of keys('330_2','331_2'))cut(k,[start,13.29,3.22,4.38,left,right+.03]);
 remove('geometry_347_2','geometry_348_2','overhead_355');
 box(wall,7.91,13.32,left,right,6.24,6.34);
 box(wall,13.218,13.32,left,right,4.36,6.24);
 box(wall,8.27,10.96,right,-.05,2.77,6.24);
 box(wall,10.96,13.32,right,-.05,0,6.24);
 box(wall,7.91,8.27,right,-.05,3.23,6.24);
 box(wall,8.27,8.41,-.05,5.2,2.77,3.23);
 box(wall,7.91,13.32,left-.1,left,3.23,6.24);
 box(wall,8.88,13.22,left-.3,left,0,3.23);
 box(wall,7.91,start,left,right,3.23,3.99);
 box(wall,7.963,8.898,left,railL,3.075,3.23);
 box(wall,start,8.9,railL,railR,3.215,3.99);
 box(slab,7.963,start,railL,railR,3.99,upper);
 // At the head of the two returns the guard spans the central opening.
 for(const z of [railL,(railL+railR)/2,railR])box('geometry_353_2',start-.025,start+.025,z-.02,z+.02,upper,5.02);
 for(const y of [4.48,4.74,5.02])box('geometry_354_1',start-.025,start+.025,railL,railR,y-.02,y+.02);
}

function stairHeight(x,z){
 if(x>12.86||z<left+.26||z>right-.26)return null;
 if(x>turn+.24)return mid;
 if(Math.abs(z-railL)<.24||Math.abs(z-railR)<.24)return null;
 if(z>railL&&z<railR)return x<start?0:Math.min(13,1+Math.floor((x-start)/pitch))*mid/13;
 return mid+Math.min(13,Math.ceil(Math.max(0,turn-x)/pitch))*(upper-mid)/13;
}
export function fitH8StairWalk(data){
 grid(data,'inside8f1',h8,[[8.26,13.25,left,right,stairHeight]]);
}
