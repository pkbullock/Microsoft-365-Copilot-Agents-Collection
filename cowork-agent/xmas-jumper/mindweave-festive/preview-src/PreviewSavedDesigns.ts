import type { JumperDesign } from '../src/copilotComponents/christmasJumperDesigner/services/DesignService';
import {
  parseSavedDesign, serializeDesign, type ISavedDesigns, type SavedDesign
} from '../src/copilotComponents/christmasJumperDesigner/services/SavedDesigns';

export class PreviewSavedDesigns implements ISavedDesigns {
  private readonly _files = new Map<string, { item: SavedDesign; content: string }>();

  public async list(): Promise<SavedDesign[]> {
    return Array.from(this._files.values()).map(file => file.item).reverse();
  }

  public async save(name: string, design: JumperDesign): Promise<SavedDesign> {
    const content = serializeDesign(name, design);
    const item = { id: String(this._files.size + 1), name: parseSavedDesign(content).name, modified: new Date().toISOString() };
    this._files.set(item.id, { item, content });
    return item;
  }

  public async load(id: string): Promise<JumperDesign> {
    const saved = this._files.get(id);
    if (!saved) throw new Error('That preview design no longer exists.');
    return parseSavedDesign(saved.content).design;
  }
}
