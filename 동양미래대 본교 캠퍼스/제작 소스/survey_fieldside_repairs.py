"""Field-side finishes and visible external frontage from survey frames 55–64."""
from math import atan2, ceil, cos, degrees, pi, sin
from pathlib import Path

import bpy

from survey_geometry import Space, image_node, material


ASSETS = Path(__file__).with_name("survey_fieldside_assets")


def finishes():
    for key, rough in (("field_pavers", .87), ("field_grass", .92), ("alley_brick", .83),
                       ("alley_wall", .94), ("field_louvers", .71)):
        mat = material(key)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = rough
        if not shader.inputs["Base Color"].is_linked:
            tex = image_node(mat, ASSETS/(key+".jpg"))
            mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])


def walkway(roots):
    # Preserve the actual upper deck: only change the material/UVs on the top.
    deck = next((ob for ob in roots["H8"].children_recursive
                 if ob.get("부위") == "8호관 엘리베이터와 운동장 사이 · 평평한 보도블록길"), None)
    if deck:
        deck.data.materials[0] = material("field_pavers")
        layer = deck.data.uv_layers[0]
        for face in deck.data.polygons:
            if face.material_index != 0:
                continue
            for i in face.loop_indices:
                vertex = deck.data.vertices[deck.data.loops[i].vertex_index]
                p = deck.matrix_world @ vertex.co
                layer.data[i].uv = (p.x/1.6, p.y/.8)

    s = Space(roots, "H8", "운동장 옆 보행로의 밝은 포장 띠", (0, 0, 12.37))
    for dx in (0, .72):
        # Paired lengthwise bands in #55 run between the benches and Hall 4.
        for i in range(118):
            y = 40.2 + i*.36
            x = -76.5 + .12*(y-40.2) + dx
            s.face("밝은 보도블록", [(x,y,.012),(x+.135,y,.012),
                   (x+.175,y+.35,.012),(x+.04,y+.35,.012)], "chalk")
    s.finish()


SOUTH_WALK = "4호관 남측 운동장층 외곽 보도"


