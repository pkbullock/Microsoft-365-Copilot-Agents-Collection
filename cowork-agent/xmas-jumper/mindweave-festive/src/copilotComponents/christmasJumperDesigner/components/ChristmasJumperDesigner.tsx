import * as React from 'react';
import {
  FluentProvider, IdPrefixProvider, Button, Field, Input, Select, Slider, Switch, Tab, TabList, ToggleButton, makeStyles, tokens
} from '@fluentui/react-components';
import {
  ArrowExpand24Regular, ArrowDownload24Regular, ArrowReset24Regular, Chat24Regular, ImageAdd24Regular, Checkmark16Regular,
  ArrowRotateClockwise24Regular, ArrowRotateCounterclockwise24Regular, Play24Regular, Pause24Regular
} from '@fluentui/react-icons';
import { createDOMRenderer, RendererProvider } from '@griffel/react';
import type { IChristmasJumperDesignerProps } from './IChristmasJumperDesignerProps';
import {
  colourName, describeDesign, garmentColours, motifLabels, motifPlacementLabels, motifPlacements, motifs, patterns, placementLabels,
  textContrast, textPlacements, textWraps, wrapLabels, type JumperDesign
} from '../services/DesignService';
import { buildPanels, motifThumbnail } from '../services/JumperArtwork';
import { readFrontImage } from '../services/LocalImage';
import { designerTheme } from './theme';
import { ArtworkSvg } from './ArtworkSvg';
import { JumperPreview2D } from './JumperPreview2D';
import { Jumper3D, type Jumper3DHandle } from './Jumper3D';

const patternLabels: Record<JumperDesign['pattern'], string> = { 'fair-isle': 'Fair isle', snowflakes: 'Snowflakes', plain: 'Plain knit' };

