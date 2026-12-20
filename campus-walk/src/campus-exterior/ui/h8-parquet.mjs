import {CanvasTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshBasicMaterial,PlaneGeometry,RepeatWrapping,RGFormat,SRGBColorSpace} from 'three';
import {hallFlux} from './h8-trusses.mjs';
import {isIOS,textureContext} from './ios-compat.js';

// One continuous sheet for the random-length strips, painted lines and baked
// illumination. The U axis runs from the apron to the entrance, V from left
// to right as seen from the entrance. All drawing coordinates are in metres.
function boards(depth,width,lamps,random){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=isIOS?768:1536;
 const c=textureContext(canvas,{alpha:false}),w=width/2,d=depth/2;
 c.scale(canvas.width/depth,canvas.height/width);
 c.fillStyle='#cba572';c.fillRect(0,0,depth,width);
 const pitch=width/Math.round(width/.094);
 for(let y=0;y<width;y+=pitch){
  for(let x=-random()*1.8;x<depth;){
   const span=.68+random()*1.84,t=Math.round((random()+random()-1)*23),h=Math.round(random()*9-4);
   c.fillStyle=`rgb(${197+t+h},${157+t},${99+t-h})`;
   c.fillRect(x,y,span,pitch);
   c.fillStyle='rgba(73,40,14,.24)';
   c.fillRect(x,y,span,.004);c.fillRect(x,y,.008,pitch);
   c.fillStyle='rgba(255,237,194,.15)';c.fillRect(x,y+.004,span,.007);
   x+=span;
  }
 }
 // Cross-court baskets are mounted on the side walls. Keep markings and
 // anchor sockets on the same surface as the boards to avoid depth seams.
 c.translate(d,w);
 const line=(x,y,X,Y)=>{c.moveTo(x,y);c.lineTo(X,Y);};
 const circle=(x,y,r)=>{c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2);};
 c.lineWidth=.04;c.strokeStyle='#314d80';c.beginPath();
 c.rect(-9,-4.5,18,9);
 for(const x of [-3,0,3])line(x,-4.5,x,4.5);
 c.stroke();
 c.strokeStyle='#f9f6df';c.lineWidth=.05;c.beginPath();
 const end=w-.86;
 c.rect(-7.5,-end,15,2*end);
 line(-7.65,0,7.65,0);circle(0,0,1.8);
 for(const side of [-1,1]){
  // The cross-court is short. Keep both free-throw circles clear of centre.
  const y=side*end,key=side*Math.max(3.95,end-4.65);
  c.moveTo(-2.45,y);c.lineTo(-2.45,key);c.lineTo(2.45,key);c.lineTo(2.45,y);
  circle(0,key,1.8);
  for(const x of [-1,1])for(const a of [1.75,2.6,3.45,4.3])
   line(x*2.45,y-side*a,x*2.58,y-side*a);
 }
 c.stroke();
 for(const y of [-5.05,5.05]){
  c.fillStyle='#775e46';c.beginPath();circle(0,y,.064);c.fill();
  c.fillStyle='#b69766';c.beginPath();circle(0,y,.049);c.fill();
 }
 // Faint arcs of rubber and worn finish across the paint.
 for(let i=0;i<360;i++){
  const a=random()*6.28;
  c.strokeStyle=i%3?'rgba(77,59,38,.13)':'rgba(255,246,224,.28)';
  c.lineWidth=.005+random()*.012;
  c.beginPath();c.arc((random()-.5)*depth,(random()-.5)*width,.09+random()*.25,a,a+.15+random()*.59);c.stroke();
 }
 for(const [x,,z] of lamps){
  const light=c.createRadialGradient(x+d,-z,0,x+d,-z,4.4);
  light.addColorStop(0,'rgba(255,249,230,.13)');light.addColorStop(1,'rgba(255,249,230,0)');
  c.fillStyle=light;c.fillRect(x+d-4.4,-z-4.4,8.8,8.8);
 }
 // Contact and broader occlusion under the gallery and along the stage.
 function shade(x,y,X,Y,reach,strength){
  const g=c.createLinearGradient(x,y,x+(x===X?reach:0),y+(y===Y?reach:0));
  g.addColorStop(0,`rgba(39,24,12,${strength})`);
  g.addColorStop(.24,`rgba(39,24,12,${strength*.36})`);g.addColorStop(1,'rgba(39,24,12,0)');
  c.fillStyle=g;c.fillRect(x,y,x===X?reach:X-x,y===Y?reach:Y-y);
 }
 shade(-d,-w,-d,w,3.3,.39);shade(d,-w,d,w,-4.2,.34);
 for(const s of [-1,1]){
  shade(-d,s*w,d,s*w,-s*2.8,.26);shade(-d,s*w,d,s*w,-s*.17,.53);
  shade(-d+1.4,s*w,-d+1.4,s*(w-1.25),.33,.54);
  shade(-d,s*(w-1.25),-d+1.4,s*(w-1.25),-s*.32,.54);
 }
 const map=new CanvasTexture(canvas);
 map.flipY=false;map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}

