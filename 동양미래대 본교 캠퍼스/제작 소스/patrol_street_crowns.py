"""Retire two stale opaque street-tree envelopes when their photographic replacements exist."""
import bpy


def apply(roots):
    land=roots['LAND']
    removed=[]
    for building in ('대학본부','도서관'):
        old_label=building+' 경인로 쪽 · 이어진 수관'
        replacement=building+' 경인로 · 연결된 수관'
        descendants=list(land.children_recursive)
        def is_replacement(ob):
            return ob.type=='MESH' and ob.get('component_role')=='continuous_canopy'
        visible={ob.name for ob in descendants if is_replacement(ob)}
        if not {replacement, replacement+' · 사진 잎가지'}.issubset(visible):
            continue
        # Old Korean object names were truncated by Blender's ID byte limit.
        # The original user-property label survives the native and the glTF export.
        for ob in descendants:
            if ob.type!='MESH' or ob.get('부위')!=old_label or is_replacement(ob):
                continue
            mesh=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if mesh.users==0:
                bpy.data.meshes.remove(mesh)
            removed.append(old_label)
    if removed:
        land['경인로 수관 대조']='학교·서울시 촬영 범위에 맞춘 기존 항공사진 수관과 사진 잎가지를 보존. 이들과 겹쳐 도로 시야를 가리던 단색 임시 수관 2곳만 제거.'
    return removed
