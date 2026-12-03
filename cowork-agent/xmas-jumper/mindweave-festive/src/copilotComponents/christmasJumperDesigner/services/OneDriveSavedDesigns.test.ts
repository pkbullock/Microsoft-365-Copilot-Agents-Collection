import type { MSGraphClientV3 } from '@microsoft/sp-http';
import { featureFlags } from '../featureFlags';
import { MockDesignService, normaliseInputs } from './DesignService';
import { OneDriveSavedDesigns } from './OneDriveSavedDesigns';
import { MAX_SAVED_BYTES, parseSavedDesign, savedFileName, serializeDesign } from './SavedDesigns';

const root = '/me/drive/special/approot';
const uuid = '11111111-1111-4111-8111-111111111111';
const file = savedFileName('Snow day', uuid);
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=';

function harness(): {
  store: OneDriveSavedDesigns; api: jest.Mock; get: jest.Mock; put: jest.Mock; header: jest.Mock; client: jest.Mock
} {
  const get = jest.fn();
  const put = jest.fn();
  const request = { version: jest.fn(), select: jest.fn(), header: jest.fn(), get, put };
  request.version.mockReturnValue(request);
  request.select.mockReturnValue(request);
  request.header.mockReturnValue(request);
  const api = jest.fn().mockReturnValue(request);
  const client = jest.fn().mockResolvedValue({ api } as unknown as MSGraphClientV3);
  return { store: new OneDriveSavedDesigns(client), api, get, put, header: request.header, client };
}

