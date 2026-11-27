import { normaliseInputs } from './DesignService';
import { BODY, SLEEVE, buildPanels, layoutText, textWidth, type Prim } from './JumperArtwork';

type Group = Extract<Prim, { kind: 'group' }>;
const find = (prims: Prim[], testId: string): Group[] => prims.reduce<Group[]>((found, prim) => prim.kind !== 'group'
  ? found
  : [...found, ...(prim.testId === testId ? [prim] : []), ...find(prim.children, testId)], []);

describe('Knitted artwork layout', () => {
  it('wraps long wording onto at most three lines that fit the chest', () => {
    const layout = layoutText('Merry Christmas from all the team at Mindweave', 110, 680, 'wrap', BODY.width, 200);
    expect(layout.items.length).toBeGreaterThan(1);
    expect(layout.items.length).toBeLessThanOrEqual(3);
    expect(layout.items.length * layout.size * 1.1).toBeLessThanOrEqual(200);
    layout.items.forEach(item => expect(textWidth(item.text, layout.size)).toBeLessThanOrEqual(680));
  });

  it('arches wording symmetrically and centres an all-around band on the front and back seam', () => {
    const arch = layoutText('XOXOX', 110, 680, 'arch', BODY.width);
    expect(arch.items[0].rotate).toBeCloseTo(-arch.items[arch.items.length - 1].rotate, 5);
    const band = layoutText('Jolly', 110, 680, 'around', BODY.width);
    const words = band.items.filter(item => item.text === 'Jolly');
    expect((words.length - 1) % 2).toBe(0);
    expect(words.map(item => item.x)).toEqual(expect.arrayContaining([0, BODY.front, BODY.width]));
  });

  it('runs sleeve wording along the arm and never arches it', () => {
    const right = buildPanels({ ...normaliseInputs({ textPlacement: 'right-sleeve', textWrap: 'arch' }) });
    const [text] = find(right.right, 'jumper-text');
    expect(text).toMatchObject({ x: SLEEVE.front, rotate: 90, data: expect.objectContaining({ wrap: 'single' }) });
    expect(find(right.left, 'jumper-text')).toHaveLength(0);
    const left = buildPanels(normaliseInputs({ textPlacement: 'left-sleeve' }));
    expect(find(left.left, 'jumper-text')[0].rotate).toBe(-90);
  });

  it('duplicates back artwork across the body seam so it is whole in every view', () => {
    const design = { ...normaliseInputs({ textPlacement: 'back', motif: 'snowflake' }), motifPlacement: 'back' as const };
    const body = buildPanels(design).body;
    expect(find(body, 'snowflake-motif')).toHaveLength(2);
    const seamCopies = body.filter((prim): prim is Group => prim.kind === 'group' && prim.x === BODY.width);
    expect(seamCopies).toHaveLength(2);
    expect(find(body, 'jumper-text')).toHaveLength(1);
  });
});
