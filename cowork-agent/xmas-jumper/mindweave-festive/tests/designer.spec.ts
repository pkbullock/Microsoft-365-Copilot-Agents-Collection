import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const url = pathToFileURL(path.resolve('preview/index.html')).href;

test('colours, wording, placement, patterns, expansion, context and export follow the live draft', async ({ page }) => {
  const network: string[] = [];
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(`${url}?scoutTheme=light`);
  await page.getByRole('button', { name: 'Ice blue', exact: true }).click();
  await expect(page.getByTestId('fabric')).toHaveAttribute('fill', '#9BD8EE');
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Let it snow');
  const text = page.getByTestId('jumper-text');
  await expect(text).toHaveAttribute('data-text', 'Let it snow');
  await expect(text).toHaveText('Let it snow');
  await page.getByLabel('Trim colour', { exact: true }).fill('#176247');
  await expect(page.getByTestId('trim')).toHaveAttribute('fill', '#176247');
  await page.getByLabel('Lettering colour', { exact: true }).fill('#192c46');
  await expect(text).toHaveAttribute('data-fill', '#192C46');
  await page.getByRole('slider', { name: 'Lettering size', exact: true }).focus();
  await page.keyboard.press('End');
  await expect(text).toHaveAttribute('data-size', '32');
  await page.getByLabel('Text wrapping').selectOption('arch');
  await expect(text).toHaveAttribute('data-wrap', 'arch');
  await expect(text.locator('text')).toHaveCount('Let it snow'.length);
  await page.getByLabel('Text placement').selectOption('back');
  await expect(page.getByTestId('jumper-preview')).toHaveAttribute('data-side', 'back');
  await expect(text).toHaveAttribute('data-placement', 'back');
  await page.getByLabel('Text placement').selectOption('right-sleeve');
  await expect(page.getByTestId('sleeve-left').getByTestId('jumper-text')).toHaveAttribute('data-wrap', 'single');
  await page.getByLabel('Text wrapping').selectOption('around');
  await page.getByLabel('Text placement').selectOption('chest');
  await page.getByRole('button', { name: 'Front', exact: true }).click();
  expect(await text.locator('text').count()).toBeGreaterThan(3);
  await page.getByLabel('Knitted pattern').selectOption('snowflakes');
  await expect(page.getByTestId('snowflakes')).toBeVisible();
  await page.getByRole('slider', { name: 'Sleeve angle', exact: true }).focus();
  await page.keyboard.press('Home');
  await expect(page.getByTestId('sleeve-right')).toHaveAttribute('data-angle', '20');
  await page.getByRole('switch', { name: 'Hanging baubles' }).uncheck();
  await expect(page.getByTestId('baubles')).toHaveCount(0);
  for (const [name, id] of [['Arcade chomper', 'chomper'], ['Snowflake', 'snowflake-motif'], ['Microsoft 365 Copilot', 'copilot-logo']]) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId(id)).toHaveCount(1);
  }
  await expect(page.getByTestId('copilot-logo')).toHaveAttribute('href', /^data:image\/png;base64,/);
  await page.getByLabel('Artwork placement').selectOption('badge');
  await page.getByRole('button', { name: 'No artwork', exact: true }).click();
  await expect(page.getByTestId('reindeer')).toHaveCount(0);
  await expect(page.getByTestId('copilot-logo')).toHaveCount(0);
  await page.getByRole('button', { name: 'View in full screen' }).click();
  await expect(page.getByRole('main')).toHaveAttribute('data-mode', 'fullscreen');
  await expect(page.getByLabel('Text on your jumper', { exact: true })).toHaveValue('Let it snow');
  await expect(page.locator('#context')).toContainText('fullscreen');
  await expect(page.locator('#context')).toContainText('all the way around');
  await page.getByRole('button', { name: 'Discuss with Copilot' }).click();
  await expect(page.locator('#followup')).toContainText('Let it snow');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download design' }).click();
  const download = await downloaded;
  await download.saveAs('evidence/edited-jumper.svg');
  const illustration = await readFile('evidence/edited-jumper.svg', 'utf8');
  expect(illustration).toContain('Let it snow');
  expect(illustration).toContain('#9BD8EE');
  expect(illustration).toContain('#176247');
  await expect(page.getByRole('status').filter({ hasText: 'SVG of the front downloaded' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset design' }).click();
  await expect(page.getByTestId('fabric')).toHaveAttribute('fill', '#B82035');
  await expect(page.getByTestId('jumper-text')).toHaveAttribute('data-text', 'Merry & bright');
  await expect(page.getByTestId('reindeer')).toHaveCount(1);
  expect(network).toEqual([]);
});

test('3D view renders the same design, rotates by pointer and keyboard, and exports a PNG', async ({ page }) => {
  const errors: string[] = [];
  const network: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(`${url}?scoutTheme=light&motif=copilot`);
  await page.getByRole('tab', { name: '3D view' }).click();
  const viewer = page.getByTestId('jumper-3d');
  await expect(viewer.locator('canvas')).toBeVisible();
  await expect.poll(async () => Number(await viewer.getAttribute('data-frames'))).toBeGreaterThan(0);
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  await page.getByRole('button', { name: 'Turn right' }).click();
  await expect(viewer).not.toHaveAttribute('data-yaw', '0');
  await page.getByRole('button', { name: 'Show back' }).click();
  await expect(viewer).toHaveAttribute('data-yaw', '180');
  await viewer.focus();
  await page.keyboard.press('Home');
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  const box = await viewer.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 120, box!.y + box!.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(viewer).not.toHaveAttribute('data-yaw', '0');
  const before = Number(await viewer.getAttribute('data-frames'));
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Ho ho ho');
  await expect.poll(async () => Number(await viewer.getAttribute('data-frames'))).toBeGreaterThan(before);
  await expect(page.locator('#context')).toContainText('3D rotatable view');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download design' }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toBe('mindweave-christmas-jumper-3d.png');
  await download.saveAs('evidence/jumper-3d.png');
  const png = await readFile('evidence/jumper-3d.png');
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.length).toBeGreaterThan(15000);
  await expect(page.getByRole('status').filter({ hasText: 'PNG of the current 3D angle downloaded' })).toBeVisible();
  await page.screenshot({ path: 'evidence/designer-3d.png', fullPage: true });
  await page.getByRole('tab', { name: '2D flat lay' }).click();
  await expect(viewer).toHaveCount(0);
  await expect(page.getByTestId('jumper-preview')).toBeVisible();
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
});

