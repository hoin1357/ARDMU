// The court-side entrance in photo 49 fixes the west end of the drawing.
// Plan +X looks along the main hall toward H5. +Y faces the west lift lobby.
// Photos 51–53 are three turns at one position. The MP4 reaches the same
// vending machine at 00:51, the timber stair at 01:02 and the court at 01:12.
export const hall6Details = {
  '6h-1f': {

    sets: [
      {
        // The original overhead assembly runs 84.6 m along an 85.8 m hall.
        // Centre it between the west window and the east vestibule.
        from: [-16.2, 0, 0], to: [0.6, 11.1, 0], turn: 0,
        match: /노출 천장 배관|검은 천장 케이블 선반|선반 가로살|천장 배관 지지대|붉은 사선 등기구|사선 조명 확산판|등기구 검은 매달림선|벽 비추는 검은 원통 조명|스폿 조명 렌즈/,
      },
      {
        from: [-1.14, 5.82, 0], to: [20.84, 16.65, 0], turn: 0,
        match: /파란 음료 자판기|복도에서 보는 자판기 상표|자판기 검은 바닥받침|자동판매기 상품면/,
      },
      {
        from: [0, 1.53, 0], to: [21.7, 12.5, 0], turn: 0,
        match: /승강장 앞 노출배관|승강장 전선 사다리|교차부 붉은 등기구|교차부 등기구 확산판/,
      },
      {
        // The stair sign is above its sliding opening. The switch sits on
        // the adjacent fixed panel and leaves both doorway edges clear.
        from: [-4.28, 1.79, 0], to: [13.5, 12.39, 0], turn: 0,
        match: /목재 계단문 계단 표지|계단문 카드 스위치/,
      },
      {
        from: [3.12, -1.372, 0], to: [28, 9.80, 0], turn: 0,
        match: / · 계단 표지$|계단실 카드 리더기/,
      },
      {
        // Install the vented inspection panel on the fixed part of the
        // vestibule partition, beside the opening visible in the video (00:46).
        from: [3.28, -3.72, 0], to: [28.05, 6.50, 0], turn: 0,
        match: /점검함 가장자리|점검구 문|점검구 환기살|점검구 계기창/,
      },
      {
        // In photo 54 and at 00:46 the tall steel case is against the side
        // wall; it must not stand across the line of sight to the grille.
        from: [2.60, -3.27, 0], to: [26.29, 7.13, 0], turn: 0,
        match: /계단실 키 큰 수납함/,
      },
      {
        // Separate geometry outside the west end window is visible in 51.
        from: [-16.2, 0, 0], to: [0, 11.1, 0], turn: 0,
        match: /창 너머|창 밖 관목|외장판 세로 이음|외장판 수평 줄눈/,
      },
    ],
    omitFurniture: ['pepsi. 파란색 음료 자판기'],
  },
};

// axis, wall line, start, end, face towards the observed space, finish, module.
// Unentered classrooms retain their own finish on the other side of the wall.
const wallFinishes = [
  ['H', 9.7, 0, 11, 1, 'hall6Wood', 1.12],
  ['H', 9.7, 19, 26, 1, 'hall6Wood', 1.12],
  ['H', 9.7, 30, 40, 1, 'hall6Wood', 1.12],
  ['H', 9.7, 47, 79.4, 1, 'hall6Wood', 1.12],
  ['H', 12.5, 0, 20.30, -1, 'hall6Wood', 1.12],
  ['H', 12.5, 26, 37, -1, 'hall6Granite', 1.16],
  ['H', 12.5, 68.5, 74, -1, 'hall6Wood', 1.12],
  // The east stair surround in the 42 s entry view is gray, unlike the
  // wood at the west stair and neighboring east lift/utility wall.
  ['H', 12.5, 80, 85.8, -1, 'hall6Granite', 1.12],
  ['V', 20.30, 12.5, 18.43, 1, 'hall6Wood', 1.12],
  ['V', 26, 12.5, 20, -1, 'hall6Granite', 1.16],
  ['V', 74, 12.5, 20, 1, 'hall6Wood', 0.14],
  ['V', 80, 12.5, 20, -1, 'hall6Granite', 1.16],
  ['H', 6.4, 26, 30, 1, '#919d9c', 4],
];

export function addHall6WallFinish(w, b, height) {
  if (w.kind !== 'int' || height < 2) return;
  const horizontal = Math.abs(w.y2 - w.y1) < .005;
  const axis = horizontal ? 'H' : 'V';
  const line = horizontal ? w.y1 : w.x1;
  const endpoints = horizontal ? [w.x1, w.x2] : [w.y1, w.y2];
  for (const [direction, at, start, end, sign, material, module] of wallFinishes) {
    if (axis !== direction || Math.abs(line - at) > .01) continue;
    const lo = Math.max(start, Math.min(...endpoints));
    const hi = Math.min(end, Math.max(...endpoints));
    const face = line + sign * .069;
    const top = Math.min(height, 2.82);
    for (let i = Math.floor((lo - start) / module); start + i * module < hi; i++) {
      const a = Math.max(lo, start + i * module), c = Math.min(hi, start + (i + 1) * module);
      if (c - a < .016) continue;
      const center = (a + c) / 2, width = c - a - .005;
      const x = horizontal ? center : face, y = horizontal ? face : center;
      b.box(material, x, y, .105, width, .012, .888 - .105, horizontal ? 0 : 90);
      b.box(material, x, y, .894, width, .012, top - .894, horizontal ? 0 : 90);
    }
  }
}
