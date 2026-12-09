"""Visible faces behind the glass in photographs 84 and 85, in hall-local metres."""
from survey_geometry import material


def lounge_bays(s):
    """The four small seating bays have separate frames, returns and seats."""
    for index in range(4):
        v = 1.72 + index * 1.29
        mid = v + .62
        s.aperture(-10.6, mid, (1, 0), 1.24, .065, 2.28)

        # Only the depth that can be seen between the jambs is represented.
        s.box("칸막이 안쪽 벽", -11.49, mid, .035, .055, 1.24, 2.35, "chalk" if index % 2 == 0 else "wood")
        for edge in (v, v + 1.24):
            s.box("좌석 칸 측면", -11.02, edge, .035, .94, .035, 2.35, "white")
        s.box("좌석 칸 마루", -11.02, mid, .017, .94, 1.24, .035, "lounge_floor")
        s.box("좌석 칸 상판", -11.02, mid, 2.33, .94, 1.24, .05, "white")
        s.box("칸 안 나무 좌대", -11.26, mid, .055, .44, 1.16, .34, "wood")
        s.box("칸 안 회색 방석", -11.26, mid, .395, .48, 1.16, .087, "darkstone")

        for offset in (0, .415, .823, 1.24):
            s.box("유리 칸 세로틀", -10.50, v + offset, .06, .07, .043, 2.31, "lounge_frame")
        for z in (.06, 2.32):
            s.box("유리 칸 가로틀", -10.50, mid, z, .07, 1.27, .053, "lounge_frame")
        s.panel("좌석 칸 투명 유리", -10.50, mid, .115, 1.22, 2.2, (1, 0), "glass")
        s.box("좌석 칸 문 손잡이", -10.448, v + .85, .93, .048, .028, .235, "steel")


def etched_glass():
    """The original pane has a pale etched band that clears towards eye height."""
    import bpy
    mat = material("h4d_etched_glass")
    nodes = mat.node_tree.nodes
    if nodes.get("에칭 농도"):
        return
    tex = nodes.new("ShaderNodeTexImage")
    tex.name = "에칭 농도"
    tex.extension = "EXTEND"
    # A small optical-density ramp is independent of the scene behind the glass.
    image = bpy.data.images.new("4호관 유리 에칭 농도", width=2, height=96, alpha=True)
    pixels = []
    for row in range(96):
        t = max(0.0, min(1.0, (row / 95 - .22) / .33))
        smooth = t * t * (3 - 2 * t)
        alpha = .81 - .76 * smooth
        pixels.extend((.74, .80, .79, alpha) * 2)
    image.pixels.foreach_set(pixels)
    image.pack()
    tex.image = image
    node = nodes.get("Principled BSDF")
    mat.node_tree.links.new(tex.outputs["Color"], node.inputs["Base Color"])
    mat.node_tree.links.new(tex.outputs["Alpha"], node.inputs["Alpha"])
    # The lit laboratory scatters a pale wash through the dense lower etching.
    # At eye height the same contribution is attenuated by the clear alpha.
    mat.node_tree.links.new(tex.outputs["Color"], node.inputs["Emission Color"])
    node.inputs["Emission Strength"].default_value = .34
    node.inputs["Roughness"].default_value = .28
    node.inputs["Coat Weight"].default_value = .28
    mat.surface_render_method = "BLENDED"


def robotics_window(s):
    from hall4_robot_equipment import populate
    etched_glass()

    u, v = -13.8, 1.48
    opening = 1.90
    s.aperture(u, v, (0, -1), opening, .065, 2.49)
    for side in (-1, 1):
        s.box("로봇실 관찰창 문설주", u + side * (opening / 2 - .02), v - .035, .045, .071, .14, 2.55, "chalk")
    for z in (.052, 2.49):
        s.box("로봇실 유리 가로 프레임", u, v - .035, z, opening, .14, .065, "chalk")
    s.panel("하단 에칭 관찰 유리", u, v - .044, .108, opening - .08, 2.38, (0, -1), "h4d_etched_glass")

    # The space is visible through the observation pane. The visitor remains
    # in the corridor; its walking polygon does not extend into the lab.
    mid_v = 3.47
    s.box("관찰창 너머 바닥", u, mid_v, -.045, 4.42, 4.00, .07, "base")
    s.box("블라인드 뒷벽", u, 5.45, .025, 4.42, .07, 3.08, "chalk")
    for x in (-16.0, -11.60):
        s.box("로봇실 창 옆벽", x, mid_v, .025, .065, 4, 3.08, "white")
    for x in (-15.42, -14.34, -13.26, -12.18):
        s.box("블라인드 창호", x, 5.376, .88, 1.04, .085, 1.71, "metal")
        s.panel("블라인드 아래 창", x, 5.329, .98, .96, .235, (0, -1), "pane")
        s.box("회색 롤 블라인드", x, 5.308, 1.15, 1.02, .035, 1.40, "base")
        s.box("블라인드 하단 바", x, 5.302, 1.137, 1.034, .05, .027, "steel")
    s.box("로봇실 검은 천장", u, mid_v, 3.025, 4.41, 3.99, .065, "steel")
    # The white open grid is seen against the luminaire diffusers in photo 85.
    # Near the back wall the suspended strip lights run in the dark recess.
    for index in range(26):
        x = -15.99 + index * .175
        s.box("로봇실 격자 천장 세로살", x, 2.97, 2.79, .011, 2.89, .07, "chalk")
    for index in range(17):
        y = 1.57 + index * .175
        s.box("로봇실 격자 천장 가로살", u, y, 2.79, 4.41, .011, .07, "chalk")
    for x in (-15.18, -13.77, -12.36):
        s.box("격자 위 면 조명", x, 2.91, 2.985, .33, 2.62, .025, "light")
    for x in (-15.43, -13.83, -12.22):
        s.box("블라인드 앞 등기구", x, 4.85, 2.64, 1.38, .06, .074, "black")
        s.box("블라인드 앞 선 조명", x, 4.85, 2.621, 1.35, .033, .019, "light")
    populate(s)