test('3D grab handles turn and tilt the jumper by mouse and keyboard, with connected sleeves at any angle', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${url}?scoutTheme=dark&view=3d`);
  const viewer = page.getByTestId('jumper-3d');
  await expect.poll(async () => Number(await viewer.getAttribute('data-frames'))).toBeGreaterThan(0);
  expect(await viewer.locator('canvas').evaluate(canvas => getComputedStyle(canvas).cursor)).toBe('grab');
  const turn = page.getByRole('slider', { name: 'Turn the jumper' });
  const tilt = page.getByRole('slider', { name: 'Tilt the jumper' });
  await expect(turn).toHaveAttribute('aria-valuenow', '0');

  await page.getByTestId('turn-knob').scrollIntoViewIfNeeded();
  const knob = (await page.getByTestId('turn-knob').boundingBox())!;
  await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
  await page.mouse.down();
  await page.mouse.move(knob.x + knob.width / 2 + 160, knob.y - 20, { steps: 8 });
  await page.mouse.up();
  await expect(viewer).not.toHaveAttribute('data-yaw', '0');
  await expect(turn).toHaveAttribute('aria-valuenow', (await viewer.getAttribute('data-yaw'))!);

  const pitch = await viewer.getAttribute('data-pitch');
  await page.getByTestId('tilt-knob').scrollIntoViewIfNeeded();
  const tiltKnob = (await page.getByTestId('tilt-knob').boundingBox())!;
  await page.mouse.move(tiltKnob.x + tiltKnob.width / 2, tiltKnob.y + tiltKnob.height / 2);
  await page.mouse.down();
  await page.mouse.move(tiltKnob.x + tiltKnob.width / 2, tiltKnob.y + 90, { steps: 5 });
  await page.mouse.up();
  await expect(viewer).not.toHaveAttribute('data-pitch', pitch!);
  await expect(tilt).toHaveAttribute('aria-valuenow', (await viewer.getAttribute('data-pitch'))!);

  await turn.focus();
  await page.keyboard.press('Home');
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  await page.keyboard.press('ArrowRight');
  await expect(viewer).toHaveAttribute('data-yaw', '15');
  await tilt.focus();
  await page.keyboard.press('Home');
  const rest = await viewer.getAttribute('data-pitch');
  await page.keyboard.press('ArrowDown');
  await expect(viewer).not.toHaveAttribute('data-pitch', rest!);

  for (const key of ['Home', 'End']) {
    const before = Number(await viewer.getAttribute('data-frames'));
    await page.getByRole('slider', { name: 'Sleeve angle' }).focus();
    await page.keyboard.press(key);
    await expect.poll(async () => Number(await viewer.getAttribute('data-frames'))).toBeGreaterThan(before);
  }
  await viewer.screenshot({ path: 'evidence/designer-3d-handles.png' });
  expect(errors).toEqual([]);
});

test('without WebGL the designer explains and stays in the 2D flat lay', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto(`${url}?scoutTheme=light&view=3d`);
  await expect(page.getByRole('status').filter({ hasText: '3D needs WebGL' })).toBeVisible();
  await expect(page.getByTestId('jumper-preview')).toBeVisible();
  await expect(page.getByRole('tab', { name: '3D view' })).toBeDisabled();
});

test('local image appears, exports, removes cleanly and rejects invalid files', async ({ page }) => {
  await page.goto(`${url}?scoutTheme=light`);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=', 'base64');
  await page.getByLabel('Your own image', { exact: true }).setInputFiles({ name: 'personal.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('front-image')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const width = Number(await page.getByTestId('front-image').getAttribute('width'));
  await page.getByRole('slider', { name: 'Artwork size', exact: true }).focus();
  await page.keyboard.press('End');
  await expect.poll(async () => Number(await page.getByTestId('front-image').getAttribute('width'))).toBeCloseTo(width * 1.4, 0);
  await expect(page.getByTestId('reindeer')).toHaveCount(0);
  await expect(page.locator('#context')).toContainText('local front image');
  await expect(page.locator('#context')).not.toContainText('personal.png');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download design' }).click();
  await (await downloadEvent).saveAs('evidence/image-jumper.svg');
  expect(await readFile('evidence/image-jumper.svg', 'utf8')).toContain('data:image/png;base64,');
  await page.getByRole('button', { name: 'Remove your image' }).click();
  await expect(page.getByTestId('front-image')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('reindeer')).toBeVisible();
  await page.getByLabel('Your own image', { exact: true }).setInputFiles({ name: 'invalid.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText('PNG, JPEG or WebP');
});

for (const theme of ['light', 'dark']) {
  for (const width of [360, 768, 1280]) {
    test(`visual evidence ${theme} at ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${url}?scoutTheme=${theme}&mode=${width === 1280 ? 'fullscreen' : 'inline'}`);
      await expect(page.getByTestId('jumper-preview')).toBeVisible();
      await expect(page.locator('#context')).toContainText('Christmas jumper designer');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `evidence/designer-${theme}-${width}.png`, fullPage: true });
      expect(errors).toEqual([]);
    });
  }
}

test('keyboard access and enlarged text keep controls usable', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 });
  await page.goto(`${url}?scoutTheme=light`);
  await page.getByLabel('Text on your jumper', { exact: true }).focus();
  await page.keyboard.type('Keyboard');
  await expect(page.getByTestId('jumper-text')).toHaveAttribute('data-text', /Keyboard/);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Lettering colour', { exact: true })).toBeFocused();
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'evidence/designer-zoom-200.png', fullPage: true });
});
