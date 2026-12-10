import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import drawings from './floorplan_data.json';
import { createPlanGeometry } from './plan_geometry.js';
import { planRegistrations, detailSetsForPlan, priorSurveyForPlan, isRetainedPlanFurniture } from './plan_registration.js';
import { studyDetailsForPlan } from './plan_video_details.js';
import signOutlines from './plan_geometry_sign_glyphs.js';

async function post(name, body) {
  const response = await fetch(location.pathname + '/' + name, {method:'POST', body});
  if (!response.ok) throw new Error('Could not write ' + name);
}

async function exportFloors() {
  const scene = new T.Scene();
  const floors = {};
  for (const [id, drawing] of Object.entries(drawings)) {
    const registration = {...planRegistrations[id], id, omitFurniture:item => isRetainedPlanFurniture(id,item)};
    const {group,fixtures} = createPlanGeometry(T, drawing, registration);
    group.name = drawing.short_name + ' · 도면';
    group.userData.campus_plan_root = id;
    const bounds = new T.Box3().setFromObject(group,true);
    let meshes = 0;
    group.traverse(obj => {
      if (!obj.isMesh) return;
      for (const text of obj.userData.inscriptions || []) {
        for (const ch of text) {
          if (!signOutlines[ch]&&!obj.userData.inscriptionOutlineOverrides?.[text]?.includes(ch)) throw new Error(`Missing sign glyph "${ch}" in ${id}: ${text}`);
        }
      }
      meshes++;
      obj.userData.campus_plan_floor = id;
    });
    if (!meshes || bounds.isEmpty()) throw new Error('Empty floor ' + id);
    scene.add(group);
    const serialize = ({match,from,to,turn,scale,box}) => ({pattern:match.source, flags:match.flags,from,to,turn,scale,box});
    const details = detailSetsForPlan(id).map(serialize);
    floors[id] = {
      name:drawing.short_name, origin:registration.origin, angle:registration.angle, meshes,
      bounds:[bounds.min.toArray(),bounds.max.toArray()], previous:priorSurveyForPlan[id],
      details, studyDetails:studyDetailsForPlan(id).map(serialize), portals:drawing.doors,
      fixtures:fixtures.map(({p,color,power,reach})=>({
        position:[p.x,-p.z,p.y], color:new T.Color(color).toArray(), candela:power, reach,
      })),
    };
  }
  await post('plans.json', JSON.stringify(floors));
  const data = await new GLTFExporter().parseAsync(scene, {binary:true,onlyVisible:false});
  await post('plans.glb',data);
  await post('complete','');
}
exportFloors().catch(error => post('error',String(error.stack || error)));
