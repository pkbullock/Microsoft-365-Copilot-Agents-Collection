import { artworkColours, mixColour, textContrast, type JumperDesign, type TextWrap } from './DesignService';
import { copilotLogo } from './mediaCatalog';

/*
 * Renderer-agnostic knitted artwork. Each garment piece is a flat "panel" in texture space:
 * the body panel wraps all the way around the torso (front centre at x=1024, back centre at the
 * x=0/x=2048 seam) and each sleeve panel wraps around the arm (front centre at x=384, shoulder at
 * y=0, cuff at the bottom). The 2D flat lay shows the visible half of each panel and rotates the
 * sleeve panels to the chosen arm angle; the 3D view uses the same panels as wrap-around textures.
 */
export const BODY = { width: 2048, height: 1280, front: 1024, back: 0 } as const;
export const SLEEVE = { width: 768, height: 800, front: 384 } as const;
export const FONT_FAMILY = '"Segoe UI", Aptos, Calibri, Arial, sans-serif';
export const TEXT_SCALE = 4.6;

type GroupPrim = Extract<Prim, { kind: 'group' }>;
export type Prim =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: string; opacity?: number; rx?: number; testId?: string }
  | { kind: 'path'; d: string; fill?: string; stroke?: string; width?: number; opacity?: number; testId?: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; width?: number; opacity?: number }
  | { kind: 'text'; x: number; y: number; text: string; size: number; fill: string; outline: string; rotate?: number }
  | { kind: 'image'; href: string; x: number; y: number; w: number; h: number; testId?: string }
  | { kind: 'group'; x?: number; y?: number; rotate?: number; scale?: number; children: Prim[]; testId?: string; data?: Record<string, string> };

export interface Panels {
  readonly body: Prim[];
  readonly left: Prim[];
  readonly right: Prim[];
}

const n = (value: number): string => String(Math.round(value * 10) / 10);
const each = (width: number, step: number, offset: number, draw: (x: number) => string): string => {
  let d = '';
  for (let x = offset; x <= width + 0.01; x += step) d += draw(x);
  return d;
};
const diamond = (x: number, y: number, size: number): string =>
  `M${n(x)} ${n(y - size)}L${n(x + size)} ${n(y)}L${n(x)} ${n(y + size)}L${n(x - size)} ${n(y)}Z`;
const zigzag = (width: number, y: number, height: number, step: number): string => {
  let d = `M0 ${n(y + height)}`;
  for (let x = 0; x < width; x += step) d += `L${n(x + step / 2)} ${n(y)}L${n(x + step)} ${n(y + height)}`;
  return d;
};
const tree = (x: number, y: number, size: number): string =>
  `M${n(x)} ${n(y - size)}L${n(x + size * 0.62)} ${n(y - size * 0.1)}L${n(x - size * 0.62)} ${n(y - size * 0.1)}Z` +
  `M${n(x)} ${n(y - size * 0.55)}L${n(x + size * 0.85)} ${n(y + size * 0.55)}L${n(x - size * 0.85)} ${n(y + size * 0.55)}Z` +
  `M${n(x - size * 0.14)} ${n(y + size * 0.55)}h${n(size * 0.28)}v${n(size * 0.3)}h${n(-size * 0.28)}Z`;

export function snowflakePath(cx: number, cy: number, r: number): string {
  let d = '';
  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3 - Math.PI / 2;
    const at = (t: number, turn = 0, from?: [number, number]): [number, number] => [
      (from ? from[0] : cx) + Math.cos(angle + turn) * t,
      (from ? from[1] : cy) + Math.sin(angle + turn) * t
    ];
    const tip = at(r);
    d += `M${n(cx)} ${n(cy)}L${n(tip[0])} ${n(tip[1])}`;
    for (const [distance, length] of [[0.42, 0.3], [0.7, 0.2]]) {
      const base = at(r * distance);
      for (const turn of [-0.8, 0.8]) {
        const end = at(r * length, turn, base);
        d += `M${n(base[0])} ${n(base[1])}L${n(end[0])} ${n(end[1])}`;
      }
    }
  }
  return d;
}

