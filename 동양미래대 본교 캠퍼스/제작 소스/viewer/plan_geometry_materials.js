import {glazingStyles} from './campus_glazing.js';
import {h4DenseBCheckSample,h4DenseBPlate} from './review_h4_dense_b.js';

// UVs are measured in metres on each face. The RGB midtones and module sizes
// for the stone, tile, paving and wood follow the balanced survey_assets crops.
const palettes = {
  hqLoungePink:{ rgb: '#dc92ad', rough: .26, metal: .13 },
  hqLoungeCanopy:{ rgb: '#3c4045', rough: .19, metal: .39 },
  hqSocialCarpet:{ rgb: '#818367', rough: .97, pattern: 'carpet', span: [.48,.48] },
  blueCubeMetal:{ rgb: '#5c606d', rough: .16, metal: .76 },
  cubeGreigeTile:{ rgb: '#9c968e', rough: .40, pattern: 'tile', span: [1.15,1.15] },
  boothLight:   { rgb: '#87d8ec', rough: .28, emission: '#43c6ff' },
  readingOak:   { rgb: '#a17753', rough: .42, pattern: 'oak', span: [1.35,.93] },
  libraryReadingFloor: { rgb: '#795941', rough: .31, pattern: 'oak', span: [.96,1.32] },
  wall:        { rgb: '#e3e0d7', rough: .86, pattern: 'paint', span: [.64, .64] },
  ceiling:     { rgb: '#e5e5dd', rough: .94, pattern: 'ceiling', span: [.60, .60] },
  darkCeiling: { rgb: '#474a49', rough: .90, pattern: 'ceiling', span: [.60, .60] },
  outdoorTile: { rgb: '#9e9c93', rough: .88, pattern: 'paver', span: [.80, .80] },
  hall3IvoryPorcelain: { rgb: '#c9c6bc', rough: .19, pattern: 'tile', span: [1.20, 1.20] },
  hall3Inlay: { rgb: '#343631', rough: .22 },
  hall3LobbyCeiling: { rgb: '#d1ccbe', rough: .86, pattern: 'paint', span: [.75,.75] },
  plazaGranite:{ rgb: '#a39c8c', rough: .79, pattern: 'stoneTile', span: [.60, .60] },
  plazaInlay:  { rgb: '#a88d76', rough: .79, pattern: 'stoneTile', span: [.60, .60] },
  tile:        { rgb: '#b7b6b1', rough: .36, pattern: 'tile', span: [1.20, 1.20] },
  terrazzo:    { rgb: '#b5b2a8', rough: .41, pattern: 'terrazzo', span: [1.20, 1.20] },
  hall4LobbyGranite: { rgb: '#68655d', rough: .29, pattern: 'hall4Granite', span: [1.10, 1.10] },
  clubRoofBoards: { rgb: '#927867', rough: .83, pattern: 'clubRoofWood', span: [1.14,.429] },
  hall4ClubFloor: { rgb: '#504a43', rough: .34, pattern: 'hall4ClubAggregate', span: [1.30, 1.30] },
  [h4DenseBPlate]: { rgb: '#919b9c', rough: .52, metal: .25, pattern: h4DenseBPlate, span: [.245, .245] },
  hall4ClubCeiling: { rgb: '#d8d5cb', rough: .91, pattern: 'paint', span: [1, 1] },
  hall4OpenSoffit: { rgb: '#343639', rough: .89, pattern: 'paint', span: [1, 1] },
  hall4LobbyMarble: { rgb: '#ceccc1', rough: .31, pattern: 'hall4VeinedPanel', span: [1.67, 2.84] },
  hqStairStone:{ rgb: '#a3968e', rough: .48, pattern: 'fineStepGranite', span: [.28,.28] },
  hqStairMetal:{ rgb: '#c6cbcd', rough: .38, metal: .22 },
  hqStairWindow:{ rgb: '#3f5160', rough: .21, metal: .16, glazing: true, pattern: 'transomReflection', span: [2.87,1.31], emission: '#b9cad3', intensity: .45 },
  charcoalTile:{ rgb: '#58554c', rough: .41, pattern: 'stoneTile', span: [1.20, 1.20] },
  hqPolishedFloor:{ rgb: '#514e4c', rough: .19, pattern: 'lobbySlab', span: [.94, .94] },
  libraryMarbleFloor:{ rgb: '#c6c4ba', rough: .22, pattern: 'lobbyMarble', span: [1.02, 1.02] },
  libraryGateStone:{ rgb: '#706b60', rough: .30, pattern: 'lobbySlab', span: [.90, .90] },
  hqGateSteel: { rgb: '#a1a5a2', rough: .29, metal: .62 },
  hqRing:      { rgb: '#fff6e4', rough: .35, emission: '#fff0dc' },
  hqDownlight: { rgb: '#fffaf0', rough: .38, emission: '#fff7eb' },
  libCafeGlobe:{ rgb: '#ffe9c2', rough: .43, emission: '#ffdda3', intensity: 2.15 },
  libCafeGlobeCrown:{ rgb: '#f6dbb1', rough: .46, emission: '#ffcf91', intensity: 1.35 },
  libCafeScript:{ rgb: '#ffd5a3', rough: .36, emission: '#ffbc78', intensity: 1.65 },
  libLogoWhite:{ rgb: '#f0edff', rough: .39, emission: '#e7eaff', intensity: 1.25 },
  libDetectorClear:{ rgb: '#aecbd1', rough: .17, opacity: .14 },
  libOpenCeiling:{ rgb: '#2c2e2e', rough: .92, pattern: 'paint', span: [1.0, 1.0] },
  carpet:      { rgb: '#767979', rough: .98, pattern: 'carpet', span: [.48, .48] },
  oak:         { rgb: '#a8977f', rough: .49, pattern: 'oak', span: [1.26, 1.05] },
  hall6Wood:   { rgb: '#ab9474', rough: .54, pattern: 'woodVeneer', span: [.86, 1.40] },
  hall6Granite:{ rgb: '#89867f', rough: .59, pattern: 'greyGranite', span: [.62, .62] },
  hall6Floor:  { rgb: '#98958b', rough: .265, pattern: 'polishedStagger', span: [1.80, 1.20] },
    h6VestibuleFloor:{ rgb: '#484b45', rough: .28, pattern: 'polishedStagger', span: [1.80,1.20] },
    h6VestibuleWall:{ rgb: '#a5a69c', rough: .47, pattern: 'lobbySlab', span: [.94,.61] },
  hall6Plenum: { rgb: '#303235', rough: .91, pattern: 'paint', span: [.60, .60] },
  stone:       { rgb: '#afa99d', rough: .54, pattern: 'stoneTile', span: [1.20, 1.20] },
  rubber:      { rgb: '#494a46', rough: .94, pattern: 'rubber', span: [.64, .64] },
  h3DenseEastMat:{ rgb: '#353632', rough: .96, pattern: 'h3DenseEastMat', span: [.144, .144] },
  neutralFloor:{ rgb: '#b9b8ae', rough: .72, pattern: 'paint', span: [.64, .64] },
  baseboard:   { rgb: '#777770', rough: .60 },
  frame:       { rgb: '#949b9a', rough: .33, metal: .65 },
  brass:       { rgb: '#ad915d', rough: .34, metal: .62 },
  glass:       { rgb: glazingStyles.frost.color, rough: glazingStyles.frost.roughness, metal: glazingStyles.frost.metalness, glazing: true },
  hqClearPartition:{rgb:'#b0c1c2',rough:.23,metal:.04,opacity:.32},
  mintGlass:   { rgb: glazingStyles.mint.color, rough: glazingStyles.mint.roughness, metal: glazingStyles.mint.metalness, glazing: true },
  lamp:        { rgb: '#fff7e5', rough: .40, emission: '#fff5df' },
  certificateShade: { rgb: '#f8dc88', rough: .49, emission: '#ffd578' },
  counterSteel: { rgb: '#bbbab0', rough: .40, metal: .48 },
};

