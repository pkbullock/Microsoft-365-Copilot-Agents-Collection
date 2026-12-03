import { z } from 'zod';
import { featureFlags } from '../featureFlags';
import {
  motifs, motifPlacements, patterns, textPlacements, textWraps, type JumperDesign
} from './DesignService';

export const MAX_SAVED_BYTES = 8 * 1024 * 1024;
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);
const nameSchema = z.string().trim().min(1).max(60).regex(/^[^<>:"/\\|?*]+$/)
  .refine(name => !name.endsWith('.') && Array.from(name).every(character => character.charCodeAt(0) >= 32));
const imageSchema = z.object({
  name: z.string().max(255),
  dataUrl: z.string().max(MAX_SAVED_BYTES).regex(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/)
});
const designSchema = z.object({
  colour, trimColour: colour, accentColour: colour,
  text: z.string().max(40), textColour: colour, textSize: z.number().int().min(14).max(32),
  textPlacement: z.enum(textPlacements), textWrap: z.enum(textWraps), textOffset: z.number().int().min(-100).max(100),
  baubles: z.boolean(), motif: z.enum(motifs), motifPlacement: z.enum(motifPlacements),
  imageSize: z.number().int().min(60).max(140), imageOffset: z.number().int().min(-100).max(100),
  pattern: z.enum(patterns), armAngle: z.number().int().min(20).max(75), image: imageSchema.optional()
}).refine(design => design.motif !== 'custom' || !!design.image);
const documentSchema = z.object({
  format: z.literal('ugly-christmas-jumper'), version: z.literal(1), name: nameSchema, design: designSchema
});

export interface SavedDesign {
  readonly id: string;
  readonly name: string;
  readonly modified: string;
}

export interface ISavedDesigns {
  list: () => Promise<SavedDesign[]>;
  save: (name: string, design: JumperDesign) => Promise<SavedDesign>;
  load: (id: string) => Promise<JumperDesign>;
}

export function designName(value: string): string {
  const result = nameSchema.safeParse(value);
  if (!result.success) throw new Error('Use a design name of 1–60 characters, without file-path characters or a final full stop.');
  return result.data;
}

function validateImage(dataUrl: string): void {
  // Saved artwork is the raster PNG produced by LocalImage, never an external URL or SVG.
  const bytes = atob(dataUrl.slice('data:image/png;base64,'.length));
  const header = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];
  if (bytes.length < 33 || header.some((byte, index) => bytes.charCodeAt(index) !== byte)) {
    throw new Error('The saved artwork is not a valid PNG.');
  }
  const uint32 = (offset: number): number =>
    bytes.charCodeAt(offset) * 16777216 + bytes.charCodeAt(offset + 1) * 65536 + bytes.charCodeAt(offset + 2) * 256 + bytes.charCodeAt(offset + 3);
  if (uint32(16) < 1 || uint32(20) < 1 || uint32(16) > 1000 || uint32(20) > 1000) {
    throw new Error('The saved artwork exceeds the supported dimensions.');
  }
}

export function parseSavedDesign(value: unknown): { name: string; design: JumperDesign } {
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  if (!json || new Blob([json]).size > MAX_SAVED_BYTES) throw new Error('The saved design exceeds the 8 MB limit.');
  let parsed: unknown;
  try { parsed = JSON.parse(json); } catch { throw new Error('The saved design is not valid JSON.'); }
  const result = documentSchema.safeParse(parsed);
  if (!result.success) throw new Error('This is not a supported jumper design file (version 1).');
  if (result.data.design.image) validateImage(result.data.design.image.dataUrl);
  return {
    name: result.data.name,
    design: {
      ...result.data.design,
      armAngle: featureFlags.sleeveAngle ? result.data.design.armAngle : 55
    }
  };
}

export function serializeDesign(name: string, design: JumperDesign): string {
  const document = { format: 'ugly-christmas-jumper', version: 1, name: designName(name), design };
  const validated = parseSavedDesign(document);
  return JSON.stringify({ ...document, ...validated });
}

const filePattern = /^ugly-jumper-(.+)--[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.json$/i;

export function savedFileName(name: string, id: string): string {
  return `ugly-jumper-${designName(name)}--${id}.json`;
}

export function savedFileLabel(file: string): string | undefined {
  const match = file.match(filePattern);
  return match && nameSchema.safeParse(match[1]).success ? match[1] : undefined;
}

export function storageError(error: unknown): string {
  const candidate = error as { statusCode?: number; message?: string } | undefined;
  if (candidate?.statusCode === 401 || candidate?.statusCode === 403 || /AADSTS|consent/i.test(candidate?.message || '')) {
    return 'OneDrive access is unavailable. Ask your administrator to approve Microsoft Graph Files.ReadWrite.AppFolder for this SPFx solution.';
  }
  if (candidate?.statusCode === 404) return 'The saved design or your OneDrive could not be found. Refresh the list and check that OneDrive is set up.';
  if (candidate?.statusCode === 429) return 'OneDrive is busy. Wait a moment and try again.';
  if (candidate?.statusCode === 507) return 'Your OneDrive is full. Free some space and try again.';
  return 'The OneDrive action failed. Check your connection and try again; your current draft has not been replaced.';
}
