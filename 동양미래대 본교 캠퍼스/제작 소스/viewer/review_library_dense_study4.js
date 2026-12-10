// Library 4F V15 16.500 and 17.000. Reuse the registered Study Room 4 screen
// position and size, but let the visible white stand support the monitor.
// Static appearance only. No new walk block, ports, wheels or power fixtures.
export function libraryDenseStudy4(d,item,s){
  if(d.id!=='lib-4f'||item.kind!=='tv_screen'||item.name!=='STUDY ROOM 4 벽걸이 TV'||
     item.x!==35.75||item.y!==1.6||item.w!==.22||item.d!==1.35)return false;
  const mouth=1.16,span=item.d, h=span*9/16;
  s.box('#a3a7a4',0,0,mouth,.076,span,h);
  s.box('#30393e',+.043,0,mouth+.022,.008,span-.048,h-.047);
  s.box('#252d32',-.043,0,mouth+.022,.008,span-.048,h-.047);
  const white='#deded9', under='#c0c3bd';
  for(const dy of [-.31,.31]){
    s.beam(white,[0,dy,mouth+.08],[.124,dy*1.30,.042],.016,12);
    s.beam(white,[0,dy,mouth+.08],[-.185,dy*1.18,.042],.015,12);
    s.box(under,.129,dy*1.30,.014,.044,.047,.031);
    s.box(under,-.190,dy*1.18,.014,.043,.044,.031);
  }
  s.box(white,0,0,.17,.031,.735,.031);
  return true;
}