const size = 128;
const cycle = Math.PI * 2;
const libraries = new WeakMap();
const isHex = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
const coloredSurface = /^(veneer|fabric):(#(?:[\da-f]{3}|[\da-f]{6}))$/i;
const furnitureSurfaces = {
  veneer: { rgb: '#fafafa', rough: .49, pattern: 'woodVeneer', span: [.56, 1.04] },
  fabric: { rgb: '#f8f8f8', rough: .97, pattern: 'fabric', span: [.11, .11] },
};

// Integer noise only. Regenerating a floor or exporting it off-screen produces
// the same grain and joints as the browser with no image loading dependency.
function noise(x, y, seed = 0) {
  let v = Math.imul(x + 19, 0x45d9f3b) ^ Math.imul(y + 37, 0x27d4eb2d) ^ seed;
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
}

function edgeDistance(value) {
  return Math.abs(value - Math.round(value));
}

// Each sample supplies a lightness offset in sRGB bytes and a relief in metres.
function sample(pattern, x, y) {
  const u = (x + .5) / size, v = (y + .5) / size;
  const grain = noise(x, y) - .5;
  if(pattern===h4DenseBPlate)return h4DenseBCheckSample(u,v,grain);
  if(pattern==='transomReflection'){
    // A dark opaque pane reflects the pale overhead fascia and ceiling lamps.
    // Keep the sheen and light spots on its material in both WebGL and glTF.
    const band=Math.cos(cycle*(v-.09*u+.023*Math.cos(cycle*u)));
    let light=0;
    for(const [cx,cy,gain] of [[.18,.34,192],[.29,.365,173],[.76,.79,194]]){
      const du=edgeDistance(u-cx)/.020,dv=edgeDistance(v-cy)/.018;
      const d=du*du+dv*dv;
      light+=gain*Math.exp(-d)+19*Math.exp(-d*.17);
    }
    return [band*6+light,0];
  }
  if(pattern==='fineStepGranite'){
    // One stone across each tread, with small mineral grains and no tile seams.
    const speck=noise(x,y,615);
    return [grain*9+(speck>.94?6:speck<.07?-6:0),grain*.000025];
  }
  const vein = Math.sin(cycle * (u + 2*v) + .9*Math.sin(cycle*v));
  if (pattern === 'hall4VeinedPanel') {
    const line = edgeDistance(u*1.9 - v*1.7 + .085*Math.sin(cycle*(v*2.0+u)));
    const trace = Math.max(0,1-line/.018);
    return [-trace*21 + vein*2 + grain*2, grain*.00006];
  }
  if (pattern === 'hall4Granite' || pattern === 'hall4ClubAggregate') {
    const lobby = pattern === 'hall4Granite';
    const chip = noise(x, y, 374);
    const cluster = noise(x >> 1, y >> 1, 951);
    const fleck = chip > .79 ? (lobby ? 35 : 39) : chip < .23 ? (lobby ? -27 : -15) : 0;
    const joint = Math.min(edgeDistance(u), edgeDistance(v));
    return [fleck + (cluster-.5)*(lobby ? 31 : 16) + grain*7 -
      (joint < .005 ? (lobby ? 22 : 8) : 0), grain*.00009];
  }
  if(pattern==='lobbySlab'||pattern==='lobbyMarble'){
    const joint=Math.min(edgeDistance(u),edgeDistance(v));
    if(joint<.005)return [pattern==='lobbyMarble'?-22:-10,-.00055];
    const ripple=Math.sin(cycle*(2*u+v)+.48*Math.sin(cycle*(u-v)));
    const marble=pattern==='lobbyMarble'?-5.3*Math.pow(Math.max(0,1-Math.abs(ripple)*8),2):0;
    return [grain*2+vein*.9+marble,grain*.000025];
  }
  // The large panel joints are modeled. These maps only supply the surface
  // grain, using the lit timber in photo 50 and the grey return in photo 53.
  if (pattern === 'clubRoofWood') {
    // The boards cross the roof passage. Their true 143 mm transverse
    // joints already exist in addFilmedDeck; the wood has no lengthwise joints.
    const fiber=Math.sin(cycle*(38*v+.21*Math.sin(cycle*u)));
    return [fiber*2.8+grain*4, fiber*.00012];
  }
  if (pattern === 'woodVeneer') {
    const fiber = Math.sin(cycle * (u*53 + .24*Math.sin(cycle*v) + .11*Math.sin(cycle*(2*v+u))));
    return [fiber*2.3 + 2.6*Math.sin(cycle*(7*u+.09*Math.sin(cycle*v))) + grain*4, fiber*.00014];
  }
  if (pattern === 'polishedStagger') {
    const row = Math.floor(v * 2);
    const col = u * 2 + (row % 2) / 2;
    const seam = Math.min(edgeDistance(col) * .90, edgeDistance(v*2) * .60);
    // One texel spans 9–14mm here. Sample the joint's coverage so a narrow
    // real grout line between two pixel centres remains visible at eye height.
    const joint = Math.max(0, 1 - seam / .014);
    const slab = noise(Math.floor(col) % 2, row, 310);
    const fleck = noise(x, y, 482);
    return [(slab - .5)*13 + grain*13 + (fleck < .075 ? -19 : fleck > .90 ? 13 : 0) - joint*38,
      grain*.00012 - joint*.001];
  }
  if (pattern === 'greyGranite') return [grain*13 + vein*1.2, grain*.00032];
  if (pattern === 'oak') {
    const board = Math.floor(u * 6);
    const seam = Math.min(edgeDistance(u*6)/6, edgeDistance(v + (board%3)/3));
    const fiber = Math.sin(cycle * (u*46 + .24*Math.sin(cycle*v) + .10*Math.sin(cycle*3*v+board)));
    const shade = (noise(board, 6) - .5) * 13 + fiber * 4 + grain * 6;
    return seam < .004 ? [shade - 22, -.0014] : [shade, fiber * .00015];
  }
  if (pattern === 'ceiling') {
    const joint = Math.min(edgeDistance(u), edgeDistance(v));
    if (joint < .005) return [-30, -.002];
    if (joint < .014) return [1, .001];
    const pore = noise(x, y, 989) < .085;
    return [grain * 6 - (pore ? 12 : 0), pore ? -.0004 : grain*.00016];
  }
  if (pattern === 'carpet') {
    const warp = Math.sin(cycle * (x + y%2) / 4);
    return [grain*22 + warp*5, (grain + warp)*.0005];
  }
  if (pattern === 'h3DenseEastMat') {
    // Small diagonal woven checks are visible; their pitch is a visual estimate.
    const a=1-edgeDistance(16*(u+v))*2, b=1-edgeDistance(16*(u-v))*2;
    const relief=Math.max(a,b)**6*.47+(a*b)**5*.51;
    return [7.5*relief+grain*2.5-3.2,.00015*relief];
  }
  if (pattern === 'fabric') {
    const raisedWarp = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
    const thread = Math.cos(cycle * ((raisedWarp ? x : y) + .5) / 4);
    return [thread*5.5 + grain*6, thread*.00012 + grain*.00006];
  }
  if (pattern === 'paint' || pattern === 'rubber') {
    const amplitude = pattern === 'rubber' ? 12 : 3.5;
    return [grain*amplitude, grain*.00018];
  }
  const paver = pattern === 'paver';
  const row = Math.floor(v*(paver ? 4 : 2));
  const colCoord = u*2 + (paver ? .5*(row%2) : 0);
  const col = Math.floor(colCoord)%2;
  const joint = Math.min(edgeDistance(colCoord)/2, edgeDistance(v*(paver ? 4 : 2))/(paver ? 4 : 2));
  const slab = (noise(col, row) - .5) * (paver ? 14 : 4);
  if (joint < .005) return [slab - (paver ? 30 : 18), paver ? -.003 : -.001];
  if (pattern === 'terrazzo' || pattern === 'stoneTile') {
    const fleck = noise(x >> 1, y >> 1, 1103);
    const aggregate = fleck > .89 ? 14 : fleck < .10 ? -15 : 0;
    const cloud = pattern === 'stoneTile' ? vein * 3.5 : 0;
    return [slab + aggregate + grain*9 + cloud, grain*.0003];
  }
  return [slab + grain*(paver ? 18 : 4) + vein*1.5, grain*(paver ? .0009 : .00018)];
}

function dataTexture(T, bytes, span, name, color) {
  const texture = new T.DataTexture(bytes, size, size, T.RGBAFormat);
  texture.name = name;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(1 / span[0], 1 / span[1]);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.anisotropy = 4;
  if (color) texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function makeMaps(T, name, spec) {
  const color = new Uint8Array(size*size*4);
  const normal = new Uint8Array(color.length);
  const heights = new Float32Array(size*size);
  const base = [1, 3, 5].map(i => parseInt(spec.rgb.slice(i, i + 2), 16));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const index = y*size + x;
    const [shade, height] = sample(spec.pattern, x, y);
    heights[index] = height;
    for (let c = 0; c < 3; c++) color[4*index+c] = Math.max(0, Math.min(255, Math.round(base[c] + shade)));
    color[4*index+3] = 255;
  }
  const mask = size - 1;
  const at = (x, y) => heights[(y & mask)*size + (x & mask)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x-1, y) - at(x+1, y)) * size / (2*spec.span[0]);
    const ny = (at(x, y-1) - at(x, y+1)) * size / (2*spec.span[1]);
    const unit = 1 / Math.hypot(nx, ny, 1), start = 4*(y*size + x);
    normal[start] = Math.round((nx*unit*.5 + .5) * 255);
    normal[start+1] = Math.round((ny*unit*.5 + .5) * 255);
    normal[start+2] = Math.round((unit*.5 + .5) * 255);
    normal[start+3] = 255;
  }
  return {
    map: dataTexture(T, color, spec.span, name + ' albedo', true),
    normalMap: dataTexture(T, normal, spec.span, name + ' normal', false),
  };
}

