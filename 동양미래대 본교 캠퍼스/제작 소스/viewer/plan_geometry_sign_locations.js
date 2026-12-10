// Local XY follows the drawing. Each inscription belongs to a filmed object,
// so it moves with the corresponding fixture or marked opening on the plan.
export function addDrawingSigns(drawing, addText) {
  const fixture = (name) => drawing.furniture.find(item => item.name.includes(name));

  if (drawing.id === "lib-1f") {
    const marker = fixture("D-Study 사인 아래");
    if (marker) {
      // The lit plaque faces the approaching reader on the east side of the passage.
      addText("D-Study", marker.x + .37, marker.y + .59, 1.48, .46, .50, 0,
        "#e6f2f7", "#354657");
    }
  }

  if (drawing.id === "lib-4f") {
    for (const d of drawing.doors.filter(d => d.studyRoom)) {
      // Tall separate digits: room 2 in V21 00:02.780, room 3 in V15 00:18.
      if (d.studyRoom===2 || d.studyRoom===3) {
        addText('STUDY ROOM',d.x-.069,d.y-.23,2.31,.73,.116,180,null,'#333836');
        addText(String(d.studyRoom),d.x-.069,d.y-.725,2.302,.184,.251,180,null,'#333836');
        continue;
      }
      addText(`STUDY ROOM ${d.studyRoom}`, d.x-.069, d.y-.34, 2.32, 1.05, .132,
        180, null, "#333836");
    }
    const desk = fixture("Hello 안내");
    if (desk) {
      // Place the lettering on the retained counter face, just inside the
      // projecting lip of its marble top.
      const front = desk.y - desk.d / 2 + .009;
      addText("Hello", desk.x - desk.w * .30, front, .34, .96, .33, 270,
        null, "#272722");
      addText("안내 · 대출 · 반납", desk.x, desk.y, 2.37, 2.38, .24, 270,
        "#edf6fb", "#394750");
    }
  }

  if (drawing.id === "1h-1f") {
    const board = fixture("대학본부 1F");
    if (board && !(board.kind==='board' && board.x===40 && board.y===26.1 && board.name==='대학본부 1F 전체 층별 안내판 (EV1·EV2 사이 서벽)')) {
      addText("대학본부 1F", board.x - .057, board.y, 1.80, .90, .13, 180,
        "#426397", "#fffef7");
    }
  }

  if (drawing.id === "3h-1f") {
    const canopy = drawing.walls.find(wall => wall.overhead && wall.y1 === wall.y2 && wall.y1 < 1);
    if (canopy) {
      addText("3호관", (canopy.x1 + canopy.x2) / 2, canopy.y1 - .09, 2.94,
        1.33, .29, 270, "#d6d9d7", "#414546");
    }
  }

  if (drawing.id === "4h-1f") {
    const room = drawing.zones.find(zone => zone.name.startsWith("109호 "));
    if (room) {
      const jamb = drawing.doors.find(door => door.orient === "V"
        && Math.abs(door.x - room.x - room.w) < .02
        && door.y >= room.y && door.y <= room.y + room.h);
      if (jamb) {
        addText("109", jamb.x + .071, jamb.y - jamb.w / 2 - .22, 1.49, .31, .16, 0,
          "#e2e6e5", "#3d484e");
      }
    }
  }

}
