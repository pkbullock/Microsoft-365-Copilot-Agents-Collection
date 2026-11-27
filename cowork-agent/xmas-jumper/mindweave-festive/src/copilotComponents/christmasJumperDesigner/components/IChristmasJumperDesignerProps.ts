import type { IDesignService } from '../services/DesignService';

export interface IChristmasJumperDesignerProps {
  service: IDesignService;
  theme?: 'light' | 'dark';
  displayMode?: 'inline' | 'fullscreen';
  canExpand: boolean;
  currentUser: string;
  targetDocument: Document;
  onExpand: () => Promise<void>;
  onPublish: (summary: string) => Promise<void>;
  onFollowUp: (summary: string) => Promise<void>;
}
