import {makePortal} from './walk-world.js';

// Limit each unmeasured lobby to the enclosed area behind its exterior door.
// Local +X follows the facade. Local -Z points into the building.
export function registerLobbies(data,lobbies){
 for(const lobby of lobbies){
  const {id,key,label,x,y,z,nx,nz,width,depth,span,height}=lobby;
  const at=(u,d,h=y)=>[x-nz*u+nx*d,h,z+nx*u+nz*d];
  const pitch=.1,cols=Math.floor((width/2-.32)/pitch),rows=Math.floor((depth-.32)/pitch)-2;
  data.worldNav.floors[id]={
   lobby,label,matrix:[-nz,0,nx,0, 0,1,0,0, -nx,0,-nz,0, x,y,z,1],
   gr:[-cols*pitch,-(rows+2)*pitch,2*cols+1,rows,pitch],
   // prepareFloor decodes each unsigned height as base + cm/100 - 25.
   base:25,grid:btoa('\0\0'.repeat((2*cols+1)*rows))
  };
  const bank={id,floor:id,label,leaves:[-1,1].map((side,i)=>({
   node:'Door_'+id+'_'+i,hinge:at(side*span/2,0),end:at(0,0),
   top:y+height,thickness:.07,angle:-side*Math.PI/2
  }))};
  // H2 has five existing steps. Only the top landing is a threshold.
  // H7's courtyard is on the upper route, separate from the base terrain.
  const portal=makePortal({...bank,outsideRegion:key==='H7'?'route':'base',
   outside:at(0,key==='H2'?-.5:-.8),inside:at(0,.6)});
  if(key==='H2')portal.standOutside=at(0,-1.85,10.35);
  data.doors.push(bank);
  data.worldNav.portals.push(portal);
 }
}
