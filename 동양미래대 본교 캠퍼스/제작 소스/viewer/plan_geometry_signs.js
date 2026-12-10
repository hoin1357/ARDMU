import outlines from "./plan_geometry_sign_glyphs.js";
export { addDrawingSigns } from "./plan_geometry_sign_locations.js";

const glyphCache = new Map();

function glyphMesh(T, character, extraOutlines) {
  // An optional per-sign record never changes fallback glyphs on other signs.
  const custom=extraOutlines?.[character], key=custom??character;
  if (glyphCache.has(key)) return glyphCache.get(key);
  const [advance, islands] = custom || outlines[character] || outlines["□"];
  const vertices = [], indices = [];
  let low = Infinity, high = -Infinity;
  for (const island of islands) {
    const rings = island.map(flat => {
      const ring = [];
      for (let i = 0; i < flat.length; i += 2) ring.push(new T.Vector2(flat[i], flat[i + 1]));
      return ring;
    });
    const faces = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
    const offset = vertices.length;
    for (const ring of rings) {
      for (const point of ring) {
        vertices.push(point);
        low = Math.min(low, point.y);
        high = Math.max(high, point.y);
      }
    }
    for (const [a, b, c] of faces) indices.push(offset + a, offset + b, offset + c);
  }
  const glyph = {advance, vertices, indices, low, high};
  glyphCache.set(key, glyph);
  return glyph;
}

// All coordinates are local drawing metres. A sign can be mounted directly
// on an existing object by passing null for its backing.
export function createPlanSigns(T, group, illuminated = false) {
  const positions = [], colors = [], indices = [], labels = [];
  const outlineOverrides = new Map();
  const colorCache = new Map();
  let luminousLetters;

  function rgb(value) {
    if (!colorCache.has(value)) colorCache.set(value, new T.Color(value));
    return colorCache.get(value);
  }

  function addText(text, x, y, bottom, width, height, normalDegrees = 0,
                   background = "#263b3e", color = "#ffffff", rollDegrees = 0, extraOutlines = null) {
    if (!text || width <= 0 || height <= 0) return;
    const glyphs = Array.from(text, char => glyphMesh(T, char, extraOutlines));
    const low = Math.min(...glyphs.map(glyph => glyph.low));
    const high = Math.max(...glyphs.map(glyph => glyph.high));
    if (low >= high) return;
    const angle = normalDegrees * Math.PI / 180;
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const roll = rollDegrees * Math.PI / 180, cosRoll = Math.cos(roll), sinRoll = Math.sin(roll);

    // Horizontal text-right, then vertical up, gives the outward normal.
    function vertex(right, up, forward, tint) {
      if (rollDegrees) {
        const aboveCenter = up - height / 2;
        const horizontal = right * cosRoll - aboveCenter * sinRoll;
        up = right * sinRoll + aboveCenter * cosRoll + height / 2;
        right = horizontal;
      }
      positions.push(x - ny * right + nx * forward, bottom + up, -y - nx * right - ny * forward);
      colors.push(tint.r, tint.g, tint.b);
    }

    let inkOffset = 0.002;
    if (background !== null) {
      const tint = rgb(background);
      const half = width / 2;
      const front = 0.008, rear = -0.008;
      const corners = [
        [-half, 0, front], [half, 0, front], [half, height, front], [-half, height, front],
        [-half, 0, rear], [half, 0, rear], [half, height, rear], [-half, height, rear],
      ];
      for (const face of [[0,1,2,3], [4,7,6,5], [0,4,5,1], [1,5,6,2], [2,6,7,3], [3,7,4,0]]) {
        const start = positions.length / 3;
        for (const corner of face) vertex(...corners[corner], tint);
        indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      }
      inkOffset += front;
    }
    const advance = glyphs.reduce((total, glyph) => total + glyph.advance, 0);
    const marginX = background === null ? 1 : 0.90;
    const marginY = background === null ? 1 : 0.73;
    const scale = Math.min(width * marginX / advance, height * marginY / (high - low));
    const baseline = (height - scale * (high + low)) / 2;
    const ink = rgb(color);
    let left = -scale * advance / 2;
    for (const glyph of glyphs) {
      const start = positions.length / 3;
      for (const point of glyph.vertices) vertex(left + point.x * scale, baseline + point.y * scale, inkOffset, ink);
      for (const index of glyph.indices) indices.push(start + index);
      left += glyph.advance * scale;
    }
    labels.push(text);
    // Keep exporter validation strict: only mark explicit, nonempty outlines
    // actually used by this inscription, never its fallback square.
    const customGlyphs=[...new Set(Array.from(text).filter((ch,i)=>!outlines[ch]&&
      extraOutlines?.[ch]&&glyphs[i].indices.length>0))];
    if(customGlyphs.length)outlineOverrides.set(text,customGlyphs);
  }

  if (!illuminated) addText.addIlluminated = (...args) => {
    luminousLetters ??= createPlanSigns(T, group, true);
    luminousLetters(...args);
  };
  addText.finish = () => {
    luminousLetters?.finish();
    if (!indices.length) return;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.82,
      ...(illuminated ? {emissive: 0xe7efff, emissiveIntensity: 1.4} : {})});
    material.name = illuminated ? "Plan illuminated lettering" : "Plan printed signage";
    const mesh = new T.Mesh(geometry, material);
    mesh.name = illuminated ? "Plan backlit letters" : "Plan signs";
    mesh.userData.inscriptions = [...labels];
    if(outlineOverrides.size)mesh.userData.inscriptionOutlineOverrides=Object.fromEntries(outlineOverrides);
    outlineOverrides.clear();
    group.add(mesh);
    positions.length = colors.length = indices.length = labels.length = 0;
    return mesh;
  };
  return addText;
}