def apply_south_walk(roots, landing_only=False):
    """Replace the misplaced fence and bridge the surveyed path to the east plaza."""
    from mathutils import Vector
    from site_frame import xy

    # Older registered masters also contain a second DEM skin here. Its fifty
    # triangles cut across the plaza blocks and the existing slope beneath them.
    for ob in tuple(roots["LAND"].children_recursive):
        if ob.get("부위") == "4호관 옆 광장 끝 비탈 · 정사영상 지면":
            mesh = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)

    landing_parts = {"광장에 닿는 경사로 바닥", "슬래브 밑면", "슬래브 가장자리"}
    for side in ("남측", "북측"):
        landing_parts.update((f"경사로 {side} 옆벽 2", f"경사로 {side} 옆벽 2 두겁"))
    old_title = "서문 위 운동장 보도 바깥 가로 판장"
    for ob in tuple(roots["H8"].children_recursive):
        title, _, part = ob.get("부위", "").partition(" · ")
        if (ob.type == "MESH" and ob.get("photo_survey") and title in (old_title, SOUTH_WALK)
                and (not landing_only or (title == SOUTH_WALK and part in landing_parts))):
            mesh = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)

    s = Space(roots, "H8", SOUTH_WALK, (0, 0, 0))
    # Orthophoto cross sections: east coordinate, south edge, north edge, elevation.
    # The west end joins the existing rooftop walk from its north side.
    apron = [(-79.25, 23.00, 25.76, 12.37), (-75.15, 22.64, 25.76, 12.37),
             (-70.99, 21.98, 25.76, 12.37), (-66.24, 21.48, 25.76, 12.37),
             (-62.50, 21.20, 25.69, 12.37), (-58.10, 21.40, 25.69, 12.37)]
    # lawn.outside() traces this west boundary in the same registered pixel grid.
    # Share its actual corner and following vertex to avoid a coplanar landing.
    end_x, south_edge = xy(170, 287.9)
    _, north_edge = xy(170, 278)
    ramp = [(-58.10, 22.35, 25.09, 12.37), (-47.00, 22.62, 25.13, 12.88),
            (-46.25, 22.94, 25.35, 12.91), (end_x, south_edge, north_edge, 12.92)]
    terrain = [(ob, ob.matrix_world.inverted_safe()) for ob in roots["LAND"].children_recursive
               if ob.type == "MESH" and ob.get("부위") in (
                   "지면 · 건물 사이 외부 마당과 보행 공간", "지면 · 광장 남서측 · 수림이 보이는 경사")]

    def underside(x, y, z):
        bottom = z - .24
        if x >= -47:
            # Sample the registered terrain immediately west of the plaza cut.
            # This return is geometry-only. The underside has no field image.
            levels = []
            for ob, inv in terrain:
                ok, hit, _, _ = ob.ray_cast(inv @ Vector((x - .005, y, z + .5)),
                                            inv.to_3x3() @ Vector((0, 0, -1)))
                if ok:
                    levels.append((ob.matrix_world @ hit).z)
            if levels:
                bottom = min(bottom, max(levels) - .03)
        return x, y, bottom

    def add_deck(rows, key, finish, scale):
        for (x, lo, hi, z), (xx, low, high, zz) in zip(rows, rows[1:]):
            top = [(x,lo,z), (xx,low,zz), (xx,high,zz), (x,hi,z)]
            s.face(key, top, finish, "walk_surface",
                   uv=[(u/scale[0],v/scale[1]) for u,v,_ in top])
            bottom = [underside(*point) for point in top]
            s.face("슬래브 밑면", bottom[::-1], "concrete")
            for a,b in ((0,1), (2,3)):
                s.face("슬래브 가장자리", [bottom[a], bottom[b], top[b], top[a]], "concrete")

    add_deck(apron, "회색 보도블록 바닥", "field_pavers", (1.6,.8))
    add_deck(ramp, "광장에 닿는 경사로 바닥", "outdoor_stripstone", (1.8,1.2))

    def barrier_segment(key, p, q, half, height, finish, role=None):
        x,y,z=p
        a,b,h=q
        low=[(x,y-half,z), (a,b-half,h), (a,b+half,h), (x,y+half,z)]
        high=[(u,v,w+height) for u,v,w in low]
        for i in range(4):
            j=(i+1)%4
            s.face(key, [low[i],low[j],high[j],high[i]], finish, role)
        s.face(key, high, finish, role)

    # Each straight edge has its own solid. A hull enclosing a bend or both
    # parapets would cut across the actual walking line.
    for k,(a,b) in enumerate(zip(apron, apron[1:])):
        x,y,_,z=a
        xx,yy,_,zz=b
        key=f"운동장 바깥 판장 {k+1}"
        count=ceil((xx-x)/1.65)
        for i in range(count+1):
            if i==count and k<len(apron)-2:
                break
            t=i/count
            s.box(key, x+(xx-x)*t,y+(yy-y)*t+.045,z-.015,.075,.085,1.48,
                  "black","walk_fence_line")
        for j in range(11):
            h=.055+j*.127
            barrier_segment(key+" 갈색 가로살",(x,y+.045,z+h),(xx,yy+.045,zz+h),
                            .022,.096,"field_louvers")
        barrier_segment(key+" 윗손스침",(x,y+.045,z+1.47),(xx,yy+.045,zz+1.47),
                        .042,.038,"black","walk_fence_line")

    for side,label in ((1,"남측"),(2,"북측")):
        for i,(a,b) in enumerate(zip(ramp, ramp[1:])):
            # End the parapets at the plaza opening, leaving the landing clear.
            if i==len(ramp)-2:
                break
            x,y,z=a[0],a[side],a[3]
            xx,yy,zz=b[0],b[side],b[3]
            key=f"경사로 {label} 옆벽 {i+1}"
            barrier_segment(key,(x,y,z-.17),(xx,yy,zz-.17),.095,.99,
                            "outdoor_stripstone","walk_fence_line")
            barrier_segment(key+" 두겁",(x,y,z+.82),(xx,yy,zz+.82),.12,.07,"outdoor_stripstone")

    # Where the narrower ramp starts, close the two short returns beside it.
    for low,high in ((apron[-1][1],ramp[0][1]), (ramp[0][2],apron[-1][2])):
        x,z=ramp[0][0],ramp[0][3]
        s.box(f"경사로 입구 측단 {low:.2f}",x,(low+high)/2,z-.16,.18,high-low,1.01,
              "outdoor_stripstone","walk_fence_line")

    # The paired bands and occasional pale blocks are flush with the apron.
    for x in (-78.1,-74.7,-71.2,-67.7,-64.2,-60.7):
        for left,right in zip(apron,apron[1:]):
            if left[0]<=x<right[0]:
                t=(x-left[0])/(right[0]-left[0])
                lo=left[1]+t*(right[1]-left[1])+.10
                hi=left[2]+t*(right[2]-left[2])-.05
                break
        for offset in (0,.40):
            s.box("밝은 포장 횡단띠",x+offset,(hi+lo)/2,12.375,.135,hi-lo,.003,"chalk")
        for j in range(int((hi-lo)/.76)):
            s.box("회색 포장 사이 낱장",x+1.18,lo+.41+j*.76,12.375,.19,.17,.003,"chalk")
    if landing_only:
        for part in tuple(s.parts):
            if part[0] not in landing_parts:
                del s.parts[part]
    s.finish()


