"""Upper facades beside Gocheok Dome, visible from survey stations 60 and 89."""
from pathlib import Path

from survey_geometry import Space, image_node, material


ASSETS = Path(__file__).with_name("survey_skyline_assets")
ROLE = "distant_scenery"
# Seoul emergency-facility register OA-20338: 126.8663604 E, 37.4996458 N.
# Transformed with site_frame; this is the site centre, not a survey of the walls.
CENTRE = (-45.33, -94.22)


def apply(roots):
    s = Space(roots, "LAND", "60·89번 돔 옆 응급의료기관 상층", (*CENTRE, 0))
    for key, roughness in (("white_stone", .77), ("dark_pier", .68),
                           ("dark_window", .34), ("banner", .58)):
        mat = material("skyline_" + key)
        tree = mat.node_tree
        surface = tree.nodes.get("Principled BSDF")
        tex = image_node(mat, ASSETS / (key + ".jpg"))
        tree.links.new(tex.outputs["Color"], surface.inputs["Base Color"])
        surface.inputs["Roughness"].default_value = roughness
    white, charcoal, glazing = ("skyline_white_stone", "skyline_dark_pier", "skyline_dark_window")

    def block(label, x, y, z, width, depth, height, finish):
        s.box(label,x,y,z,width,depth,height,finish,ROLE)

    def north_face(label, x0, x1, y, bottom, top, key):
        # Looking south, the viewer's left lies to the east (+X).
        s.face(label,[(x1,y,bottom),(x0,y,bottom),(x0,y,top),(x1,y,top)],
               key,ROLE,[(0,0),(1,0),(1,1),(0,1)])

    # Two independently visible wings. At #89 their front is almost square-on;
    # at #60 the west flank and its smaller return windows are also exposed.
    block("짙은 창면 본체", 3.5, 0, 9.4, 17.8, 16.0, 19.4, charcoal)
    block("흰색 모서리 동", -8.5,-.2,9.4,6.4,16.3,23.9,white)
    for floor in range(5):
        z=10.36+floor*3.57
        for column in range(5):
            x=-3.75+column*3.42
            north_face("창 사이 회색 테두리",x-.89,x+.89,8.045,z-.09,z+2.52,"base")
            north_face("짙은 창면의 유리",x-.79,x+.79,8.061,z,z+2.43,glazing)
        for x in (-9.88,-7.20):
            north_face("흰 동 앞줄 창",x-.70,x+.70,7.98,z+.10,z+2.33,glazing)
        for y in (-5.9,-1.22,3.75):
            s.face("사진 60 측면 세로창",[(-11.728,y-.64,z+.06),(-11.728,y-.64,z+2.34),
                                  (-11.728,y+.64,z+2.34),(-11.728,y+.64,z+.06)],
                   glazing,ROLE,[(0,0),(0,1),(1,1),(1,0)])
    north_face("흰 동 옥상 단창",-10.50,-9.03,7.98,30.1,31.8,glazing)
    north_face("응급의료기관 현장 간판",-4.09,10.24,8.075,26.86,28.49,"skyline_banner")
    # The photographed open parapet is separate geometry; daylight shows
    # between its slats against the sky.
    for x in (-5.22,-1.75,1.72,5.19,8.66,12.22):
        block("옥상 철제 기둥",x,7.86,28.82,.10,.12,1.52,"steel")
    block("옥상 난간 윗선",3.5,7.86,30.27,17.82,.16,.13,"steel")
    for i in range(5):
        block("옥상 가로살",3.5,7.85,29.01+i*.20,17.82,.06,.055,"metal")
    s.finish()
