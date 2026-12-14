import {Vector2,Vector3} from 'three';

// One full-screen pass reuses the colour and logarithmic depth already
// resolved by the door cache. All distances below are in survey metres.
export const viewUniforms=()=>({
 pixel:{value:new Vector2()},slope:{value:new Vector2()},upView:{value:new Vector3()},
 rangeLog:{value:1},polish:{value:0},inRoom:{value:0}
});

export function viewParams(u,cam,size,zone){
 u.pixel.value.set(1/size.x,1/size.y);
 const tan=Math.tan(cam.fov*Math.PI/360);
 u.slope.value.set(cam.aspect*tan,tan);
 u.upView.value.set(0,1,0).transformDirection(cam.matrixWorldInverse);
 u.rangeLog.value=Math.log2(cam.far+1);
 u.inRoom.value=zone.startsWith('floor:')?1:0;
 const floors={'floor:1h-4f':.16,'floor:3h-1f':.14,'floor:4h-1f':.095,
  'floor:6h-1f':.065,'floor:inside8f1':.14,'floor:lib-4f':.12,'floor:lib-1f':.105,'floor:1h-1f':.085};
 u.polish.value=floors[zone]||0;
}

export const shadeView=`
 varying vec2 uvC;
 uniform sampler2D c,z;
 uniform vec2 pixel,slope;
 uniform vec3 upView;
 uniform float rangeLog,polish,inRoom;
 float depthAt(vec2 uv){return exp2(texture2D(z,uv).x*rangeLog)-1.;}
 vec3 pointAt(vec2 uv){return vec3((uv*2.-1.)*slope,-1.)*depthAt(uv);}
 vec3 edge(vec2 center,vec2 stepUV,vec3 p){
  vec3 a=pointAt(center+stepUV)-p,b=p-pointAt(center-stepUV);
  return abs(a.z)<abs(b.z)?a:b;
 }
 float obscurance(vec2 center,vec3 p,vec3 n,vec2 dims){
  float d=-p.z;
  // Two radii keep thin joints visible near the eye while a broad pass
  // seats the building on the ground at street and aerial scales.
  float range=mix(.49,.82,1.-inRoom)+min(15.,d*.033);
  float rad=clamp(.5*range/(slope.y*d*pixel.y),5.,mix(94.,36.,inRoom));
  // A fixed spiral keeps thin indoor edges from crawling across a
  // screen-space noise pattern as the camera passes a door or stair.
  float angle=inRoom>.5 ? .31 : 6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec2 v=vec2(cos(angle),sin(angle));
  float sum=0.;
  const int samples=16;
  for(int i=0;i<samples;i++){
   float k=(float(i)+.64)/float(samples);
   // Reconstruct at the same texel centres as the nearest-filtered depth.
   // A subpixel mismatch here casts false shadows on oblique flat walls.
   vec2 uv=center+round(v*pixel*dims*(1.8+k*k*rad))/dims;
   vec3 delta=pointAt(uv)-p;
   float ds=dot(delta,delta);
   float weight=1.-smoothstep(.13,1.,ds/(range*range));
   sum+=max(0.,dot(delta,n)*inversesqrt(ds+1e-7)-.075)*weight;
   v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  return min(.54,sum*(2.24-.38*inRoom)/float(samples));
 }
 vec3 reflectedFloor(vec3 color,vec3 p){
  vec3 ray=reflect(normalize(p),upView);
  // Leave the environment reflection intact where the reflected point
  // falls off screen, or a foreground object masks the ray.
  float prev=0.;
  for(int i=1;i<=19;i++){
   float t=float(i)*(.095+.045*float(i));
   vec3 q=p+ray*t;
   if(q.z>=-.04)break;
   vec2 uv=.5-.5*q.xy/(slope*q.z);
   if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
   float gap=-q.z-depthAt(uv);
   if(gap>=0.){
    if(gap<.24+.085*t){
     float lo=prev,hi=t;
     for(int j=0;j<4;j++){
      float mid=(lo+hi)*.5;
      q=p+ray*mid;
      uv=.5-.5*q.xy/(slope*q.z);
      if(-q.z>depthAt(uv))hi=mid;else lo=mid;
     }
     vec2 mask=smoothstep(vec2(.0),vec2(.09),min(uv,1.-uv));
     vec2 r=pixel*(1.+.36*t);
     vec3 light=(texture2D(c,uv).rgb*2.+texture2D(c,uv+r).rgb+texture2D(c,uv-r).rgb+
      texture2D(c,uv+vec2(r.x,-r.y)).rgb+texture2D(c,uv+vec2(-r.x,r.y)).rgb)/6.;
     float a=mask.x*mask.y*polish*(.32+pow(1.-max(dot(ray,upView),0.),3.));
     return mix(color,light,a);
    }
    break;
   }
   prev=t;
  }
  return color;
 }
 void main(){
  // Resolve colour over the pixel, but use one consistent depth sample for
  // the slope. At 2x the output centre falls exactly between four texels.
  vec2 dims=vec2(textureSize(z,0));
  vec2 center=(floor(gl_FragCoord.xy*(pixel*dims)+.001)+.5)/dims;
  float depth=texture2D(z,center).x;
  gl_FragDepth=depth;
  vec3 rgb=texture2D(c,uvC).rgb;
  if(depth<.99999){
   vec3 p=vec3((center*2.-1.)*slope,-1.)*(exp2(depth*rangeLog)-1.);
   vec3 n=cross(edge(center,vec2(1./dims.x,0.),p),edge(center,vec2(0.,1./dims.y),p));
   n*=inversesqrt(max(dot(n,n),1.e-20));
   float occ=obscurance(center,p,n,dims);
   float h=-dot(p,upView);
   if(polish>0.&&h>1.36&&h<1.75&&dot(n,upView)>.992)rgb=reflectedFloor(rgb,p);
   rgb*=1.-occ*vec3(1.,.968,.904);
   rgb*=.955+.075*smoothstep(.03,.72,rgb);
  }
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
 }`;
