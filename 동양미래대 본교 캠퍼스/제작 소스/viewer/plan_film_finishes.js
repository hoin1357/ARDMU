import {addFilmGround, groundFilmFloor, hasFilmGroundLights, omitFilmGround} from './plan_film_ground.js';
import {addFilmHall6, hall6FilmCeiling, hall6FilmFloor, hall6FilmOwnsLights, omitFilmHall6} from './plan_film_hall6.js';
import {addFilmHall4, hall4FilmCeiling, hall4FilmFloor, omitFilmHall4} from './plan_film_hall4.js';

const entrance = (x,y) => x>=46.6 && x<=54.6 && y>=3 && y<=13.7;
const filmedCorridor = (x,y) => y>=11.3 && y<=13.7 && (x>=32.7 && x<46.6 || x>54.6 && x<96.3);
const alumni = '총동문회 안내 X-배너';
const directory = 'INFORMATION 대형 벽면 안내판';
const stand = '파란색 스탠드/배너';

export function filmFloor(id,zone) {
  if(id==='3h-1f' && /복도|중앙 로비|후면 출입 통로/.test(zone.name))return 'hall3IvoryPorcelain';
  return hall4FilmFloor(id,zone)||hall6FilmFloor(id,zone)||groundFilmFloor(id,zone);
}

export function filmCeiling(id,zone) {
  if(id==='3h-1f' && zone.name.startsWith('중앙 로비'))return 'hall3LobbyCeiling';
  return hall4FilmCeiling(id,zone)||hall6FilmCeiling(id,zone);
}

export function filmOwnsLights(id,x,y) {
  return id==='3h-1f' && (entrance(x,y)||filmedCorridor(x,y)) ||
    hasFilmGroundLights(id,x,y) || hall6FilmOwnsLights(id,x,y);
}

export function replacesFilmFurniture(drawing,item) {
  return drawing.id==='3h-1f' && ([alumni,directory,stand].includes(item.name)||item.name.startsWith('목재 3단 책자 선반'))
    || omitFilmGround(drawing,item) || omitFilmHall6(drawing,item) || omitFilmHall4(drawing,item);
}

function hall3Directory(b) {
  // Hall 3 film 00:05.8. The striped header and two separate notices hang
  // directly on the wall above eye level. There is no blue screen here.
  const cx=52.75, y=13.605;
  b.box('#e1ded4',cx,y,1.92,1.62,.043,.67);
  const lines=[
    [2.48,.062,'#777e72'],[2.40,.034,'#958a76'],[2.35,.018,'#a8af9d'],
    [2.30,.028,'#798880'],[2.24,.018,'#aba697'],[2.19,.026,'#817873']
  ];
  for(const [h,thickness,color] of lines)b.box(color,cx,y-.025,h,1.53,.004,thickness);
  b.sign('INFORMATION',cx,y-.030,1.96,1.35,.146,270,null,'#454c46');
  for(const x of [cx-.40,cx+.40]){
    b.box('frame',x,y,1.27,.62,.052,.54);
    b.box('#e5e4d9',x,y-.030,1.30,.57,.006,.48);
    b.box('#788778',x-.13,y-.035,1.66,.23,.003,.039);
    for(let i=0;i<4;i++)b.box('#b7b9af',x-.03,y-.036,1.58-i*.051,.44-i*.028,.003,.008);
  }
  b.box('#dee0c9',cx-1.03,y,1.59,.31,.065,.16);
  b.sign('←',cx-1.03,y-.039,1.60,.265,.135,270,'#699f6e','#f2f4e1');
}

function posterStand(b,x,y,width,height,alumniPoster) {
  // The two tall printed roll-ups stand on their own weights rather than
  // floating off the column. Keep metadata and lettering on this single face.
  const base=alumniPoster?'#3c3c3a':'#656477', ink=alumniPoster?'#e5e3d9':'#edebf0';
  b.box(base,x,y+.03,0,width+.075,.26,.066);
  b.box(base,x,y+.044,.065,.036,.045,height-.12);
  b.box(alumniPoster?'#424740':'#626184',x,y,.085,width,.023,height-.085);
  b.box('#a6a9a3',x,y,height-.02,width+.02,.03,.02);
  if(alumniPoster)b.sign('총동문회 안내',x,y-.015,height*.756,width*.85,.115,270,null,ink);
  else b.sign('DMU',x,y-.015,height*.766,width*.63,.09,270,null,ink);
  for(let i=0;i<4;i++)b.box(ink,x-width*.14,y-.015,height*(.64-i*.037),width*(.55-i*.042),.003,.007);
  if(alumniPoster){
    for(let i=0;i<3;i++)b.box(['#876c6d','#a5aca6','#757971'][i],x+width*.14,y-.016,.24+i*.205,width*.53,.004,.15);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)
      b.box(ink,x-width*.26,y-.017,.253+i*.205+j*.032,width*(.18-j*.04),.003,.009);
  }else{
    b.box('#cdc7d4',x,y-.015,.57,width*.89,.004,.31);
    for(let i=0;i<3;i++)b.box(ink,x,y-.015,.27+i*.06,width*.62,.004,.009);
  }
  b.centerBlock(x,y,width+.06,.24,height);
}

