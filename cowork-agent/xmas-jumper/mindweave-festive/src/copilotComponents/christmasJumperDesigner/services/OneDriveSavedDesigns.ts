import type { MSGraphClientV3 } from '@microsoft/sp-http';
import {
  MAX_SAVED_BYTES, designName, parseSavedDesign, savedFileLabel, savedFileName, serializeDesign, storageError,
  type ISavedDesigns, type SavedDesign
} from './SavedDesigns';
import type { JumperDesign } from './DesignService';

const appRoot = '/me/drive/special/approot';
interface DriveFile { name: string; lastModifiedDateTime?: string; size?: number; file?: object }
interface DrivePage { value: DriveFile[]; '@odata.nextLink'?: string }

export class OneDriveSavedDesigns implements ISavedDesigns {
  public constructor(private readonly _getClient: () => Promise<MSGraphClientV3>) {}

  public async list(): Promise<SavedDesign[]> {
    try {
      const client = await this._getClient();
      await client.api(appRoot).version('v1.0').select('id').get();
      const saved: SavedDesign[] = [];
      const children = `${appRoot}/children?$select=name,lastModifiedDateTime,file&$top=200`;
      let path: string | undefined = children;
      const visited = new Set<string>();
      while (path) {
        if (visited.has(path)) throw new Error('Repeated OneDrive page.');
        visited.add(path);
        const page: DrivePage = await client.api(path).version('v1.0').get();
        page.value.forEach(item => {
          const name = savedFileLabel(item.name);
          if (item.file && name) saved.push({ id: item.name, name, modified: item.lastModifiedDateTime || '' });
        });
        path = undefined;
        if (page['@odata.nextLink']) {
          const next = new URL(page['@odata.nextLink']);
          const skipToken = next.searchParams.get('$skiptoken');
          if (next.origin !== 'https://graph.microsoft.com' || !skipToken) {
            throw new Error('Unexpected OneDrive page.');
          }
          // Keep requests anchored in approot even if Graph canonicalizes the nextLink to an item-ID URL.
          path = `${children}&$skiptoken=${encodeURIComponent(skipToken)}`;
        }
      }
      return saved.sort((a, b) => b.modified.localeCompare(a.modified) || a.name.localeCompare(b.name));
    } catch (error) { throw new Error(storageError(error)); }
  }

  public async save(name: string, design: JumperDesign): Promise<SavedDesign> {
    const cleanName = designName(name);
    const content = serializeDesign(cleanName, design);
    const id = savedFileName(cleanName, crypto.randomUUID());
    try {
      const client = await this._getClient();
      await client.api(appRoot).version('v1.0').select('id').get();
      const item: DriveFile = await client.api(`${appRoot}:/${encodeURIComponent(id)}:/content`).version('v1.0')
        .header('Content-Type', 'application/json').put(content);
      return { id, name: cleanName, modified: item.lastModifiedDateTime || new Date().toISOString() };
    } catch (error) { throw new Error(storageError(error)); }
  }

  public async load(id: string): Promise<JumperDesign> {
    if (!savedFileLabel(id)) throw new Error('Choose a jumper design from the saved list.');
    let value: unknown;
    try {
      const client = await this._getClient();
      const path = `${appRoot}:/${encodeURIComponent(id)}`;
      const item: DriveFile = await client.api(path).version('v1.0').select('size,file').get();
      if (!item.file || typeof item.size !== 'number' || item.size < 1 || item.size > MAX_SAVED_BYTES) {
        throw new Error('Invalid saved design size.');
      }
      value = await client.api(`${path}:/content`).version('v1.0').get();
    } catch (error) { throw new Error(storageError(error)); }
    return parseSavedDesign(value).design;
  }
}
