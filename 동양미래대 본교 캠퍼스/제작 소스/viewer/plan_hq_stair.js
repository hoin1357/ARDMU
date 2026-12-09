// 1호관 4층 00:05.5–00:07.1 and 00:14.8–00:16.1. Plan units are metres.
const railMetal='hqStairMetal', stringer='#73747a', cap='veneer:#c79945';
const p=(f,s,t,z)=>[...f.point(s,t),z];

export function headquartersAtrium(drawing){
  return drawing.id==='1h-4f'&&drawing.zones.find(z=>z.name.startsWith('남동측 오픈 계단'));
}

function handrail(b,a,c,posts=true){
  const span=Math.hypot(c[0]-a[0],c[1]-a[1]);
  if(span<.03)return;
  const at=(t,z)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t+z];
  if(posts){
    const intervals=Math.max(1,Math.round(span/1.30));
    for(let i=0;i<=intervals;i++){
      const [x,y,h]=at(i/intervals,0);
      b.box(railMetal,x,y,h-.025,.037,.037,1.012);
    }
  }
  for(const z of [.21,.42,.63,.82])b.beam(railMetal,at(0,z),at(1,z),.010,8);
  b.beam(cap,at(0,1.0),at(1,1.0),.033,12);
  b.block((a[0]+c[0])/2,(a[1]+c[1])/2,Math.abs(a[0]-c[0])+.047,
    Math.abs(a[1]-c[1])+.047,1.015+Math.abs(c[2]-a[2]),Math.min(a[2],c[2])-.025);
}

export function headquartersFlight(b,f,o){
  const {start,inset,end,height}=o;
  const half=f.width/2, thickness=.31;
  // The broad diagonal underside of the return is visible above the table.
  // The treads sit over one continuous beam, with a painted cheek at each side.
  const points=[[0,start],[inset,start],[end,height],[f.length,height]];
  for(let i=1;i<points.length;i++){
    const [s0,z0]=points[i-1],[s1,z1]=points[i];
    const under=[p(f,s0,-half,z0-thickness),p(f,s1,-half,z1-thickness),
      p(f,s1,half,z1-thickness),p(f,s0,half,z0-thickness)];
    // Direction of a flight can reverse; wind the soffit towards the observer below it.
    const area=under.reduce((v,q,j)=>{const r=under[(j+1)%4];return v+q[0]*r[1]-r[0]*q[1];},0);
    b.face('#aaa6a1',area>0?under.reverse():under);
    for(const side of [-1,1]){
      const t=side*(half+.006);
      const sideFace=[p(f,s0,t,z0-thickness),p(f,s1,t,z1-thickness),p(f,s1,t,z1+.016),p(f,s0,t,z0+.016)];
      b.face(stringer,sideFace); b.face(stringer,sideFace.slice().reverse());
      const atTurn=side===o.innerSide&&((i===1&&o.joinStart)||(i===3&&o.joinEnd));
      if(!atTurn)handrail(b,p(f,s0,t-.035*side,z0),p(f,s1,t-.035*side,z1));
    }
  }
  if(o.joinEnd){
    const [x,y]=f.point(inset+.051);
    b.box('#c6a23c',x,y,start+.166,f.width-.055,.038,.004);
  }
}

export function headquartersStairLanding(b,a,c){handrail(b,a,c);}

function tableAndChairs(b,table){
  const {x,y,w,d}=table;
  const wood='veneer:#c3a477', white='#dfded7', steel='#303235';
  b.box(wood,x,y,.723,w,d,.055);
  for(const end of [-1,1]){
    const yy=y+end*(d/2-.11);
    for(const side of [-1,1])b.box(steel,x+side*(w/2-.075),yy,0,.046,.057,.735);
    b.box(steel,x,yy,0,w-.105,.057,.046);
  }
  b.block(x,y,w,d,.78);
  for(const side of [-1,1])for(const offset of [-.80,0,.80]){
    const xx=x+side*(w/2+.22),yy=y+offset;
    b.box(white,xx,yy,.425,.39,.43,.045);
    b.box(white,xx+side*.18,yy,.575,.038,.43,.226);
    for(const end of [-1,1])for(const v of [-1,1]){
      b.beam(white,[xx+end*.182,yy+v*.192,0],[xx+end*.139,yy+v*.170,.454],.018,8);
    }
    for(const v of [-1,1])b.beam(white,[xx+side*.14,yy+v*.17,.448],[xx+side*.185,yy+v*.182,.71],.016,8);
    b.block(xx,yy,.4,.43,.80);
  }
}

