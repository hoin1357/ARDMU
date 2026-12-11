import {applyAdditionalArchiveFacadesV37} from './archive-facades-v37.mjs';
import {applyOneMedPhotoV37} from './one-medi-photo-v37.mjs';
import {applyFallbackContextWalls} from './context-wall-surfaces.mjs';
import {BufferAttribute,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Matrix3,Matrix4,Mesh,MeshStandardMaterial,RGBAFormat,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector3} from 'three';
import {applyRoofTextures} from './roof-textures.mjs';
import {applyStreetFacadesV36} from './street-facades-v36.mjs';
const T={BufferAttribute,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Matrix3,Matrix4,Mesh,MeshStandardMaterial,RGBAFormat,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector3};
export async function applyNeighborhoodSurfaces(model, renderer, software, {testTexture,roofTestPixels,detail=false}={}) {
  const anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
  const roof=await applyRoofTextures(T,model,{software,anisotropy,log:detail,testPixels:roofTestPixels});
  const street=await applyStreetFacadesV36(T,model,{maxAnisotropy:anisotropy,texture:testTexture}).catch(err=>{
    console.warn('Surrounding street facades:',err);return {};
  });
  const oneMed=await applyOneMedPhotoV37(T,model,{maxAnisotropy:anisotropy,texture:testTexture}).catch(err=>{
    console.warn('Gyeongin-ro 403 street photo:',err);return{applied:0,photoBuildingIds:[]};
  });
  const archive=await applyAdditionalArchiveFacadesV37(T,model,{maxAnisotropy:anisotropy,texture:testTexture}).catch(err=>{
    console.warn('Additional neighborhood facade photos:',err);return{applied:0,photoBuildingIds:[]};
  });
  const streetV37={applied:(oneMed.applied||0)+(archive.applied||0),
    photoBuildingIds:[...new Set([...(oneMed.photoBuildingIds||[]),...(archive.photoBuildingIds||[])])],oneMed,archive};
  const wall=applyFallbackContextWalls(model,{anisotropy,detail});
  return {roof,street,streetV37,wall};
}
