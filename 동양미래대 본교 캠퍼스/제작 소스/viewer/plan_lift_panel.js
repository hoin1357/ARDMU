function canvasMap(T, width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function buttonMap(T, floor, enabled) {
  return canvasMap(T, 96, 96, ctx => {
    const metal = ctx.createLinearGradient(10, 0, 80, 95);
    metal.addColorStop(0, '#d7dadb');
    metal.addColorStop(0.52, '#bec5c7');
    metal.addColorStop(1, '#abb2b5');
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, 96, 96);
    ctx.beginPath();
    ctx.arc(48, 48, 43, 0, Math.PI * 2);
    ctx.strokeStyle = enabled ? '#ffc761' : '#767e81';
    ctx.lineWidth = enabled ? 7 : 3;
    ctx.stroke();
    ctx.fillStyle = '#20292c';
    ctx.font = 'bold 51px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(floor), 48, 51);
  });
}

const facing = {N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0]};

export function addLiftPanel(T, level, cab, floors, activeFloors, current) {
  const [du, dv] = facing[(cab.entrySide || cab.face).toUpperCase()[0]];
  const span = du ? cab.h : cab.w;
  const depth = du ? cab.w : cab.h;
  const opening = cab.opening ?? Math.min(span - 0.31, 1.3);
  const shoulder = (span + opening) / 4;
  // Inside the right door jamb, with the face pointing back into the car.
  const u = cab.x + cab.w / 2 + du * (depth / 2 - 0.067) + dv * shoulder;
  const v = cab.y + cab.h / 2 + dv * (depth / 2 - 0.067) - du * shoulder;
  const at = level.nav.position([u, v, 0]);
  const inward = level.nav.position([u - du, v - dv, 0]);
  const mount = new T.Group();
  mount.name = 'Lift control panel ' + current + 'F';
  mount.position.set(at.x, at.y + 1.33, at.z);
  mount.rotation.y = Math.atan2(inward.x - at.x, inward.z - at.z);
  level.group.attach(mount);

  const plate = new T.MeshStandardMaterial({color: '#a5afaf', metalness: 0.45, roughness: 0.36});
  const rim = new T.MeshStandardMaterial({color: '#687476', metalness: 0.5, roughness: 0.32});
  const width = Math.min(0.28, (span - opening) / 2 - 0.035);
  const back = new T.Mesh(new T.BoxGeometry(width, 0.6, 0.012), plate);
  back.position.z = 0.006;
  mount.add(back);

  const display = canvasMap(T, 192, 92, ctx => {
    ctx.fillStyle = '#172022';
    ctx.fillRect(0, 0, 192, 92);
    ctx.fillStyle = '#ffbf69';
    ctx.font = 'bold 68px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(current), 96, 48);
  });
  const screen = new T.Mesh(new T.PlaneGeometry(width * 0.71, width * 0.34),
    new T.MeshBasicMaterial({map: display, toneMapped: false}));
  screen.position.set(0, 0.195, 0.013);
  mount.add(screen);

  const targets = [];
  const radius = width * 0.137;
  const bezel = new T.CylinderGeometry(radius + 0.003, radius + 0.005, 0.009, 24);
  bezel.rotateX(Math.PI / 2);
  const face = new T.CircleGeometry(radius, 24);
  floors.forEach((floor, index) => {
    const x = (index % 2 - 0.5) * width * 0.42;
    const y = -0.19 + Math.floor(index / 2) * 0.108;
    const base = new T.Mesh(bezel, rim);
    base.position.set(x, y, 0.017);
    mount.add(base);
    const enabled = activeFloors.includes(floor);
    const button = new T.Mesh(face, new T.MeshBasicMaterial({
      map: buttonMap(T, floor, enabled), toneMapped: false
    }));
    button.name = floor + '층';
    button.position.set(x, y, 0.022);
    mount.add(button);
    if (enabled) {
      button.userData.liftFloor = floor;
      targets.push(button);
    }
  });
  return targets;
}