def brick_facade(s,a,b,bays,pipes):
    v=-7.25
    s.box("이웃 외벽 바탕", (a+b)/2,v-.09,0,b-a,.14,13.5,"alley_brick")
    for floor in range(4):
        z=.50+floor*3.18
        s.box("돌출된 흰 슬래브 띠", (a+b)/2,v+.012,z-.12,b-a+.10,.21,.19,"chalk")
        for slot in range(bays):
            x=a+.685+slot*1.34
            finish="tint" if (slot+floor)%4 else "pane"
            s.box("연속 창 유리",x,v+.012,z+.16,1.29,.043,1.48,finish)
            s.box("낡은 창틀",x-.657,v+.038,z+.145,.036,.042,1.56,"outdoor_bridgeframe")
            s.box("창 중간 가로틀",x,v+.038,z+.82,1.30,.043,.029,"outdoor_bridgeframe")
        # Use a wall-aligned real brick sample and constant texel density.
        z0=z+1.70
        s.face("적갈색 벽돌 띠",[(a,v+.021,z0),(b,v+.021,z0),(b,v+.021,z+2.95),(a,v+.021,z+2.95)],
               "alley_brick",uv=[(0,0),((b-a)/1.5,0),((b-a)/1.5,2.5),(0,2.5)])
    for x in pipes:
        s.rod("외벽에 고정한 빗물관",(x,v+.13,.34),(x,v+.13,13.35),.062,"metal")
        for z in (1.1,4.22,7.42,10.66):
            s.box("배관 새들",x,v+.13,z,.16,.155,.055,"steel")
    s.box("벽돌 건물 옥상 두겁",(a+b)/2,v-.17,13.48,b-a+.13,.50,.16,"chalk")