const ribs = (x0: number, width: number, y: number, height: number, trim: string, testId: string): Prim[] => [
  { kind: 'rect', x: x0, y, w: width, h: height, fill: trim, testId },
  { kind: 'path', d: each(width, 12, 6, x => `M${n(x0 + x)} ${n(y + 6)}V${n(y + height)}`), stroke: mixColour(trim, '#000000', 0.28), width: 4, opacity: 0.55 },
  { kind: 'path', d: `M${x0} ${n(y + 3)}H${x0 + width}`, stroke: mixColour(trim, '#000000', 0.4), width: 6, opacity: 0.5 }
];

const glyphWidth = (character: string): number => {
  if (character === ' ') return 0.28;
  if (/[ijl.,:;!'|]/.test(character)) return 0.3;
  if (/[ftrI()\-]/.test(character)) return 0.4;
  if (/[mw]/.test(character)) return 0.86;
  if (/[MW@]/.test(character)) return 0.94;
  if (/[A-Z&]/.test(character)) return 0.68;
  if (/[0-9]/.test(character)) return 0.58;
  return 0.57;
};

/** Deterministic width estimate so the SVG and texture renderers fit wording identically. */
export function textWidth(text: string, size: number): number {
  return Array.from(text).reduce((sum, character) => sum + glyphWidth(character), 0) * size;
}

export interface TextItem { readonly text: string; readonly x: number; readonly y: number; readonly rotate: number }
export interface TextLayout { readonly size: number; readonly items: TextItem[] }

function wrapLines(text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  text.split(/\s+/).filter(Boolean).forEach(word => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && textWidth(candidate, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);
  return lines;
}

export function layoutText(text: string, requested: number, maxWidth: number, wrap: TextWrap, bandWidth: number, maxHeight = Infinity): TextLayout {
  const trimmed = text.trim();
  if (!trimmed) return { size: requested, items: [] };
  if (wrap === 'around') {
    const unit = textWidth(`${trimmed} • `, 1);
    const size = Math.min(requested, bandWidth / unit);
    // An even repeat count puts whole words at both the front centre and the back seam.
    const count = Math.max(2, Math.floor(bandWidth / (unit * size) / 2) * 2);
    const fitted = Math.min(size, bandWidth / count / unit);
    const step = bandWidth / count;
    const items: TextItem[] = [];
    for (let index = 0; index <= count; index++) items.push({ text: trimmed, x: step * index, y: 0, rotate: 0 });
    for (let index = 0; index < count; index++) items.push({ text: '•', x: step * (index + 0.5), y: 0, rotate: 0 });
    return { size: fitted, items };
  }
  if (wrap === 'wrap') {
    let size = requested;
    let lines = wrapLines(trimmed, size, maxWidth * 0.8);
    for (let attempt = 0; attempt < 40 && (lines.length > 3 || lines.length * size * 1.1 > maxHeight || lines.some(line => textWidth(line, size) > maxWidth)); attempt++) {
      size *= 0.93;
      lines = wrapLines(trimmed, size, maxWidth * 0.8);
    }
    return { size, items: lines.map((line, index) => ({ text: line, x: 0, y: (index - (lines.length - 1) / 2) * size * 1.1, rotate: 0 })) };
  }
  if (wrap === 'arch') {
    const size = Math.min(requested, maxWidth * 1.05 / textWidth(trimmed, 1));
    const radius = maxWidth * 0.95;
    const total = textWidth(trimmed, size);
    const sag = radius * (1 - Math.cos(total / 2 / radius));
    let cursor = 0;
    return {
      size,
      items: Array.from(trimmed).map(character => {
        const width = textWidth(character, size);
        const angle = (cursor + width / 2 - total / 2) / radius;
        cursor += width;
        return { text: character, x: radius * Math.sin(angle), y: radius * (1 - Math.cos(angle)) - sag / 2, rotate: angle * 180 / Math.PI };
      })
    };
  }
  return { size: Math.min(requested, maxWidth / textWidth(trimmed, 1)), items: [{ text: trimmed, x: 0, y: 0, rotate: 0 }] };
}

/** Half the extent of the wording across (or, rotated on a sleeve, along) its baseline. */
function textHalfHeight(design: JumperDesign, maxWidth: number, bandWidth: number, maxHeight: number): number {
  const layout = layoutText(design.text, design.textSize * TEXT_SCALE, maxWidth, design.textWrap, bandWidth, maxHeight);
  const lines = design.textWrap === 'around' ? 1 : layout.items.length;
  return (lines * layout.size * 1.1) / 2 + (design.textWrap === 'arch' ? layout.size * 0.6 : 0);
}

/** Applies a -100..100 vertical nudge (positive is higher) and keeps the item inside [top, bottom]. */
export function nudge(y: number, offset: number, travel: number, half: number, top: number, bottom: number): number {
  const min = top + half;
  const max = bottom - half;
  const target = y - offset / 100 * travel;
  return min > max ? (top + bottom) / 2 : Math.max(min, Math.min(max, target));
}

// Usable body area between the collar and the ribbed hem, and along the sleeve between shoulder and cuff.
export const BODY_AREA = { top: 150, bottom: 1160, travel: 420 } as const;
export const SLEEVE_AREA = { top: 70, bottom: 685, travel: 260 } as const;

function textGroup(design: JumperDesign, x: number, y: number, maxWidth: number, bandWidth: number, rotate: number, maxHeight: number): GroupPrim {
  const layout = layoutText(design.text, design.textSize * TEXT_SCALE, maxWidth, design.textWrap, bandWidth, maxHeight);
  const outline = mixColour(design.textColour, design.textColour === design.colour ? '#FFFFFF' : '#000000', 0.45);
  return {
    kind: 'group',
    x: design.textWrap === 'around' ? 0 : x,
    y,
    rotate: design.textWrap === 'around' ? 0 : rotate,
    testId: 'jumper-text',
    data: { text: design.text, size: String(design.textSize), placement: design.textPlacement, wrap: design.textWrap, fill: design.textColour },
    children: layout.items.map(item => ({
      kind: 'text', x: item.x, y: item.y, rotate: item.rotate, text: item.text, size: layout.size, fill: design.textColour, outline
    }))
  };
}

const pixels = (rows: string[], palette: Record<string, string>, size: number, ox: number, oy: number): Prim[] => {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => Array.from(row).forEach((key, x) => {
    if (!palette[key]) return;
    paths[key] = (paths[key] || '') + `M${n(ox + x * size)} ${n(oy + y * size)}h${n(size + 0.6)}v${n(size + 0.6)}h${n(-size - 0.6)}Z`;
  }));
  return Object.keys(paths).map(key => ({ kind: 'path', d: paths[key], fill: palette[key] }));
};

const chomper = [
  '.......WW....',
  '.....RRRW....',
  '...RRRRRR....',
  '..WWWWWWWWW..',
  '....YYYYY....',
  '..YYYYYYYYY..',
  '.YYYYYYYYYYY.',
  '.YYYYYKKYYY..',
  'YYYYYYKKYY...',
  'YYYYYYYYY....',
  'YYYYYYY......',
  'YYYYYYYYY....',
  'YYYYYYYYYY...',
  '.YYYYYYYYYY..',
  '.YYYYYYYYYYY.',
  '..YYYYYYYYY..',
  '....YYYYY....'
];
const ghost = [
  '.....GGGG.....',
  '...GGGGGGGG...',
  '..GGGGGGGGGG..',
  '.GGGWWGGGGWWG.',
  '.GGWWWWGGWWWW.',
  '.GGWWBBGGWWBB.',
  'GGGWWBBGGWWBBG',
  'GGGGWWGGGGWWGG',
  'GGGGGGGGGGGGGG',
  'GGGGGGGGGGGGGG',
  'GGGGGGGGGGGGGG',
  'GGGGGGGGGGGGGG',
  'GG.GGG..GGG.GG',
  'G...GG..GG...G'
];

function chomperScene(design: JumperDesign, cx: number, cy: number, width: number): Prim {
  const columns = 62;
  const rowsHigh = 21;
  const size = width / columns;
  const ox = cx - width / 2;
  const oy = cy - rowsHigh * size / 2;
  const cream = artworkColours.thread;
  const dots = [17, 21, 25].map(x => `M${n(ox + x * size)} ${n(oy + 12 * size)}h${n(size * 2)}v${n(size * 2)}h${n(-size * 2)}Z`).join('') +
    `M${n(ox + 28.5 * size)} ${n(oy + 11 * size)}h${n(size * 4)}v${n(size * 4)}h${n(-size * 4)}Z`;
  return {
    kind: 'group',
    testId: 'chomper',
    children: [
      { kind: 'rect', x: ox - size, y: oy - size, w: width + size * 2, h: rowsHigh * size + size * 2, fill: mixColour(design.colour, '#000000', 0.35), opacity: 0.55, rx: size * 2 },
      { kind: 'path', d: `M${n(ox - size)} ${n(oy - size * 0.5)}H${n(ox + width + size)}M${n(ox - size)} ${n(oy + rowsHigh * size + size * 0.5)}H${n(ox + width + size)}`, stroke: artworkColours.maze, width: size * 1.1 },
      ...pixels(chomper, { Y: artworkColours.chomper, K: artworkColours.eye, R: artworkColours.ghostRed, W: cream }, size, ox + size, oy + size * 2),
      { kind: 'path', d: dots, fill: cream },
      ...pixels(ghost, { G: artworkColours.ghostRed, W: cream, B: artworkColours.maze }, size, ox + 33 * size, oy + 5 * size),
      ...pixels(ghost, { G: artworkColours.ghostIce, W: cream, B: artworkColours.maze }, size, ox + 48 * size, oy + 5 * size)
    ]
  };
}

function snowflakeMotif(design: JumperDesign, cx: number, cy: number, size: number): Prim {
  const light = textContrast({ colour: design.colour, textColour: '#FFFFFF' }) < 2;
  const main = light ? artworkColours.eye : artworkColours.thread;
  const r = size / 2;
  let hexagon = '';
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3;
    hexagon += `${index ? 'L' : 'M'}${n(cx + Math.cos(angle) * r * 0.16)} ${n(cy + Math.sin(angle) * r * 0.16)}`;
  }
  return {
    kind: 'group',
    testId: 'snowflake-motif',
    children: [
      { kind: 'path', d: snowflakePath(cx, cy, r), stroke: main, width: r * 0.09 },
      { kind: 'group', x: cx, y: cy, rotate: 30, children: [{ kind: 'path', d: snowflakePath(0, 0, r * 0.55), stroke: '#9BD8EE', width: r * 0.05 }] },
      { kind: 'path', d: `${hexagon}Z`, fill: main },
      { kind: 'circle', cx, cy, r: r * 0.07, fill: '#9BD8EE' }
    ]
  };
}

function reindeer(design: JumperDesign, cx: number, cy: number, size: number): Prim {
  const { antler, eye, nose, thread } = artworkColours;
  return {
    kind: 'group', x: cx, y: cy, scale: size / 130, testId: 'reindeer',
    children: [{
      kind: 'group', x: -260, y: -312,
      children: [
        { kind: 'path', d: 'M241 300L219 276L216 251M219 273L202 264M225 282L230 260M279 300L301 276L304 251M301 273L318 264M295 282L290 260', stroke: antler, width: 8 },
        { kind: 'circle', cx: 217, cy: 253, r: 6, fill: '#2E7D4F' }, { kind: 'circle', cx: 226, cy: 258, r: 5, fill: '#2E7D4F' }, { kind: 'circle', cx: 222, cy: 250, r: 3.5, fill: nose },
        { kind: 'path', d: 'M234 307Q208 282 212 308Q216 320 234 321M286 307Q312 282 308 308Q304 320 286 321', fill: antler },
        { kind: 'path', d: 'M231 305Q218 294 220 309Q222 316 231 316M289 305Q302 294 300 309Q298 316 289 316', fill: '#F2B7A8' },
        { kind: 'path', d: 'M235 298Q260 285 285 298L281 337Q277 361 260 362Q243 361 239 337Z', fill: design.trimColour === design.colour ? thread : design.trimColour },
        { kind: 'path', d: 'M244 360Q260 372 276 360L282 372Q260 384 238 372Z', fill: design.accentColour },
        { kind: 'circle', cx: 260, cy: 345, r: 15, fill: antler },
        { kind: 'circle', cx: 249, cy: 320, r: 3.8, fill: eye }, { kind: 'circle', cx: 271, cy: 320, r: 3.8, fill: eye },
        { kind: 'circle', cx: 250.2, cy: 318.8, r: 1.2, fill: thread }, { kind: 'circle', cx: 272.2, cy: 318.8, r: 1.2, fill: thread },
        { kind: 'circle', cx: 244, cy: 333, r: 4, fill: '#F2A0A0', opacity: 0.6 }, { kind: 'circle', cx: 276, cy: 333, r: 4, fill: '#F2A0A0', opacity: 0.6 },
        { kind: 'circle', cx: 260, cy: 339, r: 8, fill: nose }, { kind: 'circle', cx: 257, cy: 336, r: 2.4, fill: thread, opacity: 0.8 },
        { kind: 'path', d: 'M253 350Q260 356 267 350', stroke: eye, width: 2 }
      ]
    }]
  };
}

function motifPrim(design: JumperDesign, cx: number, cy: number, base: number): Prim | undefined {
  const size = base * design.imageSize / 100;
  switch (design.motif) {
    case 'reindeer': return reindeer(design, cx, cy, size);
    case 'chomper': return chomperScene(design, cx, cy, size * 1.4);
    case 'snowflake': return snowflakeMotif(design, cx, cy, size);
    case 'copilot': return { kind: 'image', href: copilotLogo.dataUrl, x: cx - size / 2, y: cy - size / 2, w: size, h: size, testId: 'copilot-logo' };
    case 'custom': return design.image ? { kind: 'image', href: design.image.dataUrl, x: cx - size / 2, y: cy - size / 2, w: size, h: size, testId: 'front-image' } : undefined;
    default: return undefined;
  }
}

function bauble(x: number, top: number, cy: number, r: number, colour: string, stripe: string): Prim[] {
  return [
    { kind: 'path', d: `M${x} ${top}V${n(cy - r - 10)}`, stroke: artworkColours.thread, width: 4 },
    { kind: 'path', d: `M${n(x - 14)} ${n(top + 2)}q14 -16 14 0q0 -16 14 0`, stroke: artworkColours.gold, width: 5 },
    { kind: 'rect', x: x - r * 0.28, y: cy - r - 12, w: r * 0.56, h: 14, fill: artworkColours.gold, rx: 3 },
    { kind: 'circle', cx: x, cy, r, fill: colour },
    { kind: 'path', d: `M${n(x - r)} ${n(cy)}` + Array.from({ length: 6 }, (_, index) => `L${n(x - r + (index + 0.5) * r / 3)} ${n(cy + (index % 2 ? 8 : -8))}`).join('') + `L${n(x + r)} ${n(cy)}`, stroke: stripe, width: 6 },
    { kind: 'circle', cx: x - r * 0.35, cy: cy - r * 0.38, r: r * 0.22, fill: '#FFFFFF', opacity: 0.4 }
  ];
}

interface Flake { readonly x: number; readonly y: number; readonly r: number }

const line = (width: number, y: number, colour: string, weight: number): Prim =>
  ({ kind: 'path', d: `M0 ${n(y)}H${width}`, stroke: colour, width: weight });

/** A row of single knitted stitches, the "peerie" dots between fair-isle bands. */
const peerie = (width: number, y: number, step: number, size: number, colour: string, offset = step / 2): Prim =>
  ({ kind: 'path', d: each(width, step, offset, x => diamond(x, y, size)), fill: colour });

/** Staggered field of tiny stitched diamonds that leaves room around the large snowflakes. */
function seedField(width: number, top: number, bottom: number, stepX: number, stepY: number, size: number, flakes: Flake[]): string {
  let d = '';
  let row = 0;
  for (let y = top; y <= bottom; y += stepY, row++) {
    d += each(width, stepX, row % 2 ? stepX / 2 : 0, x => {
      const clear = flakes.every(flake => {
        const dx = Math.min(Math.abs(x - flake.x), width - Math.abs(x - flake.x));
        return Math.hypot(dx, y - flake.y) > flake.r + size * 3;
      });
      return clear && x < width - 0.01 ? diamond(x, y, size) : '';
    });
  }
  return d;
}

/** Repeats a flake across the seam so it stays whole when the panel wraps around. */
const flakePaths = (width: number, flakes: Flake[]): string => flakes.map(flake =>
  snowflakePath(flake.x, flake.y, flake.r) + (flake.x - flake.r < 0 ? snowflakePath(flake.x + width, flake.y, flake.r) : '') +
  (flake.x + flake.r > width ? snowflakePath(flake.x - width, flake.y, flake.r) : '')).join('');

const treeRow = (width: number, y: number, step: number, size: number, trim: string, accent: string): Prim[] => [
  { kind: 'path', d: each(width, step, step / 2, x => tree(x, y, size)), fill: trim },
  { kind: 'path', d: each(width, step, step / 2, x => diamond(x, y + size * 0.15, size * 0.16)), fill: accent },
  { kind: 'path', d: each(width, step, 0, x => diamond(x, y + size * 0.3, size * 0.2)), fill: accent }
];

// Body repeats divide BODY.width (2048) and sleeve repeats divide SLEEVE.width (768) so every band tiles seamlessly.
const BODY_FLAKES: Flake[] = [
  { x: BODY.front - 320, y: 610, r: 66 }, { x: BODY.front + 320, y: 610, r: 66 },
  { x: BODY.front - 576, y: 800, r: 50 }, { x: BODY.front + 576, y: 800, r: 50 },
  { x: BODY.front - 832, y: 560, r: 60 }, { x: BODY.front + 832, y: 560, r: 60 },
  { x: 0, y: 780, r: 54 }
];

function bodyFairIsle(design: JumperDesign): Prim {
  const { width: W } = BODY;
  const trim = design.trimColour;
  const accent = design.accentColour;
  return {
    kind: 'group', testId: 'fair-isle', children: [
      // Yoke band under the collar.
      line(W, 150, accent, 14), peerie(W, 168, 25.6, 5, trim), line(W, 186, trim, 10),
      { kind: 'path', d: zigzag(W, 204, 22, 51.2) + zigzag(W, 302, 22, 51.2), stroke: trim, width: 8 },
      { kind: 'path', d: each(W, 102.4, 0, x => diamond(x, 263, 30)), fill: trim },
      { kind: 'path', d: each(W, 102.4, 0, x => diamond(x, 263, 13)), fill: accent },
      { kind: 'path', d: each(W, 102.4, 51.2, x => diamond(x, 263, 9)), fill: accent },
      line(W, 342, trim, 10), peerie(W, 360, 25.6, 5, accent), line(W, 378, accent, 14),
      // Seeded field with big snowflakes framing the front artwork.
      { kind: 'path', d: seedField(W, 420, 920, 51.2, 46, 6, BODY_FLAKES), fill: trim },
      { kind: 'path', d: flakePaths(W, BODY_FLAKES), stroke: trim, width: 11 },
      { kind: 'path', d: BODY_FLAKES.map(flake => diamond(flake.x, flake.y, flake.r * 0.14)).join(''), fill: accent },
      // Hem band: teeth, stripes and a row of trees.
      { kind: 'path', d: zigzag(W, 948, 18, 25.6), stroke: trim, width: 6 },
      line(W, 984, accent, 14), peerie(W, 1002, 25.6, 5, trim),
      ...treeRow(W, 1058, 102.4, 40, trim, accent),
      line(W, 1112, accent, 14),
      { kind: 'path', d: zigzag(W, 1128, 18, 25.6), stroke: trim, width: 6 },
      line(W, 1158, trim, 8)
    ]
  };
}

function bodySnowflakes(design: JumperDesign): Prim {
  const { width: W } = BODY;
  const rows = [170, 330, 490, 650, 810, 970, 1110];
  const flakes: Flake[] = [];
  rows.forEach((y, index) => {
    for (let x = index % 2 ? 102.4 : 0; x < W; x += 204.8) flakes.push({ x, y, r: index % 2 ? 36 : 48 });
  });
  return {
    kind: 'group', testId: 'snowflakes', children: [
      { kind: 'path', d: seedField(W, 130, 1140, 51.2, 40, 5, flakes), fill: design.trimColour, opacity: 0.85 },
      { kind: 'path', d: flakePaths(W, flakes), stroke: design.trimColour, width: 8 },
      { kind: 'path', d: flakes.map(flake => diamond(flake.x, flake.y, flake.r * 0.18)).join(''), fill: design.accentColour }
    ]
  };
}

const SLEEVE_FLAKES: Flake[] = [0, 192, 384, 576].map((x, index) => ({ x, y: index % 2 ? 400 : 330, r: 48 }));

function sleeveFairIsle(design: JumperDesign): Prim {
  const { width: W } = SLEEVE;
  const trim = design.trimColour;
  const accent = design.accentColour;
  return {
    kind: 'group', testId: 'sleeve-fair-isle', children: [
      // Upper-arm band.
      line(W, 118, trim, 8), peerie(W, 133, 24, 4.5, accent), line(W, 148, accent, 12),
      { kind: 'path', d: each(W, 96, 0, x => diamond(x, 182, 22)), fill: trim },
      { kind: 'path', d: each(W, 96, 0, x => diamond(x, 182, 9)), fill: accent },
      { kind: 'path', d: each(W, 96, 48, x => diamond(x, 182, 7)), fill: trim },
      line(W, 216, accent, 12), peerie(W, 231, 24, 4.5, trim), line(W, 246, trim, 8),
      // Snowflakes and seeded stitches down the arm.
      { kind: 'path', d: seedField(W, 280, 452, 48, 40, 5, SLEEVE_FLAKES), fill: trim },
      { kind: 'path', d: flakePaths(W, SLEEVE_FLAKES), stroke: trim, width: 9 },
      { kind: 'path', d: SLEEVE_FLAKES.map(flake => diamond(flake.x, flake.y, 7)).join(''), fill: accent },
      // Cuff bands: stripes, trees and a row of stitched flowers.
      line(W, 476, trim, 8), peerie(W, 490, 24, 4.5, accent), line(W, 504, accent, 12),
      ...treeRow(W, 552, 96, 30, trim, accent),
      line(W, 598, accent, 12),
      { kind: 'path', d: each(W, 48, 24, x => diamond(x, 632, 15)), fill: trim },
      { kind: 'path', d: each(W, 48, 24, x => diamond(x, 632, 5.5)), fill: accent },
      line(W, 664, trim, 8),
      { kind: 'path', d: zigzag(W, 672, 12, 24), stroke: trim, width: 5 }
    ]
  };
}

function sleeveSnowflakes(design: JumperDesign): Prim {
  const { width: W } = SLEEVE;
  const flakes: Flake[] = [];
  [130, 270, 410, 550].forEach((y, index) => {
    for (let x = index % 2 ? 64 : 0; x < W; x += 128) flakes.push({ x, y, r: index % 2 ? 26 : 32 });
  });
  return {
    kind: 'group', testId: 'sleeve-snowflakes', children: [
      { kind: 'path', d: seedField(W, 100, 660, 48, 36, 4.5, flakes), fill: design.trimColour, opacity: 0.85 },
      { kind: 'path', d: flakePaths(W, flakes), stroke: design.trimColour, width: 6 },
      { kind: 'path', d: flakes.map(flake => diamond(flake.x, flake.y, flake.r * 0.18)).join(''), fill: design.accentColour }
    ]
  };
}

export function buildBody(design: JumperDesign): Prim[] {
  const { width: W, height: H, front: FX } = BODY;
  const trim = design.trimColour;
  const accent = design.accentColour;
  const prims: Prim[] = [{ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: design.colour, testId: 'fabric' }];
  if (design.pattern === 'fair-isle') prims.push(bodyFairIsle(design));
  else if (design.pattern === 'snowflakes') prims.push(bodySnowflakes(design));
  prims.push(...ribs(0, W, 1170, H - 1170, trim, 'trim'));
  if (design.baubles) {
    prims.push({
      kind: 'group', testId: 'baubles', children: [
        ...bauble(FX - 400, design.pattern === 'fair-isle' ? 384 : 250, 470, 44, trim, accent),
        ...bauble(FX + 400, design.pattern === 'fair-isle' ? 384 : 250, 430, 38, accent, trim)
      ]
    });
  }
  const placements = { front: { x: FX, y: 730, base: 380 }, badge: { x: FX + 270, y: 470, base: 150 }, back: { x: 0, y: 720, base: 380 } };
  const spot = placements[design.motifPlacement];
  const motifHalf = spot.base * design.imageSize / 100 * (design.motif === 'chomper' ? 0.45 : 0.5);
  const motifY = nudge(spot.y, design.imageOffset, BODY_AREA.travel, motifHalf, BODY_AREA.top, BODY_AREA.bottom);
  const motif = motifPrim(design, spot.x, motifY, spot.base);
  if (motif) prims.push(motif);
  if (motif && design.motifPlacement === 'back') prims.push({ kind: 'group', x: W, children: [motif] });
  const textSpots = { chest: { x: FX, y: 440 }, centre: { x: FX, y: 720 }, hem: { x: FX, y: 950 }, back: { x: 0, y: 470 } } as const;
  if (design.text && design.textPlacement in textSpots) {
    const spotText = textSpots[design.textPlacement as keyof typeof textSpots];
    const half = textHalfHeight(design, 680, W, 200);
    const group = textGroup(design, spotText.x, nudge(spotText.y, design.textOffset, BODY_AREA.travel, half, BODY_AREA.top, BODY_AREA.bottom), 680, W, 0, 200);
    prims.push(group);
    if (design.textPlacement === 'back' && design.textWrap !== 'around') prims.push({ kind: 'group', x: W, children: [{ ...group, testId: undefined }] });
  }
  return prims;
}

export function buildSleeve(design: JumperDesign, side: 'left' | 'right'): Prim[] {
  const { width: W, height: H, front: SX } = SLEEVE;
  const trim = design.trimColour;
  const prims: Prim[] = [{ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: design.colour }];
  if (design.pattern === 'fair-isle') prims.push(sleeveFairIsle(design));
  else if (design.pattern === 'snowflakes') prims.push(sleeveSnowflakes(design));
  prims.push(...ribs(0, W, 690, H - 690, trim, `${side}-cuff`));
  if (design.text && design.textPlacement === `${side}-sleeve`) {
    const sleeveDesign = design.textWrap === 'arch' ? { ...design, textWrap: 'single' as const } : design;
    const layout = layoutText(sleeveDesign.text, sleeveDesign.textSize * TEXT_SCALE, 540, sleeveDesign.textWrap, W, 300);
    // Sleeve wording runs along the arm, so its length (not its line height) limits how far it can move.
    const half = sleeveDesign.textWrap === 'around' ? layout.size * 0.55 : Math.max(...layout.items.map(item => textWidth(item.text, layout.size))) / 2;
    const y = nudge(380, design.textOffset, SLEEVE_AREA.travel, half, SLEEVE_AREA.top, SLEEVE_AREA.bottom);
    prims.push(textGroup(sleeveDesign, SX, y, 540, W, side === 'right' ? 90 : -90, 300));
  }
  return prims;
}

export function buildPanels(design: JumperDesign): Panels {
  return { body: buildBody(design), left: buildSleeve(design, 'left'), right: buildSleeve(design, 'right') };
}

export function motifThumbnail(design: JumperDesign, motif: JumperDesign['motif']): Prim[] {
  const prim = motifPrim({ ...design, motif, imageSize: 100 }, 100, 100, motif === 'chomper' ? 130 : 150);
  return [{ kind: 'rect', x: 0, y: 0, w: 200, h: 200, fill: design.colour }, ...(prim ? [prim] : [])];
}
