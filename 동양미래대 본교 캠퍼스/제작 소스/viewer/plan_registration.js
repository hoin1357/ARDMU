import stations from './photo_stations.json';
import {hall4Details} from './plan_hall4_details.js';
import {hall6Details} from './plan_hall6_details.js';
import {planVideoDetails} from './plan_video_details.js';

// The site frame uses east, north, elevation. Three.js uses east, up, south.
// Anchor the skewed H6 to its photographed court door, not its bounding box.
const h6Angle = 2.918426 - Math.PI;
const cs = Math.cos(h6Angle), sn = Math.sin(h6Angle);
const librarySeam = 36.83;

// Phone photo 14 and the H3 walkthrough at 00:14 and 00:17 both show the
// warmer grey lower coat. Paint only the hall-facing side of existing pieces
// so doorways, windows and the adjacent rooms keep their own finishes.
function finishHall3Wall(w, b, height) {
  if (w.kind !== 'int' || height < 1.2 || Math.abs(w.y2 - w.y1) > .005) return;
  const side = Math.abs(w.y1 - 11.3) < .01 ? 1 : Math.abs(w.y1 - 13.7) < .01 ? -1 : 0;
  if (!side) return;
  // The paint stops at the lobby in the 00:05–10 front view. The directory
  // on the north wall is on a single uninterrupted ivory wall finish.
  const lo=Math.min(w.x1,w.x2),hi=Math.max(w.x1,w.x2);
  for(const [start,end] of [[lo,Math.min(hi,46.6)],[Math.max(lo,54.6),hi]]){
    if(end>start)b.box('#b2b1ab',(start+end)/2,w.y1+side*.063,.113,end-start,.006,1.045);
  }
}

export const planRegistrations = {
  // Start just inside the filmed entrances. Headings are in plan coordinates,
  // measured counterclockwise from east; the source routes can begin outdoors.
  'lib-1f': {origin: [librarySeam + 6.80 - 36, -8.740, 0.03], angle: 0, spawn: [32.8, 22, 180]},
  'lib-4f': {origin: [librarySeam - 36, 0.743, 13.03754], angle: 0, spawn: [18.9, 21, -90]},
  '1h-1f': {origin: [librarySeam, 7.05, 0.03], angle: 0, spawn: [12, 2, 90]},
  '1h-4f': {origin: [librarySeam, 7.05, 13.51510], angle: 0, spawn: [17.5, 18.9, -62]},
  '3h-1f': {
    origin: [-41.33, 65.17, 12.53], angle: 0, spawn: [52.5, 5.1, 108], finishWall: finishHall3Wall,
    // Photos 19–20 supply the three windows, sill, transom and equipment.
    wallInserts: [{orient: 'H', at: 13.7, lo: 83, hi: 92.2, height: 3.10}],
  },
  '4h-1f': {origin: [-67, 25, 12.85], angle: 0, spawn: [20, 25.5, 170]},
  '4h-6f': {origin: [-67, 25, 30.55], angle: 0, spawn: [10.8, 48.7, -90]},
  '6h-1f': {origin: [-144.1474 - cs * 15.8 + sn * 2.2,
    112.6982 - sn * 15.8 - cs * 2.2, 12.73], angle: h6Angle, spawn: [84.1, 11.1, 180]},
};

export const planPhotoViews=stations.floors;

export const priorSurveyForPlan = {
  '3h-1f': 'inside3', '4h-1f': 'inside4', '6h-1f': 'inside6',
};