def exterior_fronts(roots):
    # The rear wall at the LEFT of the descending stair in #61 is a separate
    # brick elevation. Register its long cornice to the neighbouring roof edge
    # visible in the orthophoto. The depth behind the facade is not photographed.
    s = Space(roots, "LAND", "서문 계단 건너 벽돌 외벽", (-99.85,31.10,.05),-13)
    a,b,v=-7.8,8.3,-7.25
    brick_facade(s,a,b,12,(a+.26, a+7.15, b-.21))

    # The photograph shows the dark space above the fenced-off service strip.
    for x in (-5.8,-2.1,1.6,5.3):
        s.box("설비 통로 강재 받침",x,v+1.27,.14,.1,1.9,.12,"steel")
        s.box("설비 통로 강재 기둥",x,v+.62,.18,.10,.1,2.45,"steel")
    for t in (.64,1.13,1.79):
        s.box("설비 통로 종방향 각관",.03,v+t,2.56,14.0,.105,.13,"steel")
    s.finish()

    # Low rough concrete divider between the off-campus service strip and stairs.
    s=Space(roots,"LAND","8호관 바깥 계단 옆 경계 석벽",(-99.85,31.10,.05),-13)
    for a,b,top in ((-7,-1.2,3.95),(-1.2,4.6,5.18),(4.6,9.1,6.47),(9.1,16.0,7.76)):
        v=-4.51
        s.box("석벽 윗돌",(a+b)/2,v,top,b-a,.28,.11,"outdoor_stripstone")
        for side in (-1,1):
            y=v+side*.13
            s.face("거친 콘크리트 블록",[(a,y,.1),(b,y,.1),(b,y,top),(a,y,top)],
                   "alley_wall",uv=[(0,0),((b-a)/1.6,0),((b-a)/1.6,top/1.6),(0,top/1.6)])
    s.finish()

    # Roof parapet, service room and twin galvanized exhaust stacks behind the
    # slats are visible in #60. Their frontage follows the next roof, not the walk.
    s=Space(roots,"LAND","판장 너머 점포 옥상 외경",(-80.6,16.25,.12),-13)
    s.box("낮은 벽돌 옥상 건물",0,0,.0,11.0,6.9,11.72,"alley_brick")
    s.box("옥상 회색 두겁",0,0,11.73,11.18,7.04,.19,"base")
    for x in (-3.67,-1.21,1.25,3.71):
        s.box("상단층 창",x,3.46,9.54,1.85,.053,1.32,"tint")
        s.box("알루미늄 창 중간틀",x,3.50,9.54,.038,.055,1.32,"outdoor_bridgeframe")
    s.box("옥상 밝은 설비실",-2.1,1.3,11.9,2.48,1.82,1.68,"chalk")
    s.box("설비실 처마",-2.1,1.3,13.59,2.66,2.02,.10,"base")
    for i,x in enumerate((2.71,3.22)):
        z=14.37-.36*i
        s.rod("아연도금 환기구",(x,1.58,11.91),(x,1.58,z),.18,"outdoor_bridgeframe",sides=12)
        s.rod("환기구 꺾임",(x,1.58,z),(x+.26,1.56,z+.15),.18,"outdoor_bridgeframe",sides=12)
        s.rod("환기구 끝",(x+.26,1.56,z+.15),(x+.56,1.56,z+.15),.18,"outdoor_bridgeframe",sides=12)
    s.finish()