export function createPlanMaterials(T) {
  if (libraries.has(T)) return libraries.get(T);
  const materials = new Map();
  const maps = new Map();
  function material(key) {
    if (materials.has(key)) return materials.get(key);
    const tint = coloredSurface.exec(key);
    const family = tint ? tint[1].toLowerCase() : key;
    const spec = tint ? furnitureSurfaces[family] : Object.hasOwn(palettes, key)
      ? palettes[key] : {rgb: isHex.test(key) ? key : '#c2bfb5', rough: .69};
    const settings = {
      color: tint ? tint[2] : spec.pattern ? '#ffffff' : spec.rgb,
      roughness: spec.rough,
      metalness: spec.metal || 0,
    };
    if (spec.pattern) {
      if (!maps.has(family)) maps.set(family, makeMaps(T, family, spec));
      Object.assign(settings, maps.get(family));
    }
    if (spec.glazing) settings.side = T.DoubleSide;
    if (spec.opacity !== undefined) Object.assign(settings,{ transparent:true, opacity:spec.opacity, depthWrite:false, side:T.DoubleSide, forceSinglePass:true });
    if (spec.emission) Object.assign(settings, { emissive: spec.emission, emissiveIntensity: spec.intensity??.78 });
    if (spec.pattern === 'transomReflection') settings.emissiveMap = settings.map;
    const result = new T.MeshStandardMaterial(settings);
    result.name = 'Plan ' + key;
    if (spec.glazing) result.userData.campus_opaque_glass = true;
    materials.set(key, result);
    return result;
  }
  libraries.set(T, material);
  return material;
}