// Photo 15 faces the rear passage from the cross corridor. The film separates
// that junction from the central front lobby (photo 16) and stair (photo 17).
const hall3 = {

  sets: [
    {
      from: [32.9, 1.49, 0], to: [83.0, 13.7, 0], turn: 0,
      match: /관찰창 (금속|끝 흰|사이|수직|아래 가림|위)|투명 관찰창|장비 (뒤 그늘|하부)|클린룸 (금속 계측기|S 입체|벽 영문|벽 한글|아래쪽)|계측기 (가로|디스플레이|하부)|측정기 금속|금속 압력계|S 로고 하단/,
    },
    {
      // Upper signage and jambs only. The original blue panels were modeled
      // closed and their graphics would otherwise float across the opening.
      from: [44.6, 1.337, 0], to: [94.7, 13.63, 0], turn: 0,
      match: /클린룸 (문 위 청색|청색 문선|표제|영문 표제)/,
    },
    {
      from: [0, 11.34, 0], to: [34.8, 23.94, 0], turn: 0,
      scale: [0.566, 1.21, 1],
      match: /113–114 안내|안내판 지지/,
    },
    {
      from: [0, -12.55, 0], to: [50.65, 3.05, 0], turn: 0,
      match: /광장 현관 (안내 게시틀|오른쪽 게시물)/,
    },
    {
      from: [19.50, 0, 0], to: [54.60, 12.5, 0], turn: 0,
      scale: [1, 0.78, 1], match: /112·106 방향 현판|방화구획 호수 글자/,
    },
    {
      from: [22.43, 1.06, 0], to: [57.53, 13.28, 0], turn: 0,
      match: /복도 (안내판 받침|안내 배너|게시 배너)|배너 (제목|안내 상자|인쇄 선)/,
    },
    {
      // Photo 17 shows five linked seats beginning at the head of the flight.
      from: [11.93, 6.52, 1.76], to: [47.0, 18.86, 1.65], turn: 0,
      match: /계단참 연결 의자|의자 공용 금속 다리|의자 아래 연결 프레임/,
    },
    {
      from: [13.05, 8.25, 1.76], to: [48.14, 21.80, 1.65], turn: 0,
      scale: [.79,1,1],
      match: /계단참 (수평 창틀|창틀|채광 유리)/,
    },
  ],
  omitFurniture: ['계단 중간참 5~6석 연결 의자'],
};

const details = {'3h-1f': hall3, ...hall4Details, ...hall6Details};
export function detailSetsForPlan(id) { return details[id]?.sets || []; }
export function isRetainedPlanFurniture(id, item) {
  return Boolean(details[id]?.omitFurniture?.includes(item.name)
    || planVideoDetails[id]?.omitFurniture?.includes(item.name));
}

export function detailPlacementMatrix(T, set) {
  const [u, v, h] = set.from, [x, y, z] = set.to;
  const [su, sv, sh] = set.scale || [1, 1, 1];
  const matrix = new T.Matrix4();
  const m = new T.Matrix4().makeTranslation(x, z, -y);
  m.multiply(matrix.makeRotationY(set.turn * Math.PI / 180));
  m.multiply(matrix.makeScale(su, sh, sv));
  return m.multiply(matrix.makeTranslation(-u, -h, v));
}

function sourceToPlan(T, source, set) {
  const {origin, angle} = source;
  const m = detailPlacementMatrix(T, set), matrix = new T.Matrix4();
  m.multiply(matrix.makeRotationY(-angle));
  return m.multiply(matrix.makeTranslation(-origin[0], -origin[2], origin[1]));
}

// The survey GLB is batched by physical part. A part can have several material
// primitives below it. Copy those meshes with their world matrices intact.
export function decoratePlanFromSurvey(T, level, legacy) {
  if (!legacy) return;
  const id = level.plan.id;
  const sets = detailSetsForPlan(id);
  const transforms = sets.map(set => sourceToPlan(T,legacy.plan,
    id==='4h-1f'&&level.drawing?.h4PhotoLoungeDisabled&&set.match.test('라운지 음료 기기')
      ? {...set,to:[8.10,23.29,0]} : set));
  legacy.group.updateWorldMatrix(true, true);
  level.group.updateWorldMatrix(true, false);
  const worldToPlan = level.group.matrixWorld.clone().invert();
  function visit(node, part, baked) {
    const label = node.userData?.['부위'] || part;
    const tag = node.userData?.campus_plan_photo || baked;
    if (node.isMesh) {
      const index = tag ? -1 : sets.findIndex(set => set.match.test(label || ''));
      if (tag === id || index >= 0) {
        const mesh = node.clone(false);
        mesh.matrix.multiplyMatrices(tag === id ? worldToPlan : transforms[index], node.matrixWorld);
        mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
        mesh.matrixAutoUpdate = false;
        mesh.visible = true;
        mesh.userData = {...mesh.userData, '부위': label, campus_plan_photo: id};
        level.group.add(mesh);
      }
    }
    for (const child of node.children) visit(child, label, tag);
  }
  visit(legacy.group, '', null);
}