def cut_service_well(roots, s, length, width):
    import bmesh
    from mathutils import Vector
    # Two separate old upper faces occupy the trough. The steep outer shell under
    # them stays intact below the photographed duct. Keep the island surrounded
    # by rails out of the walking mesh, as in photo 56.
    names = {"지면 · 건물 사이 외부 마당과 보행 공간","옥상 운동장 · 지면과 만나는 절단면"}
    for root in (roots["LAND"], roots["H8"], roots["SITE"]):
        for ob in root.children_recursive:
            if ob.type != "MESH" or ob.get("부위") not in names or ob.get("서쪽 채광홈 사진 56"):
                continue
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            matrix = ob.matrix_world
            inv = matrix.inverted_safe()
            coordinates={}

            def coord(v):
                if v in coordinates:
                    return coordinates[v]
                p = matrix @ v.co
                dx,dy = p.x-s.origin[0], p.y-s.origin[1]
                coordinates[v]=(dx*s.cs+dy*s.sn, -dx*s.sn+dy*s.cs, p.z)
                return coordinates[v]

            def near(face):
                pts=[coord(v) for v in face.verts]
                us,vs,z=zip(*pts)
                return (min(us)<length+.1 and max(us)>-.1 and min(vs)<width+.1 and
                        max(vs)>-width-.1 and min(z)<12.8 and max(z)>10.70)

            near_faces={f for f in bm.faces if near(f)}
            for u,v,nx,ny in ((0,0,s.cs,s.sn),(length,0,s.cs,s.sn),
                               (0,width,-s.sn,s.cs),(0,-width,-s.sn,s.cs)):
                if not near_faces:
                    break
                pieces=set(near_faces)
                for f in near_faces:
                    pieces.update(f.edges)
                    pieces.update(f.verts)
                normal=matrix.to_3x3().transposed()@Vector((nx,ny,0))
                result=bmesh.ops.bisect_plane(bm,geom=list(pieces),plane_co=inv@Vector(s.world(u,v,0)),
                                               plane_no=normal.normalized(),dist=.0001)
                near_faces={f for f in result["geom"] if isinstance(f,bmesh.types.BMFace) and near(f)}
            remove=[]
            for f in near_faces:
                uvh=[coord(v) for v in f.verts]
                u,v,h=(sum(col)/len(col) for col in zip(*uvh))
                if 0<u<length and -width<v<width and h>10.70:
                    remove.append(f)
            if remove:
                bmesh.ops.delete(bm,geom=remove,context="FACES")
                bm.to_mesh(ob.data)
                ob.data.update()
                ob["서쪽 채광홈 사진 56"]=True
            bm.free()


def service_well(roots):
    s=Space(roots,"H8","4호관 옆 보도와 구장 사이 공조 홈",(-83.66,43.0,12.37),
            degrees(atan2(1,.196)))
    length,width=16.15,.68
    cut_service_well(roots,s,length,width)
    s.box("홈의 콘크리트 바닥",length/2,0,-1.73,length,2*width,.09,"concrete")
    for edge in (-width,width):
        s.box("낮은 콘크리트 흉벽",length/2,edge,-1.7,length,.10,1.82,"concrete")
        s.box("경계 금속띠",length/2,edge,.095,length,.13,.043,"metal")
        for i in range(11):
            u=i*length/10
            s.box("공조 홈 양측 난간 지주",u,edge,.06,.045,.051,.89,"outdoor_bridgeframe",
                  "walk_fence_line")
        for h in (.42,.91):
            s.box("공조 홈 양측 손스침",length/2,edge,h,length,.04,.042,"outdoor_bridgeframe")
    for end in (0,length):
        s.box("홈 단부 콘크리트",end,0,-1.7,.11,2*width,1.72,"concrete")
        s.box("횡단 손스침",end,0,.91,.042,2*width,.042,"outdoor_bridgeframe")
    # Folded-sheet 90° rectangular elbow and its horizontal outlet, visible
    # through the hedge in #56. Each section has its own seam in the metal.
    elbow=length-3.10
    for side in (-1,1):
        z0,radius=-.94,.66
        half_depth=.25
        for i in range(8):
            a,b=i*pi/16,(i+1)*pi/16
            inner=[(elbow+(radius-half_depth)*sin(t),side*.31,z0+(radius-half_depth)*cos(t)) for t in (a,b)]
            outer=[(elbow+(radius+half_depth)*sin(t),side*.31,z0+(radius+half_depth)*cos(t)) for t in (a,b)]
            s.face("아연도금 덕트의 굽은 양 측면",[inner[0],outer[0],outer[1],inner[1]],"outdoor_bridgeframe")
            for r in (radius-half_depth,radius+half_depth):
                p=[(elbow+r*sin(t),v,z0+r*cos(t)) for t,v in ((a,-.31),(a,.31),(b,.31),(b,-.31))]
                if side==1:
                    s.face("덕트 굽힘 외피",p,"outdoor_bridgeframe")
    s.box("가로 환기구",elbow-.89,0,-.52,1.79,.62,.50,"outdoor_bridgeframe")
    for u in (elbow-.03,elbow-.65,elbow-1.31,elbow-1.79):
        s.box("덕트 바깥 클램프",u,0,-.535,.027,.642,.53,"base")
    s.box("덕트 수직관",elbow+.66,0,-1.60,.49,.62,.68,"outdoor_bridgeframe")
    # Benches open onto the walkway, turned away from the fence. Keep every
    # fixture separate for collision so its hull does not fill the walk.
    for i,u in enumerate((3.4,8.2,13.1)):
        v=-1.72
        for j in range(4):
            s.box("벤치 목재 좌판",u,v+j*.11,.40,1.68,.081,.055,"oak")
        for j in range(3):
            s.box("벤치 나무 등판",u,v+.39+.034*j,.54+j*.12,1.68,.047,.083,"oak")
        s.box(f"벤치 {i+1} 하부",u,v+.16,.12,1.24,.27,.27,"outdoor_shelterframe","walk_fixture")
    s.finish()


