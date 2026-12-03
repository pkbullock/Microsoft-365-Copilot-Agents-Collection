import * as React from 'react';
import { createRoot } from 'react-dom/client';
import ChristmasJumperDesigner from '../src/copilotComponents/christmasJumperDesigner/components/ChristmasJumperDesigner';
import { MockDesignService } from '../src/copilotComponents/christmasJumperDesigner/services/DesignService';
import { PreviewSavedDesigns } from './PreviewSavedDesigns';

const params = new URLSearchParams(window.location.search);
const input = <T extends string>(name: string): T | undefined => (params.get(name) || undefined) as T | undefined;
const service = new MockDesignService({
  colour: input('colour'),
  text: params.get('text') ?? undefined,
  textPlacement: input('textPlacement'),
  textWrap: input('textWrap'),
  motif: input('motif'),
  pattern: input('pattern')
});
const root = createRoot(document.getElementById('root')!);
const savedDesigns = new PreviewSavedDesigns();
const evidence = document.getElementById('context')!;
let mode: 'inline' | 'fullscreen' = params.get('mode') === 'fullscreen' ? 'fullscreen' : 'inline';
const publish = async (summary: string): Promise<void> => { evidence.textContent = summary; };
const followUp = async (summary: string): Promise<void> => { document.getElementById('followup')!.textContent = summary; };
const expand = async (): Promise<void> => { mode = 'fullscreen'; render(); };
function render(): void {
  root.render(<ChristmasJumperDesigner service={service} savedDesigns={savedDesigns} storagePreview theme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'} displayMode={mode} canExpand currentUser="you" targetDocument={document} onExpand={expand} onPublish={publish} onFollowUp={followUp} />);
}
render();