// Short-wavelength grain and orange-peel variation in the finish. Mipmaps
// filter the fibres out at distance without blurring the court markings.
function varnish(random){
 const n=256,data=new Uint8Array(n*n*2);
 const field=Float32Array.from({length:n*n},()=>random()-.5);
 function noise(u,v){
  const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y;
  const row=j=>field[(x&255)+((j&255)<<8)]*(1-a)+field[((x+1)&255)+((j&255)<<8)]*a;
  return row(y)*(1-b)+row(y+1)*b;
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
  const ring=y+4*noise(x/62,y/20)+1.6*noise(x/28,y/9);
  const strand=noise(x/38,ring),fine=noise(x/8,2*ring);
  data[i++]=128+strand*114+fine*63+19*Math.sin(ring*1.65)+32*(random()-.5);
  data[i++]=128+145*noise(x/14,y/5)+85*(random()-.5);
 }
 const t=new DataTexture(data,n,n,RGFormat);
 t.wrapS=t.wrapT=RepeatWrapping;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.needsUpdate=true;
 return t;
}

// Pre-filter the high bays on their actual mounting plane. Reflect a single
// ray into this map instead of drawing a second camera or looping over lights.
function highlights(depth,width,lamps){
 const canvas=document.createElement('canvas');
 const hw=isIOS?256:512;
 canvas.width=hw;canvas.height=Math.round(hw*width/depth);
 const c=canvas.getContext('2d',{alpha:false});
 c.scale(canvas.width/depth,canvas.height/width);c.translate(depth,width/2);
 for(const [x,,z] of lamps){
  const g=c.createRadialGradient(x,-z,0,x,-z,1.92);
  for(const [t,v] of [[0,1],[.09,.81],[.21,.39],[.44,.13],[.68,.043],[1,0]])
   g.addColorStop(t,`rgba(255,255,255,${v})`);
  c.fillStyle=g;c.fillRect(x-1.92,-z-1.92,3.84,3.84);
 }
 const map=new CanvasTexture(canvas);map.flipY=false;
 return map;
}

