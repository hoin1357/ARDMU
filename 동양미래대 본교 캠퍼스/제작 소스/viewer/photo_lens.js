import stations from './photo_stations.json';
import profiles from './photo_lenses.json';

const profileByNumber = new Map();
for (const profile of profiles) {
  for (const number of profile.photos) profileByNumber.set(number, profile);
}

export function surveyFov(number, viewportAspect) {
  const lens = profileByNumber.get(Number(number));
  if (!lens || !(viewportAspect > 0)) return null;
  // Keep the photographed frame in view on both a wide monitor and a phone.
  const station=stations.optics[number];
  const sourceAspect=station?.aspect??(lens.width/lens.height);
  const verticalTangent = Math.tan((station?.vertical_fov??lens.verticalDegrees) * Math.PI / 360);
  return Math.atan(verticalTangent * Math.max(1, sourceAspect / viewportAspect)) * 360 / Math.PI;
}
