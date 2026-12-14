import {AlwaysDepth,MathUtils,Quaternion,Sprite,SpriteMaterial,SRGBColorSpace,TextureLoader,Vector3} from 'three';

// The blue card and its loose strap stay in the world. The artwork was
// registered against its left edge, with the thumb crossing onto the print.
export function createCardPickup(id){
 const map=new TextureLoader().load('./night-card-frames.webp');
 map.colorSpace=SRGBColorSpace;
 const material=new SpriteMaterial({map,transparent:true,depthFunc:AlwaysDepth,
  alphaTest:.17,fog:false,toneMapped:false,color:0xcad1de});
 const pose={value:new Vector3()};
 material.onBeforeCompile=shader=>{
  shader.uniforms.pose=pose;
  shader.fragmentShader='uniform vec3 pose;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 uv=vec2(1.,0.)+(vec2(-1.,1.)*(1.-vMapUv))*pose.z;
   float run=.5*(1.-uv.x+uv.y),across=uv.x+uv.y-1.;
   uv+=max(0.,max(.046-uv.x,uv.y-.954))*vec2(1.,-1.);
   if(uv.x>.92||uv.y<.11)discard;
   vec2 tile=(uv+vec2(mod(pose.x,10.),floor(pose.x/10.)))/vec2(10.,5.);
   vec4 art=texture2D(map,vec2(tile.x,1.-tile.y));
   float sleeve=smoothstep(.764,.825,run),axis=abs(across-pose.y);
   float radius=.21+.105*smoothstep(.76,1.3,run);
   vec3 cloth=vec3(.011,.025,.057)*(1.1-.62*smoothstep(.0,radius,axis));
   art=mix(art,vec4(cloth,1.-smoothstep(radius-.006,radius+.006,axis)),sleeve);
   art.a=smoothstep(.14,.83,art.a);
   diffuseColor*=art;
  `);
 };
 const hand=new Sprite(material),edge=new Vector3(),top=new Vector3(),eye=new Quaternion();
 hand.name='학생증 가장자리를 집는 왼손';hand.visible=false;
 hand.frustumCulled=false;hand.renderOrder=63;id.add(hand);
 function draw(camera,t,held){
  hand.visible=t>.015&&!!map.image;
  if(!hand.visible)return;
  const reach=MathUtils.smootherstep(t,.063,.357);
  id.updateWorldMatrix(true,false);
  eye.copy(camera.quaternion).invert();
  // Let the palm cover the cracked edge. Switch to the pinched thumb
  // only once both hand and card have passed below the camera.
  const gripX=held?-.042:-.013;
  edge.set(gripX,.0055,.012).applyMatrix4(id.matrixWorld).sub(camera.position).applyQuaternion(eye);
  top.set(gripX-.002,.0055,-.052).applyMatrix4(id.matrixWorld).sub(camera.position).applyQuaternion(eye);
  const angle=Math.atan2(top.x/top.z-edge.x/edge.z,edge.y/edge.z-top.y/top.z);
  const height=-2*edge.z*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
  const sweep=Math.sin(reach*Math.PI);
  edge.x-=height*Math.min(1,camera.aspect*.83)*(.34*(1-reach)+.042*sweep);
  edge.y-=height*(.76*(1-reach)-.04*sweep);
  hand.position.copy(id.worldToLocal(edge.applyQuaternion(camera.quaternion).add(camera.position)));
  // Keep the palm in proportion to the card as the camera bends forward.
  const size=.253+.052*(1-reach);
  const extent=MathUtils.clamp(1.5*height/size,2.3,5.5);
  hand.center.set(1-.332/extent,1-.411/extent);
  hand.scale.setScalar(size*extent);
  material.rotation=MathUtils.clamp(angle,-.31,.29)*reach+.24*(1-reach)-.103*sweep;
  pose.value.set(held?49:4,held?.106:-.045,extent);
 }
 return {draw,map,dispose(){hand.removeFromParent();map.dispose();material.dispose();}};
}
