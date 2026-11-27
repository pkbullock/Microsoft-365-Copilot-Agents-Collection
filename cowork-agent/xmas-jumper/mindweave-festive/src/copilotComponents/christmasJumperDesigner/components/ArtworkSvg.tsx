import * as React from 'react';
import { FONT_FAMILY, type Prim } from '../services/JumperArtwork';

function transform(prim: { x?: number; y?: number; rotate?: number; scale?: number }): string | undefined {
  const parts: string[] = [];
  if (prim.x || prim.y) parts.push(`translate(${prim.x || 0} ${prim.y || 0})`);
  if (prim.rotate) parts.push(`rotate(${prim.rotate})`);
  if (prim.scale && prim.scale !== 1) parts.push(`scale(${prim.scale})`);
  return parts.length ? parts.join(' ') : undefined;
}

function renderPrim(prim: Prim, key: number, tagged: boolean): React.ReactElement {
  switch (prim.kind) {
    case 'rect':
      return <rect key={key} x={prim.x} y={prim.y} width={prim.w} height={prim.h} rx={prim.rx} fill={prim.fill} opacity={prim.opacity} data-testid={tagged ? prim.testId : undefined} />;
    case 'path':
      return <path key={key} d={prim.d} fill={prim.fill || 'none'} stroke={prim.stroke} strokeWidth={prim.width} strokeLinecap="round" strokeLinejoin="round" opacity={prim.opacity} data-testid={tagged ? prim.testId : undefined} />;
    case 'circle':
      return <circle key={key} cx={prim.cx} cy={prim.cy} r={prim.r} fill={prim.fill || 'none'} stroke={prim.stroke} strokeWidth={prim.width} opacity={prim.opacity} />;
    case 'text':
      return (
        <text key={key} x={prim.x} y={prim.y} transform={prim.rotate ? `rotate(${prim.rotate} ${prim.x} ${prim.y})` : undefined}
          fontSize={Math.round(prim.size * 10) / 10} fill={prim.fill} fontFamily={FONT_FAMILY} fontWeight="700" textAnchor="middle" dominantBaseline="central"
          stroke={prim.outline} strokeWidth={prim.size * 0.07} strokeLinejoin="round" paintOrder="stroke">{prim.text}</text>
      );
    case 'image':
      return <image key={key} href={prim.href} x={prim.x} y={prim.y} width={prim.w} height={prim.h} preserveAspectRatio="xMidYMid meet" data-testid={tagged ? prim.testId : undefined} />;
    default: {
      const data: Record<string, string> = {};
      if (tagged) Object.keys(prim.data || {}).forEach(name => { data[`data-${name}`] = prim.data![name]; });
      return <g key={key} transform={transform(prim)} data-testid={tagged ? prim.testId : undefined} {...data}>{prim.children.map((child, index) => renderPrim(child, index, tagged))}</g>;
    }
  }
}

/** Set `tagged` to false for decorative copies (thumbnails, seam repeats) so test ids and data stay unique. */
export function ArtworkSvg({ prims, tagged = true }: { prims: Prim[]; tagged?: boolean }): React.ReactElement {
  return <>{prims.map((prim, index) => renderPrim(prim, index, tagged))}</>;
}
