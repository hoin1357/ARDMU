import {isLibraryPhotoAShelfSet} from './photo_lib_onbit_a.js';
// Bounds are in the original video room's Blender coordinates (east, north, up).
// The library exporter batches by material. A single batch can hold unrelated
// walls, furniture and signs, so every selection also has a spatial bound.
const pendantPositions = [8.65, 10.15, 11.65, 13.15, 16.25, 17.7, 19.1, 20.55, 23.35, 24.65];

const northSofa = '온빛마루 북측 긴 패브릭 소파';
const southSofa = '온빛마루 남측 긴 패브릭 소파';
const lowShelf = '낮은 전면 진열 서가 (4칸×4단)';
const searchDesk = '민트 타일 정보검색대 + Apple iMac 2대';
const helloDesk = 'Hello 안내·대출·반납 데스크';

function fabricSofa(x, planY) {
  return {
    // The two opposing originals show their own arm cushions. The plan places
    // these rows east–west. Its mint bookcase partitions are built separately.
    match: /(?:sofa-edge|soft-gray|graphite|blush|denim)$/,
    box: [x - .49, -2.22, .008, x + .49, 2.24, 1.13],
    from: [x, .03, 0], to: [21.1, planY, 0],
    turn: 90, scale: [1, 6.2 / 4.32, 1],
  };
}

export const libraryVideoDetails = {
  'lib-1f': {
    room: 'lib-1f',
    // Video 00:15 looks across D-Study toward the three south-window bars.
    // The original shade and hanging stem meet the plan ceiling at 3.05 m.
    sets: pendantPositions.map(x => ({
      match: /(?:chrome|milk)$/,
      box: [-.18, 4.12, 1.84, .18, 4.48, 2.65],
      from: [0, 4.3, 2.64], to: [x, 8, 3.05], turn: 180,
    })),
    omitFurniture: [],
  },
  'lib-4f': {
    room: 'lib-4f',
    sets: [
      // 00:45.125–48.625: fit the 0.92 m-high counter to the visible end
      // beside the service opening. Its drawing supplies one set of vector
      // Hello letters. Keep the monitors at their photographed scale.
      {
        match: /(?:chalk|alloy|marble)$/,
        box: [2.60, 3.17, .008, 5.47, 3.80, .925],
        from: [4.04, 3.49, 0], to: [11.95, 17.8, 0], turn: 0,
        scale: [3.50 / 2.76, .85 / .53, 1],
      },
      {
        match: /(?:graphite|paper|sky-ink)$/,
        box: [3.12, 3.38, .925, 5.14, 3.61, 1.30],
        from: [4.04, 3.49, 0], to: [11.95, 17.8, 0], turn: 0,
      },
      fabricSofa(1.68, 6.75),
      fabricSofa(-1.68, 2.45),
      {
        // Older native crop: active plan now uses the photo-corrected sixteen cubbies.
        match: /(?:chalk|paper|blue|coral|green|plum|amber|denim|sky-ink)$/,
        box: [-1.44, 2.68, .045, 1.44, 3.21, 1.37],
        from: [0, 2.95, 0], to: [25.25, 4.6, 0], turn: -90,
      },
      {
        // The two separate displays, keyboards, monitor feet and mint bench
        // stand beside the tiled pillar. The pillar is already on the drawing.
        match: /(?:mint|alloy|chalk|black-glass|graphite)$/,
        box: [-4.76, 3.35, .009, -2.84, 4.00, 1.35],
        from: [-3.8, 3.69, 0], to: [28.4, 5.75, 0], turn: -90,
        scale: [2.5 / 1.9, .75 / .57, 1],
      },
    ].filter(s => !isLibraryPhotoAShelfSet(s)),
    omitFurniture: [helloDesk, northSofa, southSofa, lowShelf, searchDesk],
  },
};