export function buildParquet(group,{width,length,height,stageDepth,lamps=[],graduation,stageLens}){
 const depth=length-stageDepth;
 let seed=807;
 const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const material=new MeshBasicMaterial({map:boards(depth,width,lamps,random),toneMapped:false});
 const grain=varnish(random),spots=highlights(depth,width,lamps);
 material.customProgramCacheKey=()=>'h8-varnish';
 material.onBeforeCompile=shader=>{
  shader.uniforms.graduation=graduation;
  shader.uniforms.stageLens={value:[stageLens.x,stageLens.z,stageLens.y]};
  shader.uniforms.floorSize={value:[depth,width,lamps[0]?.[1]??height-1.52]};
  shader.uniforms.mapleGrain={value:grain};
  shader.uniforms.lampImage={value:spots};
  shader.vertexShader='varying vec3 hallView;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   hallView=((modelMatrix*vec4(transformed,1.)).xyz-cameraPosition)*mat3(modelMatrix);
  `);
  shader.fragmentShader=hallFlux+`
   varying vec3 hallView;
   uniform vec3 floorSize,stageLens;
   uniform sampler2D mapleGrain,lampImage;
   float stageSpill(vec2 p){
    vec3 ray=vec3(p,0.)-stageLens;
    vec3 axis=normalize(vec3(0.,0.,.24)-stageLens);
    float t=dot(ray,axis);
    float radius=length(ray-axis*t)/(.074+.061*t);
    // Project the tabletop and seat onto the lacquer from this lens.
    vec2 top=abs(mix(p,stageLens.xy,.75/stageLens.z))-vec2(.35,.25);
    vec2 seat=abs(mix(p,stageLens.xy,.45/stageLens.z)-vec2(0.,.67))-vec2(.21,.2);
    float shade=smoothstep(-.095,.12,min(max(top.x,top.y),max(seat.x,seat.y)));
    vec2 leg=mix(p,stageLens.xy,clamp((p.y-.203)/(p.y-stageLens.y),0.,.75/stageLens.z));
    shade*=.54+.46*smoothstep(.003,.065,length(vec2(abs(leg.x)-.305,leg.y-.203)));
    return (1.-smoothstep(.54,1.08,radius))*(.12+.88*shade);
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=(vMapUv-.5)*floorSize.xy;
   vec2 grain=texture2D(mapleGrain,p*vec2(.41,1.12)).rg-.5;
   vec2 wear=texture2D(mapleGrain,p*vec2(.123,.254)).gr-.5;
   outgoingLight*=1.+grain.r*.41+wear.g*.085;
   vec3 r=normalize(vec3(hallView.x,-hallView.z,-hallView.y));
   vec2 slope=r.xy/max(.025,r.z);
   vec2 hit=p+slope*floorSize.z+(wear+grain*.48)*(.4+.32*length(slope));
   vec2 edge=abs(hit)-.5*floorSize.xy;
   float roof=1.-smoothstep(-1.,1.,max(edge.x,edge.y));
   float spot=texture2D(lampImage,hit/floorSize.xy+.5).r*roof;
   float gloss=clamp(.82+grain.g*.64+wear.r*.39,.4,1.2);
   float grazing=pow(1.-max(0.,r.z),3.);
   // Intersect the reflected ray with the four walls. Varnish scatters
   // the broad shapes of the apron, curtain, high windows and gallery.
   vec2 lift=(.5*floorSize.xy-sign(slope)*p)/max(abs(slope),vec2(.001));
   float h=min(lift.x,lift.y)+.34*grain.r+.27*wear.g;
   float endWall=smoothstep(-1.,1.,lift.y-lift.x);
   vec2 wall=p+slope*h;
   float aperture=1.-smoothstep(.34,.425,abs(wall.y/floorSize.y));
   float velvet=smoothstep(.54,1.22,h)*(1.-smoothstep(5.12,6.1,h))*aperture;
   vec3 stage=mix(vec3(.47,.29,.15),vec3(.69,.66,.61),smoothstep(.74,1.25,h));
   stage=mix(stage,vec3(.018,.014,.016),velvet);
   vec3 rear=mix(vec3(.29,.235,.19),vec3(.068,.14,.32),smoothstep(2.8,4.1,h)*aperture);
   vec3 endTint=mix(stage,rear,step(0.,slope.x));
   vec3 side=mix(vec3(.64,.46,.3),vec3(.66,.72,.78),smoothstep(3.45,5.,h));
   vec3 tint=mix(mix(side,endTint,endWall),vec3(.58,.57,.54),roof);
   outgoingLight=mix(outgoingLight,diffuse*tint,(.058+.42*grazing)*gloss);
   float pool=0.;
   if(graduation<.58)pool=.37*(stageSpill(p.yx)+stageSpill(vec2(-p.y,p.x)));
   outgoingLight*=courtLight(vMapUv.x)+vec3(1.,.91,.77)*pool*(1.-smoothstep(.3,.58,graduation));
   outgoingLight+=diffuse*vec3(.66,.68,.69)*spot*gloss*bayPower(hit.x/floorSize.x+.5);
   #include <opaque_fragment>
  `);
 };
 const plane=new PlaneGeometry(depth,width).rotateX(-Math.PI/2).translate(-depth/2,.004,0);
 const mesh=new Mesh(plane,material);
 mesh.name='8호관 대강당 · 단풍나무 마루';
 mesh.userData.dmuLettering=true; // Use the UV sheet in the software renderer too.
 mesh.userData.hallLighting=true;
 group.add(mesh);
}
