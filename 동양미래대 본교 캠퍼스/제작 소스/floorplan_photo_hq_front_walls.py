"""Hall 1F: photo-supported lounge glazing and the lobby's double-height opening."""
def apply(plan):
    assert plan["id"] == "1h-1f"
    plan["walls"] = [w for w in plan["walls"]
                     if w.get("photoRole") != "hq-unseen-lobby-boundary"]
    plan["walls"].extend([
        dict(x1=22.25,y1=12.928,x2=28.48,y2=12.928,kind="glass",
             sillHeight=.04,windowTop=2.86,frameBays=4,
             photoRole="hq-lounge-fixed-glass",inferred=True),
        dict(x1=16.5,y1=0.0,x2=16.5,y2=9.65,kind="int",height=7.15,
             finish="#edede6",photoRole="hq-high-white-return",inferred=True),
    ])
    # V14 43.267/43.500 and 44.000: the sign face starts at the
    # same front edge as the recessed black soffit, and the white
    # side runs to the entrance glazing without any step below it.
    # The shaft is an interior void, not a missing exterior roof.
    plan["hqEntryVoid"] = dict(x=6.89,y=0.09,w=9.55,h=8.475,
                              top=7.15,soffit=3.365,canopyEnd=11.395,
                              westSoffit=6.92,
                              photoRole="hq-dmu-lobby-void",inferred=True)
