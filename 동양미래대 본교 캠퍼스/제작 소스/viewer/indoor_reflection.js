import {Reflector} from 'three/addons/objects/Reflector.js';

// Polished porcelain at 15–16, dark aggregate at 82, beige stone at 51–53,
// and the more diffuse concrete lobby floor at 69–81.
const finishes = {
  '1h-4f': {strength:1.18,blur:.68,gloss:true},
  'lib-4f': {strength:.84,blur:1.14,gloss:true},
  '1h-1f': {strength:.67,blur:1.64},
  'lib-1f': {strength:.72,blur:1.5},
  '3h-1f': {strength:.89,blur:1.1},
  '4h-1f': {strength:.79,blur:1.63},
  '4h-6f': {strength:.64,blur:1.88},
  '6h-1f': {strength:.79,blur:1.46},
  inside3: {strength: 1.04, blur: .78},
  inside4: {strength: .67, blur: 2.15},
  inside6: {strength: .64, blur: 1.9},
  inside8f1: {strength: .48, blur: 2.85},
  inside8f4: {strength: .65, blur: 1.68}
};

function drawnFloorSurface(T,level){
  const positions=[],uvs=[],indices=[];
  for(const polygon of level.plan.polishedFloor){
    if(polygon.length<3)continue;
    const offset=positions.length/3;
    // The drawing compiler emits convex clipped slabs around stair openings.
    // Reflection lies on the same pieces, in the registered floor's local XY.
    const area=polygon.reduce((sum,[u,v],i)=>{
      const [x,y]=polygon[(i+1)%polygon.length];return sum+u*y-v*x;
    },0);
    if(Math.abs(area)<1e-8)continue;
    for(const [u,v] of polygon){positions.push(u,v,0);uvs.push(u,v);}
    for(let i=1;i<polygon.length-1;i++){
      if(area>0)indices.push(offset,offset+i,offset+i+1);
      else indices.push(offset,offset+i+1,offset+i);
    }
  }
  if(!indices.length)return null;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);geometry.computeBoundingSphere();
  return {geometry,floorSkins:[]};
}

function floorSurface(T, level) {
  const {group, plan} = level;
  group.updateWorldMatrix(true, true);
  const [cx, cy, z] = plan.origin;
  const point = new T.Vector3();
  const positions = [], uvs = [], indices = [], floorSkins = [];
  let floorMaterial;
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    // The GLB tile and inlaid strips are double-sided. A grazing ray from
    // below can hit their backs before reaching the glass entrance.
    if ((mesh.userData['부위'] ?? mesh.name).includes('바닥')) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
      if (bounds.max.y < z + .055 && bounds.min.y > z - .18) floorSkins.push(mesh);
    }
    let part = mesh;
    while (part !== group && !part.userData.survey_plan && !part.userData['부위']?.endsWith(' · 바닥')) {
      part = part.parent;
    }
    if (part === group) return;
    const geometry = mesh.geometry, pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
    const offset = positions.length / 3;
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      // The Reflector addon mirrors across its local XY plane with local +Z up.
      positions.push(point.x - cx, -(point.z + cy), point.y - z);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const count = geometry.index?.count ?? pos.count;
    for (let i = 0; i < count; i += 3) {
      const a = offset + (geometry.index?.getX(i) ?? i);
      const b = offset + (geometry.index?.getX(i+1) ?? i+1);
      const c = offset + (geometry.index?.getX(i+2) ?? i+2);
      if (Math.max(Math.abs(positions[3*a+2]), Math.abs(positions[3*b+2]), Math.abs(positions[3*c+2])) < .018) {
        indices.push(a, b, c);
      }
    }
    floorMaterial ??= Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  });
  if (!indices.length) return null;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return {geometry, floorMaterial, floorSkins};
}

