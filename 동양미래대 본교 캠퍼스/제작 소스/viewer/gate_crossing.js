// Outdoor endpoints in the same Y-up metre frame as the exported walk surfaces.
// The public entrances are pictured on page 9 of the school's accessibility guide.
// The game skips the interior between them.
const pairs = [
  [
    {area:'hqstreet', label:'1호관 1층 남문', x:39.18, y:.03, z:-10.35, yaw:Math.PI},
    {area:'main', label:'1호관 4층 잔디광장', x:55.4, y:13.52, z:-28.8, yaw:0}
  ],
  [
    {area:'h8street', label:'8호관 1층 서문', x:-105.0, y:-.75, z:-39.05, yaw:Math.PI-.22, radius:1.6},
    {area:'h8', label:'8호관 운동장층 현관', x:-84.9, y:12.54, z:-34.55, yaw:Math.PI/2+.20}
  ]
];

export function gateDestination(position) {
  for (const pair of pairs) {
    for (const [index, gate] of pair.entries()) {
      if (Math.abs(position.y-gate.y) < .8 && Math.hypot(position.x-gate.x,position.z-gate.z) <= (gate.radius??2.5)) {
        return pair[1-index];
      }
    }
  }
  return null;
}
