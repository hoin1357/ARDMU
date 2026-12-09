import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { reflectionProbes } from './daylight_probes.js';

// Direction shared by the sun, sky glow and outdoor shadows.
const toSun=new T.Vector3(-.58,1,.57).normalize();
const foliagePattern=/잎|수관|folia|canopy|leaf/i;

// A single seamless dome – clouds carry no scene geometry or location claims.
function cloudNoise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
  const fade=t=>t*t*(3-2*t);
  function corner(i,j){
    let n=Math.imul(i,374761393)+Math.imul(j,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967295;
  }
  return T.MathUtils.lerp(T.MathUtils.lerp(corner(ix,iy),corner(ix+1,iy),fade(u)),
    T.MathUtils.lerp(corner(ix,iy+1),corner(ix+1,iy+1),fade(u)),fade(v));
}

function daySky(){
  const w=512,h=256,data=new Uint8Array(w*h*4);
  // The open sky in photos 36, 42 and 48 is pale blue-grey under high clouds.
  const horizon=[215,223,232],zenith=[163,185,216],earth=[181,180,171];
  let i=0;
  for(let row=0;row<h;row++){
    const phi=Math.PI*((row+.5)/h-.5),y=Math.sin(phi),cos=Math.cos(phi);
    const top=Math.pow(Math.max(y,0),.60);
    const below=Math.min(1,Math.max(0,-y)*4.8);
    for(let col=0;col<w;col++){
      const a=2*Math.PI*((col+.5)/w-.5);
      const dx=cos*Math.cos(a),dz=cos*Math.sin(a);
      const dot=dx*toSun.x+y*toSun.y+dz*toSun.z;
      let cloud=0,density=0;
      if(y>0){
        const depth=1/(y+.16),x=dx*depth*1.65+29.3,z=dz*depth*1.55-3.7;
        density=.56*cloudNoise(x,z)+.25*cloudNoise(x*2.08,z*2.08)+
          .13*cloudNoise(x*4.28,z*4.28)+.06*cloudNoise(x*8.61,z*8.61);
        cloud=T.MathUtils.smoothstep(density,.38,.67)*T.MathUtils.smoothstep(y,0,.12)*.69;
      }
      const glow=Math.pow(Math.max(0,dot),10)*.13+Math.pow(Math.max(0,dot),180)*.12;
      for(let c=0;c<3;c++){
        let v=T.MathUtils.lerp(horizon[c],zenith[c],top);
        v=T.MathUtils.lerp(v,earth[c],below);
        v=T.MathUtils.lerp(v,[244,246,244][c]-(density-.60)*42,cloud);
        data[i++]=Math.round(T.MathUtils.lerp(v,[255,246,219][c],glow));
      }
      data[i++]=255;
    }
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat);
  tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

function configureSurfaces(meshes,renderer,probeMaps){
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const textures=new Set(),variants=new Map(),center=new T.Vector3();
  for(const mesh of meshes){
    mesh.castShadow=true;mesh.receiveShadow=true;
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    mesh.geometry.boundingBox.getCenter(center).applyMatrix4(mesh.matrixWorld);
    let zone,nearest=Infinity;
    for(const [name,probe] of Object.entries(probeMaps)){
      const distance=probe.position.distanceToSquared(center);
      if(distance<nearest){nearest=distance;zone=name;}
    }
    function configure(material){
      for(const slot of ['map','normalMap','aoMap','roughnessMap','metalnessMap','alphaMap']){
        const texture=material[slot];
        if(texture&&!textures.has(texture)){
          textures.add(texture);texture.anisotropy=anisotropy;texture.needsUpdate=true;
        }
      }
      // Thin leaf cards require identical coverage from either side in the shadow pass.
      if(material.alphaTest>0&&foliagePattern.test(material.name+' '+mesh.name))material.shadowSide=T.DoubleSide;
      const isGlass=material.userData.campus_opaque_glass;
      if(!material.isMeshStandardMaterial||!isGlass||!probeMaps[zone])return material;
      const key=material.uuid+zone;
      if(!variants.has(key)){
        const glazing=material.clone();
        glazing.envMap=probeMaps[zone].texture;glazing.envMapIntensity=1.0;
        variants.set(key,glazing);
      }
      return variants.get(key);
    }
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(configure):configure(mesh.material);
  }
}

// Project animated geometry onto the ground. The canvas stores only the changing silhouette,
// so a footstep doesn't require drawing the campus into a second shadow map every frame.
function avatarShadow(scene){
  const holder=scene.getObjectByName('걷기 · 동그래'),contact=scene.getObjectByName('동그래 발밑 그림자');
  if(!holder||!contact)return null;
  const points=[];
  holder.traverse(o=>{
    if(!o.isMesh)return;
    const attr=o.geometry.getAttribute('position'),indices=[];
    for(let i=0;i<attr.count;i+=Math.max(1,Math.floor(attr.count/85)))indices.push(i);
    points.push({o,attr,indices});
  });
  if(!points.length)return null;
  const dim=96,width=3.65;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=dim;
  const ctx=canvas.getContext('2d');
  const tex=new T.CanvasTexture(canvas);
  tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
  const mat=new T.MeshBasicMaterial({map:tex,color:0x35444c,transparent:true,opacity:.33,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const plane=new T.Mesh(new T.PlaneGeometry(width,width),mat);
  plane.rotation.x=-Math.PI/2;plane.name='동그래 · 햇빛 아래 그림자';plane.renderOrder=1;
  plane.frustumCulled=false;plane.visible=false;scene.add(plane);
  const pt=new T.Vector3(),pos=new T.Vector3(),toPlane=new T.Vector3();
  let previous=-Infinity;
  function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
  function hull(vertices){
    const sorted=vertices.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lo=[],hi=[];
    for(const p of sorted){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}
    for(let i=sorted.length-1;i>=0;i--){
      const p=sorted[i];while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);
    }
    lo.pop();hi.pop();return lo.concat(hi);
  }
  function update(now,shade){
    holder.updateWorldMatrix(true,true);holder.getWorldPosition(pos);
    const floor=contact.position.y,air=Math.max(0,pos.y-floor);
    toPlane.set(pos.x-(air+.64)*toSun.x/toSun.y,floor+.015,pos.z-(air+.64)*toSun.z/toSun.y);
    plane.visible=true;plane.position.copy(toPlane);
    mat.opacity=(shade ? .07 : .22)*Math.max(.25,1-air*.13);
    if(now-previous<115)return;
    previous=now;
    ctx.clearRect(0,0,dim,dim);ctx.fillStyle='white';
    ctx.filter='blur('+(.70+air*1.05)+'px)';
    ctx.beginPath();
    for(const mesh of points){
      const list=[];
      for(const i of mesh.indices){
        pt.fromBufferAttribute(mesh.attr,i).applyMatrix4(mesh.o.matrixWorld);
        const height=pt.y-floor;
        const x=pt.x-toPlane.x-height*toSun.x/toSun.y;
        const z=pt.z-toPlane.z-height*toSun.z/toSun.y;
        list.push([dim*(.5+x/width),dim*(.5+z/width)]);
      }
      const shape=hull(list);
      if(shape.length<3)continue;
      ctx.moveTo(...shape[0]);for(let i=1;i<shape.length;i++)ctx.lineTo(...shape[i]);ctx.closePath();
    }
    ctx.fill();tex.needsUpdate=true;
  }
  return {update,hide(){plane.visible=false;}};
}

export async function makeDaylight(renderer,scene){
  const sky=daySky();
  const baker=new T.PMREMGenerator(renderer);
  const skyTarget=baker.fromEquirectangular(sky);
  scene.environment=skyTarget.texture;scene.environmentIntensity=.60;
  const probeMaps={};
  const loader=new HDRLoader();
  const probes=await Promise.all(Object.entries(reflectionProbes).map(async([zone,probe])=>
    [zone,probe.position,await loader.loadAsync(probe.image)]));
  for(const [zone,position,tex] of probes){
    tex.mapping=T.EquirectangularReflectionMapping;
    probeMaps[zone]={texture:baker.fromEquirectangular(tex).texture,position:new T.Vector3(...position)};
    tex.dispose();
  }
  baker.dispose();
  const hemisphere=new T.HemisphereLight(0xceebff,0xb0a18c,.69);
  scene.add(hemisphere);
  const sun=new T.DirectionalLight(0xfff0d9,2.75);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00013;
  scene.add(sun,sun.target);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const haze=new T.FogExp2(0xd9e6ec,.00165);
  const duskHaze=new T.FogExp2(0x253047,.012);
  const overviewLight={sun:0xfff0d9,direct:2.75,sky:0xceebff,ground:0xb0a18c,fill:.69,environment:.60};
  const surveyLight={sun:0xfff4e6,direct:1.72,sky:0xe1e9f3,ground:0xada397,fill:.94,environment:.76};
  const duskLight={sun:0xb2c7ff,direct:1.18,sky:0xc1d7ff,ground:0x8c7183,fill:.66,environment:.26};
  let afterDark=false,currentLight=overviewLight;
  function lighting(dusk,surveyDay=false){
    const light=dusk?duskLight:(surveyDay?surveyLight:overviewLight);
    if(currentLight===light)return;
    currentLight=light;
    afterDark=dusk;
    sun.color.setHex(light.sun);sun.intensity=light.direct;
    hemisphere.color.setHex(light.sky);hemisphere.groundColor.setHex(light.ground);
    hemisphere.intensity=light.fill;scene.environmentIntensity=light.environment;
    scene.backgroundIntensity=dusk?.16:1;
    renderer.toneMappingExposure=dusk?.85:1;
  }
  const previous=new T.Vector3(Infinity,Infinity,Infinity);
  const ray=new T.Raycaster(),origin=new T.Vector3(),shadeAt=new T.Vector3(Infinity,Infinity,Infinity);
  let walls=[],cast=null,contact=null,inShade=false;
  function fit(center,radius){
    sun.target.position.copy(center);sun.position.copy(center).addScaledVector(toSun,radius+105);
    Object.assign(sun.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:1,far:2*radius+205});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=T.MathUtils.clamp(radius*.00027,.012,.075);
    renderer.shadowMap.needsUpdate=true;
  }
  return {
    walkLighting:{sky,environment:skyTarget.texture,sun,hemisphere,
      get profile(){return afterDark?duskLight:surveyLight;},
      get fog(){return afterDark?duskHaze:haze;},
      get exposure(){return afterDark?.85:1;},
      get backgroundIntensity(){return afterDark?.16:1;}
    },
    interior(profile, texture){
      sun.visible=hemisphere.visible=!profile;
      scene.environment=texture||skyTarget.texture;
      scene.environmentIntensity=profile?profile.reflection:currentLight.environment;
      renderer.toneMappingExposure=profile?profile.exposure:(afterDark?.85:1);
    },
    prepare(meshes,bounds){
      configureSurfaces(meshes,renderer,probeMaps);
      walls=meshes.filter(m=>['hq','lib','link'].includes(m.userData.groupKey)||/^h[2-8]$/.test(m.userData.groupKey))
                 .map(m=>({m,box:bounds.get(m)})).filter(b=>b.box);
    },
    overview(center,radius){
      lighting(false);
      scene.background=null;scene.fog=null;cast?.hide();
      previous.set(Infinity,Infinity,Infinity);shadeAt.copy(previous);
      fit(center,radius);
    },
    walk(camera,time,dusk=false,indoors=false){
      if(indoors){scene.background=null;scene.fog=null;cast?.hide();return;}
      lighting(dusk,!dusk);
      scene.background=sky;scene.fog=dusk?duskHaze:haze;
      if(camera.position.distanceToSquared(previous)>100){
        previous.copy(camera.position);
        const snapped=new T.Vector3(Math.round(previous.x/4)*4,Math.round(previous.y/2)*2,Math.round(previous.z/4)*4);
        fit(snapped,54);
      }
      if(dusk){cast?.hide();return;}
      if(!cast)cast=avatarShadow(scene);
      if(!contact)contact=scene.getObjectByName('동그래 발밑 그림자');
      if(!cast||!contact)return;
      if(shadeAt.distanceToSquared(contact.position)>3.24){
        shadeAt.copy(contact.position);origin.copy(shadeAt);origin.y+=.16;
        ray.set(origin,toSun);ray.far=160;
        const nearby=walls.filter(b=>ray.ray.intersectsBox(b.box)).map(b=>b.m);
        inShade=ray.intersectObjects(nearby,false).length>0;
      }
      cast.update(time,inShade);
    },
  };
}
