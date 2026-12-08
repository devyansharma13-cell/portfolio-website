import type { Point } from './sheet';

export const sources = import.meta.glob<string>('./frames/*.webp', { eager: true, import: 'default', query: '?url' });
export const portraitFrames = new Map(Object.entries(sources).map(([path, url]) => [path.slice('./frames/'.length, -'.webp'.length), url]));

export const hairFrames = ['pink', 'blue', 'blonde'];
export const gazeFrames = [
  'right', 'ene', 'upright', 'nne', 'up', 'nnw', 'upleft', 'wnw',
  'left', 'wsw', 'downleft', 'ssw', 'down', 'sse', 'downright', 'ese',
];

export type Zone = 'hair' | 'brow' | 'leftEye' | 'rightEye' | 'nose' | 'mouth' | 'cheek' | 'chin';
export const hoverFrames: Partial<Record<Zone, string>> = { leftEye: 'winkl', rightEye: 'winkr', nose: 'cross', mouth: 'kiss' };
export const tapFrames: Partial<Record<Zone, string>> = { brow: 'angry', leftEye: 'ouch', rightEye: 'ouch', mouth: 'tongue', cheek: 'puff', chin: 'laugh' };

type Pose = {
  lean?: Point;
  jolt?: [u: number, v: number, dx: number, dy: number, radius?: number];
  fly?: Point;
  hand?: Point;
  grip?: 'hold' | 'release';
};
export type Cue = [frame: string, hold: number, pose?: Pose];

export const acts: Record<string, Cue[]> = {
  yawn: [['yawn1', 240], ['yawn2', 200], ['yawn', 900], ['yawn2', 130], ['yawn4', 700]],
  shifty: [['left', 520], ['right', 600], ['left', 400], ['rest', 260]],
  gum: [['gum1', 800], ['gum2', 460], ['gum3', 760], ['gumpop', 1300, { jolt: [0.52, 0.64, 0, -1.1, 0.3] }], ['deadpan', 700], ['laugh', 700]],
  fly: [
    ['rest', 620, { fly: [0.92, 0.2] }], ['rest', 680, { fly: [0.1, 0.32] }],
    ['rest', 640, { fly: [0.9, 0.66] }], ['rest', 600, { fly: [0.16, 0.62] }],
    ['rest', 520, { fly: [0.52, 0.57] }],
    ['cross', 950, { jolt: [0.52, 0.57, 0, 0.28, 0.05] }],
    ['whistle1', 340, { fly: [0.52, 0.3] }], ['deadpan', 480, { fly: [0.52, 0.57] }],
    ['cross', 560, { jolt: [0.52, 0.57, 0, 0.28, 0.05] }],
    ['whistle2', 620, { fly: [1.5, -0.35] }], ['smug', 600],
  ],
  flirt: [['smug', 520], ['winkr', 420], ['kiss', 560], ['hearts', 900], ['shy', 620]],
  roll: [['left', 200], ['wnw', 55], ['upleft', 55], ['nnw', 60], ['up', 140], ['nne', 60], ['upright', 55], ['ene', 55], ['right', 240], ['rest', 200], ['deadpan', 700]],
  sneeze: [
    ['sneeze1', 380], ['half', 120], ['sneeze1', 560],
    ['sneeze2', 300, { jolt: [0.52, 0.6, 0, 1.5, 0.34], lean: [0, 0.03] }],
    ['dizzy', 620], ['shy', 650],
  ],
  hair: [['pink', 950], ['blue', 850], ['blonde', 950], ['rest', 200]],
  tug: [
    ['downright', 760, { hand: [0.66, 0.59] }], ['shock', 240, { hand: [0.66, 0.59], grip: 'hold' }],
    ['ouch', 620, { hand: [0.95, 0.5] }], ['ouch', 240, { hand: [0.86, 0.56] }],
    ['ouch', 240, { hand: [0.98, 0.48] }], ['ouch', 260, { hand: [0.9, 0.52] }],
    ['dizzy', 1000, { hand: [1.4, 0.22], grip: 'release' }], ['angry', 620],
  ],
  cross: [['cross', 800], ['fish', 800], ['puff', 700, { jolt: [0.52, 0.6, 0, -0.25, 0.3] }], ['laugh', 800]],
  whistle: [['whistle1', 700], ['whistle2', 700], ['whistle1', 620], ['whistle2', 620]],
  doze: [
    ['half', 700, { lean: [0.006, 0.006] }], ['closed', 500, { lean: [0.012, 0.012] }],
    ['half', 340], ['closed', 1100, { lean: [0.02, 0.02] }], ['snore', 3400, { lean: [0.03, 0.03] }],
    ['shock', 650, { jolt: [0.52, 0.5, 0, -0.9, 0.3] }],
  ],
  cheeky: [['winkl', 340], ['tongue', 900], ['grin', 620]],
  wow: [['stars', 1000], ['grin', 640]],
  sad: [['raised', 500], ['cry', 1500], ['shy', 520]],
};

export function zoneAt(u: number, v: number): Zone {
  const side = (u - 0.52) / 0.23;
  const height = (v - 0.54) / 0.33;
  if (side * side + height * height > 1 || v < 0.32) return v > 0.72 ? 'chin' : 'hair';
  if (v < 0.428) return 'brow';
  if (Math.abs(v - 0.473) < 0.046 && u > 0.335 && u < 0.465) return 'leftEye';
  if (Math.abs(v - 0.473) < 0.046 && u > 0.55 && u < 0.69) return 'rightEye';
  if (Math.abs(u - 0.514) < 0.064 && v < 0.594) return 'nose';
  if (v > 0.598 && v < 0.693 && Math.abs(u - 0.521) < 0.112) return 'mouth';
  return v > 0.697 ? 'chin' : 'cheek';
}
