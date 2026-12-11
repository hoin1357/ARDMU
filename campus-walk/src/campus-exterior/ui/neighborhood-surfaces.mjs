import {BufferAttribute,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Matrix3,Matrix4,Mesh,MeshStandardMaterial,RGBAFormat,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector3} from 'three';
import {applyRoofTextures} from './roof-textures.mjs';
import {applyStreetFacadesV36} from './street-facades-v36.mjs';
const T={BufferAttribute,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Matrix3,Matrix4,Mesh,MeshStandardMaterial,RGBAFormat,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector3};
export async function applyNeighborhoodSurfaces(model, renderer, software) {
  const anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
  const roof=await applyRoofTextures(T,model,{software,anisotropy});
  const street=await applyStreetFacadesV36(T,model,{maxAnisotropy:anisotropy}).catch(err=>{
    console.warn('Surrounding street facades:',err);return {};
  });
  return {roof,street};
}
