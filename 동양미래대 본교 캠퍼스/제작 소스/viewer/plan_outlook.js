// Outside the photographed glazing, use the same campus vertices as the map.
// Keep only features that read across a court or plaza. Small exterior trim,
// door leaves and the host building must not appear inside a plan floor.
// The two headquarters floors span the adjoining glazed connector as well.
const hostsByBuilding={'1h':['hq','link'],lib:['lib','link'],'3h':['h3'],'4h':['h4'],'6h':['h6']};
const streetAndField=/인조잔디|축구장|농구장|운동장|도로|경인로|보도|가로수|식재 띠|수관|외부 포장|포장 보행로/;
const plazaFeatures=/잔디|광장|식재|수목함|조홍제|시계탑|경계석/;
const facadeFeatures=/창|창띠|창틀|석재|전면|띠장|루버|차양|벽돌|콘크리트/;
const frontBuildings=/외피|외곽|본체|지붕|옥상|유리|스팬드럴|석재|벽돌|저층부|고층동/;

function sectorFor(mesh) {
  const u=mesh.userData,role=u.component_role,id=u.groupKey;
  const name=(u['부위']||'')+' '+mesh.name;
  if(u.movingGatePart||u.survey_level||u.campus_plan_floor||u.campus_plan_photo)return null;
  if(role==='distant_scenery')return 'horizon';
  if(id==='land' && (u.field || role==='walk_surface' || role==='walk_planting' ||
    role==='grounds'&&streetAndField.test(name)))return 'land';
  if(id==='site' && (plazaFeatures.test(name)||role==='walk_surface') && role!=='vegetation_detail')return 'site';
  if(['hq','lib','link'].includes(id) && (role==='shell_proxy'||frontBuildings.test(name)))return id;
  if(/^h[2-8]$/.test(id)){
    if(role==='footprint_shell'||role==='roof_outline'||role==='roof_section')return id;
    if(role==='facade_detail'&&facadeFeatures.test(name))return id;
  }
  return null;
}

function textureAverages(T) {
  const cache=new WeakMap(),canvas=document.createElement('canvas');
  canvas.width=canvas.height=2;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  return texture=>{
    if(cache.has(texture))return cache.get(texture);
    const tint=new T.Color(1,1,1),image=texture.image;
    if(ctx&&image?.width&&!image.data){
      ctx.clearRect(0,0,2,2);
      ctx.drawImage(image,0,0,2,2);
      const rgba=ctx.getImageData(0,0,2,2).data,channels=[0,0,0];
      let weight=0;
      for(let i=0;i<rgba.length;i+=4){
        const a=rgba[i+3];weight+=a;
        for(let k=0;k<3;k++)channels[k]+=a*rgba[i+k];
      }
      if(weight)tint.setRGB(...channels.map(c=>c/(255*weight)),T.SRGBColorSpace);
    }
    cache.set(texture,tint);return tint;
  };
}

function skyDome(T,sky) {
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:sky}},
    vertexShader:`
      varying vec3 worldPoint;
      void main(){
        worldPoint=(modelMatrix*vec4(position,1.)).xyz;
        vec4 clip=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      uniform sampler2D sky;
      varying vec3 worldPoint;
      void main(){
        vec3 d=normalize(worldPoint-cameraPosition);
        vec2 uv=vec2(atan(d.z,d.x)*0.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
        gl_FragColor=texture2D(sky,uv);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(new T.BoxGeometry(600,600,600),mat);
  mesh.position.set(-36,12,-64);mesh.renderOrder=-2000;mesh.frustumCulled=false;
  return mesh;
}

export function addPlanOutlooks(T,levels,meshes,sky,courtApartments=new Set()) {
  const floors=[...levels.values()].filter(l=>l.drawing&&hostsByBuilding[l.plan.id.split('-')[0]]);
  if(!sky||!floors.length)return;
  const tiles=new Map(),color=new T.Color(),vertexColor=new T.Color(),point=new T.Vector3(),
    norm=new T.Vector3(),normalMatrix=new T.Matrix3(),light=new T.Vector3(-.58,1,.57).normalize();
  const average=textureAverages(T);
  for(const mesh of meshes){
    const sector=courtApartments.has(mesh)?'courtApartments':sectorFor(mesh);
    if(!sector||Array.isArray(mesh.material)||mesh.isInstancedMesh)continue;
    const g=mesh.geometry,pos=g.attributes.position,normal=g.attributes.normal,mat=mesh.material;
    if(!pos||!mat.color||pos.count>42000)continue;
    if(!g.boundingBox)g.computeBoundingBox();
    g.boundingBox.getCenter(point).applyMatrix4(mesh.matrixWorld);
    const key=sector+','+Math.floor(point.x/48)+','+Math.floor(point.z/48);
    let tile=tiles.get(key);
    if(!tile){tile={sector,positions:[],colors:[],indices:[]};tiles.set(key,tile);}
    const start=tile.positions.length/3;
    normalMatrix.getNormalMatrix(mesh.matrixWorld);
    color.copy(mat.color);
    if(mat.map)color.multiply(average(mat.map));
    const vc=mat.vertexColors&&g.attributes.color;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      tile.positions.push(point.x,point.y,point.z);
      if(normal)norm.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);else norm.set(0,1,0);
      const gain=.77+.48*Math.max(0,norm.dot(light));
      vertexColor.copy(color);
      if(vc){vertexColor.r*=vc.getX(i);vertexColor.g*=vc.getY(i);vertexColor.b*=vc.getZ(i);}
      tile.colors.push(vertexColor.r*gain,vertexColor.g*gain,vertexColor.b*gain);
    }
    const idx=g.index;
    for(let i=0,n=idx?.count??pos.count;i<n;i++)tile.indices.push(start+(idx?idx.getX(i):i));
  }
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const outside=[];
  for(const {sector,positions,colors,indices} of tiles.values()){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geom.setIndex(indices);geom.computeBoundingSphere();
    const mesh=new T.Mesh(geom,material);mesh.name='창밖 · '+sector;
    outside.push({mesh,sector});
  }
  const dome=skyDome(T,sky);
  for(const level of floors){
    const hosts=hostsByBuilding[level.plan.id.split('-')[0]];
    const context=new T.Group();
    context.name=level.plan.label+' · 창밖';context.matrixAutoUpdate=false;
    level.group.updateWorldMatrix(true,false);
    context.matrix.copy(level.group.matrixWorld).invert();
    level.group.add(context);context.add(dome.clone());
    for(const {sector,mesh} of outside){
      // The field-specific apartment backdrop has no foreground from the
      // street-side library terrace. Its filmed west view ends in the garden.
      if(hosts.includes(sector)||(sector==='courtApartments'&&level.plan.id==='lib-1f'))continue;
      context.add(mesh.clone());
    }
  }
}
