import * as React from 'react';
import {
  FluentProvider, IdPrefixProvider, Button, Field, Input, Select, Slider, Switch, ToggleButton, makeStyles, mergeClasses, tokens
} from '@fluentui/react-components';
import {
  ArrowExpand24Regular, ArrowDownload24Regular, ArrowReset24Regular, Chat24Regular, ImageAdd24Regular, Checkmark16Regular,
  ArrowRotateClockwise24Regular, ArrowRotateCounterclockwise24Regular, Play24Regular, Pause24Regular
} from '@fluentui/react-icons';
import { createDOMRenderer, RendererProvider } from '@griffel/react';
import { featureFlags } from '../featureFlags';
import type { IChristmasJumperDesignerProps } from './IChristmasJumperDesignerProps';
import {
  colourName, describeDesign, garmentColours, motifLabels, motifPlacementLabels, motifPlacements, motifs, offsetLabel, patterns, placementLabels,
  textContrast, textPlacements, textWraps, wrapLabels, type JumperDesign
} from '../services/DesignService';
import { buildPanels, motifThumbnail } from '../services/JumperArtwork';
import { readFrontImage } from '../services/LocalImage';
import { christmasPalette, designerTheme } from './theme';
import { ArtworkSvg } from './ArtworkSvg';
import { Jumper3D, type Jumper3DHandle } from './Jumper3D';
import { SavedDesignControls } from './SavedDesignControls';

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
    backgroundImage: `linear-gradient(165deg, ${tokens.colorBrandBackground2} 0%, #13294A 55%, ${tokens.colorBrandBackground2Hover} 100%)`,
    color: tokens.colorBrandForegroundInverted,
    padding: '56px 32px 64px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    position: 'relative',
    overflow: 'hidden',
    isolation: 'isolate',
    '@media (max-width: 480px)': { padding: '48px 20px 56px' }
  },
  headerText: { position: 'relative', zIndex: 2, maxWidth: '640px' },
  eyebrow: {
    fontSize: '13px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px', display: 'block',
    color: christmasPalette.goldLight
  },
  title: {
    fontFamily: '"Aptos Display", Aptos, "Segoe UI", sans-serif',
    fontSize: '38px', fontWeight: 800, lineHeight: '1.12', margin: '0 0 10px',
    textShadow: '0 2px 18px rgba(0, 0, 0, 0.35)',
    '@media (max-width: 480px)': { fontSize: '28px' }
  },
  subtitle: { margin: 0, fontSize: '15px', lineHeight: '1.55', color: '#DCE8F2' },
  badge: {
    position: 'relative', zIndex: 2,
    backgroundColor: tokens.colorPalettePeachBackground2,
    color: tokens.colorPalettePeachForeground2,
    padding: '8px 16px', borderRadius: '999px', fontSize: '14px', fontWeight: 800, letterSpacing: '0.5px',
    boxShadow: `0 0 0 3px ${christmasPalette.goldLight}55, 0 6px 22px ${christmasPalette.gold}66`,
    transform: 'rotate(-4deg)'
  },
  lights: { position: 'absolute', top: 0, left: 0, width: '100%', height: '46px', zIndex: 1, pointerEvents: 'none' },
  bulb: {
    animationName: { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
    animationDuration: '2.4s', animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' }
  },
  snow: { position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' },
  flake: {
    fill: christmasPalette.snow, filter: 'drop-shadow(0 0 2px rgba(255, 255, 255, 0.6))',
    animationName: { from: { transform: 'translate(0, -300px)' }, to: { transform: 'translate(24px, 300px)' } },
    animationIterationCount: 'infinite', animationTimingFunction: 'linear',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' }
  },
  hills: { position: 'absolute', left: 0, bottom: '-1px', width: '100%', height: '48px', zIndex: 1, pointerEvents: 'none' },
  layout: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1.25fr) minmax(300px, 1fr)',
    gap: '24px', padding: '28px', maxWidth: '1240px', margin: '0 auto',
    '@container (max-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr)', padding: '16px', gap: '16px' }
  },
  previewPanel: {
    backgroundColor: tokens.colorNeutralBackground1, borderRadius: '16px', position: 'relative', overflow: 'hidden',
    border: `1px solid ${tokens.colorNeutralStroke2}`, padding: '24px',
    display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0,
    boxShadow: tokens.shadow2, alignSelf: 'start'
  },
  preview: {
    width: '100%', maxWidth: '540px', lineHeight: 0, minWidth: 0, borderRadius: '14px', margin: '8px 0 4px',
    backgroundImage: `radial-gradient(circle at 50% 42%, ${tokens.colorNeutralBackground1} 0%, ${tokens.colorNeutralBackground2} 72%)`
  },
  unavailable: {
    width: '100%', aspectRatio: '1 / 1', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '24px', boxSizing: 'border-box',
    lineHeight: '1.6', fontSize: '14px', color: tokens.colorNeutralForeground2
  },
  previewHeading: { display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px', alignItems: 'center' },
  sectionTitle: { margin: 0, fontSize: '18px', fontWeight: 600 },
  caption: { fontSize: '12px', color: tokens.colorNeutralForeground3 },
  summary: { margin: '0 0 16px', fontSize: '13px', lineHeight: '1.6', textAlign: 'center', overflowWrap: 'anywhere' },
  controls: {
    borderRadius: '16px', border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1, boxShadow: tokens.shadow2, minWidth: 0
  },
  section: { padding: '20px 24px', borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  sectionToggle: { cursor: 'pointer' },
  sectionLabel: { fontSize: '13px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '8px', margin: 0 },
  sectionContent: { display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' },
  number: {
    display: 'inline-grid', placeItems: 'center', width: '26px', height: '26px', borderRadius: '50%', fontSize: '11px', fontWeight: 800,
    color: christmasPalette.snow, backgroundColor: tokens.colorBrandBackground, boxShadow: `inset -3px -3px 6px rgba(0, 0, 0, 0.25)`
  },
  numberGreen: { backgroundColor: tokens.colorPaletteGreenBackground3 },
  numberGold: { backgroundColor: tokens.colorPalettePeachBackground2, color: tokens.colorPalettePeachForeground2 },
  candy: {
    height: '8px', borderRadius: '16px 16px 0 0',
    backgroundImage: `repeating-linear-gradient(135deg, ${tokens.colorBrandBackground} 0 12px, ${christmasPalette.snow} 12px 24px, ${tokens.colorPaletteGreenBackground3} 24px 36px, ${christmasPalette.snow} 36px 48px)`
  },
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
  viewControls: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', margin: '4px 0 12px' },
  tiles: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: '8px' },
  tile: {
    display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '6px', padding: '6px', height: 'auto', minWidth: 0,
    borderRadius: '10px', fontSize: '12px', fontWeight: 600, lineHeight: '1.25'
  },
  thumb: { width: '100%', aspectRatio: '1 / 1', borderRadius: '6px', display: 'block' }
});

const bulbColours = [christmasPalette.berry, christmasPalette.gold, '#2FB36B', christmasPalette.ice];
const bulbs = Array.from({ length: 24 }, (_, index) => {
  const x = 20 + index * (960 / 23);
  const phase = (x % 125) / 125;
  return { x, y: 6 + Math.sin(phase * Math.PI) * 13, colour: bulbColours[index % bulbColours.length] };
});
const snowflakes = Array.from({ length: 64 }, (_, index) => {
  const seed = Math.sin(index * 12.9898) * 43758.5453;
  const random = (offset: number): number => { const value = Math.sin(seed + offset) * 10000; return value - Math.floor(value); };
  return {
    x: Math.round(random(1) * 1000) / 10, y: Math.round(random(2) * 1000) / 10, size: 1 + random(3) * 2.4,
    opacity: 0.45 + random(4) * 0.5, duration: 7 + random(5) * 8, delay: random(6) * 12
  };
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
  const viewer = React.useRef<Jumper3DHandle>(null);
  const panels = React.useMemo(() => buildPanels(design), [design]);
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
      props.onPublish(`Christmas jumper designer; ${mode}. ${summary} Available actions: edit, rotate the 3D jumper, reset, download PNG, discuss design. No order placed.`)
        .catch(() => { if (active) setError('The design is still local, but Copilot context could not be updated.'); });
    }, 200);
    return () => { active = false; clearTimeout(timeout); };
  }, [props.onPublish, mode, summary]);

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
      if (!viewer.current) throw new Error('No 3D view');
      save(viewer.current.snapshot(), 'christmas-jumper-3d.png');
      setStatus('PNG of the current 3D angle downloaded.');
    } catch {
      setError('The design could not be downloaded in this host.');
    }
  };

  const onUnavailable = React.useCallback(() => {
    setWebglUnavailable(true);
    setSpin(false);
  }, []);

  const showSide = (side: 'front' | 'back' | undefined): void => {
    if (!side) return;
    setSpin(false);
    viewer.current?.face(side);
  };

  const lowContrast = design.text.length > 0 && textContrast(design) < 4.5;
  return (
    <main className={styles.root} aria-label="Ugly Christmas Jumper Designer" data-mode={mode}>
      <header className={styles.header}>
        <svg className={styles.snow} aria-hidden="true">{snowflakes.map((flake, index) => (
          <circle key={index} className={styles.flake} cx={`${flake.x}%`} cy={`${flake.y}%`} r={flake.size}
            style={{ opacity: flake.opacity, animationDuration: `${flake.duration}s`, animationDelay: `-${flake.delay}s` }} />
        ))}</svg>
        <svg className={styles.lights} viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 6Q62 34 125 8T250 8T375 8T500 8T625 8T750 8T875 8T1000 6" fill="none" stroke="#1D3B2C" strokeWidth="2" />
          {bulbs.map((bulb, index) => (
            <g key={index} className={styles.bulb} style={{ animationDelay: `${(index % 5) * 0.45}s` }}>
              <circle cx={bulb.x} cy={bulb.y + 9} r="9" fill={bulb.colour} opacity="0.35" />
              <rect x={bulb.x - 2.5} y={bulb.y - 2} width="5" height="5" rx="1" fill="#2F4A3A" />
              <ellipse cx={bulb.x} cy={bulb.y + 9} rx="4.5" ry="7" fill={bulb.colour} />
            </g>
          ))}
        </svg>
        <div className={styles.headerText}>
          <span className={styles.eyebrow}>Ugly Christmas Jumper Designer</span>
          <h1 className={styles.title}>Knit yourself something festive.</h1>
          <p className={styles.subtitle}>Pick your colours, add wording and artwork, then spin your jumper round in 3D.</p>
        </div>
        <span className={styles.badge}>Ho ho ho!</span>
        <svg className={styles.hills} viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30Q120 6 260 26T540 22T800 18T1000 26V48H0Z" style={{ fill: tokens.colorNeutralBackground2, opacity: 0.55 }} />
          <path d="M0 40Q160 20 340 36T700 32T1000 38V48H0Z" style={{ fill: tokens.colorNeutralBackground2 }} />
        </svg>
      </header>
      <div className={styles.layout}>
        <section className={styles.previewPanel} aria-label="Live garment preview">
          <div className={styles.previewHeading}>
            <h2 className={styles.sectionTitle}>Your festive knit</h2>
            <span className={styles.caption}>3D · Drag the jumper or handles</span>
          </div>
          <div className={styles.preview}>
            {webglUnavailable
              ? <div className={styles.unavailable} role="status">3D needs WebGL, which this host or device does not provide. You can still edit your design, discuss it with Copilot and try again on another device.</div>
              : <Jumper3D ref={viewer} design={design} panels={panels} targetDocument={props.targetDocument} spin={spin} onUnavailable={onUnavailable} label="Your Christmas jumper in 3D" />}
          </div>
          {!webglUnavailable && <div className={styles.viewControls} role="group" aria-label="3D view controls">
            <Button size="small" icon={<ArrowRotateCounterclockwise24Regular />} onClick={() => { setSpin(false); viewer.current?.turn(-Math.PI / 4); }}>Turn left</Button>
            <Button size="small" icon={<ArrowRotateClockwise24Regular />} onClick={() => { setSpin(false); viewer.current?.turn(Math.PI / 4); }}>Turn right</Button>
            <Button size="small" onClick={() => { setSpin(false); viewer.current?.face('front'); }}>Show front</Button>
            <Button size="small" onClick={() => { setSpin(false); viewer.current?.face('back'); }}>Show back</Button>
            <ToggleButton size="small" checked={spin} icon={spin ? <Pause24Regular /> : <Play24Regular />} onClick={() => setSpin(value => !value)}>{spin ? 'Stop spinning' : 'Spin'}</ToggleButton>
          </div>}
          <p className={styles.summary}>{colourName(design.colour)} · {patternLabels[design.pattern]} · {motifLabels[design.motif]}<br />{design.text || 'No lettering'}</p>
          <Button appearance="primary" icon={<ArrowDownload24Regular />} disabled={webglUnavailable} onClick={download}>Download design</Button>
          {mode !== 'fullscreen' && props.canExpand && <Button appearance="subtle" icon={<ArrowExpand24Regular />} disabled={busy} onClick={() => { runAction(props.onExpand, 'Full-screen view requested.').catch(() => undefined); }}>View in full screen</Button>}
          <p className={styles.status} role="status">{status}</p>
        </section>
        <section className={styles.controls} aria-label="Design controls">
          <div className={styles.candy} aria-hidden="true" />
          <details className={styles.section} open>
            <summary className={styles.sectionToggle}><h2 className={styles.sectionLabel}><span className={styles.number}>01</span> Choose your colours</h2></summary>
            <div className={styles.sectionContent}>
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
            {featureFlags.sleeveAngle && <Field label={`Sleeve angle · ${design.armAngle}°`} hint="Patterns and sleeve lettering follow the arm angle">
              <Slider aria-label="Sleeve angle" min={20} max={75} value={design.armAngle} onChange={(_, data) => change({ armAngle: data.value })} />
            </Field>}
            </div>
          </details>
          <details className={styles.section}>
            <summary className={styles.sectionToggle}><h2 className={styles.sectionLabel}><span className={mergeClasses(styles.number, styles.numberGreen)}>02</span> Make it personal</h2></summary>
            <div className={styles.sectionContent}>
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
                <Select value={design.textPlacement} onChange={(_, data) => { change({ textPlacement: data.value as JumperDesign['textPlacement'] }); showSide(data.value === 'back' ? 'back' : data.value.endsWith('sleeve') ? undefined : 'front'); }}>
                  {textPlacements.map(placement => <option key={placement} value={placement}>{placementLabels[placement]}</option>)}
                </Select>
              </Field>
              <Field label="Text wrapping" hint={design.textPlacement.endsWith('sleeve') && design.textWrap === 'arch' ? 'Sleeve wording runs straight along the arm' : undefined}>
                <Select value={design.textWrap} onChange={(_, data) => change({ textWrap: data.value as JumperDesign['textWrap'] })}>
                  {textWraps.map(wrap => <option key={wrap} value={wrap}>{wrapLabels[wrap]}</option>)}
                </Select>
              </Field>
            </div>
            {design.text && <Field label={`Text height · ${offsetLabel(design.textOffset)}`} hint={design.textPlacement.endsWith('sleeve') ? 'Middle is the default spot · Higher moves towards the shoulder' : 'Middle is the default spot · Stays between the collar and hem'}>
              <Slider aria-label="Text height" min={-100} max={100} step={5} value={design.textOffset} onChange={(_, data) => change({ textOffset: data.value })} />
            </Field>}
            {lowContrast && <div className={styles.warning} role="status">Low lettering contrast. Try a darker text colour on light fabric, or cream on dark fabric.</div>}
            </div>
          </details>
          <details className={styles.section}>
            <summary className={styles.sectionToggle}><h2 className={styles.sectionLabel}><span className={mergeClasses(styles.number, styles.numberGold)}>03</span> Choose your artwork</h2></summary>
            <div className={styles.sectionContent}>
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
                <Select value={design.motifPlacement} onChange={(_, data) => { change({ motifPlacement: data.value as JumperDesign['motifPlacement'] }); showSide(data.value === 'back' ? 'back' : 'front'); }}>
                  {motifPlacements.map(placement => <option key={placement} value={placement}>{motifPlacementLabels[placement]}</option>)}
                </Select>
              </Field>
              <Field label={`Artwork size · ${design.imageSize}%`}><Slider aria-label="Artwork size" min={60} max={140} value={design.imageSize} onChange={(_, data) => change({ imageSize: data.value })} /></Field>
            </div>}
            {design.motif !== 'none' && <Field label={`Artwork height · ${offsetLabel(design.imageOffset)}`} hint="Middle is the default spot · Stays between the collar and hem">
              <Slider aria-label="Artwork height" min={-100} max={100} step={5} value={design.imageOffset} onChange={(_, data) => change({ imageOffset: data.value })} />
            </Field>}
            <Switch label="Hanging baubles" checked={design.baubles} onChange={(_, data) => change({ baubles: data.checked })} />
            <Field label={<span><ImageAdd24Regular /> Your own image</span>} hint="PNG, JPEG or WebP · Up to 2 MB · Uploaded to OneDrive only when you save">
              <input ref={fileInput} className={styles.file} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Your own image" onChange={event => { handleFile(event.target.files?.[0]).catch(() => undefined); }} />
            </Field>
            {loadingImage && <p className={styles.hint} role="status">Preparing your image…</p>}
            {design.image && <Button onClick={() => { upload.current?.abort(); setLoadingImage(false); change({ image: undefined }); setStatus('Your image was removed.'); }}>Remove your image</Button>}
            </div>
          </details>
          <details className={styles.section}>
            <summary className={styles.sectionToggle}><h2 className={styles.sectionLabel}><span className={styles.number}>04</span> Save &amp; load designs</h2></summary>
            <div className={styles.sectionContent}>
              <SavedDesignControls service={props.service} savedDesigns={props.savedDesigns} preview={props.storagePreview} loadingImage={loadingImage}
                onLoaded={() => { upload.current?.abort(); setLoadingImage(false); setError(''); showSide('front'); }} />
            </div>
          </details>
          {error && <p className={styles.alert} role="alert">{error}</p>}
          <div className={styles.actions}>
            <Button icon={<ArrowReset24Regular />} onClick={() => { upload.current?.abort(); setLoadingImage(false); setError(''); props.service.reset(); setStatus('Design reset to the starting brief.'); }}>Reset design</Button>
            <Button icon={<Chat24Regular />} disabled={busy} onClick={() => { runAction(() => props.onFollowUp(describeDesign(props.service.getSnapshot())), 'Design sent to Copilot for discussion.').catch(() => undefined); }}>Discuss with Copilot</Button>
          </div>
        </section>
      </div>
      <footer className={styles.footer}>Designed by {props.currentUser || 'you'} · An illustration, not an order or manufacturing file. Uploaded artwork is never sent to Copilot. Saving a design uploads its settings and artwork to your OneDrive; downloads include your chosen artwork.</footer>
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
