import {Color,MathUtils,Matrix4,Vector3} from 'three';

// The four banks already light the turf in evening mode. Overdrive only
// those receivers and their paired lamps, without adding another light.
function floodlights(model){
 const lights=[],matrix=new Matrix4(),tint=new Color();
 for(const mesh of model.getObjectByName('Outdoor evening lamps').children){
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const [x,y,z]=matrix.elements.slice(12,15);
   if(x< -94&&x> -150&&y>27.9&&y<28.1&&z< -42&&z> -56){
    const base=new Color();mesh.getColorAt(i,base);
    lights.push({mesh,i,base});
   }
  }
 }
 return intensity=>{
  model.userData.fieldLight.value=8*intensity;
  for(const {mesh,i,base} of lights){
   mesh.setColorAt(i,tint.copy(base).multiplyScalar(1+4.2*intensity));
   mesh.instanceColor.needsUpdate=true;
  }
 };
}

export function createField({model,audio}){
 const {pitch}=model.userData,flood=floodlights(model);
 const point=new Vector3(),origin=new Vector3();
 let elapsed=-1,returning=false;
 const match={
  running:false,locked:true,
  kick(){audio.play('kick',ball.getWorldPosition(point));},
  goal(){
   if(match.locked)return;
   match.locked=true;
   elapsed=0;
   audio.play('goal');
  }
 };
 const {advance,body,ball,roll,stop,start,centre}=pitch.setMatch(match);
 const pos=body.position,prior=pos.clone(),rotation=ball.quaternion.clone();
 const leather=ball.material;
 ball.material=leather.clone();
 ball.material.emissiveMap=leather.map;
 ball.material.emissive.setHex(0xc1e2ff);
 function light(intensity){
  flood(intensity);
  ball.material.emissiveIntensity=.093+.46*intensity;
 }
 function reset(){
  light(0);stop();match.locked=true;match.running=false;
  returning=false;elapsed=-1;
  pos.set(start,0,0);ball.quaternion.copy(rotation);body.updateMatrixWorld(true);
 }
 reset();
 function update({dt,active,running}){
  match.running=running;
  match.locked=!active||elapsed>=0;
  if(!active&&elapsed<0)return;
  // Let the ball reach the back net and rebound before it starts to roll
  // on its own. Keep all of this on the game's clock, including the lights.
  if(!returning)advance(dt);
  if(elapsed<0)return;
  elapsed+=dt;
  const smooth=MathUtils.smoothstep;
  if(elapsed<3.4+dt)light(smooth(elapsed,.1,.42)*(1-smooth(elapsed,2.84,3.4)));
  if(elapsed<1.12)return;
  if(!returning){origin.copy(pos);stop();returning=true;}
  const t=smooth(elapsed,1.12,6.3);
  roll(origin.x+(centre-origin.x)*t,origin.z*(1-t));
  if(t===1){elapsed=-1;returning=false;}
 }
 function dispose(){
  reset();pitch.setMatch(null);
  ball.material.dispose();ball.material=leather;
  pos.copy(prior);body.updateMatrixWorld(true);
 }
 return {update,reset,dispose};
}
