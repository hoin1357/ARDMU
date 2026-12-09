// Only the filmed polished surfaces carry a planar reflection. Carpet, outdoor
// paving, wood study floors and unrecorded rooms keep their own material.
const polishedZones = {
  '1h-4f': /메인 중앙 홀|도서관 4층 연결통로|노란 셀프존|노란 바닥 돌출부|남동 곡면|엘리베이터 홀|연결 문턱|주출입구 방풍실/,
  'lib-4f': /너나마루|중앙 순환 홀|동측 홀|스터디룸 복도|정문 로비/,
  '1h-1f': /중앙 로비|중앙 동서 복도|타워 1층 메인 홀|도서관 연결부/,
  'lib-1f': /Blue Cube Lounge|스터디룸 세로 복도|진입 통로.*화단/,
  '3h-1f': /복도|중앙 로비|북측 후면 출입 통로/,
  '4h-1f': /복도|중앙 로비|동측 정문 출입부/,
  '4h-6f': /6층 동아리 복도/,
  '6h-1f': /중앙 메인 복도|정문 방풍실|승강장/,
};

export function hasFilmedReflection(id, zone) {
  return polishedZones[id]?.test(zone.name) && zone.type !== 'floor_wood';
}

// Measured appearances range from the charcoal display hall to the softly
// lit library. Keep the sky contribution distinct from the ceiling fixtures.
const lighting = {
  '1h-4f': {sky:0xf1ebe3,ground:0xb8ada1,bounce:1.02,groundGain:1.62,reflection:.40,exposure:.79},
  'lib-4f': {sky:0xeaf1ef,ground:0xc6c6ba,bounce:1.10,groundGain:1.88,reflection:.51,exposure:.84},
  '1h-1f': {sky:0xeeeae3,ground:0xc4bcb0,bounce:1.04,groundGain:1.9,reflection:.48,exposure:.83},
  'lib-1f': {sky:0xe9edf1,ground:0xb8b9b4,bounce:1.00,groundGain:1.86,reflection:.47,exposure:.82},
  '3h-1f': {sky:0xe5edf0,ground:0xd2c9bb,bounce:1.02,groundGain:1.88,reflection:.47,exposure:.84},
  '4h-1f': {sky:0xf0e8dd,ground:0xc5b6a8,bounce:1.03,groundGain:1.83,reflection:.46,exposure:.81},
  '4h-6f': {sky:0xe8edea,ground:0xc5b6a3,bounce:1.06,groundGain:1.82,reflection:.48,exposure:.84},
  '6h-1f': {sky:0xe2eaf2,ground:0xc4bcb1,bounce:.98,groundGain:1.98,reflection:.44,exposure:.83},
};

export function filmedLighting(id) { return lighting[id]; }

// Ease the indirect light through the filmed library spaces. The dark
// circulation band meets a much brighter pendant-lit marble lounge.
function roomWeight(x,y,left,bottom,right,top){
  const edge=Math.min(x-left,y-bottom,right-x,top-y);
  const t=Math.max(0,Math.min(1,.5+edge/2));
  return t*t*(3-2*t);
}
export function localLightGain(id,x,y){
  if(id==='lib-4f'){
    const hall=roomWeight(x,y,7.2,9.7,36,17.6);
    const study=roomWeight(x,y,29.2,0,32.2,17.6);
    return 1-.22*Math.max(hall,study);
  }
  if(id==='1h-4f')return 1-.12*roomWeight(x,y,6.8,1.8,36.1,20.75);
  return 1;
}
