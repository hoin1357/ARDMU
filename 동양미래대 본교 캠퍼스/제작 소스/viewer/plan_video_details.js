import { libraryVideoDetails } from './plan_library_video_details.js';

// Source coordinates are metres in the original campus_room's Blender frame.
// Target coordinates are metres on the floor drawing. The old video rooms each
// contained several settings, so the bounding boxes isolate individual props.
const eastTable = '동측 영롱쌓기 벽 앞 남북 대형 은색다리 테이블 (10석)';
const eastPrints = '동벽 대형 컬러 풍경/추상 액자 2점';
const shellChair = '블랙 셸 의자';
const bluePlinth = '블루 발광 전시대';
const loungeWall = /Welcome[ _]Lounge.*brick$/i;
const chairMaterials = /Welcome[ _]Lounge.*(?:blackSeat|carbon)$/i;
const printMaterials = /Welcome[ _]Lounge.*(?:carbon|posterAqua|posterPink|posterLime)$/i;

const seatRows = [];
for (const y of [15.8, 16.6, 17.4, 18.2, 19.0]) {
  for (const [x, turn] of [[25.75, 0], [27.45, 180]]) {
    seatRows.push({
      match: chairMaterials, box: [-2.62, .36, 0, -2.02, 1.08, .92],
      from: [-2.32,.72,0], to: [x,y,0], turn,
    });
  }
}

// The curved frontage has three separately oriented runs. Retain the two
// original padded sections and their backrests in each of the drawn footprints.
const redBenches = [
  ['붉은 곡면 빌트인 벤치 (남측)', 39.2, 4.9, 2.6, 18],
  ['붉은 곡면 빌트인 벤치 (중앙)', 42.1, 6.7, 2.8, 45],
  ['붉은 곡면 빌트인 벤치 (동측)', 44.0, 9.6, 2.6, 72],
];
const benches = redBenches.map(([,x,y,w,angle]) => ({
  match: /Window[ _]lounge.*red$/i, box: [-4.51,3.77,0,-.90,4.57,.75],
  from: [-2.70,4.16,0], to: [x,y,0], turn: 180+angle, scale: [w/3.59,1,1],
}));

// The 4F guide shows three white side tables between the curved seating and
// the stools. Keep the original three-legged assemblies, including the chrome.
const tables = [
  ['흰색 소형 원형 사이드 테이블 #1',39.9,6.0],
  ['흰색 소형 원형 사이드 테이블 #2',41.5,7.6],
  ['흰색 소형 원형 사이드 테이블 #3',42.9,9.1],
];
const sideTables = tables.map(([,x,y]) => ({
  match: /Window[ _]lounge.*(?:whiteSeat|satin)$/i, box: [-2.94,2.98,0,-2.26,3.66,.61],
  from: [-2.60,3.32,0], to: [x,y,0], turn: 0,
}));

// At 00:00 and 00:12 in the club-floor video the linear fittings span the
// corridor width. The source vignette is wider than the 2.60 m plan corridor.
const clubLights = [13, 23, 33, 43].map(y=>({
  match: /Soft[ _]end[ _]light.*(?:satin|lamp)$/i,
  box: [-2.42,-3.31,3.54,2.42,4.05,3.64], from: [0,0,3.56],
  to: [10.8,y,3.02], turn: 0, scale: [.44,1,1],
}));

export const planVideoDetails = {
  ...libraryVideoDetails,
  '1h-1f': {
    room: '1h-1f',
    sets: [
      { match: loungeWall, from: [-1.65,4.79,0], to: [28.37,16.70,0], turn: -90 },
      ...[[-3.4,16.94],[-.65,18.65]].map(([x,y])=>({
        match: printMaterials, box: [x-.96,4.52,1.33,x+.96,4.74,2.54],
        from: [x,4.64,0], to: [28.23,y,0], turn: -90, scale: [.84,1,1],
      })),
      {
        match: /Gallery[ _]display.*(?:displayBlue|plinth|satin)$/i,
        from: [4.95,1.08,0], to: [18.40,8.60,0], turn: 90, scale: [.88,.66,1],
      },
      {
        match: /Welcome[ _]Lounge.*(?:graphite|satin)$/i,
        box: [-2.10,-.72,0,-.80,3.38,.79], from: [-1.45,1.33,0],
        to: [26.6,17.4,0], turn: 0, scale: [.94,1.035,1],
      },
      ...seatRows,
    ],
    omitFurniture: [bluePlinth,eastPrints,eastTable,shellChair],
  },
  '1h-4f': {
    room: '1h-4f',
    sets: [...benches,...sideTables],
    omitFurniture: [...redBenches,...tables].map(row=>row[0]),
  },
  '4h-6f': { room: '4h-6f', sets: clubLights, omitFurniture: [] },
};

export function studyDetailsForPlan(id) {
  return planVideoDetails[id]?.sets || [];
}