def rear_garden(roots):
    from mathutils import Matrix,Vector
    from random import Random
    s=Space(roots,"H4","4호관 후문 현장 석재참과 화단",(-66.50,51.10,12.37),90)
    for old in list(roots["H4"].children_recursive):
        if old.get("부위")=="운동장 보도 쪽 4호관 후문 · 후문 옆 낮은 석재 단":
            mesh=old.data
            bpy.data.objects.remove(old,do_unlink=True)
            if not mesh.users:bpy.data.meshes.remove(mesh)
    # Two 17 cm rises bridge the already mapped ground and raised sill.
    s.box("2단 접근 디딤",0,1.51,0,4.63,2.78,.17,"stone","walk_step")
    s.box("출입문 앞 석재참",0,1.14,.17,4.63,2.15,.17,"stone","walk_step")
    for x in (-2.71,2.71):
        s.box("길게 뻗은 석재 좌대",x,1.61,.15,.43,3.16,.45,"outdoor_stripstone")
        s.box("좌대 상판",x,1.61,.59,.50,3.22,.063,"stone")
    rnd=Random(57)
    for row in range(36):
        for col in range(27):
            if rnd.random()>.20: continue
            x=-4.7+row*.27
            v=2.95+col*.19
            s.box("회색 보도 사이 흰 작은 블록",x,v,.012,.252,.172,.003,"chalk")
    s.finish()
    # Reuse two different modeled trees from this same side of the field. The
    # photographed November leaves are sparse gold, not the summer green canopy.
    trees=sorted((o for o in roots["H8"].children_recursive
                  if o.type=="MESH" and o.get("부위","").startswith("8호관 운동장 동변 · 잎나무 ")),
                 key=lambda ob:ob.name)
    if len(trees)<2:
        return
    autumn=None
    tree_positions=((-70.52,54.65,1.08),(-68.45,47.55,.96))
    for i,(x,y,scale) in enumerate(tree_positions):
        original=trees[i]
        new=original.copy()
        new.name="4호관 후문 · 사진 속 단풍나무 "+str(i+1)
        roots["H4"].users_collection[0].objects.link(new)
        new.parent=roots["H4"]
        new.matrix_parent_inverse=roots["H4"].matrix_world.inverted()
        # Original vertices are stored relative to the real planting base.
        new.matrix_world=Matrix.Translation(Vector((x,y,12.37))) @ Matrix.Rotation(i*1.37,4,'Z') @ Matrix.Diagonal((scale,scale,scale,1))
        for slot in new.material_slots:
            m=slot.material
            if not m or "잎" not in m.name: continue
            if autumn is None:
                autumn=m.copy();autumn.name="현장사진 · 단풍진 수관"
                for node in autumn.node_tree.nodes:
                    if node.type=="TEX_IMAGE" and node.image and "normal" not in node.image.name.lower():
                        img=bpy.data.images.load(str(ASSETS/"autumn.png"),check_existing=True)
                        if not img.packed_file:img.pack()
                        node.image=img
            slot.link="OBJECT"
            slot.material=autumn
        new["photo_survey"]=True
        new["부위"]=new.name
        new["component_role"]="vegetation_detail"
        new["soil_contact_xyz"]=[x,y,12.37]
    # Importantly, both beds stop outside the glass doors' swing area.
    hedge=next((o for o in roots["H8"].children_recursive if o.get("부위")=="운동장 동변 낮은 식재 수관"),None)
    if hedge:
        for i,(x,y,_) in enumerate(tree_positions):
            block=hedge.copy()
            block.name="4호관 후문 · 낮은 관목 "+str(i+1)
            roots["H4"].users_collection[0].objects.link(block)
            block.parent=roots["H4"]
            block.matrix_parent_inverse=roots["H4"].matrix_world.inverted()
            bounds=[hedge.matrix_world@Vector(b) for b in hedge.bound_box]
            mid=Vector(((max(p.x for p in bounds)+min(p.x for p in bounds))*.5,
                        (max(p.y for p in bounds)+min(p.y for p in bounds))*.5,min(p.z for p in bounds)))
            block.matrix_world=Matrix.Translation((x,y,12.37)) @ Matrix.Diagonal((.67,1.04,.24,1)) @ Matrix.Translation(-mid) @ hedge.matrix_world
            block["photo_survey"]=True
            block["부위"]=block.name
            block["component_role"]="vegetation_detail"


