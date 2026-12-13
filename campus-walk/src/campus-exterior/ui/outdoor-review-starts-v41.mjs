// Camera/start metadata only: neither the archived model nor collision geometry changes.
// All origins are player feet on exported existing ground, never the orbit camera height.
// Heading at the rear of H5 is toward the documented bend, not an invented door/entry.
const starts = [
 ['gocheok-traffic','1호관 앞 · 경인로 횡단보도',[57.1,.838,11],-2.887,.125,'base'],
 ['gocheok-bus','1호관 앞 · 고척돔 방면 버스 정류장',[79.76,.994,15.03],1.38,-.04,'base'],
 ['field-ball','운동장 · 축구공과 골대',[-95.998,12.408,-65.202],1.80118,-.32,'base'],
 ['plaza-water','한볕뜰 · 물길과 흰 의자',[-13.72,12.95,-31.72],3.107,-.255,'base'],
 ['review-h23-passage','2·3호관 · 뒤편 연결 통로',[63.78,12.54,-73],0,-.05,'base'],
 ['review-h3-rear','3호관 · 뒤편 포장길',[-32.95,12.65,-92.02],Math.PI/2,-.19,'base'],
 ['review-h4-field-ramp','4호관 · 운동장 쪽 경사로',[-73,12.37,-51.1],Math.PI/2,-.065,'base'],
 ['review-h5-bricks','5호관 · 숫자 5가 있는 벽돌 외벽',[-39.61,12.68,-90.67],.372,-.058,'base'],
 ['h5-rear-walk','5호관 · 뒤 골목에서 외벽 보기',[-60,12.028,-123],2.393,.255,'base'],
 ['h2-outside-walk','2호관 · 건물 바깥 보기',[93,6.943,-44],-.234,.20,'base'],
 ['h6-rear-walk','6호관 · 농구장 쪽 후문',[-146.4014,13.0492,-105.9292],.2794,-.0492,'base'],
 ['h6-field-walk','6호관 · 운동장 방구망',[-104,12.3898,-40],-.245,-.0197,'base'],
 ['h7-return-walk','7호관 · 셔터 앞 벽돌길',[-145.401,17.4635,-138.51],-1.73,-.60,'base'],
 ['h7-hedge-walk','7호관 · 계단 아래 화단과 난간',[-145.2531,17.4977,-139.5338],-3.137,-.6041,'route'],
 ['h7-entry-rail-walk','7호관 · 입구에서 난간 보기',[-145.48,21.5822,-161.52],2.7873,-.0886,'route'],
 ['h7-side-below-walk','7호관 · 아래 길에서 올려다보기',[-150.8,16.9141,-136.85],.1072,.268,'route'],
 ['h7-bench-walk','7호관 · 벤치와 난간',[-135.93,21.4212,-161.76],-2.3998,-.0776,'route'],
 ['h7-planter-walk','7호관 · 샛길 화단',[-146.52,22.0145,-149.38],2.4346,-.167,'route'],
 ['h7-court-side-walk','7호관 · 마당에서 입구 보기',[-139.098,21.5217,-160.5229],-1.8829,.0665,'route'],
 ['h7-side-walk','7호관 · 왼쪽 샛길 안쪽',[-145.3,21.6269,-157.2],-2.8371,-.0466,'route'],
 ['h7-sideturn-walk','7호관 · 난간 꺾이는 곳',[-146.37,21.9466,-150.38],-2.6035,-.2268,'route'],
];
export function registerExteriorReviewStarts(data) {
 const table=data.route.starts;
 for(const [key,name,p,yaw,pitch,r] of starts)if(!Object.hasOwn(table,key))table[key]={name,p,yaw,pitch,r};
 return data;
}
// Preserve door destinations and all archival anchors. Explicit details should never
// send the visitor to the most recently viewed unrelated building.
export const exteriorFocusStarts=Object.freeze({
 'h6-rear-doors':'h6-rear-walk','h6-field-south':'h6-field-walk','shot-return':'h7-return-walk','shot-hedge':'h7-hedge-walk',
 'h8-stairs':'h8-west-stair-field','h8-turn':'h8-west-stair-turn',
 'h4-rear-review':'review-h4-field-ramp',H5:'h5-rear-walk','h5-back':'h5-rear-walk',H2:'h2-outside-walk',
 'h7-entry-to-rail':'h7-entry-rail-walk','h7-bench-rail':'h7-bench-walk','h7-side-from-below':'h7-side-below-walk','h7-shutter-oblique':'h7-side-below-walk','h7-shutter-section':'h7-side-below-walk',
 'h7-planter-eye':'h7-planter-walk','h7-ramp-planter':'h7-planter-walk','shot-court':'h7-court-side-walk','h7-side-approach':'h7-side-walk','h7-left-dark-rail':'h7-sideturn-walk','h7-side-turn':'h7-sideturn-walk',
 'h7-approach-top':'h7ramp','h7-rail-ramp':'h7ramp','h7-whole':'h7','h7-rear-doors':'fork', 'h7-approach-layout':'h7entry'
});
