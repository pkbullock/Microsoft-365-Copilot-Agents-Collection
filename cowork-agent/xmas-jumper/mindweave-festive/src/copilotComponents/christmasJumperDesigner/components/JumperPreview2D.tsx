import * as React from 'react';
import { artworkColours, describeDesign, mixColour, type JumperDesign } from '../services/DesignService';
import { BODY, SLEEVE, type Panels, type Prim } from '../services/JumperArtwork';
import { ArtworkSvg } from './ArtworkSvg';

const SCALE = 240 / 1024;
const TOP = 48;
const LEFT = 200;
const SLEEVE_LENGTH = SLEEVE.height * SCALE;
const SLEEVE_OUTLINE = `M-45 -16L45 -16L35 ${SLEEVE_LENGTH}Q0 ${SLEEVE_LENGTH + 5} -35 ${SLEEVE_LENGTH}Z`;

function bodyOutline(back: boolean): string {
  return `M270 52Q320 ${back ? 64 : 96} 370 52L428 62Q440 66 441 82L444 344Q320 354 196 344L199 82Q200 66 212 62Z`;
}

/** Shows the visible half of a wrap-around panel; the back half straddles the seam so it is drawn twice. */
function PanelWindow({ prims, start, width, panelWidth }: { prims: Prim[]; start: number; width: number; panelWidth: number }): React.ReactElement {
  const wraps = start + width > panelWidth;
  return <>
    <ArtworkSvg prims={prims} />
    {wraps && <g transform={`translate(${panelWidth} 0)`}><ArtworkSvg prims={prims} tagged={false} /></g>}
  </>;
}

export function JumperPreview2D({ design, panels, svgRef }: {
  design: JumperDesign;
  panels: Panels;
  svgRef?: React.Ref<SVGSVGElement>;
}): React.ReactElement {
  const id = React.useId().replace(/:/g, '');
  const back = design.side === 'back';
  const outline = bodyOutline(back);
  const shadow = artworkColours.eye;
  const bodyStart = back ? BODY.width * 0.75 : BODY.width * 0.25;
  const sleeveStart = back ? SLEEVE.width * 0.75 : SLEEVE.width * 0.25;
  const sleeves = [
    { screen: 'left', panel: back ? panels.right : panels.left, pivot: { x: 216, y: 74 }, rotate: 90 - design.armAngle },
    { screen: 'right', panel: back ? panels.left : panels.right, pivot: { x: 424, y: 74 }, rotate: design.armAngle - 90 }
  ];
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380" width="100%" role="img" aria-labelledby={`${id}-title ${id}-description`} data-testid="jumper-preview" data-side={design.side}>
      <title id={`${id}-title`}>{`Your Christmas jumper, ${design.side} view`}</title>
      <desc id={`${id}-description`}>{describeDesign(design)}</desc>
      <defs>
        <clipPath id={`${id}-body`}><path d={outline} /></clipPath>
        <clipPath id={`${id}-sleeve`}><path d={SLEEVE_OUTLINE} /></clipPath>
        <pattern id={`${id}-stitch`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M1.5 2L8 13L14.5 2" fill="none" stroke={artworkColours.thread} strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" />
          <path d="M0 15.5H16" stroke={shadow} strokeOpacity=".14" strokeWidth="1.2" />
        </pattern>
        <linearGradient id={`${id}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor={shadow} stopOpacity=".3" />
          <stop offset=".18" stopColor={shadow} stopOpacity=".04" />
          <stop offset=".5" stopColor={artworkColours.thread} stopOpacity=".07" />
          <stop offset=".82" stopColor={shadow} stopOpacity=".04" />
          <stop offset="1" stopColor={shadow} stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={`${id}-fold`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={shadow} stopOpacity=".22" />
          <stop offset=".25" stopColor={shadow} stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="320" cy="356" rx="190" ry="9" fill={shadow} opacity=".14" />
      {sleeves.map(sleeve => (
        <g key={sleeve.screen} transform={`translate(${sleeve.pivot.x} ${sleeve.pivot.y}) rotate(${sleeve.rotate})`} data-testid={`sleeve-${sleeve.screen}`} data-angle={design.armAngle}>
          <g clipPath={`url(#${id}-sleeve)`}>
            <g transform={`scale(${SCALE}) translate(${-sleeveStart - SLEEVE.width / 4} 0)`}>
              <PanelWindow prims={sleeve.panel} start={sleeveStart} width={SLEEVE.width / 2} panelWidth={SLEEVE.width} />
              <rect x={-SLEEVE.width} y="0" width={SLEEVE.width * 3} height={SLEEVE.height} fill={`url(#${id}-stitch)`} />
            </g>
            <path d={SLEEVE_OUTLINE} fill={`url(#${id}-shade)`} />
            <path d={SLEEVE_OUTLINE} fill={`url(#${id}-fold)`} />
          </g>
          <path d={SLEEVE_OUTLINE} fill="none" stroke={shadow} strokeOpacity=".25" strokeWidth="1" />
        </g>
      ))}
      <g clipPath={`url(#${id}-body)`}>
        <g transform={`translate(${LEFT - bodyStart * SCALE} ${TOP}) scale(${SCALE})`}>
          <PanelWindow prims={panels.body} start={bodyStart} width={BODY.width / 2} panelWidth={BODY.width} />
          <rect x="0" y="0" width={BODY.width * 2} height={BODY.height} fill={`url(#${id}-stitch)`} />
        </g>
        <path d={outline} fill={`url(#${id}-shade)`} />
        <path d="M432 64Q440 112 442 162M208 64Q200 112 198 162" stroke={shadow} strokeOpacity=".2" strokeWidth="1.5" fill="none" />
        {!back && <path d="M270 52Q320 64 370 52Q320 96 270 52Z" fill={mixColour(design.colour, '#000000', 0.45)} />}
      </g>
      <path d={outline} fill="none" stroke={shadow} strokeOpacity=".25" strokeWidth="1" />
      <g data-testid="collar" fill="none" strokeLinecap="round">
        <path d={back ? 'M270 52Q320 64 370 52' : 'M270 52Q320 96 370 52'} stroke={design.trimColour} strokeWidth="10" />
        <path d={back ? 'M270 52Q320 64 370 52' : 'M270 52Q320 96 370 52'} stroke={mixColour(design.trimColour, '#000000', 0.3)} strokeWidth="8" strokeDasharray="1.2 2.6" strokeOpacity=".5" />
        {!back && <path d="M272 52Q320 63 368 52" stroke={design.trimColour} strokeWidth="5" />}
      </g>
    </svg>
  );
}
