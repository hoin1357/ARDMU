import {AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial} from 'three';
import {group,halo} from './night-props.mjs';
import {h8} from './survey-fit-v49.mjs';

// Fill in the stair end of atriumGarden. The eye at (-2.55,1.01,-29.78)
// looks along +Z between two tall stems, over a shorter spray of leaves.
export function createShrub(scene){
 const bush=group(scene,'강당 계단 앞 수풀',h8[0],h8[1],h8[2],-h8[3]*Math.PI/180);
 const pos=[],rgb=[],indices=[],color=new Color();
 let seed=52;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function leaf(x,y,z,angle,len,rise,width,tint){
  const c=Math.cos(angle),s=Math.sin(angle),start=pos.length/3;
  color.setHex(tint).multiplyScalar(.74+rand()*.48);
  // A narrow raised midrib catches the cool light in the foreground.
  const near=y>.64&&x>-3.1&&x<-2.2,steps=near?11:5,tilt=rand()-.5;
  const profile=near?[-1,-.04,0,.04,1]:[-1,0,1],n=profile.length;
  for(let i=0;i<=steps;i++){
   const t=i/steps,curve=Math.sin(t*Math.PI),w=width*curve*(1.25-.5*t);
   for(const edge of profile){
    const fold=tilt*edge+.26*(1-Math.abs(edge));
    pos.push(x+c*len*t-s*edge*w,y+rise*t+curve*len*.23+w*fold,z+s*len*t+c*edge*w);
    const light=(.55+.55*t)*(edge?1:near?2.1:1.38);
    rgb.push(color.r*light,color.g*light,color.b*light);
   }
   if(i)for(let k=start+i*n;k<start+i*n+n-1;k++)indices.push(k-n,k,k+1,k-n,k+1,k+1-n);
  }
 }
 for(const [x,z,h] of [[-3.28,-29.85,1.02],[-3.02,-29.64,1.25],[-2.89,-29.54,1.12],
  [-2.62,-29.55,.81],[-2.47,-29.54,.78],[-2.28,-29.57,1.19],[-2.07,-29.8,1.32],
  [-1.84,-29.68,1.08],[-1.42,-29.8,1.16]]){
  leaf(x,.24,z,Math.PI/2,.01,h-.24,.011,0x465b34);
  for(let i=0;i<18;i++){
   const y=.32+(h-.32)*i/17;
   leaf(x,y,z,i*2.4+x*4,.165+rand()*.12,rand()*.21-.11,.049+rand()*.042,i%3?0x346344:0x60844b);
  }
 }
 // Keep the lower branches visible in portrait as well as landscape.
 leaf(-2.47,.772,-29.54,2.02,.113,.127,.05,0x467752);
 leaf(-2.62,.803,-29.55,1.86,.127,.097,.058,0x396448);
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const leaves=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.81});
 bush.add(new Mesh(geo,leaves));
 const glow=halo(bush,-2.23,.82,-29.29,3.45,1.96,0xacf6bf,0,false);
 glow.blending=AdditiveBlending;
 bush.visible=false;bush.updateMatrixWorld(true);
 return {
  update(active,hidden,time){
   bush.visible=active;
   if(!active)return;
   const pulse=hidden?0:.75+.25*Math.sin(time*3.1);
   leaves.color.setScalar(1+pulse*7);
   glow.visible=!hidden;
   glow.opacity=pulse*.21;
  },
  dispose(){
   bush.removeFromParent();
   for(const o of bush.children){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
  }
 };
}
