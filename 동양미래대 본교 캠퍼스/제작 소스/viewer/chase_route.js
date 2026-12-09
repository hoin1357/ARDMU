// Coordinates use the same X/Z metres as walk-data.json. This test starts on
// the plaza side of Hall 1, where the character and all four photo stops can
// be reached on the existing outdoor mesh.
export const PLAZA_START = {
  human: [55.4, -34],
  mascot: [52.2, -33.55],
};

export const PLAZA_ZONES = [
  { id: 'plaza-library', name: '도서관 쪽 보도', x: 38.6, z: -36.5 },
  { id: 'plaza-hall3', name: '3호관 쪽 보도', x: 38.6, z: -59.9 },
  { id: 'plaza-hall2', name: '2호관 쪽 광장 모퉁이', x: 53, z: -59.4 },
  { id: 'plaza-hall1', name: '1호관 앞 광장', x: 56, z: -37.2 },
];
