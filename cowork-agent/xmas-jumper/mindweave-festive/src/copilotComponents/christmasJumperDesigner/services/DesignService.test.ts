import { MockDesignService, normaliseInputs, describeDesign, textContrast, defaultAccent } from './DesignService';
import schema from '../ChristmasJumperDesignerCopilotComponentProperties';
import { readFrontImage } from './LocalImage';

describe('Christmas jumper design', () => {
  it('normalises a partial prompt to a useful design and applies every supported input', () => {
    const draft = normaliseInputs({
      colour: 'ice-blue', trimColour: 'green', text: 'Snow day', textColour: '#192c46', textPlacement: 'back', textWrap: 'arch',
      motif: 'chomper', baubles: false, pattern: 'plain'
    });
    expect(draft).toMatchObject({
      colour: '#9BD8EE', trimColour: '#176247', text: 'Snow day', textColour: '#192C46', textPlacement: 'back', textWrap: 'arch',
      motif: 'chomper', baubles: false, pattern: 'plain'
    });
    expect(normaliseInputs({})).toMatchObject({ text: 'Merry & bright', motif: 'reindeer', textPlacement: 'chest', textWrap: 'single' });
    expect(describeDesign(draft)).toContain('3D rotatable view');
    expect(normaliseInputs({ motif: 'custom' as never, textWrap: 'spiral' as never }).motif).toBe('reindeer');
  });

  it('bounds wording and falls back on invalid colours without substituting a different preset', () => {
    expect(normaliseInputs({ text: 'x'.repeat(80), colour: 'not-a-colour' })).toMatchObject({ text: 'x'.repeat(40), colour: '#B82035' });
    expect(normaliseInputs({ text: '' }).text).toBe('');
    expect(normaliseInputs({ text: 'Happy\nChristmas' }).text).toBe('Happy Christmas');
  });

  it('keeps instances independent and resets to the prompt, removing local artwork', () => {
    const first = new MockDesignService({ colour: 'green', text: 'Original' });
    const second = new MockDesignService();
    const callback = jest.fn();
    const unsubscribe = first.subscribe(callback);
    first.update({ text: 'Edited', image: { name: 'private.png', dataUrl: 'data:image/png;base64,abc' }, imageSize: 999 });
    expect(first.getSnapshot()).toMatchObject({ text: 'Edited', imageSize: 140 });
    expect(second.getSnapshot().text).toBe('Merry & bright');
    expect(describeDesign(first.getSnapshot())).not.toContain('private.png');
    expect(describeDesign(first.getSnapshot())).not.toContain('base64');
    first.update({ motif: 'custom' });
    expect(first.getSnapshot().motif).toBe('custom');
    expect(describeDesign(first.getSnapshot())).not.toContain('private.png');
    first.update({ image: undefined });
    expect(first.getSnapshot().motif).toBe('reindeer');
    first.update({ motif: 'custom', armAngle: 5, textSize: 99, textOffset: 250, imageOffset: -250 });
    expect(first.getSnapshot()).toMatchObject({ motif: 'reindeer', armAngle: 20, textSize: 32, textOffset: 100, imageOffset: -100 });
    first.reset();
    expect(first.getSnapshot()).toMatchObject({ colour: '#176247', text: 'Original' });
    expect(first.getSnapshot().image).toBeUndefined();
    expect(callback).toHaveBeenCalledTimes(5);
    unsubscribe();
    first.update({ text: 'No notification' });
    expect(callback).toHaveBeenCalledTimes(5);
  });

  it('keeps a default pattern accent in step with the fabric but preserves a chosen one', () => {
    const service = new MockDesignService();
    service.update({ colour: '#176247' });
    expect(service.getSnapshot().accentColour).toBe(defaultAccent('#176247'));
    service.update({ accentColour: '#123456' });
    service.update({ colour: '#9BD8EE' });
    expect(service.getSnapshot().accentColour).toBe('#123456');
  });

  it('flags unreadable lettering colour pairings', () => {
    expect(textContrast(normaliseInputs({ colour: 'ice blue', textColour: 'cream' }))).toBeLessThan(4.5);
    expect(textContrast(normaliseInputs({ colour: 'green', textColour: 'cream' }))).toBeGreaterThan(4.5);
  });

  it('exports only optional described portable parameters', () => {
    expect(JSON.stringify(schema)).not.toMatch(/maxLength|minLength|minimum|maximum/);
    const properties = (schema as { properties: Record<string, { description: string }> }).properties;
    expect(Object.keys(properties)).toHaveLength(9);
    expect(properties).not.toHaveProperty('view');
    Object.values(properties).forEach(property => expect(property.description.length).toBeGreaterThan(0));
    expect((schema as { required?: string[] }).required).toBeUndefined();
  });

  it('rejects unsupported and oversized images before reading them', async () => {
    const signal = new AbortController().signal;
    await expect(readFrontImage(new File(['<svg/>'], 'test.svg', { type: 'image/svg+xml' }), document, signal)).rejects.toThrow('PNG, JPEG or WebP');
    await expect(readFrontImage(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }), document, signal)).rejects.toThrow('2 MB');
  });
});
