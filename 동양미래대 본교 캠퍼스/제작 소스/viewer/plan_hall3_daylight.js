// At 00:05.8–09.0 the low sun reaches the information wall through the
// two open entrances. Project both measured apertures along the same ray.
// This is direct diffuse illumination: the stone, signs and wall keep their
// own albedo, roughness and reflections, even as the camera crosses the rays.
export function addHall3Daylight(T,level) {
  if(level.plan.id!=='3h-1f')return;
  const doors=level.drawing.doors.filter(d=>d.orient==='H'&&d.y===3&&d.kind==='double');
  if(doors.length!==2)return;
  const openings=new T.Vector4(...doors.flatMap(d=>[d.x-d.w/2+.045,d.x+d.w/2-.045]));
  const region=new T.Box3(new T.Vector3(46.6,-.02,-13.7),new T.Vector3(54.6,2.20,-3));
  const variants=new Map();
  for(const mesh of level.group.children){
    if(mesh.userData.campus_plan_floor!==level.plan.id||!mesh.isMesh||!mesh.material.isMeshStandardMaterial)continue;
    const geo=mesh.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    if(!region.intersectsBox(geo.boundingBox))continue;
    const original=mesh.material;
    if(!variants.has(original)){
      const mat=original.clone();
      mat.onBeforeCompile=shader=>{
        shader.uniforms.hall3Openings={value:openings};
        shader.vertexShader=shader.vertexShader
          .replace('#include <common>','#include <common>\nvarying vec3 hall3Point;')
          .replace('#include <begin_vertex>','#include <begin_vertex>\nhall3Point=vec3(position.x,-position.z,position.y);');
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <common>',`#include <common>
            varying vec3 hall3Point;
            uniform vec4 hall3Openings;
            float openingSun(vec3 p) {
              float depth=p.y-3.0;
              if(depth<0.0 || depth>10.71 || p.x<46.6 || p.x>54.6)return 0.0;
              float x=p.x-.36*depth, z=p.z+.095*depth;
              float edge=.013+.005*depth;
              vec4 f=smoothstep(hall3Openings-vec4(edge),hall3Openings+vec4(edge),vec4(x));
              float through=(f.x-f.y+f.z-f.w)*(1.0-smoothstep(2.18-edge,2.18+edge,z));
              // The second central pier casts one continuous shadow from its
              // front face; both the poster and surfaces behind it participate.
              float pierDepth=p.y-10.875;
              if(pierDepth>.02){
                float pierX=p.x-.36*pierDepth;
                float blocked=smoothstep(50.275-edge,50.275+edge,pierX)
                            *(1.0-smoothstep(51.125-edge,51.125+edge,pierX));
                through*=1.0-blocked;
              }
              return through;
            }`)
          .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
            // The recess under the covered entry is in shade outside the two
            // sunbeams. Ease the room fill back up past the lobby walls.
            float entryEdge=min(min(hall3Point.x-46.6,54.6-hall3Point.x),
                                min(hall3Point.y-3.0,13.7-hall3Point.y));
            float entryFill=mix(1.0,.43,smoothstep(-.2,.6,entryEdge));
            reflectedLight.directDiffuse*=entryFill;
            reflectedLight.indirectDiffuse*=entryFill;
            reflectedLight.directSpecular*=entryFill;
            vec3 sunDirection=normalize(vec3(-.36,.095,1.0));
            float sunIncidence=max(0.0,dot(normal,transformDirection(sunDirection,viewMatrix)));
            reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.0,.88,.70)
                *(8.5*sunIncidence*openingSun(hall3Point));`);
      };
      mat.customProgramCacheKey=()=>'hall3-open-entry-sun';
      variants.set(original,mat);
    }
    mesh.material=variants.get(original);
  }
}
