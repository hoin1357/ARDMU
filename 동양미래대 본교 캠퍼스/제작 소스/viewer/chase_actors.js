// Both actor roots use campus metres, feet at y=0, looking along +Z.
function makeRunner(T, own) {
  function fabric(color, roughness = .85) {
    return own(new T.MeshStandardMaterial({color, roughness}));
  }
  const jacket = fabric(0xc79358), rib = fabric(0xa57747), shirt = fabric(0xe5decd);
  const trouser = fabric(0x394b5b), dark = fabric(0x202b34), sole = fabric(0xd2cbbb);
  const sneaker = fabric(0xf4ecdd), skin = fabric(0xc99376, .73);
  const hair = fabric(0x332a29, .84), iris = fabric(0x302522), mouth = fabric(0xa56955);
  const sphere = own(new T.SphereGeometry(1, 16, 12));
  function joint(parent, name, x, y, z) {
    const group = new T.Group();
    group.name = name;
    group.position.set(x,y,z);
    parent.add(group);
    return group;
  }
  function mesh(parent, geometry, material) {
    const obj = new T.Mesh(geometry, material);
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function oval(parent, material, x,y,z, rx,ry,rz) {
    const obj = mesh(parent, sphere, material);
    obj.position.set(x,y,z);
    obj.scale.set(rx,ry,rz);
    return obj;
  }
  // Elliptical sections give the clothes their own silhouette around the joints.
  function garment(parent, material, rings) {
    const count = 20, points = [], indices = [];
    for (const [y, width, depth, offset = 0] of rings) {
      for (let j=0; j<count; j++) {
        const a = 2*Math.PI*j/count;
        points.push(width*Math.cos(a), y, offset+depth*Math.sin(a));
      }
    }
    for (let k=1; k<rings.length; k++) {
      const base = (k-1)*count;
      for (let j=0; j<count; j++) {
        const a=base+j, b=base+(j+1)%count;
        indices.push(a,a+count,b, b,a+count,b+count);
      }
    }
    const top = (rings.length-1)*count;
    for (let j=1; j<count-1; j++) indices.push(0,j,j+1,top,top+j+1,top+j);
    const geo = own(new T.BufferGeometry());
    geo.setAttribute('position', new T.Float32BufferAttribute(points,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(parent,geo,material);
  }
  const root = new T.Group();
  root.name = '사람 · 달리는 학생';
  const visual = joint(root,'학생 촬영 구도',0,0,0);
  const figure = joint(visual,'학생 체형',0,0,0);
  figure.scale.setScalar(1.06);
  const hips = joint(figure,'골반',0,.9,0);
  const upper = joint(hips,'상체',0,0,0);
  oval(hips,trouser,0,.005,0,.145,.105,.10);
  garment(upper,jacket,[[.015,.146,.101],[.038,.158,.108],[.13,.154,.111],
    [.29,.174,.123],[.395,.193,.121],[.431,.183,.112],[.46,.112,.081]]);
  garment(upper,rib,[[.013,.147,.101],[.038,.157,.109],[.053,.156,.109]]);
  oval(upper,skin,0,.49,0,.067,.083,.065);
  garment(upper,shirt,[[.433,.091,.084],[.451,.090,.086],[.463,.081,.075]]);
  // A folded collar, jacket placket and small breast pocket read in a chase photo.
  for (const s of [-1,1]) {
    const collar = oval(upper,jacket,s*.073,.426,.094,.061,.027,.020);
    collar.rotation.z = s*.37;
  }
  oval(upper,rib,0,.224,.116,.004,.166,.006);
  oval(upper,rib,-.097,.31,.101,.040,.008,.008);
  const head = joint(upper,'머리',0,.50,.004);
  oval(head,skin,0,.091,0,.107,.122,.097);
  oval(head,skin,0,.039,.014,.085,.068,.078);
  for (const s of [-1,1]) {
    oval(head,skin,s*.102,.084,0,.022,.032,.021);
    oval(head,iris,s*.039,.099,.089,.010,.008,.008);
    const brow = oval(head,hair,s*.040,.119,.086,.018,.004,.007);
    brow.rotation.z = s*.11;
  }
  oval(head,skin,0,.081,.096,.016,.022,.019);
  oval(head,mouth,0,.044,.088,.019,.003,.004);
  oval(head,hair,0,.145,-.009,.111,.078,.099);
  oval(head,hair,0,.094,-.068,.099,.088,.043);
  for (const s of [-1,1]) oval(head,hair,s*.090,.112,-.007,.017,.050,.055);
  const fringe = oval(head,hair,-.024,.143,.065,.077,.027,.041);
  fringe.rotation.z = -.21;
  const legs = [], arms = [];
  for (const side of [-1,1]) {
    const thigh = joint(hips,'허벅지',side*.082,0,0);
    garment(thigh,trouser,[[-.425,.063,.066,.011],[-.33,.066,.070],
      [-.17,.078,.085],[-.045,.083,.096],[.025,.076,.088]]);
    const shin = joint(thigh,'무릎',0,-.422,.008);
    oval(shin,trouser,0,.0,0,.062,.056,.062);
    garment(shin,trouser,[[-.378,.048,.049],[-.255,.056,.060,-.008],
      [-.11,.069,.074,-.011],[-.012,.064,.063]]);
    const foot = joint(shin,'발목',0,-.391,0);
    oval(foot,sole,0,-.058,.039,.061,.029,.124);
    oval(foot,sneaker,0,-.039,.043,.060,.036,.119);
    oval(foot,sneaker,0,-.015,-.017,.057,.052,.064);
    oval(foot,rib,0,-.011,.071,.039,.005,.008);
    legs.push({thigh,shin,foot,side});
    const shoulder = joint(upper,'어깨',side*.177,.384,0);
    shoulder.rotation.z = side*.09;
    oval(shoulder,jacket,0,-.018,0,.074,.079,.078);
    garment(shoulder,jacket,[[-.266,.051,.051],[-.19,.057,.063],
      [-.075,.069,.075],[.004,.070,.073]]);
    const elbow = joint(shoulder,'팔꿈치',0,-.246,0);
    oval(elbow,jacket,0,0,0,.054,.057,.055);
    garment(elbow,jacket,[[-.216,.042,.044],[-.18,.048,.050],
      [-.084,.054,.059],[-.010,.052,.054]]);
    garment(elbow,rib,[[-.23,.039,.040],[-.204,.045,.047]]);
    oval(elbow,skin,0,-.265,.006,.038,.057,.037);
    oval(elbow,skin,-side*.023,-.254,.031,.017,.029,.018);
    arms.push({shoulder,elbow,side});
  }
  let clock=0, blend=0;
  function pose(dt, speed, flying) {
    const intensity = Math.min(1,Math.max(0,speed)/3.8);
    blend += (intensity-blend)*(1-Math.exp(-14*dt));
    clock += dt*(5.5+Math.min(7.5,Math.max(0,speed))*1.24);
    const beat = Math.sin(clock), bounce = Math.sin(2*clock);
    upper.rotation.set(.038+blend*.12, -.11*beat*blend, -.04*beat*blend);
    head.rotation.set(-upper.rotation.x*.70,.04*beat*blend, -upper.rotation.z*.55);
    let reach=0;
    for (const {thigh,shin,foot,side} of legs) {
      const step = side*beat;
      const hipAngle = flying ? -.31+side*.19 : -.03-.85*blend*step;
      const kneeAngle = flying ? .77-side*.20 : .06+blend*(.22+.96*Math.max(-step,0));
      thigh.rotation.x = hipAngle;
      shin.rotation.x = kneeAngle;
      foot.rotation.x = -(hipAngle+kneeAngle)*.72-.12*blend*Math.max(-step,0);
      reach=Math.max(reach,.422*Math.cos(hipAngle)+.391*Math.cos(hipAngle+kneeAngle));
    }
    hips.position.y = flying ? .9 : .087+reach+.032*blend*Math.max(0,bounce);
    for (const {shoulder,elbow,side} of arms) {
      shoulder.rotation.x = .10 + blend*(.15+.79*side*beat);
      shoulder.rotation.z = side*(.105+blend*.075+(flying?.29:0));
      elbow.rotation.x = -.19-blend*(.87+.20*side*beat)-(flying?.28:0);
    }
  }
  return {root,visual,head,pose,reset(){clock=0;blend=0;pose(0,0,false);}};
}

// Frame the real, animated student over the shoulder for a photo. Only this
// child pivot moves; the walking root and all gameplay coordinates stay live.
function makePhotoView(T, runner) {
  const {root,visual,head}=runner;
  const restPosition=new T.Vector3(), restRotation=new T.Quaternion(), restScale=new T.Vector3();
  const entryAnchor=new T.Vector3(), entryRotation=new T.Quaternion();
  const headOffset=new T.Vector3(), framedHead=new T.Vector3(), toward=new T.Vector3();
  const cameraRotation=new T.Quaternion(), rootRotation=new T.Quaternion(), facing=new T.Quaternion();
  const inverse=new T.Matrix4(), up=new T.Vector3(0,1,0);
  let active=false;
  function readHead(out){
    // Point inside the skull, just below the eyes. It moves with the running rig.
    head.updateWorldMatrix(true,false);
    return out.set(0,.07,0).applyMatrix4(head.matrixWorld);
  }
  function beginPhotoView(camera) {
    if(active)return;
    restPosition.copy(visual.position);restRotation.copy(visual.quaternion);restScale.copy(visual.scale);
    camera.updateWorldMatrix(true,false);
    readHead(entryAnchor).applyMatrix4(camera.matrixWorldInverse);
    camera.getWorldQuaternion(cameraRotation);
    visual.getWorldQuaternion(entryRotation);
    entryRotation.premultiply(cameraRotation.invert());
    active=true;
  }
  function framePhotoView(camera, blend) {
    if(!active)beginPhotoView(camera);
    const t=T.MathUtils.clamp(blend,0,1);
    camera.updateWorldMatrix(true,false);
    readHead(headOffset).applyMatrix4(inverse.copy(visual.matrixWorld).invert());
    const projection=camera.projectionMatrix.elements;
    const depth=Math.max(1.8,1.65/camera.aspect);
    // Project from lower-right screen coordinates instead of a fixed world
    // offset so a narrow phone view still includes a head and a shoulder.
    framedHead.set((.64+projection[8])*depth/projection[0],
      (-.65+projection[9])*depth/projection[5],-depth);
    framedHead.lerp(entryAnchor,1-t).applyMatrix4(camera.matrixWorld);
    framedHead.applyMatrix4(inverse.copy(root.matrixWorld).invert());

    camera.getWorldQuaternion(cameraRotation);
    // Present the back and near shoulder toward frame centre, upright in
    // campus space even when the person taking the photo tilts the lens.
    toward.set(-.28,0,-1).applyQuaternion(cameraRotation);
    facing.setFromAxisAngle(up,Math.atan2(toward.x,toward.z));
    root.getWorldQuaternion(rootRotation);
    visual.quaternion.copy(cameraRotation).multiply(entryRotation).slerp(facing,t)
      .premultiply(rootRotation.invert());
    visual.position.copy(framedHead).sub(headOffset.multiply(visual.scale).applyQuaternion(visual.quaternion));
    visual.updateMatrixWorld(true);
  }
  function endPhotoView() {
    if(!active)return;
    visual.position.copy(restPosition);visual.quaternion.copy(restRotation);visual.scale.copy(restScale);
    visual.updateWorldMatrix(true,true);
    active=false;
  }
  return {beginPhotoView,framePhotoView,endPhotoView};
}

function nodeByName(root, label) {
  // GLTFLoader sanitizes the Object3D name for animations. It also retains
  // the unmodified Korean mesh/pivot name in userData.
  let found;
  root.traverse(obj=>{if (obj.userData.name===label || obj.name===label) found=obj;});
  if (!found) throw new Error('동그래 모형에서 찾을 수 없는 부위: '+label);
  return found;
}

function headFront(x,y) {
  const cross = Math.pow(Math.max(1e-6,1-Math.pow(Math.abs((y-1.105)/.394),2.6)),1/2.6);
  return .429*cross*Math.pow(Math.max(0,1-Math.pow(Math.abs(x/(.618*cross)),2.35)),1/2.35);
}

function eyeAxes(T, side) {
  const normal = new T.Vector3(side*.36,.10,.925).normalize();
  const horizontal = new T.Vector3(0,1,0).cross(normal).normalize();
  const up = new T.Vector3().crossVectors(normal,horizontal).normalize();
  return {normal,horizontal,up};
}

function smileTarget(T, lips, head, own) {
  head.updateWorldMatrix(true,true);
  const inverse = head.matrixWorld.clone().invert(), toHead = new T.Matrix4();
  const vertex = new T.Vector3(), targets = [];
  lips.traverse(obj=>{
    if (!obj.isMesh) return;
    const geometry = own(obj.geometry.clone());
    obj.geometry=geometry;
    toHead.multiplyMatrices(inverse,obj.matrixWorld);
    const fromHead = toHead.clone().invert();
    const source = geometry.attributes.position;
    const target = source.clone();
    for (let i=0;i<source.count;i++) {
      vertex.fromBufferAttribute(source,i).applyMatrix4(toHead);
      const x = vertex.x, y = vertex.y+.709;
      // Find the cross section of the original sculpted lip. Carrying the
      // normal and end cap separately prevents pinches at the corners.
      let u=T.MathUtils.clamp((x+.166)/.281,0,1);
      for(let n=0;n<4;n++) {
        const dy=.958+.079*u-.078*Math.sin(Math.PI*u)-y;
        const tangent=.079-.078*Math.PI*Math.cos(Math.PI*u);
        const ds=(x+.166-.281*u)*.281-dy*tangent;
        const dd=.281**2+tangent**2+dy*.078*Math.PI**2*Math.sin(Math.PI*u);
        u=T.MathUtils.clamp(u+ds/dd,0,1);
      }
      const center = .958+.079*u-.078*Math.sin(Math.PI*u);
      const cx=-.166+.281*u, slope=(.079-.078*Math.PI*Math.cos(Math.PI*u))/.281;
      const length=Math.hypot(1,slope);
      const along=((x-cx)+(y-center)*slope)/length;
      const across=(-(x-cx)*slope+y-center)/length;
      const centerZ=headFront(cx+along/length,center+along*slope/length)+.016;
      const t=2*u-1, wideX=.426*t, wideY=.90+.182*t*t;
      const wideSlope=.364*t/.426, wideLength=Math.hypot(1,wideSlope);
      const smileX=wideX+(1.25*along-1.30*across*wideSlope)/wideLength;
      const smileY=wideY+(1.25*along*wideSlope+1.30*across)/wideLength;
      const capX=wideX+1.25*along/wideLength, capY=wideY+1.25*along*wideSlope/wideLength;
      // Follow the cheek and roll smoothly over each raised lower eyelid.
      const cheek=.119*T.MathUtils.smoothstep(Math.abs(capX),.12,.29);
      const skinZ=headFront(capX,capY)+cheek+.021;
      vertex.set(smileX,smileY-.709,skinZ+(vertex.z-centerZ)*1.24);
      vertex.applyMatrix4(fromHead);
      target.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    // Bake target normals once. The shader smoothly interpolates the rounded
    // sculpted lips and the original coral groove during the transformation.
    const targetMesh = geometry.clone();
    targetMesh.setAttribute('position',target);
    targetMesh.computeVertexNormals();
    geometry.morphAttributes.position=[target];
    geometry.morphAttributes.normal=[targetMesh.attributes.normal.clone()];
    targetMesh.dispose();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    obj.updateMorphTargets();
    targets.push(obj);
  });
  return targets;
}

function legContactPoints(T, leg) {
  // The mascot's trouser cuffs are its feet. Keep their exported contour
  // in the hip pivot's space so very wide kicks can still land precisely.
  leg.updateWorldMatrix(true,true);
  const inverse=leg.matrixWorld.clone().invert(), matrix=new T.Matrix4();
  const vertex=new T.Vector3(), points=[];
  leg.traverse(obj=>{
    if(!obj.isMesh) return;
    matrix.multiplyMatrices(inverse,obj.matrixWorld);
    const vertices=obj.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      vertex.fromBufferAttribute(vertices,i).applyMatrix4(matrix);
      points.push(vertex.x,vertex.y,vertex.z);
    }
  });
  return new Float32Array(points);
}

function makeMascot(T, avatarScene, own) {
  const root = new T.Group();
  root.name='추격하는 동그래';
  // This GLB has jointed object groups and no skinned mesh. Original materials
  // and immutable geometries can be shared with the campus visitor.
  const model=avatarScene.clone(true);
  root.add(model);
  const body=nodeByName(model,'Body'), head=nodeByName(model,'Head');
  body.position.set(0,0,0); body.rotation.set(0,0,0);
  head.position.set(0,.709,0); head.rotation.set(0,0,0);
  const limbs=['L','R'].map((suffix,i)=>{
    const arm=nodeByName(model,'Arm.'+suffix), leg=nodeByName(model,'Leg.'+suffix);
    return {arm,leg,side:i?1:-1,shoulderY:arm.position.y,
      hipY:leg.position.y,contact:legContactPoints(T,leg)};
  });
  const eyes = [-1,1].map(side=>{
    const prefix=side<0?'왼눈':'오른눈';
    const pupil=nodeByName(model,prefix+' · 눈동자');
    const axes=eyeAxes(T,side);
    const restNormal=axes.normal.clone().addScaledVector(axes.up,.21)
      .addScaledVector(axes.horizontal,-.009/.202*.33).normalize();
    return {...axes,side,pupil,origin:pupil.position.clone(),restNormal};
  });
  const smiles=smileTarget(T,nodeByName(model,'미소 · 산호빛 입술'),head,own);
  const normal=new T.Vector3(), rotation=new T.Quaternion(), identity=new T.Quaternion();
  const footMatrix=new T.Matrix4();
  let clock=0, spin=0, stride=0;
  function pose(dt, phase, speed, grinProgress=0) {
    const chasing = phase==='chase'||phase==='caught'||phase==='won';
    const grin=phase==='countdown'?Math.min(1,Math.max(0,grinProgress)):Number(chasing);
    const smile = grin*grin*(3-2*grin);
    // All facial meshes are children of the original neck pivot. Use that
    // pivot so the eyes and smile grow with the head and the feet stay put.
    head.scale.setScalar(1+.55*smile);
    for (const lip of smiles) lip.morphTargetInfluences[0]=smile;
    const targetStride=phase==='chase'? Math.min(1,Math.max(0,speed)/2.8):0;
    stride=phase==='chase'?stride+(targetStride-stride)*(1-Math.exp(-13*dt)):0;
    clock+=dt*(4.25+(2*Math.PI*3.1-4.25)*stride);
    // Match the eye acceleration to the transformation, then keep spinning
    // at full speed while Donggrae waits or pursues the player.
    if(phase==='countdown'||chasing)spin+=dt*smile;
    else spin=0;
    const step=Math.sin(clock), timing=Math.cos(clock);
    body.position.set(.028*step*stride,.004*(1-timing),.012*stride);
    body.rotation.set(.095*stride,.12*step*stride,.069*step*stride);
    head.rotation.set(-.075*stride+.012*Math.sin(clock*.57)*smile,
      -.083*step*stride,.045*Math.sin(spin*1.7)*smile-.035*step*stride);
    body.updateMatrix();
    let lowest=Infinity;
    for (const {arm,leg,side,hipY,shoulderY,contact} of limbs) {
      const recovery=.5+.5*side*timing;
      arm.position.y=shoulderY-.020*stride;
      arm.rotation.set(side*step*1.45*stride-.17*smile+.08*stride,
        -side*.13*stride,side*(.04+(.29+.09*recovery)*stride));
      leg.rotation.set(-side*step*1.32*stride,0,side*(.08+.10*recovery)*stride);
      leg.position.y=hipY+.073*recovery*recovery*stride;
      if(stride<=.001) continue;
      leg.updateMatrix();
      const m=footMatrix.multiplyMatrices(body.matrix,leg.matrix).elements;
      for(let i=0;i<contact.length;i+=3){
        const y=m[1]*contact[i]+m[5]*contact[i+1]+m[9]*contact[i+2]+m[13];
        if(y<lowest) lowest=y;
      }
    }
    if(Number.isFinite(lowest)){
      // Two short airborne beats per cycle between alternate ground contacts.
      const airborne=.084*T.MathUtils.smoothstep(Math.abs(step),.45,1)*stride;
      body.position.y+=Math.max(-lowest,(airborne-lowest)*stride);
    }
    for (const eye of eyes) {
      const angle=spin*(eye.side<0?3.15:-3.6)+(eye.side<0?2.25:-.7);
      const px=.104*Math.cos(angle), py=.108*Math.sin(angle);
      const depth=.094*Math.sqrt(1-(px/.202)**2-(py/.201)**2);
      const restDepth=.094*Math.sqrt(1-(-.009/.202)**2-(.078/.201)**2);
      eye.pupil.position.copy(eye.origin)
        .addScaledVector(eye.horizontal,(px+.009)*smile)
        .addScaledVector(eye.up,(py-.078)*smile)
        .addScaledVector(eye.normal,(depth-restDepth)*smile);
      normal.copy(eye.normal).addScaledVector(eye.horizontal,px/.202*.51)
        .addScaledVector(eye.up,py/.201*.51).normalize();
      rotation.setFromUnitVectors(eye.restNormal,normal);
      eye.pupil.quaternion.copy(identity).slerp(rotation,smile);
    }
  }
  return {root,pose,reset(){clock=0;spin=0;stride=0;pose(0,'idle',0);}};
}

export function createChaseActors(THREE, avatarScene) {
  const resources = new Set();
  const own = value=>{resources.add(value);return value;};
  const runner=makeRunner(THREE,own), pursuer=makeMascot(THREE,avatarScene,own);
  const photo=makePhotoView(THREE,runner);
  function reset() {photo.endPhotoView();runner.reset();pursuer.reset();}
  reset();
  return {
    human:runner.root, mascot:pursuer.root, reset,...photo,
    update(dt,{phase,grinProgress=0,humanSpeed=0,mascotSpeed=0,flying=false}) {
      runner.pose(dt,humanSpeed,flying);
      pursuer.pose(dt,phase,mascotSpeed,grinProgress);
    },
    dispose() {
      photo.endPhotoView();
      runner.root.removeFromParent();pursuer.root.removeFromParent();
      for (const resource of resources) resource.dispose();
      resources.clear();
    }
  };
}
