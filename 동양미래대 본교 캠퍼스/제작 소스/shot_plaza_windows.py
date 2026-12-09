"""Street-side detail of the window band seen behind the Hall 3 plaza planting."""
import bpy
import bmesh
from campus_mesh import rgb_material

SCHOOL='https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'
VISIT='https://m.blog.naver.com/money1950/224062473501'


def apply(roots):
    root=roots['H3']
    if root.get('광장 하부 개폐창 사진'):
        return
    parts={obj.get('부위'):obj for obj in root.children if obj.type=='MESH'}
    source=parts['주황 구획 · 창 음영']
    frame=parts['주황 구획 · 환기창 가로살']
    lower=parts['주황 구획 · 하부 환기창']
    def bounds(obj,p):
        corners=[obj.matrix_world@obj.data.vertices[i].co for i in p.vertices]
        return tuple(min(c[k] for c in corners) for k in range(3))+tuple(max(c[k] for c in corners) for k in range(3))
    bays=sorted([bounds(source,p) for p in source.data.polygons],key=lambda v:(round(v[0],2),v[2]))
    columns=sorted({round(b[0],2) for b in bays})
    assert len(columns)==10
    # The official view contains the full bay on either side of the centre;
    # the 2025 visitor photograph continues along its east wing.
    selected=set(columns[4:7])
    selected_bays=[b for b in bays if round(b[0],2) in selected]
    for obj in (frame,lower):
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        discard=[]
        for face in bm.faces:
            x=(obj.matrix_world@face.calc_center_median()).x
            if any(b[0]<x<b[3] for b in selected_bays):
                discard.append(face)
        bmesh.ops.delete(bm,geom=discard,context='FACES')
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()
    # The original atlas contains photographed glazing for each of the four
    # sections per bay. Keep those panes and add the finer fixed/awning division.
    materials=[rgb_material(c) for c in ('c8cac0','747b73','557774','deded0','808a80')]
    vertices=[]; faces=[]; slots=[]
    def box(x0,x1,z0,z1,near,far,slot,tilt=0):
        if not(x1>x0 and z1>z0 and near>far):
            return
        n=len(vertices)
        for z,dy in ((z0,tilt),(z1,0)):
            vertices.extend(((x0,near+dy,z),(x1,near+dy,z),(x1,far+dy,z),(x0,far+dy,z)))
        faces.extend(tuple(n+j for j in reversed(ids)) for ids in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)))
        slots.extend([slot]*6)
    for l,y,b,r,_,t in selected_bays:
        width=r-l; height=t-b
        # A light sill projects below the photographed band.
        box(l,r,b-.07,b+.018,y-.04,y-.235,4)
        for half in (0,1):
            s=l+width*(.004 if half==0 else .531)
            e=l+width*(.469 if half==0 else .996)
            for piece in (0,1):
                a=s+(e-s)*piece/2
                d=s+(e-s)*(piece+1)/2
                # Slim fixed lites flank the broad lights on the outer sides.
                sep=a+(d-a)*(.371 if half==0 else .615)
                x0,x1=(sep,d) if half==0 else (a,sep)
                y0=y-.09
                box(sep-.021,sep+.021,b+.015,t-.035,y0+.025,y0-.026,0)
                z0=b+height*.055
                z1=b+height*.338
                # Two upper openings in the right half of the first east bay
                # distinctly project outward in the school photograph.
                opened=round(l,2)==columns[5] and half==1 and piece==0 and b>sorted(v[2] for v in selected_bays if abs(v[0]-l)<.02)[2]+.05
                lip=-.125 if opened else 0
                bar=.040
                box(x0,x1,z0-.025,z1+.029,y0+.023,y0-.036,1)
                box(x0+bar,x1-bar,z0+bar,z1-bar,y0-.042,y0-.049,2,lip)
                for left,right in ((x0,x0+bar),(x1-bar,x1)):
                    box(left,right,z0,z1,y0-.041,y0-.078,0,lip)
                box(x0,x1,z1-bar,z1+.012,y0-.041,y0-.090,3)
                box(x0,x1,z0,z0+bar,y0-.041+lip,y0-.081+lip,0)
    mesh=bpy.data.meshes.new('3호관 광장 창 · 고정창과 개폐창')
    mesh.from_pydata(vertices,[],faces)
    for mat in materials:
        mesh.materials.append(mat)
    for p,slot in zip(mesh.polygons,slots):
        p.material_index=slot
    mesh.update()
    obj=bpy.data.objects.new(mesh.name,mesh)
    source.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    obj['부위']='광장 정면 · 흰 하부 개폐창과 좁은 고정창'
    obj['사진']=SCHOOL+' · '+VISIT
    obj['component_role']='facade_detail'
    root['광장 하부 개폐창 사진']=obj['사진']
    root['광장 개폐창 확인 범위']='공식 정면과 현장 사선 사진에서 읽히는 창의 흰 테두리·좁은 고정창·하부 열림창을 표현. 프레임 두께와 열림 각도는 사진 비례.'
    return obj