def upper_pavilion(roots):
    from shot_pavilion import Entry
    e=Entry(roots["H8"])
    lawn=next((o for o in roots["H8"].children_recursive if o.get("부위")=="상부 출입구 우측 · 잔디띠"),None)
    if lawn:
        lawn.data.materials[0]=material("field_grass")
        uv=lawn.data.uv_layers[0] if lawn.data.uv_layers else lawn.data.uv_layers.new()
        for i,loop in enumerate(lawn.data.loops):
            p=lawn.matrix_world@lawn.data.vertices[loop.vertex_index].co
            uv.data[i].uv=(p.x/1.08,p.y/1.08)
    # The yellow run visible in #58 turns into the door. Use the existing curb's
    # actual elevation, and keep the correctly modeled right-side downspout.
    s=Space(roots,"H8","8호관 운동장층 현관 유도선과 받이",(*e.a,e.grade),
            degrees(atan2(e.u.y,e.u.x)))
    x=e.width*.757
    s.box("현관 방향 황색 유도블록",x,-e.front*.50,.383,.29,-e.front-.05,.011,"yellow")
    for j in range(4):
        s.box("유도블록의 돌출 선",x-.105+j*.068,-e.front*.50,.394,.024,-e.front-.08,.012,"yellow")
    # The outlet is at the foot of the bent right pipe. A shallow square cover
    # over a dark round mouth belongs to the small grass bed at its side.
    u,d=.84*e.width+.71,e.front+.76
    s.box("받이 몸체",u,-d,.115,.43,.39,.20,"base")
    s.box("철제 빗물받이 윗면",u,-d,.316,.45,.41,.026,"steel")
    for j in range(6):
        s.box("받이 상부 좁은 배수 틈",u-.17+j*.068,-d,.341,.023,.32,.012,"black")
    s.rod("받이의 둥근 배수 구멍",(u+.214,-d,.215),(u+.222,-d,.215),.077,"black",sides=14)
    s.finish()


def apply(roots):
    finishes()
    walkway(roots)
    apply_south_walk(roots)
    exterior_fronts(roots)
    service_well(roots)
    rear_garden(roots)
    upper_pavilion(roots)
