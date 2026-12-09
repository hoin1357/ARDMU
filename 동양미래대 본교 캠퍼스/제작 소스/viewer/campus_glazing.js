import policy from './glazing_policy.json';

const exclude = new RegExp(policy.exclude, 'i');
const rules = policy.rules.map(([pattern, style]) => [new RegExp(pattern, 'i'), style]);
export const glazingStyles = policy.styles;

export function glazingStyle(name, declaredGlass = false) {
  if (exclude.test(name)) return null;
  for (const [pattern, style] of rules) if (pattern.test(name)) return glazingStyles[style];
  return declaredGlass ? glazingStyles.facade : null;
}

// This thin printed panel has its etched bands in the alpha channel. Retain
// the printed pattern on a solid backing when opening an older campus GLB.
function backedEtching(T, map, background) {
  const image = map?.image;
  if (!image?.width || !image.height) return null;
  const canvas = document.createElement('canvas');
  canvas.width = image.width; canvas.height = image.height;
  const context = canvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  const result = map.clone();
  result.source = new T.Source(canvas);
  result.needsUpdate = true;
  return result;
}

export function finishCampusGlazing(T, model) {
  const visited = new Set();
  model.traverse(node => {
    if (!node.isMesh) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!material || visited.has(material)) continue;
      visited.add(material);
      const style = glazingStyle(material.name, material.userData.campus_glass);
      if (!style) continue;
      if (!material.userData.campus_opaque_glass) {
        // Several former glass textures are photographs taken *through* the
        // window. Removing transmission alone would leave that interior visible.
        const etched = style.etch ? backedEtching(T, material.map, style.color) : null;
        material.map = etched;
        material.color.set(etched ? '#ffffff' : style.color);
        material.emissiveMap = null;
        material.roughnessMap = material.metalnessMap = null;
        material.roughness = style.roughness;
        material.metalness = style.metalness;
      }
      material.transparent = false;
      material.opacity = 1;
      material.alphaMap = null;
      material.alphaTest = 0;
      material.alphaHash = false;
      material.depthWrite = true;
      material.side = T.DoubleSide;
      if ('transmission' in material) {
        material.transmission = 0;
        material.transmissionMap = null;
      }
      material.userData.campus_opaque_glass = true;
      material.needsUpdate = true;
    }
  });
}
