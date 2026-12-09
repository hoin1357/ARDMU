"""Apply the survey to an existing editable campus, or as the final full-build step."""
import sys
from pathlib import Path
import bpy

SRC=Path(__file__).resolve().parent
sys.path.insert(0,str(SRC))


def apply(roots):
    import survey_interiors
    import survey_exteriors
    import survey_bake
    import survey_doors
    for ob in list(bpy.context.scene.objects):
        if ob.get("survey_fixture_light"):
            light=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if not light.users:bpy.data.lights.remove(light)
        elif ob.get("photo_survey"):
            mesh=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if mesh.users==0:bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        if mat.name.startswith("현장사진 · ") and mat.users==0:bpy.data.materials.remove(mat)
    for img in list(bpy.data.images):
        if img.users==0 and (any(name in img.filepath for name in ("survey_assets","survey_outdoor_assets")) or img.name.startswith("Survey AO ")):
            bpy.data.images.remove(img)
    survey_exteriors.apply(roots)
    survey_interiors.apply(roots)
    survey_doors.finish_exteriors(roots)
    bpy.context.view_layer.update()
    survey_bake.bake(bpy.context.scene.objects)
    survey_bake.native_lights(bpy.context.scene.objects)
    bpy.context.scene["현장 사진"]="91장. 3·4·6호관 복도, 8호관 1층 홀과 2·3층 문 앞, 도서관·1호관 사이 차양."
    bpy.context.view_layer.update()


def update(base,output):
    from build_campus import export
    output.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.open_mainfile(filepath=str(base))
    scene=bpy.context.scene
    roots={o.name.split(" · ")[0]:o for o in scene.objects
           if o.type=="EMPTY" and o.parent is None and o.name.split(" · ")[0] in
           {"HQ","LIB","LINK","SITE","H2","H3","H4","H5","H6","H7","H8","LAND"}}
    if len(roots)!=12:
        raise ValueError(f"Campus roots: {list(roots)}")
    apply(roots)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(output/"campus.blend"),compress=True,relative_remap=False)
    export(roots,output)
    count=sum(1 for o in scene.objects if o.get("photo_survey"))
    print("SURVEY BUILT",count,"mesh groups",flush=True)


if __name__=="__main__":
    update(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())
