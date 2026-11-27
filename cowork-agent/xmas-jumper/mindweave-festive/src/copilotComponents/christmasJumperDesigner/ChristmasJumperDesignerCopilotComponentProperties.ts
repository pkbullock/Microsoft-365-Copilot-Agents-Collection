/**
 * Properties schema for this Copilot Component.
 *
 * This schema is defined with Zod and exported as JSON Schema via
 * `zod-to-json-schema`. The manifest references the compiled `.js` default
 * export, which the Copilot host uses to validate and describe the tool
 * arguments that Copilot passes when invoking this component.
 */
import { z } from 'zod';
import zodToJsonSchema from 'zod-to-json-schema';

const propertiesSchema = z.object({
  colour: z.string().optional().describe('Jumper fabric colour: red, ice blue, green, or a six-digit hex colour.'),
  trimColour: z.string().optional().describe('Ribbed collar, cuff and hem colour: cream, red, ice blue, green, or six-digit hex.'),
  text: z.string().optional().describe('Personal wording on the jumper, up to 40 characters in the editor.'),
  textColour: z.string().optional().describe('Lettering colour: cream, red, ice blue, green, or a six-digit hex colour.'),
  textPlacement: z.enum(['chest', 'centre', 'hem', 'back', 'left-sleeve', 'right-sleeve']).optional()
    .describe('Where the wording sits: chest, centre, hem, back, left-sleeve or right-sleeve (as seen from the front).'),
  textWrap: z.enum(['single', 'wrap', 'arch', 'around']).optional()
    .describe('Wording layout: single line, wrap onto several lines, arch, or around (repeats all the way around).'),
  motif: z.enum(['none', 'reindeer', 'chomper', 'snowflake', 'copilot']).optional()
    .describe('Built-in artwork: none, reindeer, chomper (arcade Pac-Man style), snowflake, or copilot (Microsoft 365 Copilot logo).'),
  baubles: z.boolean().optional().describe('Show hanging Christmas baubles on the front of the jumper.'),
  pattern: z.enum(['fair-isle', 'snowflakes', 'plain']).optional().describe('Knitted pattern on the body and sleeves: fair-isle, snowflakes or plain.'),
  view: z.enum(['2d', '3d']).optional().describe('Open the designer in the 2d flat-lay view or the rotatable 3d view.')
});

export type IChristmasJumperDesignerCopilotComponentProperties = z.infer<typeof propertiesSchema>;

export default zodToJsonSchema(propertiesSchema);