const useStyles = makeStyles({
  root: {
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: '100%',
    fontFamily: tokens.fontFamilyBase,
    containerType: 'inline-size'
  },
  header: {
    backgroundImage: `linear-gradient(115deg, ${tokens.colorBrandBackground2}, ${tokens.colorBrandBackground2Hover})`,
    color: tokens.colorBrandForegroundInverted,
    padding: '24px 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    position: 'relative',
    overflow: 'hidden',
    '@media (max-width: 480px)': { padding: '20px' }
  },
  brand: { fontSize: '14px', fontWeight: 600, letterSpacing: '0.5px', marginBottom: '8px', display: 'block' },
  title: {
    fontFamily: '"Aptos Display", Aptos, "Segoe UI", sans-serif',
    fontSize: '36px', fontWeight: 700, lineHeight: '1.15', margin: '0 0 8px',
    '@media (max-width: 480px)': { fontSize: '28px' }
  },
  subtitle: { margin: 0, fontSize: '14px', lineHeight: '1.5' },
  spark: {
    backgroundColor: tokens.colorPalettePeachBackground2,
    color: tokens.colorPalettePeachForeground2,
    padding: '4px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 600
  },
  thread: {
    position: 'absolute', bottom: 0, right: 0, width: '40%', height: '44px',
    opacity: 0.18, color: tokens.colorBrandForegroundInverted, pointerEvents: 'none'
  },
  layout: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1.25fr) minmax(300px, 1fr)',
    gap: '24px', padding: '28px', maxWidth: '1240px', margin: '0 auto',
    '@container (max-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr)', padding: '16px', gap: '16px' }
  },
  previewPanel: {
    backgroundColor: tokens.colorNeutralBackground1, borderRadius: '16px',
    border: `1px solid ${tokens.colorNeutralStroke2}`, padding: '24px',
    display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0,
    boxShadow: tokens.shadow2, alignSelf: 'start'
  },
  preview: { width: '100%', maxWidth: '540px', lineHeight: 0, minWidth: 0 },
  previewHeading: { display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px', alignItems: 'center' },
  sectionTitle: { margin: 0, fontSize: '18px', fontWeight: 600 },
  caption: { fontSize: '12px', color: tokens.colorNeutralForeground3 },
  summary: { margin: '0 0 16px', fontSize: '13px', lineHeight: '1.6', textAlign: 'center', overflowWrap: 'anywhere' },
  controls: {
    borderRadius: '16px', border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1, boxShadow: tokens.shadow2, minWidth: 0
  },
  section: { padding: '20px 24px', borderBottom: `1px solid ${tokens.colorNeutralStroke2}`, display: 'flex', flexDirection: 'column', gap: '16px' },
  sectionLabel: { fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 },
  number: { color: tokens.colorNeutralForeground3, fontSize: '12px' },
  swatches: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  swatch: {
    minWidth: '44px', width: '44px', height: '44px', padding: 0, borderRadius: '50%',
    border: `2px solid ${tokens.colorNeutralStroke1}`, position: 'relative'
  },
  selected: { outline: `2px solid ${tokens.colorBrandStroke1}`, outlineOffset: '3px' },
  check: { borderRadius: '50%', backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorNeutralForeground1, width: '20px', height: '20px', display: 'grid', placeItems: 'center' },
  pair: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '12px', '> *': { minWidth: 0 } },
  colorInput: { width: '100%', height: '36px', backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorNeutralStroke1}`, borderRadius: '6px', cursor: 'pointer', padding: '4px' },
  hint: { fontSize: '12px', lineHeight: '1.5', color: tokens.colorNeutralForeground3, margin: 0 },
  actions: { padding: '20px 24px', display: 'flex', gap: '12px', flexWrap: 'wrap' },
  footer: { padding: '0 28px 24px', maxWidth: '1240px', margin: '0 auto', fontSize: '12px', color: tokens.colorNeutralForeground3, lineHeight: '1.5' },
  alert: { color: tokens.colorPaletteRedForeground1, fontSize: '13px', padding: '8px 0' },
  warning: { fontSize: '12px', lineHeight: '1.5', padding: '8px 12px', borderRadius: '8px', color: tokens.colorPaletteYellowForeground2, backgroundColor: tokens.colorPaletteYellowBackground2 },
  status: { minHeight: '20px', fontSize: '12px', margin: '8px 0 0', color: tokens.colorNeutralForeground2 },
  file: { width: '100%', fontFamily: tokens.fontFamilyBase, fontSize: '13px', color: tokens.colorNeutralForeground1 },
  viewBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', width: '100%', gap: '8px', margin: '8px 0 12px' },
  viewControls: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', margin: '4px 0 12px' },
  tiles: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: '8px' },
  tile: {
    display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '6px', padding: '6px', height: 'auto', minWidth: 0,
    borderRadius: '10px', fontSize: '12px', fontWeight: 600, lineHeight: '1.25'
  },
  thumb: { width: '100%', aspectRatio: '1 / 1', borderRadius: '6px', display: 'block' }
});

class DesignerErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  public state = { failed: false };
  public static getDerivedStateFromError(): { failed: boolean } { return { failed: true }; }
  public render(): React.ReactNode {
    return this.state.failed ? <p role="alert">The designer could not be displayed. Open the component again to retry.</p> : this.props.children;
  }
}

function Designer(props: IChristmasJumperDesignerProps): React.ReactElement {
  const styles = useStyles();
  const design = React.useSyncExternalStore(props.service.subscribe, props.service.getSnapshot);
  const [status, setStatus] = React.useState('');
  const [error, setError] = React.useState('');
  const [loadingImage, setLoadingImage] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [spin, setSpin] = React.useState(false);
  const [webglUnavailable, setWebglUnavailable] = React.useState(false);
  const svg = React.useRef<SVGSVGElement>(null);
  const viewer = React.useRef<Jumper3DHandle>(null);
  const panels = React.useMemo(() => buildPanels(design), [design]);
  const view = webglUnavailable ? '2d' : design.view;
  const fileInput = React.useRef<HTMLInputElement>(null);
  const upload = React.useRef<AbortController>();
  const alive = React.useRef(true);
  const mode = props.displayMode || 'inline';
  const summary = describeDesign(design);

  React.useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; upload.current?.abort(); };
  }, []);

  React.useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => {
      props.onPublish(`Christmas jumper designer; ${mode}. ${summary} Available actions: edit, switch 2D/3D, rotate, reset, download ${view === '3d' ? 'PNG' : 'SVG'}, discuss design. No order placed.`)
        .catch(() => { if (active) setError('The design is still local, but Copilot context could not be updated.'); });
    }, 200);
    return () => { active = false; clearTimeout(timeout); };
  }, [props.onPublish, mode, summary, view]);

  const change = (patch: Partial<JumperDesign>): void => {
    props.service.update(patch);
    setStatus('');
  };

  const runAction = async (action: () => Promise<void>, message: string): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      await action();
      if (alive.current) setStatus(message);
    } catch {
      if (alive.current) setError('The host could not complete that action. Your local design is unchanged.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const handleFile = async (file: File | undefined): Promise<void> => {
    upload.current?.abort();
    if (!file) { setLoadingImage(false); return; }
    const controller = new AbortController();
    upload.current = controller;
    setLoadingImage(true);
    setError('');
    try {
      const dataUrl = await readFrontImage(file, props.targetDocument, controller.signal);
      if (!controller.signal.aborted && alive.current) {
        change({ image: { dataUrl, name: file.name }, motif: 'custom' });
        setStatus('Your image was added locally and selected as the artwork.');
      }
    } catch (imageError) {
      if (!controller.signal.aborted && alive.current) {
        setError(imageError instanceof Error ? imageError.message : 'The image could not be loaded.');
      }
    } finally {
      if (!controller.signal.aborted && alive.current) setLoadingImage(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const save = (url: string, name: string): void => {
    const link = props.targetDocument.createElement('a');
    link.href = url;
    link.download = name;
    props.targetDocument.body.appendChild(link);
    link.click();
    link.remove();
  };

  const download = (): void => {
    try {
      if (view === '3d') {
        if (!viewer.current) throw new Error('No 3D view');
        save(viewer.current.snapshot(), 'mindweave-christmas-jumper-3d.png');
        setStatus('PNG of the current 3D angle downloaded.');
        return;
      }
      if (!svg.current) throw new Error('No preview');
      const copy = svg.current.cloneNode(true) as SVGSVGElement;
      copy.setAttribute('width', '1280');
      copy.setAttribute('height', '760');
      const serialized = new XMLSerializer().serializeToString(copy);
      const url = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }));
      save(url, `mindweave-christmas-jumper-${design.side}.svg`);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`SVG of the ${design.side} downloaded with your current wording, colours and artwork.`);
    } catch {
      setError('The design could not be downloaded in this host.');
    }
  };

  const onUnavailable = React.useCallback(() => {
    setWebglUnavailable(true);
    setSpin(false);
  }, []);

  const lowContrast = design.text.length > 0 && textContrast(design) < 4.5;
  return (
    <main className={styles.root} aria-label="Christmas jumper designer" data-mode={mode}>
      <header className={styles.header}>
        <div>
          <span className={styles.brand}>Mindweave / Festive studio</span>
          <h1 className={styles.title}>A little festive, a lot of you.</h1>
          <p className={styles.subtitle}>Weave your own Christmas jumper. Thread suggests; you decide.</p>
        </div>
        <span className={styles.spark}>Made of good ideas</span>
        <svg className={styles.thread} viewBox="0 0 400 44" aria-hidden="true">
          <path d="M0 33Q90-24 200 28T400 22 M0 41Q110-15 230 32T400 8 M0 21Q90 54 210 10T400 33" stroke="currentColor" fill="none" strokeWidth="2" />
        </svg>
      </header>
      <div className={styles.layout}>
        <section className={styles.previewPanel} aria-label="Live garment preview">
          <div className={styles.previewHeading}>
            <h2 className={styles.sectionTitle}>Your festive knit</h2>
            <span className={styles.caption}>{view === '3d' ? '3D · Drag the jumper or handles' : `2D flat lay · ${design.side === 'back' ? 'Back' : 'Front'}`}</span>
          </div>
          <div className={styles.viewBar}>
            <TabList size="small" selectedValue={view} aria-label="Preview mode" onTabSelect={(_, data) => change({ view: data.value as JumperDesign['view'] })}>
              <Tab value="2d">2D flat lay</Tab>
              <Tab value="3d" disabled={webglUnavailable}>3D view</Tab>
            </TabList>
          </div>
          <div className={styles.preview}>
            {view === '3d'
              ? <Jumper3D ref={viewer} design={design} panels={panels} targetDocument={props.targetDocument} spin={spin} onUnavailable={onUnavailable} label="Your Christmas jumper in 3D" />
              : <JumperPreview2D design={design} panels={panels} svgRef={svg} />}
          </div>
          {view === '3d'
            ? <div className={styles.viewControls} role="group" aria-label="3D view controls">
              <Button size="small" icon={<ArrowRotateCounterclockwise24Regular />} onClick={() => { setSpin(false); viewer.current?.turn(-Math.PI / 4); }}>Turn left</Button>
              <Button size="small" icon={<ArrowRotateClockwise24Regular />} onClick={() => { setSpin(false); viewer.current?.turn(Math.PI / 4); }}>Turn right</Button>
              <Button size="small" onClick={() => { setSpin(false); viewer.current?.face('front'); }}>Show front</Button>
              <Button size="small" onClick={() => { setSpin(false); viewer.current?.face('back'); }}>Show back</Button>
              <ToggleButton size="small" checked={spin} icon={spin ? <Pause24Regular /> : <Play24Regular />} onClick={() => setSpin(value => !value)}>{spin ? 'Stop spinning' : 'Spin'}</ToggleButton>
            </div>
            : <div className={styles.viewControls} role="group" aria-label="Flat lay side">
              <ToggleButton size="small" checked={design.side === 'front'} onClick={() => change({ side: 'front' })}>Front</ToggleButton>
              <ToggleButton size="small" checked={design.side === 'back'} onClick={() => change({ side: 'back' })}>Back</ToggleButton>
            </div>}
          {webglUnavailable && <p className={styles.hint} role="status">3D needs WebGL, which this host or device does not provide. The 2D flat lay shows the same design.</p>}
          <p className={styles.summary}>{colourName(design.colour)} · {patternLabels[design.pattern]} · {motifLabels[design.motif]}<br />{design.text || 'No lettering'}</p>
          <Button appearance="primary" icon={<ArrowDownload24Regular />} onClick={download}>Download design</Button>
          {mode !== 'fullscreen' && props.canExpand && <Button appearance="subtle" icon={<ArrowExpand24Regular />} disabled={busy} onClick={() => { runAction(props.onExpand, 'Full-screen view requested.').catch(() => undefined); }}>View in full screen</Button>}
          <p className={styles.status} role="status">{status}</p>
        </section>
        <section className={styles.controls} aria-label="Design controls">
          <div className={styles.section}>
            <h2 className={styles.sectionLabel}><span className={styles.number}>01</span> Choose your colours</h2>
            <Field label={`Fabric · ${colourName(design.colour)}`}>
              <div className={styles.swatches}>
                {garmentColours.map(colour => <Button key={colour.value} className={`${styles.swatch} ${design.colour === colour.value ? styles.selected : ''}`} style={{ backgroundColor: colour.value }} aria-label={colour.name} aria-pressed={design.colour === colour.value} onClick={() => change({ colour: colour.value })}>
                  {design.colour === colour.value && <span className={styles.check}><Checkmark16Regular /></span>}
                </Button>)}
              </div>
            </Field>
            <div className={styles.pair}>
              <Field label="Custom fabric colour"><input className={styles.colorInput} type="color" value={design.colour} aria-label="Custom fabric colour" onChange={event => change({ colour: event.target.value })} /></Field>
              <Field label="Collar, cuffs & hem"><input className={styles.colorInput} type="color" value={design.trimColour} aria-label="Trim colour" onChange={event => change({ trimColour: event.target.value })} /></Field>
            </div>
            <div className={styles.pair}>
              <Field label="Knitted pattern" hint="Runs around the body and both sleeves">
                <Select value={design.pattern} onChange={(_, data) => change({ pattern: data.value as JumperDesign['pattern'] })}>
                  {patterns.map(pattern => <option key={pattern} value={pattern}>{patternLabels[pattern]}</option>)}
                </Select>
              </Field>
              <Field label="Pattern accent"><input className={styles.colorInput} type="color" value={design.accentColour} aria-label="Pattern accent colour" onChange={event => change({ accentColour: event.target.value })} /></Field>
            </div>
            <Field label={`Sleeve angle · ${design.armAngle}°`} hint="Patterns and sleeve lettering follow the arm angle">
              <Slider aria-label="Sleeve angle" min={20} max={75} value={design.armAngle} onChange={(_, data) => change({ armAngle: data.value })} />
            </Field>
          </div>
          <div className={styles.section}>
            <h2 className={styles.sectionLabel}><span className={styles.number}>02</span> Make it personal</h2>
            <Field label="Text on your jumper" hint={`${design.text.length}/40 characters · Leave empty for no lettering`}>
              <Input value={design.text} maxLength={40} placeholder="Your festive message" onChange={(_, data) => change({ text: data.value })} />
            </Field>
            <div className={styles.pair}>
              <Field label="Lettering colour"><input className={styles.colorInput} type="color" value={design.textColour} aria-label="Lettering colour" onChange={event => change({ textColour: event.target.value })} /></Field>
              <Field label={`Lettering size · ${design.textSize}px`} hint="Long wording fits automatically">
                <Slider aria-label="Lettering size" min={14} max={32} value={design.textSize} onChange={(_, data) => change({ textSize: data.value })} />
              </Field>
            </div>
            <div className={styles.pair}>
              <Field label="Text placement">
                <Select value={design.textPlacement} onChange={(_, data) => change({ textPlacement: data.value as JumperDesign['textPlacement'], side: data.value === 'back' ? 'back' : data.value === 'chest' || data.value === 'centre' || data.value === 'hem' ? 'front' : design.side })}>
                  {textPlacements.map(placement => <option key={placement} value={placement}>{placementLabels[placement]}</option>)}
                </Select>
              </Field>
              <Field label="Text wrapping" hint={design.textPlacement.endsWith('sleeve') && design.textWrap === 'arch' ? 'Sleeve wording runs straight along the arm' : undefined}>
                <Select value={design.textWrap} onChange={(_, data) => change({ textWrap: data.value as JumperDesign['textWrap'] })}>
                  {textWraps.map(wrap => <option key={wrap} value={wrap}>{wrapLabels[wrap]}</option>)}
                </Select>
              </Field>
            </div>
            {lowContrast && <div className={styles.warning} role="status">Low lettering contrast. Try a darker text colour on light fabric, or cream on dark fabric.</div>}
          </div>
          <div className={styles.section}>
            <h2 className={styles.sectionLabel}><span className={styles.number}>03</span> Choose your artwork</h2>
            <div role="group" aria-label="Artwork" className={styles.tiles}>
              {motifs.filter(motif => motif !== 'custom' || design.image).map(motif => (
                <Button key={motif} className={`${styles.tile} ${design.motif === motif ? styles.selected : ''}`} aria-pressed={design.motif === motif} onClick={() => change({ motif })}>
                  <svg className={styles.thumb} viewBox="0 0 200 200" aria-hidden="true"><ArtworkSvg prims={motifThumbnail(design, motif)} tagged={false} /></svg>
                  {motifLabels[motif]}
                </Button>
              ))}
            </div>
            {design.motif !== 'none' && <div className={styles.pair}>
              <Field label="Artwork placement">
                <Select value={design.motifPlacement} onChange={(_, data) => change({ motifPlacement: data.value as JumperDesign['motifPlacement'], side: data.value === 'back' ? 'back' : 'front' })}>
                  {motifPlacements.map(placement => <option key={placement} value={placement}>{motifPlacementLabels[placement]}</option>)}
                </Select>
              </Field>
              <Field label={`Artwork size · ${design.imageSize}%`}><Slider aria-label="Artwork size" min={60} max={140} value={design.imageSize} onChange={(_, data) => change({ imageSize: data.value })} /></Field>
            </div>}
            <Switch label="Hanging baubles" checked={design.baubles} onChange={(_, data) => change({ baubles: data.checked })} />
            <Field label={<span><ImageAdd24Regular /> Your own image</span>} hint="PNG, JPEG or WebP · Up to 2 MB · Kept on this device">
              <input ref={fileInput} className={styles.file} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Your own image" onChange={event => { handleFile(event.target.files?.[0]).catch(() => undefined); }} />
            </Field>
            {loadingImage && <p className={styles.hint} role="status">Preparing your image…</p>}
            {design.image && <Button onClick={() => { upload.current?.abort(); setLoadingImage(false); change({ image: undefined }); setStatus('Your image was removed.'); }}>Remove your image</Button>}
            {error && <p className={styles.alert} role="alert">{error}</p>}
          </div>
          <div className={styles.actions}>
            <Button icon={<ArrowReset24Regular />} onClick={() => { upload.current?.abort(); setLoadingImage(false); setError(''); props.service.reset(); setStatus('Design reset to the starting brief.'); }}>Reset design</Button>
            <Button icon={<Chat24Regular />} disabled={busy} onClick={() => { runAction(() => props.onFollowUp(describeDesign(props.service.getSnapshot())), 'Design sent to Copilot for discussion.').catch(() => undefined); }}>Discuss with Copilot</Button>
          </div>
        </section>
      </div>
      <footer className={styles.footer}>Designed by {props.currentUser || 'you'} · A local illustration, not an order or manufacturing file. Uploaded artwork is never sent to Copilot. Downloads include your chosen artwork.</footer>
    </main>
  );
}

export default function ChristmasJumperDesigner(props: IChristmasJumperDesignerProps): React.ReactElement {
  const renderer = React.useMemo(() => createDOMRenderer(props.targetDocument), [props.targetDocument]);
  const prefix = React.useId().replace(/:/g, '');
  return (
    <RendererProvider renderer={renderer} targetDocument={props.targetDocument}>
      <IdPrefixProvider value={prefix}>
        <FluentProvider theme={designerTheme(props.theme === 'dark')} targetDocument={props.targetDocument}>
          <DesignerErrorBoundary><Designer {...props} /></DesignerErrorBoundary>
        </FluentProvider>
      </IdPrefixProvider>
    </RendererProvider>
  );
}
