import {makePortal} from './walk-world.js';

// P23/24, V23 and V13. Use the original local facade coordinates for both
// the moving glass and collision. Stop before the fixed inner glazing.
function entrance(key,label,pose,u,v,h,span,height,left,right,back,blocked){
 const [X,Y,Z,degrees]=pose,a=-degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return {key,id:key[1]+'h-lobby',label,pose,u,v,h,span,height,blocked,
  x:X+c*u+s*v,y:Y+h,z:Z-s*u+c*v,nx:-s,nz:-c,
  width:right-left,offset:(left+right)/2-u,depth:v-back};
}
export const entrances={
 H2:entrance('H2','2호관 안마당 현관',[90.512,10.994,-84.276,.4],3.84,.022,.006,1.36,2.44,-.055,5.465,-2.50),
 // Keep the right-hand stair, vending machine and left planter out of the walking grid.
 H5:entrance('H5','5호관 정문 현관',[-41.32,12.827,-94.51,12.72],-1.05,-.074,.002,2.04,2.46,-2.265,1.665,-4.27,
  (u,v)=>u>-.06&&v< -1.91||u>.75&&v> -1.83),
 H7:entrance('H7','7호관 앞마당 현관',[-147.5,21.58,-161.637,-91.55],-.222,-.024,.111,1.65,2.13,-1.895,1.445,-2.585,
  (u,v)=>u<-.86&&v< -1.49)
};

// Limit each unmeasured lobby to the enclosed area behind its exterior door.
// Local +X follows the facade. Local -Z points into the building.
export function registerLobbies(data,lobbies){
 for(const lobby of lobbies){
  const {id,key,label,x,y,z,nx,nz,width,depth,span,height}=lobby;
  const at=(u,d,h=y)=>[x-nz*u+nx*d,h,z+nx*u+nz*d];
  const pitch=.1,cols=Math.floor((width/2-.32)/pitch),rows=Math.floor((depth-.32)/pitch)-2;
  const start=(lobby.offset??0)-cols*pitch,front=-(rows+2)*pitch;
  let grid='\0\0'.repeat((2*cols+1)*rows);
  if(lobby.blocked){
   grid='';
   for(let j=0;j<rows;j++)for(let i=0;i<=2*cols;i++){
    grid+=lobby.blocked(start+i*pitch+lobby.u,front+j*pitch+lobby.v)?'\xff\xff':'\0\0';
   }
  }
  data.worldNav.floors[id]={
   lobby,label,matrix:[-nz,0,nx,0, 0,1,0,0, -nx,0,-nz,0, x,y,z,1],
   gr:[start,front,2*cols+1,rows,pitch],
   // prepareFloor decodes each unsigned height as base + cm/100 - 25.
   base:25,grid:btoa(grid)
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
  if(lobby===entrances.H5)portal.standOutside=at(0,-2.12,12.71);
  if(lobby===entrances.H7)portal.standOutside=at(0,-2.10,21.58);
  data.doors.push(bank);
  data.worldNav.portals.push(portal);
 }
}
