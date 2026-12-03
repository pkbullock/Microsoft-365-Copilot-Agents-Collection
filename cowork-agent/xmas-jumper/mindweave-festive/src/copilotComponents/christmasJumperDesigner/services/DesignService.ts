import type { IChristmasJumperDesignerCopilotComponentProperties } from '../ChristmasJumperDesignerCopilotComponentProperties';

export const garmentColours = [
  { name: 'Christmas red', value: '#B82035', alias: 'red' },
  { name: 'Ice blue', value: '#9BD8EE', alias: 'ice blue' },
  { name: 'Evergreen', value: '#176247', alias: 'green' },
  { name: 'Winter cream', value: '#FFF4DB', alias: 'cream' },
  { name: 'Midnight', value: '#192C46', alias: 'midnight' }
] as const;

export const artworkColours = {
  antler: '#DCAE74',
  eye: '#192C46',
  nose: '#B82035',
  thread: '#FFF4DB',
  chomper: '#F6C31C',
  ghostRed: '#E2283B',
  ghostIce: '#7FD3F0',
  maze: '#2C4FD8',
  gold: '#E8B04B'
} as const;

export const patterns = ['fair-isle', 'snowflakes', 'plain'] as const;
export const motifs = ['none', 'reindeer', 'chomper', 'snowflake', 'copilot', 'custom'] as const;
export const textPlacements = ['chest', 'centre', 'hem', 'back', 'left-sleeve', 'right-sleeve'] as const;
export const textWraps = ['single', 'wrap', 'arch', 'around'] as const;
export const motifPlacements = ['front', 'badge', 'back'] as const;

export type Pattern = typeof patterns[number];
export type Motif = typeof motifs[number];
export type TextPlacement = typeof textPlacements[number];
export type TextWrap = typeof textWraps[number];
export type MotifPlacement = typeof motifPlacements[number];

export const motifLabels: Record<Motif, string> = {
  none: 'No artwork',
  reindeer: 'Reindeer',
  chomper: 'Arcade chomper',
  snowflake: 'Snowflake',
  copilot: 'Microsoft 365 Copilot',
  custom: 'Your image'
};
export const placementLabels: Record<TextPlacement, string> = {
  chest: 'Across the chest',
  centre: 'Centre front',
  hem: 'Above the hem',
  back: 'On the back',
  'left-sleeve': 'Down the left sleeve',
  'right-sleeve': 'Down the right sleeve'
};
export const wrapLabels: Record<TextWrap, string> = {
  single: 'Single line',
  wrap: 'Wrap onto lines',
  arch: 'Arched',
  around: 'All the way around'
};
export const motifPlacementLabels: Record<MotifPlacement, string> = {
  front: 'Centre front',
  badge: 'Chest badge',
  back: 'Centre back'
};

export interface FrontImage {
  readonly dataUrl: string;
  readonly name: string;
}

export interface JumperDesign {
  readonly colour: string;
  readonly trimColour: string;
  readonly accentColour: string;
  readonly text: string;
  readonly textColour: string;
  readonly textSize: number;
  readonly textPlacement: TextPlacement;
  readonly textWrap: TextWrap;
  /** Vertical nudge from the placement's default spot: -100 (lower) to 100 (higher). */
  readonly textOffset: number;
  readonly baubles: boolean;
  readonly motif: Motif;
  readonly motifPlacement: MotifPlacement;
  readonly imageSize: number;
  /** Vertical nudge from the placement's default spot: -100 (lower) to 100 (higher). */
  readonly imageOffset: number;
  readonly pattern: Pattern;
  readonly armAngle: number;
  readonly image?: FrontImage;
}

export interface IDesignService {
  getSnapshot: () => JumperDesign;
  subscribe: (listener: () => void) => () => void;
  update: (patch: Partial<JumperDesign>) => void;
  restore: (design: JumperDesign) => void;
  reset: () => void;
}

const pick = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  options.includes(value as T) ? value as T : fallback;
const clamp = (value: number, min: number, max: number, fallback: number): number =>
  Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
const cleanText = (value: string): string => value.replace(/[\r\n\t]/g, ' ').slice(0, 40);

