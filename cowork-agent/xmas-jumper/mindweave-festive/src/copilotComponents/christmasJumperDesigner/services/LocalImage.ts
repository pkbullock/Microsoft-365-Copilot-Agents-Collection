export async function readFrontImage(file: File, targetDocument: Document, signal: AbortSignal): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a PNG, JPEG or WebP image. SVG and animated images are not supported.');
  }
  if (file.size > 2 * 1024 * 1024) throw new Error('Choose an image smaller than 2 MB.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    const abort = (): void => { reader.abort(); reject(new Error('Image selection cancelled.')); };
    reader.onload = () => { signal.removeEventListener('abort', abort); resolve(String(reader.result)); };
    reader.onerror = () => { signal.removeEventListener('abort', abort); reject(new Error('The image could not be read.')); };
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    else reader.readAsDataURL(file);
  });
  if (signal.aborted) throw new Error('Image selection cancelled.');
  return new Promise<string>((resolve, reject) => {
    const image = targetDocument.createElement('img');
    const abort = (): void => {
      image.onload = null;
      image.onerror = null;
      image.src = '';
      reject(new Error('Image selection cancelled.'));
    };
    const cleanup = (): void => {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener('abort', abort);
    };
    signal.addEventListener('abort', abort, { once: true });
    image.onerror = () => { cleanup(); reject(new Error('That file is not a readable image.')); };
    image.onload = () => {
      cleanup();
      if (image.naturalWidth * image.naturalHeight > 16000000) {
        reject(new Error('Choose an image with fewer than 16 million pixels.'));
        return;
      }
      try {
        const canvas = targetDocument.createElement('canvas');
        const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Image processing is unavailable in this host.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        reject(error);
      }
    };
    if (signal.aborted) abort();
    else image.src = dataUrl;
  });
}