describe('OneDrive saved designs', () => {
  it('round-trips the complete draft and restores image-free designs without retaining old artwork', () => {
    const source = new MockDesignService({ colour: 'green', motif: 'copilot' });
    source.update({ text: 'A new design', textOffset: 35, imageOffset: -40, accentColour: '#123456', textWrap: 'around', motifPlacement: 'back' });
    const saved = parseSavedDesign(serializeDesign('Snow day', source.getSnapshot()));
    const destination = new MockDesignService();
    destination.update({ motif: 'custom', image: { name: 'image.png', dataUrl: png } });
    destination.restore(saved.design);
    expect(destination.getSnapshot()).toEqual(source.getSnapshot());
    expect(destination.getSnapshot().image).toBeUndefined();
    destination.reset();
    expect(destination.getSnapshot().text).toBe('Merry & bright');
  });

  it('preserves raster artwork, but rejects external images, invalid settings and unknown versions', () => {
    const design = { ...normaliseInputs({}), motif: 'custom' as const, image: { name: 'private.png', dataUrl: png } };
    expect(parseSavedDesign(serializeDesign('Artwork', design)).design.image).toEqual(design.image);
    expect(() => serializeDesign('../escape', design)).toThrow('design name');
    expect(() => serializeDesign('Artwork', { ...design, image: { ...design.image, dataUrl: 'https://example.com/image.png' } })).toThrow('supported');
    expect(() => serializeDesign('Artwork', { ...design, textOffset: 101 })).toThrow('supported');
    expect(() => serializeDesign('Artwork', { ...design, image: undefined })).toThrow('supported');
    expect(() => parseSavedDesign({ format: 'ugly-christmas-jumper', version: 2, name: 'Artwork', design })).toThrow('version 1');
    expect(() => parseSavedDesign('x'.repeat(MAX_SAVED_BYTES + 1))).toThrow('8 MB');
    expect(() => serializeDesign('Artwork', { ...design, image: { ...design.image, dataUrl: 'data:image/png;base64,YWJj' } })).toThrow('valid PNG');
  });

  it('keeps restored sleeve angles at the default when the feature is disabled', () => {
    const json = serializeDesign('Angles', { ...normaliseInputs({}), armAngle: 75 });
    expect(parseSavedDesign(json).design.armAngle).toBe(55);
    try {
      featureFlags.sleeveAngle = true;
      expect(parseSavedDesign(serializeDesign('Angles', { ...normaliseInputs({}), armAngle: 75 })).design.armAngle).toBe(75);
    } finally { featureFlags.sleeveAngle = false; }
  });

  it('creates named copies only in approot, including uploaded image data', async () => {
    const test = harness();
    expect(test.client).not.toHaveBeenCalled();
    test.get.mockResolvedValue({ id: 'app-root' });
    test.put.mockResolvedValue({ lastModifiedDateTime: '2026-12-03T11:00:00Z' });
    const design = { ...normaliseInputs({}), motif: 'custom' as const, image: { name: 'private.png', dataUrl: png } };
    const first = await test.store.save('Snow day', design);
    const second = await test.store.save('Snow day', design);
    expect(first.id).not.toBe(second.id);
    expect(test.api.mock.calls.every(([path]: [string]) => path.startsWith(root))).toBe(true);
    expect(test.api).toHaveBeenCalledWith(`${root}:/${encodeURIComponent(first.id)}:/content`);
    expect(test.header).toHaveBeenCalledWith('Content-Type', 'application/json');
    expect(parseSavedDesign(test.put.mock.calls[0][0]).design.image).toEqual(design.image);
  });

  it('lists all pages, ignores unrelated files and refuses external pagination links', async () => {
    const test = harness();
    test.get.mockResolvedValueOnce({ id: 'app-root' }).mockResolvedValueOnce({
      value: [{ name: file, file: {}, lastModifiedDateTime: '2026-12-01T10:00:00Z' }, { name: 'other.json', file: {} }],
      '@odata.nextLink': 'https://graph.microsoft.com/v1.0/drives/drive-id/items/app-root-id/children?$skiptoken=next'
    }).mockResolvedValueOnce({
      value: [{ name: savedFileName('Another', uuid), file: {}, lastModifiedDateTime: '2026-12-02T10:00:00Z' }]
    });
    expect((await test.store.list()).map(item => item.name)).toEqual(['Another', 'Snow day']);
    expect(test.api).toHaveBeenCalledWith(`${root}/children?$select=name,lastModifiedDateTime,file&$top=200&$skiptoken=next`);
    test.get.mockResolvedValueOnce({ id: 'app-root' }).mockResolvedValueOnce({ value: [], '@odata.nextLink': 'https://example.com/steal' });
    await expect(test.store.list()).rejects.toThrow('OneDrive action failed');
    expect(test.api).not.toHaveBeenCalledWith('https://example.com/steal');
  });

  it('checks size before downloading and validates content before returning a restored design', async () => {
    const test = harness();
    const content = serializeDesign('Snow day', normaliseInputs({ text: 'Restored' }));
    test.get.mockResolvedValueOnce({ size: content.length, file: {} }).mockResolvedValueOnce(JSON.parse(content));
    expect((await test.store.load(file)).text).toBe('Restored');
    expect(test.api).toHaveBeenCalledWith(`${root}:/${encodeURIComponent(file)}:/content`);
    test.get.mockResolvedValueOnce({ size: MAX_SAVED_BYTES + 1, file: {} });
    test.api.mockClear();
    await expect(test.store.load(file)).rejects.toThrow();
    expect(test.api).toHaveBeenCalledTimes(1);
    await expect(test.store.load('../outside.json')).rejects.toThrow('saved list');
    test.get.mockResolvedValueOnce({ size: 12, file: {} }).mockResolvedValueOnce({ unexpected: true });
    await expect(test.store.load(file)).rejects.toThrow('supported');
  });

  it('shows actionable permission and missing-file errors without falling back to wider access', async () => {
    const test = harness();
    test.get.mockRejectedValueOnce({ statusCode: 403, message: 'Forbidden' });
    await expect(test.store.list()).rejects.toThrow('Files.ReadWrite.AppFolder');
    test.get.mockRejectedValueOnce({ statusCode: 404 });
    await expect(test.store.load(file)).rejects.toThrow('Refresh the list');
    expect(test.api.mock.calls.every(([path]: [string]) => path.startsWith(root))).toBe(true);
  });
});
