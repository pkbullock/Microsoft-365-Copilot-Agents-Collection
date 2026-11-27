import { FONT_FAMILY, type Prim } from '../services/JumperArtwork';

export interface ImageCache {
  get: (href: string) => HTMLImageElement | undefined;
  dispose: () => void;
}

/** Loads only data: URLs (built-in logo and local uploads), so textures are never tainted and no requests are made. */
export function createImageCache(targetDocument: Document, onLoad: () => void): ImageCache {
  const images = new Map<string, HTMLImageElement>();
  let disposed = false;
  return {
    get: href => {
      if (!href.startsWith('data:image/')) return undefined;
      let image = images.get(href);
      if (!image) {
        image = targetDocument.createElement('img');
        image.onload = () => { if (!disposed) onLoad(); };
        image.src = href;
        images.set(href, image);
      }
      return image.complete && image.naturalWidth > 0 ? image : undefined;
    },
    dispose: () => {
      disposed = true;
      images.forEach(image => { image.onload = null; });
      images.clear();
    }
  };
}

function paint(context: CanvasRenderingContext2D, prim: Prim, images: ImageCache): void {
  context.save();
  switch (prim.kind) {
    case 'rect':
      context.globalAlpha *= prim.opacity ?? 1;
      context.fillStyle = prim.fill;
      context.beginPath();
      if (prim.rx) context.roundRect(prim.x, prim.y, prim.w, prim.h, prim.rx);
      else context.rect(prim.x, prim.y, prim.w, prim.h);
      context.fill();
      break;
    case 'path': {
      context.globalAlpha *= prim.opacity ?? 1;
      const path = new Path2D(prim.d);
      if (prim.fill) { context.fillStyle = prim.fill; context.fill(path); }
      if (prim.stroke) {
        context.strokeStyle = prim.stroke;
        context.lineWidth = prim.width || 1;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.stroke(path);
      }
      break;
    }
    case 'circle':
      context.globalAlpha *= prim.opacity ?? 1;
      context.beginPath();
      context.arc(prim.cx, prim.cy, prim.r, 0, Math.PI * 2);
      if (prim.fill) { context.fillStyle = prim.fill; context.fill(); }
      if (prim.stroke) { context.strokeStyle = prim.stroke; context.lineWidth = prim.width || 1; context.stroke(); }
      break;
    case 'text':
      context.translate(prim.x, prim.y);
      if (prim.rotate) context.rotate(prim.rotate * Math.PI / 180);
      context.font = `700 ${prim.size}px ${FONT_FAMILY}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineJoin = 'round';
      context.lineWidth = prim.size * 0.07;
      context.strokeStyle = prim.outline;
      context.strokeText(prim.text, 0, 0);
      context.fillStyle = prim.fill;
      context.fillText(prim.text, 0, 0);
      break;
    case 'image': {
      const image = images.get(prim.href);
      if (image) {
        const scale = Math.min(prim.w / image.naturalWidth, prim.h / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        context.drawImage(image, prim.x + (prim.w - width) / 2, prim.y + (prim.h - height) / 2, width, height);
      }
      break;
    }
    default:
      context.translate(prim.x || 0, prim.y || 0);
      if (prim.rotate) context.rotate(prim.rotate * Math.PI / 180);
      if (prim.scale) context.scale(prim.scale, prim.scale);
      prim.children.forEach(child => paint(context, child, images));
  }
  context.restore();
}

export function createStitchTile(targetDocument: Document, bump: boolean): HTMLCanvasElement {
  const tile = targetDocument.createElement('canvas');
  tile.width = 16;
  tile.height = 16;
  const context = tile.getContext('2d');
  if (context) {
    if (bump) { context.fillStyle = '#808080'; context.fillRect(0, 0, 16, 16); }
    context.lineCap = 'round';
    context.lineWidth = bump ? 3.2 : 2;
    context.strokeStyle = bump ? '#E0E0E0' : 'rgba(255,255,255,0.16)';
    context.beginPath(); context.moveTo(1.5, 2); context.lineTo(8, 13); context.lineTo(14.5, 2); context.stroke();
    context.strokeStyle = bump ? '#404040' : 'rgba(0,0,0,0.14)';
    context.lineWidth = bump ? 1.6 : 1.2;
    context.beginPath(); context.moveTo(8, 15.5); context.lineTo(8, 14); context.stroke();
    context.beginPath(); context.moveTo(0, 15.5); context.lineTo(16, 15.5); context.stroke();
  }
  return tile;
}

export function paintPanel(canvas: HTMLCanvasElement, prims: Prim[], images: ImageCache, stitch: HTMLCanvasElement): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  prims.forEach(prim => paint(context, prim, images));
  const pattern = context.createPattern(stitch, 'repeat');
  if (pattern) {
    context.fillStyle = pattern;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
}