const vertexShader = `
  uniform mat4 textureMatrix;
  varying vec4 mirrorPosition;
  varying vec3 worldPoint;
  varying vec2 surfaceUv;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
    surfaceUv = uv;
    mirrorPosition = textureMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = `
  uniform sampler2D tDiffuse;
  uniform vec2 texel;
  uniform float strength, blur, mainPass;
  #ifdef FLOOR_NORMAL
    uniform sampler2D surfaceNormal;
  #endif
  #ifdef FLOOR_ROUGHNESS
    uniform sampler2D surfaceRoughness;
  #endif
  varying vec4 mirrorPosition;
  varying vec3 worldPoint;
  varying vec2 surfaceUv;
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    if (mainPass < .5 || mirrorPosition.w <= 0.0) discard;
    vec2 p = mirrorPosition.xy / mirrorPosition.w;
    float grain = 1.0;
    #ifdef FLOOR_ROUGHNESS
      grain = mix(.63, 1.4, texture2D(surfaceRoughness, surfaceUv).g);
    #endif
    #ifdef FLOOR_NORMAL
      p += (texture2D(surfaceNormal, surfaceUv).rg * 2.0 - 1.0) * texel * 1.35;
    #endif
    float cosine = abs(normalize(cameraPosition - worldPoint).y);
    float reflectance = strength * (.065 + .60 * pow(1.0 - cosine, 3.6));
    // A small elongated footprint softens the reflected luminaires along the
    // sight line. Nearby door thresholds retain their more legible silhouette.
    vec2 r = texel * blur * grain * vec2(.76, 1.35);
    vec3 reflected = texture2D(tDiffuse, p).rgb * .28;
    reflected += (texture2D(tDiffuse, p + r * vec2(.42, .88)).rgb
                + texture2D(tDiffuse, p - r * vec2(.42, .88)).rgb
                + texture2D(tDiffuse, p + r * vec2(.92,-.38)).rgb
                + texture2D(tDiffuse, p - r * vec2(.92,-.38)).rgb) * .18;
    float edge = min(min(p.x, p.y), min(1.0 - p.x, 1.0 - p.y));
    #ifdef POLISHED_STONE
      // The substrate stays visible under the dark soffit; a filmed luminaire
      // gives the glaze a substantially brighter, sharper specular highlight.
      float luma=dot(reflected,vec3(.2126,.7152,.0722));
      reflectance*=mix(.62,1.62,smoothstep(.12,1.1,luma));
    #endif
    gl_FragColor = vec4(reflected, min(.88,reflectance) * smoothstep(0.0, .019, edge));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createFloorReflection(T, renderer, level) {
  const finish = finishes[level?.plan.id];
  if (!renderer?.isWebGLRenderer || !finish || level.plan.openAir) return null;
  const surface = level.drawing ? drawnFloorSurface(T,level) : floorSurface(T, level);
  if (!surface) return null;
  const {geometry, floorMaterial, floorSkins} = surface;
  const size = new T.Vector2();
  const reflector = new Reflector(geometry, {
    textureWidth: 96, textureHeight: 96, multisample: 0, clipBias: .001,
    shader: {
      name: 'Polished survey flooring', vertexShader, fragmentShader,
      uniforms: {
        tDiffuse: {value: null}, textureMatrix: {value: null}, color: {value: null},
        texel: {value: new T.Vector2()}, strength: {value: finish.strength},
        blur: {value: finish.blur}, mainPass: {value: 1}
      }
    }
  });
  const mat = reflector.material;
  if(finish.gloss)mat.defines.POLISHED_STONE=1;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  for (const [slot, define, uniform] of [
    ['normalMap', 'FLOOR_NORMAL', 'surfaceNormal'], ['roughnessMap', 'FLOOR_ROUGHNESS', 'surfaceRoughness']
  ]) {
    if (floorMaterial?.[slot]) {
      mat.defines[define] = 1;
      mat.uniforms[uniform] = {value: floorMaterial[slot]};
    }
  }
  // Draw before other transparent details. The opaque depth buffer clips the
  // film naturally at the edges of the photographed furniture, columns and steps.
  reflector.renderOrder = -1;
  reflector.rotation.x = -Math.PI / 2;
  const [x, y, z] = level.plan.origin;
  if(level.drawing)reflector.position.set(0,.0016,0);
  else reflector.position.set(x, z + .0008, -y);
  reflector.name = level.plan.id + ' · 바닥 반사';
  level.group.add(reflector);
  const renderMirror = reflector.onBeforeRender.bind(reflector);
  const target = reflector.getRenderTarget();
  const lastWorld = new T.Matrix4(), lastProjection = new T.Matrix4();
  let lastUpdate = -Infinity;
  reflector.onBeforeRender = (engine, scene, camera) => {
    // Capture cameras (including room probes) must see the original physical
    // surface, never a film holding a reflection from a previous viewpoint.
    const main = camera.isPerspectiveCamera && (!engine.getRenderTarget() || camera.userData.walkPortalPreview) &&
      camera.parent?.type !== 'CubeCamera';
    mat.uniforms.mainPass.value = main ? 1 : 0;
    if (!main) return;
    engine.getDrawingBufferSize(size);
    const scale = Math.min(finish.gloss ? .59 : .32, (finish.gloss ? 640 : 448) / Math.max(1, size.x, size.y));
    const width = Math.max(48, Math.round(size.x * scale)), height = Math.max(48, Math.round(size.y * scale));
    const resized = width !== target.width || height !== target.height;
    const now = performance.now();
    if (!resized && lastProjection.equals(camera.projectionMatrix) &&
        (lastWorld.equals(camera.matrixWorld) || now - lastUpdate < 65)) return;
    if (resized) target.setSize(width, height);
    mat.uniforms.texel.value.set(1 / width, 1 / height);
    const visibleSkins = floorSkins.filter(mesh => mesh.visible);
    for (const mesh of visibleSkins) mesh.visible = false;
    try {
      renderMirror(engine, scene, camera);
    } finally {
      for (const mesh of visibleSkins) mesh.visible = true;
    }
    lastWorld.copy(camera.matrixWorld);
    lastProjection.copy(camera.projectionMatrix);
    lastUpdate = now;
  };
  return {group: reflector, dispose() {
    reflector.removeFromParent();
    reflector.dispose();
    geometry.dispose();
  }};
}
