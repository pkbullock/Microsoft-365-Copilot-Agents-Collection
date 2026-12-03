import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BaseCopilotComponent, createCopilotTextContent } from '@microsoft/sp-copilot-component';
import ChristmasJumperDesigner from './components/ChristmasJumperDesigner';
import type { IChristmasJumperDesignerCopilotComponentProperties } from './ChristmasJumperDesignerCopilotComponentProperties';
import { MockDesignService, normaliseInputs } from './services/DesignService';
import { OneDriveSavedDesigns } from './services/OneDriveSavedDesigns';

export default class ChristmasJumperDesignerCopilotComponent extends BaseCopilotComponent<IChristmasJumperDesignerCopilotComponentProperties> {
  private _root: Root | undefined;
  private _service: MockDesignService | undefined;
  private _signature = '';
  private _version = 0;
  private _lastContext = '';
  private _contextQueue: Promise<void> = Promise.resolve();
  private _disposed = false;
  private readonly _savedDesigns = new OneDriveSavedDesigns(() => this.context.msGraphClientFactory.getClient('3'));

  private _publish = async (summary: string): Promise<void> => {
    const version = this._version;
    this._contextQueue = this._contextQueue.catch(() => undefined).then(async () => {
      if (this._disposed || version !== this._version || summary === this._lastContext) return;
      await this.context.copilotBridge.updateModelContextAsync({
        content: [createCopilotTextContent(summary)]
      });
      this._lastContext = summary;
    });
    return this._contextQueue;
  };

  private _expand = async (): Promise<void> => {
    if (!this.hostContext.availableDisplayModes?.includes('fullscreen')) throw new Error('Full screen is unavailable.');
    await this.requestDisplayModeAsync('fullscreen');
  };

  private _followUp = async (summary: string): Promise<void> => {
    const result = await this.context.copilotBridge.sendFollowUpMessageAsync([
      createCopilotTextContent(`Suggest one improvement to my current Christmas jumper design. Do not order anything. ${summary}`)
    ]);
    if (result?.isError) throw new Error('The follow-up was declined.');
  };

  protected render(): void {
    const signature = JSON.stringify(normaliseInputs(this.properties));
    if (!this._service || signature !== this._signature) {
      this._signature = signature;
      this._service = new MockDesignService(this.properties);
      this._version++;
      this._lastContext = '';
    }
    if (!this._root) this._root = createRoot(this.context.domElement);
    this._root.render(React.createElement(ChristmasJumperDesigner, {
      key: this._version,
      service: this._service,
      savedDesigns: this._savedDesigns,
      theme: this.hostContext.theme,
      displayMode: this.hostContext.displayMode,
      canExpand: this.hostContext.availableDisplayModes?.includes('fullscreen') ?? false,
      currentUser: this.context.pageContext?.user?.displayName || 'you',
      targetDocument: this.context.domElement.ownerDocument,
      onExpand: this._expand,
      onPublish: this._publish,
      onFollowUp: this._followUp
    }));
  }

  protected async onTeardown(reason?: string): Promise<void> {
    this._disposed = true;
    this._root?.unmount();
    this._root = undefined;
    await super.onTeardown(reason);
  }
}
