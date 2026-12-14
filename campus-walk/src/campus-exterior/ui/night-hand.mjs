import {AlwaysDepth,LessEqualDepth,MathUtils,Quaternion,Sprite,SpriteMaterial,SRGBColorSpace,TextureLoader,Vector3,Vector4} from 'three';

// Illustrated frames per movement. Anchors are the fingertip or thumb
// contact, measured from the top left after orienting the art right-handed.
const frames={point:[.07,.132],can:[.247,.215]};
const maps={},loader=new TextureLoader();
const offsetQuaternion=new Quaternion();
let owners=0;

// The cuff continues diagonally past the edge of each drawing. Extend only
// that fabric when reaching across a wide viewport, leaving the fingers 1:1.
function drawing(parent,left,thumb=false){
 const uniform={value:new Vector4(Number(left),0,Number(thumb),0)},cell={value:0},extent={value:2.4};
 // Write only the hand silhouette to depth. Otherwise the campus contact
 // lighting pass projects furniture and curtain shadows through the skin.
 const material=new SpriteMaterial({map:maps.point,depthFunc:AlwaysDepth,alphaTest:.14,
  fog:false,toneMapped:false,transparent:true,color:0xadb9c8});
 material.onBeforeCompile=shader=>{
  shader.uniforms.pose=uniform;shader.uniforms.cell=cell;shader.uniforms.extent=extent;
  shader.fragmentShader='uniform vec4 pose; uniform float cell, extent;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 uv=vec2(mix(vMapUv.x,1.-vMapUv.x,pose.x),1.-vMapUv.y)*extent;
   float run=.5*(uv.x+uv.y),crosswise=uv.x-uv.y;
   float cuff=max(0.,max(uv.x,uv.y)-.962);
   uv-=cuff;
   if(min(uv.x,uv.y)<.005) discard;
   if(pose.z>.5 && run<.47 && (uv.x<max(.165,.295-.003*cell) || uv.y>.197+.047*smoothstep(.163,.255,uv.x)+max(0.,uv.x-.286)*1.29)) discard;
   uv=(uv+vec2(mod(cell,10.),floor(cell/10.)))/vec2(10.,5.);
   vec2 st=vec2(uv.x,1.-uv.y);
   vec4 source=texture2D(map,st);
   float skin=smoothstep(-.004,.035,source.r-source.b);
   // Keep the knuckle and nail edges crisp, grouping the smaller details
   // into soft paint tones. Cool reflected light falls on the far edge.
   vec4 soft=texture2D(map,st,1.);
   vec3 pigment=mix(source.rgb,soft.rgb,.65*skin*soft.a);
   float value=dot(pigment,vec3(.24,.66,.1));
   float wash=.13*smoothstep(.03,.23,value)+.22*smoothstep(.19,.42,value)+.27*smoothstep(.39,.7,value);
   vec3 flesh=mix(pigment,vec3(wash),.46);
   vec3 bounce=vec3(.27,.43,.57)*(.85+.22*smoothstep(-.21,.17,crosswise));
   flesh*=mix(diffuseColor.rgb,bounce,.44);
   flesh+=vec3(.006,.022,.032)*smoothstep(.1,.56,value)*(1.-soft.a);
   // The cuff turns with the wrist. Keep a single, smooth outline beyond it.
   float sleeve=smoothstep(.688,.766,run);
   float axis=abs(crosswise+.04+pose.w*smoothstep(.7,1.36,run)*2.);
   float radius=.277+.086*smoothstep(.68,1.36,run);
   vec3 fabric=vec3(.012,.027,.059)*(1.12-.66*smoothstep(.0,radius,axis));
   vec3 tint=mix(diffuseColor.rgb,vec3(.34,.42,.55),.73);
   source.rgb=mix(pigment*vec3(.68,.98,1.34)*tint,flesh,skin);
   source=mix(source,vec4(fabric*tint,1.-smoothstep(radius-.006,radius+.006,axis)),sleeve);
   source.a=smoothstep(.13,.79,source.a);
   diffuseColor=vec4(source.rgb,diffuseColor.a*source.a);
  `);
 };
 const sprite=new Sprite(material);
 sprite.name=left?'왼손 그림':'오른손 그림';
 sprite.visible=false;sprite.frustumCulled=false;sprite.renderOrder=thumb?62:61;
 parent.add(sprite);
 return {sprite,uniform,cell,extent};
}

export function createHand(parent,side='right',tint=0x99a8bb){
 if(!owners++)for(const name of Object.keys(frames)){
  const map=maps[name]=loader.load('./night-'+name+'-frames.webp');
  map.colorSpace=SRGBColorSpace;
 }
 const left=side==='left',sign=left?-1:1;
 const palm=drawing(parent,left),point=new Vector3(),offset=new Vector3();
 let thumb;
 function hide(){
  palm.sprite.visible=false;
  if(thumb)thumb.sprite.visible=false;
 }
 function place(camera,pose,reach,closed,x,y,z,width,roll=0){
  if(!reach){hide();return;}
  const [u,v]=frames[pose],index=Math.round(49*MathUtils.clamp(closed,0,1));
  parent.updateWorldMatrix(true,false);
  point.set(x,y,z).applyMatrix4(parent.matrixWorld);
  const depth=offset.copy(point).sub(camera.position).applyQuaternion(offsetQuaternion.copy(camera.quaternion).invert()).z;
  if(depth>=-camera.near){hide();return;}
  const height=-2*depth*Math.tan(camera.fov*Math.PI/360);
  // Ease in from below the frame, then follow the exact contact on the prop.
  offset.set(sign*(1-reach)*.39,-(1-reach)*.79+.057*Math.sin(reach*Math.PI),0)
   .multiplyScalar(height).applyQuaternion(camera.quaternion);
  point.add(offset);parent.worldToLocal(point);
  // A can is first touched at arm's length. Extend the sleeve down to the
  // frame edge while matching the hand to the can's projected diameter.
  const extent=MathUtils.clamp(.79*height/width,2.4,7.5);
  const size=extent*width;
  const layer=palm.sprite;
  palm.extent.value=extent;
  layer.position.copy(point);layer.scale.setScalar(size);
  layer.center.set(left?1-u/extent:u/extent,1-v/extent);
  layer.visible=true;
  const mat=layer.material;
  mat.map=maps[pose];palm.cell.value=index;
  const sweep=Math.sin(Math.PI*reach),tension=Math.sin(Math.PI*closed);
  mat.rotation=roll+sign*(-.35*(1-reach)+.17*sweep-.09*tension);
  mat.color.setHex(tint).multiplyScalar(.81+.19*reach-.08*tension);
  const wrapped=pose==='can'&&index>=13;
  mat.depthFunc=wrapped?LessEqualDepth:AlwaysDepth;
  palm.uniform.value.w=.10*sweep-.041*tension-.12*sign*roll;
  // The can occludes the fingers, but the thumb and the complete sleeve
  // remain in front. A distant billboard would otherwise cut into the floor.
  if(wrapped){
   thumb??=drawing(parent,left,true);
   thumb.uniform.value.w=palm.uniform.value.w;
   const tip=thumb.sprite;thumb.cell.value=index;thumb.extent.value=extent;
   tip.visible=true;tip.position.copy(point);tip.center.copy(layer.center);tip.scale.copy(layer.scale);
   tip.material.map=mat.map;tip.material.rotation=mat.rotation;tip.material.color.copy(mat.color);
  }else if(thumb)thumb.sprite.visible=false;
 }
 function dispose(){
  for(const art of [palm,thumb])if(art){art.sprite.removeFromParent();art.sprite.material.dispose();}
  if(!--owners)for(const key in maps){maps[key].dispose();delete maps[key];}
 }
 return {place,hide,dispose,maps};
}