export function headquartersStairHall(b,drawing,pair){
  const {a}=pair, atrium=headquartersAtrium(drawing);
  // Both flights rise above the lobby; the floor also continues below the
  // high return. Recess it slightly at the foot to avoid coplanar treads.
  b.box('hqPolishedFloor',atrium.x+atrium.w/2,atrium.y+atrium.h/2,-.095,atrium.w,atrium.h,.09);
  const table=drawing.furniture.find(item=>item.name==='계단 앞 원목 장테이블');
  if(table)tableAndChairs(b,table);
  const cushion=drawing.furniture.find(item=>item.name==='계단 하부 붉은 좌식 마루(플랫폼)');
  if(cushion){
    const {x,y,w,d}=cushion;
    b.box('#493831',x,y,0,w,d,.08);b.box('fabric:#ab4035',x,y,.08,w,d,.14);
    b.block(x,y,w,d,.22);
  }
  const east=atrium.x+atrium.w-.065, rear=atrium.y+.12;
  // The 00:05.875 side view places the fluted wall beyond the lower
  // handrail. The end window is behind the common half-landing.
  const sideLength=a.y+a.h-rear, sideY=rear+sideLength/2;
  b.box('#d6d6d0',east,sideY,0,.075,sideLength,4.15);
  for(let y=rear;y<a.y+a.h;y+=.070)b.box('#e0e0d9',east-.044,y,0,.017,.039,4.15);
  b.block(east,sideY,.10,sideLength,4.15);
  // At 00:15.375 a clear mullion bay is about twice as wide as it is
  // high. Keep the photographed proportions on the physical window frame.
  const x0=atrium.x+.05, width=atrium.w-.10, bays=5, cell=width/bays;
  const row=cell/2, lowest=4.02, upper=lowest+3*row;
  // The upper facade overhangs the sign wall. Its frame sits just behind
  // the back guard of the landing; the dark sign below is recessed.
  const windowY=a.y-.13, reveal=windowY-rear;
  // Three rows of windows above the half landing. All panes use the campus
  // opaque glazing material; mullions retain the grid visible in the film.
  b.box('#deded7',x0+width/2,rear,0,width,.11,lowest);
  b.box('#deded7',x0+width/2,rear+reveal/2,lowest-.32,width,reveal+.08,.32);
  b.box('hqStairWindow',x0+width/2,windowY,lowest,width,.08,upper-lowest);
  b.box('#deded7',x0+width/2,windowY,upper,width,.105,1.18);
  const mullion='hqStairMetal';
  for(let i=0;i<=bays;i++)b.box(mullion,x0+cell*i,windowY+.055,lowest,.063,.045,upper-lowest);
  for(let i=0;i<=3;i++)b.box(mullion,x0+width/2,windowY+.055,lowest+row*i,width,.045,.063);
  for(let i=0;i<bays;i++)for(let j=0;j<3;j++){
    const xx=x0+(i+.5)*cell,zz=lowest+j*row;
    b.box('#84909a',xx,windowY+.063,zz+row-.077,cell-.066,.022,.020);
    for(const s of [-1,1])b.box('#84909a',xx+s*(cell/2-.045),windowY+.063,zz+.025,.016,.022,row-.095);
  }
  b.block(x0+width/2,rear,width,.13,upper+1.18);
  // The dark header runs straight behind the landing guard, centered on the
  // lower flight. The white letters occupy only the middle of this dark band.
  const hallCentre=a.x+a.w/2;
  b.box('#292d30',x0+width/2,rear+.072,2.79,width,.068,.61);
  b.sign('GOCHEOK',hallCentre,rear+.112,3.014,1.24,.195,90,null,'#ececea');
  b.sign('SKY LOUNGE',hallCentre,rear+.112,2.838,1.36,.16,90,null,'#e4e4e1');
}