function brochureRack(b,x,y,direction) {
  // Video at 00:09.4 and 00:32.9: two low beech pamphlet racks. Staggered
  // compartments lean back under rounded ends and expose the printed covers.
  const wood='veneer:#bb9772', paper=['#d5d1b7','#627e90','#a9ada3','#676967'];
  const local=(d,s,z)=>[x+direction*d,y+s,z];
  const plate=(key,a,c,d,e)=>{
    const pts=[a,c,d,e].map(q=>local(...q));
    b.face(key,pts); b.face(key,pts.slice().reverse());
  };
  b.box(wood,x,y,.035,.42,.73,.16);
  for(const side of [-1,1]){
    const s=side*.35;
    plate(wood,[-.21,s,.11],[.20,s,.11],[.20,s,.45],[-.21,s,.83]);
    b.beam(wood,local(-.21,s,.83),local(.20,s,.45),.022,10);
  }
  for(let i=0;i<3;i++){
    const d=.20-i*.138,h=.35+i*.156;
    b.box(wood,x+direction*d,y,.15,.031,.69,h-.15);
    for(let j=0;j<3;j++){
      const s=-.213+j*.216;
      plate(paper[(i+j)%4],[d-.025,s-.088,h-.045],[d-.025,s+.088,h-.045],
        [d-.061,s+.088,h+.122],[d-.061,s-.088,h+.122]);
    }
  }
  b.sign('DMU',x+direction*.224,y,.185,.22,.076,direction>0?0:180,'#e7e1d3','#4a7194');
  b.centerBlock(x,y,.44,.74,.86);
}

function hall3Lobby(b) {
  // Looking back in 00:35.2 shows recessed dark channels across the ceiling
  // with paired round downlights. The diagonal bands in the footage are sun
  // shadows; only the straight polished threshold strips are physical stone.
  const h=b.ceilingHeight;
  for(const y of [4.38,6.33,8.25,11.15]){
    b.box('hall3Inlay',50.6,y,.001,7.97,.15,.004);
    b.box('#34352f',50.6,y,h-.029,7.95,.134,.026);
    for(const x of [48,50.60,53.20]){
      for(const offset of [-.084,.084]){
        b.cylinder('#787a71',x+offset,y,h-.036,.059,.059,.013,12);
        b.cylinder('lamp',x+offset,y,h-.039,.042,.042,.005,12);
      }
      b.filmLight(x,y,h-.09);
    }
  }
  for(const y of [5.36,7.28,9.74]){
    b.box('#b7b3a8',50.6,y,h-.01,7.93,.008,.009);
    for(const x of [48.7,52.5])b.cylinder('#a4a398',x,y+.26,h-.015,.072,.072,.012,12);
  }
  // Dark transverse stones also mark the frames on the filmed western run.
  for(const x of [32.7,36.9,46.6,54.6])b.box('hall3Inlay',x,12.5,.001,.16,2.39,.004);
  b.box('hall3Inlay',34.8,13.71,.001,4.08,.135,.004);
  // Photo 15 looks along a 4.2 m structural bay. The four dark frames
  // diminish toward the rear threshold at y=24; their clear width meets
  // the two finished wall faces (x=32.76 and 36.84).
  for(const y of [16.3,18.0,20.0,22.0]){
    b.box('hall3Inlay',34.8,y,.001,4.08,.10,.004);
    b.box('#303136',34.8,y,h-.025,4.08,.091,.025);
    for(const x of [32.766,36.834])b.box('#303136',x,y,.005,.012,.091,h-.030);
  }
  hall3Directory(b);
  posterStand(b,50.7,10.76,.69,1.91,true);
  posterStand(b,54.03,13.02,.54,1.84,false);
  brochureRack(b,46.95,10.85,1);
  brochureRack(b,54.2,10.90,-1);
  b.sign('201 – 219',48.72,13.58,2.72,.68,.076,270,'#dedbd2','#555651');
}

function hall3Corridor(b) {
  // The plan marks the east wing by room schedule. Photos 18–21 show its
  // actual ceiling, and the west run is filmed continuously at 00:13–20.
  const h=b.ceilingHeight, y=12.5;
  for(const [first,last] of [[33.74,45.88],[56.0,95.5]]){
    for(let x=first,i=0;x<=last;x+=3.56,i++){
      b.box('#92938b',x,y,h-.032,.107,1.30,.029);
      b.box('lamp',x,y,h-.040,.079,1.24,.011);
      b.filmLight(x,y,h-.105);
      if(i%2===0){
        b.box('#acaea6',x+.98,y,h-.017,.45,.45,.014);
        b.box('#d9d8d1',x+.98,y,h-.021,.43,.43,.009);
        b.cylinder('#91938c',x+1.48,y+.28,h-.025,.063,.063,.017,12);
      }
    }
  }
}

export function addFilmFinishes(drawing,b) {
  if(drawing.id==='3h-1f'){hall3Lobby(b);hall3Corridor(b);}
  addFilmGround(drawing,b);
  addFilmHall4(drawing,b);
  addFilmHall6(drawing,b);
}
