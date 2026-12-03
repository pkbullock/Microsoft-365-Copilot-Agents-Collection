import type { IDesignService } from '../services/DesignService';
import type { ISavedDesigns } from '../services/SavedDesigns';

export interface IChristmasJumperDesignerProps {
  service: IDesignService;
  savedDesigns: ISavedDesigns;
  storagePreview?: boolean;
  theme?: 'light' | 'dark';
  displayMode?: 'inline' | 'fullscreen';
  canExpand: boolean;
  currentUser: string;
  targetDocument: Document;
  onExpand: () => Promise<void>;
  onPublish: (summary: string) => Promise<void>;
  onFollowUp: (summary: string) => Promise<void>;
}
