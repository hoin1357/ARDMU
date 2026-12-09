"""Field-facing Hall 4 windows, photographed from the sports pitch, 2025-10-31."""
import bpy
from campus_mesh import rgb_material
from facade_45 import Elevation

PHOTO = 'https://m.blog.naver.com/money1950/224062473501'


def apply(roots):
    root = roots['H4']
    if root.get('운동장 서면 확대 대조'):
        return
    bpy.context.view_layer.update()
    parts = {o.get('부위'): o for o in root.children if o.type == 'MESH'}
    background = parts['운동장 면 · 담황색 석재']
    z0, top = float(root['base_z']), float(root['eave_z'])
    rise = top - z0

    def elevation(obj):
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        a, b = max(points, key=lambda p: p.y), min(points, key=lambda p: p.y)
        return Elevation(None, a, b, '')

    def fraction(x):
        # Same perspective rectification as the footprint-registered west front.
        return (x - 195) * (1780 - 622) / ((622 - 195) * (1780 - x))

    side = elevation(background)
    colors = ('28383a', 'bdc1b8', '868c85', 'aba99b', '514e44',
              '3d4846', '667773', '62554e', '36302c', 'a6aaa3')
    verts, faces, slots = [], [], []

    def box(wall, left, right, bottom, upper, back, front, slot):
        if right <= left or upper <= bottom or front <= back:
            return
        n = len(verts)
        for z in (bottom, upper):
            verts.extend(wall.point(u, z, depth)
                         for u, depth in ((left, front), (right, front),
                                          (right, back), (left, back)))
        for f in ((3,2,1,0),(4,5,6,7),(0,1,5,4),
                  (1,2,6,5),(2,3,7,6),(3,0,4,7)):
            faces.append(tuple(n + i for i in f))
            slots.append(slot)

    # The two clear rows and the row just over the fence each have eight tall
    # panes, short lower lights and pale metal sill. The occluded lowest band
    # retains its existing representation and is listed as unverified.
    l, r = fraction(425) + .002, fraction(477) - .002
    bay = (r-l)/8
    for low in (.348, .55, .752):
        b, t = z0 + rise * low, z0 + rise*(low+.086)
        h = t-b
        box(side,l,r,b,t,.08,.095,0)
        for j in range(9):
            x = l+j*bay
            box(side,max(l,x-.031/side.length),min(r,x+.031/side.length),
                b,t,.095,.133,1)
        for h0,h1 in ((0,.058),(.19,.239),(.25,.286)):
            box(side,l,r,b+h*h0,b+h*h1,.098,.141,1)
        for j in range(8):
            x,y = l+j*bay,l+(j+1)*bay
            for a,c in ((x,x+.09*bay),(y-.09*bay,y)):
                box(side,a,c,b+.04*h,b+.24*h,.103,.143,2)
        box(side,l-.0005,r+.0005,b-.038,b+.016,.098,.167,2)
    # Additional high, narrow fixed lights are visible just under the cap.
    b,t = z0+rise*.868, z0+rise*.911
    box(side,l,r,b,t,.085,.102,0)
    for j in range(9):
        x = l+j*bay
        box(side,max(l,x-.032/side.length),min(r,x+.032/side.length),b,t,.102,.132,2)
    box(side,l,r,b-.017,b+.048,.102,.138,2)

    centers = (210,240,272,302,331,358,385,410,491,515,539,561,586,609)
    for low, high in ((.410,.507),(.607,.706),(.812,.910)):
        b,t = z0+rise*low, z0+rise*high
        for i,x in enumerate(centers):
            halfwidth = 10.5 if i<8 else 8
            width = fraction(x+halfwidth)-fraction(x-halfwidth)
            c = fraction(x)
            a,d = c-width/2,c+width/2
            # North windows have dark frames with four tall divisions and a
            # short top light. The southern lights have prominent light frames.
            box(side,a,d,b,t,.055,.073,5 if i<8 else 0)
            frame = 2 if i<8 else 1
            thickness = (.058 if i<8 else .068)/side.length
            for j in range(5):
                k = a+j*width/4
                box(side,max(a,k-thickness/2),min(d,k+thickness/2),
                    b,t,.073,.111,frame)
            transom = b+(t-b)*.755
            for z in (b,transom,t-.046):
                box(side,a,d,z,z+.046,.073,.114,frame)
            if i < 8:
                # Fine vertical subdivisions behind the major north frames.
                for j in range(4):
                    for k in (1,2,3):
                        p = a+width*(j/4+k/16)
                        box(side,p-.009/side.length,p+.009/side.length,
                            b+.065,transom-.02,.073,.083,6)
                h = b+(t-b)*.31
                box(side,a,d,h,h+.031,.084,.094,2)
            box(side,a,d,b-.034,b,.068,.141,2)
        # The continuous drip lips terminate against the central stairwall.
        for a,d in ((.004,fraction(425)-.003),(fraction(477)+.001,.997)):
            box(side,a,d,t+.012,t+.079,.020,.233,3)
            box(side,a,d,t+.009,t+.026,.028,.229,4)
    # The 4K image resolves a dark setback beneath a continuous rail on two
    # separate runs. Keep the existing setback, roof cut and roof surface.
    # Sample upright positions in the original, normalised per visible run.
    runs = [
        ('운동장 쪽 6층 북구간', (226,258,324,391,456,520,581,646,708,757,808,872,916,960,982)),
        ('운동장 쪽 6층 남구간', (1219,1269,1299,1375,1431,1487,1535,1578,1634,1652)),
    ]
    for name, pixels in runs:
        wall = elevation(parts[name+' · 붉은 벽돌띠'])
        start,end = pixels[0],pixels[-1]
        box(wall,0,1,top+.018,top+1.78,.059,.084,8)
        # Uprights and pipes are distinct from the rear wall, which is partly
        # hidden by them. Dimensions represent apparent photograph proportions.
        box(wall,0,1,top+.048,top+.112,.13,.214,9)
        box(wall,0,1,top+1.54,top+1.616,.13,.221,1)
        box(wall,0,1,top+1.78,top+1.867,.10,.178,2)
        for px in pixels:
            u=(px-start)/(end-start)
            w=.030/wall.length
            box(wall,max(0,u-w),min(1,u+w),top+.102,top+1.573,.134,.204,1)

    mesh = bpy.data.meshes.new('4호관 운동장 서면 · 창·차양·상부 수평대')
    mesh.from_pydata(verts,[],faces)
    for color in colors:
        mesh.materials.append(rgb_material(color))
    for poly,slot in zip(mesh.polygons,slots):
        poly.material_index=slot
    mesh.update()
    obj=bpy.data.objects.new(mesh.name,mesh)
    background.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    obj['부위']='운동장 서면 · 중앙 계단창과 양쪽 창·차양'
    obj['component_role']='facade_detail'
    obj['사진']=PHOTO+' · 2025-10-31 운동장 현장 사진, 25번'
    obj['미확인']='운동장 펜스와 수목 뒤 최하부 계단창과 지면 접점, 작은 창 개폐 방식, 6층 뒤쪽 설비, 차양 돌출 실측 깊이'
    root['운동장 서면 확대 대조']=obj['사진']
    return obj
