// Neighborhood-specific illustrative finishes. Tiny stone/brick grain only is
// derived from the credited Seoul photographs. Apertures, courses, panels and
// colours for unverified sides are authored estimates, not address-level photos.
import {masonryGrains} from './wall-grains-v38.mjs';
const pal=[
 [[191,174,151],[83,108,123]],   // limestone / warm plaster
 [[164,124,103],[86,103,102]],    // red-brown brick
 [[191,194,191],[87,117,131]],   // pale mineral/render
 [[165,153,143],[101,123,124]],  // buff-gray ashlar
 [[164,171,175],[65,99,118]],    // silver panel / tinted glass
];
const params=[
 // front: rectangular architectural bays
 [.14,.87,.26,.81, .0], [.15,.85,.28,.80, .0],[.12,.89,.22,.81,.0],[.18,.83,.28,.82,.0],[.055,.944,.20,.86,.0],
];
const frac=x=>x-Math.floor(x);
const sat=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const lin=(a,b,x)=>sat((x-a)/(b-a));
const grid=(x,freq,radius)=>Math.max(0,1-Math.abs(frac(x*freq+.5)-.5)/radius);
const ridge=(x,mid,spread)=>sat(1-Math.abs(x-mid)/spread);
const rectangle=(x,y,a,b,c,d,feather=.011)=>sat(.5+Math.min(x-a,b-x,y-c,d-y)/feather);
// 2 bays by 2 floors per tile. Repeat only along the oriented, measured wall, not in world XY.
export function drawV38(kind,N,rgba){
 const native=kind>=22,ground=kind>=26,role=kind<5?0:kind>=7&&kind<=11?1:kind>=12&&kind<=16?2:kind>=17&&kind<=21?3:kind===5?3:ground?4:1,
  fam=kind===5?2:native?(kind===22||kind===23?2:kind===24?4:kind===25?2:kind-26):kind<5?kind:(kind-7)%5;
 let [solid,glass]=pal[fam]||pal[2];
 if(kind===22){solid=[194,192,182];glass=[107,132,143];}
 if(kind===23){solid=[181,176,162];glass=[87,115,128];}
 if(kind===24){solid=[74,87,91];glass=solid;}
 if(kind===25){solid=[178,177,167];glass=solid;}
 const brick=fam===1, metal=fam===4,clad=fam===3||fam===2||metal;
 const grain=masonryGrains[brick?1:0];let q=0;
 for(let Y=0;Y<N;Y++){const y2=(Y+.5)*2/N,y=frac(y2),iy=Math.floor(y2);
  const brickRow=Math.floor(y2*24),brickH=grid(y2,24,.10),lintel=ridge(y,.97,.035), baseJoint=grid(y,clad?3:2,.055),stoneRow=Math.floor(y2*(clad?3:2));
  for(let X=0;X<N;X++,q+=4){
   const x2=(X+.5)*2/N,x=frac(x2),ix=Math.floor(x2),ai=ix+2*iy;
   const matgrain=grain[((Math.floor(y2*16+.5)+iy*3)&15)*16+((Math.floor(x2*16)+ix*5)&15)]-128;
   const brickJoint=Math.max(brickH,grid(x2+(brickRow%2)/16,8,.085)),
    spandrel=brick?(-8*brickJoint+sat(1-brickJoint)*((brickRow*17+Math.floor(x2*8+(brickRow%2)*.5)*19)%7-3)):
     clad?(-8*Math.max(baseJoint,grid(x2+((stoneRow%2)&&fam===3?.20:0),fam===3?2.5:2,.042))):
      (-3*baseJoint-.7*grid(x2,1,.09));
   const original=matgrain*.41+spandrel-3.3*lintel,stoneLift=((ix-iy)*1.2);
   let r=solid[0]+original+stoneLift,g=solid[1]+original+stoneLift,b=solid[2]+original+stoneLift;
   // Close party walls keep the appropriate brick bond, joints and slab edge,
   // not an invented row of windows cut through a neighbour. Native backing plates
   // likewise retain the existing window/number/sign meshes in front.
   if(role!==3&&kind!==24&&kind!==25){
    let [x0,x1,y0,y1]=params[fam],paneW=3;
    if(role===1){x0=.22;x1=.78;y0=.33;y1=.79;paneW=2;}
    else if(role===2){x0=.29+(ix*.055);x1=.74-(iy*.05);y0=.40;y1=.78;paneW=2;}
    if(ground){x0=.13;x1=.87;y0=.15;y1=.84;paneW=3;}
    if(kind===22){x0=.10;x1=.88;y0=.25;y1=.83;paneW=3;}
    if(kind===23){x0=.065;x1=.93;y0=.19;y1=.85;paneW=4;}
    const a=rectangle(x,y,x0-.022,x1+.023,y0-.037,y1+.02),pn=rectangle(x,y,x0+.015,x1-.015,y0+.022,y1-.018);
    const shadow=rectangle(x,y,x0-.009,x1+.039,y0-.070,y0+.015)*8;
    if(a>0||shadow>0){
     r-=shadow;g-=shadow;b-=shadow;
     const u=(x-x0)/(x1-x0),v=(y-y0)/(y1-y0),ledge=21*ridge(y,y0-.021,.021);
     const frame=(metal?90:125)+(.54-v)*11+matgrain*.24+ledge;
     r=mix(r,frame+(brick?13:2),a);g=mix(g,frame+(brick?4:5),a);b=mix(b,frame+(brick?0:7),a);
     if(pn>0){
      const mull=grid(u,paneW,.038),rail=(kind===23?ridge(v,.405,.035):kind===22?ridge(v,.25,.024):role===0?ridge(v,.73,.022):0);
      const sash=Math.max(mull,rail),light=(1-v)*7-11*ridge(v,.94,.065)+(.50-u)*6,
       reflected=6*sat(1-Math.abs((u*.52+v*.35+.13*ai)-.56)/.30),bayShade=(ai*19%8)-3;
      let contrast=(light+bayShade+reflected);
      // Some bays have a different blind drop or lower privacy panel. This is
      // a template, never an asserted household interior, address sign or real coplanar decal.
      let blind=(ai===3||kind===22&&ai===1)?lin(.61,.645,v):0;
      if(role===2&&ai===2)blind=Math.max(blind,.40);
      let rr=mix(glass[0]+contrast,156+matgrain*.15,blind*.64),gg=mix(glass[1]+contrast,161+matgrain*.15,blind*.64),bb=mix(glass[2]+contrast,157+matgrain*.15,blind*.64);
      const metalVal=kind===23?153:110;rr=mix(rr,metalVal-4,sash*.88);gg=mix(gg,metalVal+2,sash*.88);bb=mix(bb,metalVal+3,sash*.88);
      r=mix(r,rr,pn);g=mix(g,gg,pn);b=mix(b,bb,pn);
     }
    }
    if(kind===23){const parapet=rectangle(x,y,.035,.965,.080,.268),cap=ridge(y,.266,.019);r=mix(r,175+original,parapet)+9*cap;g=mix(g,174+original,parapet)+9*cap;b=mix(b,165+original,parapet)+9*cap;}
   }else{
    const pipeShadow=kind===24?7*grid(x2,3,.044):0; r-=pipeShadow;g-=pipeShadow;b-=pipeShadow;
   }
   rgba[q]=Math.round(Math.max(0,Math.min(255,r)));rgba[q+1]=Math.round(Math.max(0,Math.min(255,g)));rgba[q+2]=Math.round(Math.max(0,Math.min(255,b)));rgba[q+3]=255;
  }
 }
}
