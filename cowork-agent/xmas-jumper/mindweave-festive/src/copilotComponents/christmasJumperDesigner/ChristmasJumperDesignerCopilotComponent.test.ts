jest.mock('@microsoft/sp-copilot-component', () => ({
  BaseCopilotComponent: class {
    public async onTeardown(): Promise<void> { /* No loader is needed for this host-adapter unit test. */ }
  },
  createCopilotTextContent: (text: string) => ({ type: 'text', text })
}));
jest.mock('./components/ChristmasJumperDesigner', () => ({ __esModule: true, default: () => null }));
jest.mock('react-dom/client', () => ({
  createRoot: jest.fn(() => ({ render: jest.fn(), unmount: jest.fn() }))
}));

import { createRoot } from 'react-dom/client';
import type { ReactElement } from 'react';
import ChristmasJumperDesignerCopilotComponent from './ChristmasJumperDesignerCopilotComponent';
import type { IChristmasJumperDesignerProps } from './components/IChristmasJumperDesignerProps';
import type { IChristmasJumperDesignerCopilotComponentProperties } from './ChristmasJumperDesignerCopilotComponentProperties';

class TestComponent extends ChristmasJumperDesignerCopilotComponent {
  public show(): void { this.render(); }
  public async teardown(): Promise<void> { await this.onTeardown('test'); }
}

function harness(inputs: IChristmasJumperDesignerCopilotComponentProperties = {}): {
  component: TestComponent;
  host: { theme: 'light' | 'dark'; displayMode: 'inline' | 'fullscreen'; availableDisplayModes: ('inline' | 'fullscreen')[] };
  setInputs: (next: IChristmasJumperDesignerCopilotComponentProperties) => void;
  publish: jest.Mock;
  followUp: jest.Mock;
  expand: jest.Mock;
  graphClient: jest.Mock;
  props: () => IChristmasJumperDesignerProps;
  unmount: () => jest.Mock;
} {
  const component = new TestComponent();
  const host = { theme: 'light' as 'light' | 'dark', displayMode: 'inline' as 'inline' | 'fullscreen', availableDisplayModes: ['inline', 'fullscreen'] as ('inline' | 'fullscreen')[] };
  const publish = jest.fn().mockResolvedValue(undefined);
  const followUp = jest.fn().mockResolvedValue({});
  const expand = jest.fn().mockResolvedValue({ mode: 'fullscreen' });
  const graphClient = jest.fn();
  const target = document.createElement('div');
  Object.defineProperties(component, {
    properties: { get: () => inputs },
    hostContext: { get: () => host },
    context: { value: { domElement: target, pageContext: { user: { displayName: 'you' } }, msGraphClientFactory: { getClient: graphClient }, copilotBridge: { updateModelContextAsync: publish, sendFollowUpMessageAsync: followUp } } },
    requestDisplayModeAsync: { value: expand }
  });
  const root = (): { render: jest.Mock; unmount: jest.Mock } => (createRoot as jest.Mock).mock.results[(createRoot as jest.Mock).mock.results.length - 1].value;
  return {
    component, host, publish, followUp, expand, graphClient,
    setInputs: next => { inputs = next; },
    props: () => (root().render.mock.calls[root().render.mock.calls.length - 1][0] as ReactElement<IChristmasJumperDesignerProps>).props,
    unmount: () => root().unmount
  };
}

describe('Copilot host lifecycle and bridge', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('reuses the root and draft across host mode/theme rerenders, but starts a fresh prompt draft', async () => {
    const test = harness({ colour: 'green' });
    test.component.show();
    const service = test.props().service;
    const savedDesigns = test.props().savedDesigns;
    service.update({ text: 'Keep this edit' });
    test.host.theme = 'dark';
    test.host.displayMode = 'fullscreen';
    test.component.show();
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(test.props().service).toBe(service);
    expect(test.props().savedDesigns).toBe(savedDesigns);
    expect(test.graphClient).not.toHaveBeenCalled();
    expect(test.props().service.getSnapshot().text).toBe('Keep this edit');
    expect(test.props()).toMatchObject({ theme: 'dark', displayMode: 'fullscreen' });
    test.setInputs({ colour: 'ice blue', text: 'New brief' });
    test.component.show();
    expect(test.props().service).not.toBe(service);
    expect(test.props().service.getSnapshot().text).toBe('New brief');
    const unmount = test.unmount();
    await test.component.teardown();
    expect(unmount).toHaveBeenCalledTimes(1);
  });

  it('deduplicates context, exposes host failures, and sends only an explicit follow-up', async () => {
    const test = harness();
    test.component.show();
    await test.props().onPublish('Current design');
    await test.props().onPublish('Current design');
    expect(test.publish).toHaveBeenCalledTimes(1);
    expect(test.followUp).not.toHaveBeenCalled();
    test.publish.mockRejectedValueOnce(new Error('host unavailable'));
    await expect(test.props().onPublish('Changed design')).rejects.toThrow('host unavailable');
    await test.props().onPublish('Changed design');
    expect(test.publish).toHaveBeenCalledTimes(3);
    await test.props().onFollowUp('Changed design');
    expect(test.followUp).toHaveBeenCalledTimes(1);
    test.followUp.mockResolvedValueOnce({ isError: true });
    await expect(test.props().onFollowUp('Changed design')).rejects.toThrow('declined');
    await test.component.teardown();
    await test.props().onPublish('After teardown');
    expect(test.publish).toHaveBeenCalledTimes(3);
  });

  it('requests only available full screen without changing local host state', async () => {
    const test = harness();
    test.component.show();
    await test.props().onExpand();
    expect(test.expand).toHaveBeenCalledWith('fullscreen');
    expect(test.host.displayMode).toBe('inline');
    test.host.availableDisplayModes = ['inline'];
    test.component.show();
    expect(test.props().canExpand).toBe(false);
    await expect(test.props().onExpand()).rejects.toThrow('unavailable');
    expect(test.expand).toHaveBeenCalledTimes(1);
    await test.component.teardown();
  });

  it('can tear down safely before its first render', async () => {
    const test = harness();
    await expect(test.component.teardown()).resolves.toBeUndefined();
    expect(createRoot).not.toHaveBeenCalled();
  });
});
