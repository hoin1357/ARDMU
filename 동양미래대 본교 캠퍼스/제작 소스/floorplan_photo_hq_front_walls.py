"""Hall 1F: photo-supported lounge glazing and the lobby's double-height opening."""
def apply(plan):
    assert plan["id"] == "1h-1f"
    plan["walls"].extend([
        dict(x1=22.25,y1=12.928,x2=28.48,y2=12.928,kind="glass",
             sillHeight=.04,windowTop=2.86,frameBays=4,
             photoRole="hq-lounge-fixed-glass",inferred=True),
        dict(x1=16.5,y1=5.15,x2=16.5,y2=9.65,kind="int",height=5.14,
             finish="#edede6",photoRole="hq-high-white-return",inferred=True),
    ])
    # Niche is open vertically, not an opening through its return wall.
    # Outline uses the existing lobby/gallery and corridor lines, approximate.
    plan["hqEntryVoid"] = dict(x=8.65,y=3.45,w=7.79,h=6.13,
                              top=5.14,lintel=2.78,
                              photoRole="hq-dmu-lobby-void",inferred=True)