export function normaliseColour(value: string | undefined, fallback: string): string {
  const colour = value?.trim().toLowerCase().replace(/-/g, ' ');
  const preset = garmentColours.find(item => item.alias === colour || item.name.toLowerCase() === colour);
  return preset?.value || (colour && /^#[0-9a-f]{6}$/i.test(colour) ? colour.toUpperCase() : fallback);
}

export function colourName(value: string): string {
  return garmentColours.find(item => item.value === value)?.name || value;
}

export function defaultAccent(colour: string): string {
  if (colour === '#176247') return '#B82035';
  if (colour === '#192C46') return '#9BD8EE';
  return '#176247';
}

export function mixColour(hex: string, target: string, amount: number): string {
  const channel = (value: string, index: number): number => parseInt(value.slice(index, index + 2), 16);
  return '#' + [1, 3, 5].map(index => {
    const mixed = Math.round(channel(hex, index) + (channel(target, index) - channel(hex, index)) * amount);
    return mixed.toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}

export function normaliseInputs(inputs: IChristmasJumperDesignerCopilotComponentProperties): JumperDesign {
  const colour = normaliseColour(inputs.colour, garmentColours[0].value);
  return {
    colour,
    trimColour: normaliseColour(inputs.trimColour, garmentColours[3].value),
    accentColour: defaultAccent(colour),
    text: cleanText(inputs.text ?? 'Merry & bright'),
    textColour: normaliseColour(inputs.textColour, garmentColours[3].value),
    textSize: 24,
    textPlacement: pick(textPlacements, inputs.textPlacement, 'chest'),
    textWrap: pick(textWraps, inputs.textWrap, 'single'),
    textOffset: 0,
    baubles: inputs.baubles ?? true,
    motif: pick(motifs.filter(item => item !== 'custom'), inputs.motif, 'reindeer'),
    motifPlacement: 'front',
    imageSize: 100,
    imageOffset: 0,
    pattern: pick(patterns, inputs.pattern, 'fair-isle'),
    armAngle: 55
  };
}

export class MockDesignService implements IDesignService {
  private _draft: JumperDesign;
  private readonly _initial: JumperDesign;
  private readonly _listeners = new Set<() => void>();

  public constructor(inputs: IChristmasJumperDesignerCopilotComponentProperties = {}) {
    this._initial = Object.freeze(normaliseInputs(inputs));
    this._draft = this._initial;
  }

  public getSnapshot = (): JumperDesign => this._draft;

  public subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener);
    return () => { this._listeners.delete(listener); };
  };

  public update = (patch: Partial<JumperDesign>): void => {
    const next = { ...this._draft, ...patch };
    const previous = this._draft;
    const motif = pick(motifs, next.motif, previous.motif);
    const colour = normaliseColour(next.colour, previous.colour);
    const accentFollowsFabric = patch.accentColour === undefined && previous.accentColour === defaultAccent(previous.colour);
    this._draft = Object.freeze({
      ...next,
      colour,
      trimColour: normaliseColour(next.trimColour, previous.trimColour),
      accentColour: accentFollowsFabric ? defaultAccent(colour) : normaliseColour(next.accentColour, previous.accentColour),
      textColour: normaliseColour(next.textColour, previous.textColour),
      text: cleanText(next.text),
      textSize: clamp(next.textSize, 14, 32, previous.textSize),
      textPlacement: pick(textPlacements, next.textPlacement, previous.textPlacement),
      textWrap: pick(textWraps, next.textWrap, previous.textWrap),
      textOffset: clamp(next.textOffset, -100, 100, previous.textOffset),
      motif: motif === 'custom' && !next.image ? this._initial.motif : motif,
      motifPlacement: pick(motifPlacements, next.motifPlacement, previous.motifPlacement),
      imageSize: clamp(next.imageSize, 60, 140, previous.imageSize),
      imageOffset: clamp(next.imageOffset, -100, 100, previous.imageOffset),
      pattern: pick(patterns, next.pattern, previous.pattern),
      armAngle: clamp(next.armAngle, 20, 75, previous.armAngle)
    });
    this._notify();
  };

  public reset = (): void => {
    this._draft = this._initial;
    this._notify();
  };

  public restore = (design: JumperDesign): void => {
    this.update({ ...design, image: design.image });
  };

  private _notify(): void {
    this._listeners.forEach(listener => listener());
  }
}

export function offsetLabel(offset: number): string {
  return offset === 0 ? 'default height' : `${Math.abs(offset)}% ${offset > 0 ? 'higher' : 'lower'}`;
}

export function describeDesign(design: JumperDesign): string {
  const motif = design.motif === 'custom'
    ? `local front image (image pixels and filename are not shared)`
    : motifLabels[design.motif].toLowerCase();
  return `${colourName(design.colour)} fabric; ${colourName(design.trimColour)} trim; ` +
    `${design.pattern} pattern on body and sleeves with ${colourName(design.accentColour)} accents; ` +
    `wording ${JSON.stringify(design.text || '(none)')} in ${colourName(design.textColour)} at ${design.textSize}px, ` +
    `${wrapLabels[design.textWrap].toLowerCase()}, ${placementLabels[design.textPlacement].toLowerCase()}${design.textOffset ? ` (${offsetLabel(design.textOffset)})` : ''}; ` +
    `artwork ${motif}${design.motif === 'none' ? '' : ` at ${motifPlacementLabels[design.motifPlacement].toLowerCase()}, size ${design.imageSize}%${design.imageOffset ? `, ${offsetLabel(design.imageOffset)}` : ''}`}; ` +
    `baubles ${design.baubles ? 'on' : 'off'}; sleeves angled ${design.armAngle}°; 3D rotatable view.`;
}

export function textContrast(design: Pick<JumperDesign, 'colour' | 'textColour'>): number {
  const luminance = (hex: string): number => {
    const channels = [1, 3, 5].map(index => {
      const value = parseInt(hex.slice(index, index + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const first = luminance(design.colour);
  const second = luminance(design.textColour);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
