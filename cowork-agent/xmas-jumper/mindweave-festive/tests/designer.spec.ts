import { test, expect, type Locator, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const url = pathToFileURL(path.resolve('preview/index.html')).href;
const section = (page: Page, name: string): Locator => page.locator('summary').filter({ hasText: name });
const frames = async (viewer: Locator): Promise<number> => Number(await viewer.getAttribute('data-frames'));
const rendered = async (viewer: Locator): Promise<void> => { await expect.poll(() => frames(viewer)).toBeGreaterThan(0); };
const repaints = async (viewer: Locator, change: () => Promise<unknown>): Promise<void> => {
  const before = await frames(viewer);
  await change();
  await expect.poll(() => frames(viewer)).toBeGreaterThan(before);
};
const downloadPng = async (page: Page, file: string): Promise<Buffer> => {
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download design' }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toBe('christmas-jumper-3d.png');
  await download.saveAs(file);
  const png = await readFile(file);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return png;
};

test('the designer opens in 3D and colours, wording, placement, patterns, artwork, context and export follow the live draft', async ({ page }) => {
  const errors: string[] = [];
  const network: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(`${url}?scoutTheme=light`);
  const viewer = page.getByTestId('jumper-3d');
  await expect(viewer.locator('canvas')).toBeVisible();
  await rendered(viewer);
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByText('Flat lay')).toHaveCount(0);
  const original = await downloadPng(page, 'evidence/jumper-original.png');

  await repaints(viewer, () => page.getByRole('button', { name: 'Ice blue', exact: true }).click());
  await expect(viewer).toHaveAttribute('data-colour', '#9BD8EE');
  await section(page, 'Make it personal').click();
  await repaints(viewer, () => page.getByLabel('Text on your jumper', { exact: true }).fill('Let it snow'));
  await expect(viewer).toHaveAttribute('data-text', 'Let it snow');
  await page.getByLabel('Trim colour', { exact: true }).fill('#176247');
  await expect(viewer).toHaveAttribute('data-trim', '#176247');
  await page.getByLabel('Lettering colour', { exact: true }).fill('#192c46');
  await expect(viewer).toHaveAttribute('data-text-colour', '#192C46');
  await page.getByRole('slider', { name: 'Lettering size', exact: true }).focus();
  await page.keyboard.press('End');
  await expect(viewer).toHaveAttribute('data-text-size', '32');
  await expect(viewer).toHaveAttribute('data-text-offset', '0');
  await repaints(viewer, async () => {
    await page.getByRole('slider', { name: 'Text height', exact: true }).focus();
    await page.keyboard.press('PageUp');
  });
  await expect(viewer).not.toHaveAttribute('data-text-offset', '0');
  await page.keyboard.press('End');
  await expect(viewer).toHaveAttribute('data-text-offset', '100');
  await expect(page.getByText('Text height · 100% higher')).toBeVisible();
  await page.getByLabel('Text wrapping').selectOption('arch');
  await expect(viewer).toHaveAttribute('data-text-wrap', 'arch');
  await page.getByLabel('Text placement').selectOption('back');
  await expect(viewer).toHaveAttribute('data-text-placement', 'back');
  await expect(viewer).toHaveAttribute('data-yaw', '180');
  await page.getByLabel('Text placement').selectOption('right-sleeve');
  await expect(page.getByText('Sleeve wording runs straight along the arm')).toBeVisible();
  await page.getByLabel('Text wrapping').selectOption('around');
  await page.getByLabel('Text placement').selectOption('chest');
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  await repaints(viewer, () => page.getByLabel('Knitted pattern').selectOption('snowflakes'));
  await expect(viewer).toHaveAttribute('data-pattern', 'snowflakes');
  await expect(page.getByRole('slider', { name: 'Sleeve angle', exact: true })).toHaveCount(0);
  await expect(viewer).toHaveAttribute('data-arm-angle', '55');
  await section(page, 'Choose your artwork').click();
  await page.getByRole('switch', { name: 'Hanging baubles' }).uncheck();
  await expect(viewer).toHaveAttribute('data-baubles', 'false');
  for (const [name, motif] of [['Arcade chomper', 'chomper'], ['Snowflake', 'snowflake'], ['Microsoft 365 Copilot', 'copilot']]) {
    await repaints(viewer, () => page.getByRole('button', { name, exact: true }).click());
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(viewer).toHaveAttribute('data-motif', motif);
  }
  await repaints(viewer, async () => {
    await page.getByRole('slider', { name: 'Artwork height', exact: true }).focus();
    await page.keyboard.press('Home');
  });
  await expect(viewer).toHaveAttribute('data-image-offset', '-100');
  await page.getByLabel('Artwork placement').selectOption('back');
  await expect(viewer).toHaveAttribute('data-motif-placement', 'back');
  await expect(viewer).toHaveAttribute('data-yaw', '180');
  await page.getByLabel('Artwork placement').selectOption('badge');
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  await page.getByRole('button', { name: 'No artwork', exact: true }).click();
  await expect(viewer).toHaveAttribute('data-motif', 'none');

  await page.getByRole('button', { name: 'Turn right' }).click();
  await expect(viewer).not.toHaveAttribute('data-yaw', '0');
  await page.getByRole('button', { name: 'Show back' }).click();
  await expect(viewer).toHaveAttribute('data-yaw', '180');
  await viewer.focus();
  await page.keyboard.press('Home');
  await expect(viewer).toHaveAttribute('data-yaw', '0');
  const box = (await viewer.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(viewer).not.toHaveAttribute('data-yaw', '0');

  await page.getByRole('button', { name: 'View in full screen' }).click();
  await expect(page.getByRole('main')).toHaveAttribute('data-mode', 'fullscreen');
  await expect(page.getByLabel('Text on your jumper', { exact: true })).toHaveValue('Let it snow');
  await expect(page.locator('#context')).toContainText('fullscreen');
  await expect(page.locator('#context')).toContainText('all the way around');
  await expect(page.locator('#context')).toContainText('3D rotatable view');
  await expect(page.locator('#context')).toContainText('download PNG');
  await page.getByRole('button', { name: 'Discuss with Copilot' }).click();
  await expect(page.locator('#followup')).toContainText('Let it snow');
  const edited = await downloadPng(page, 'evidence/jumper-3d.png');
  expect(edited.length).toBeGreaterThan(15000);
  expect(edited.equals(original)).toBe(false);
  await expect(page.getByRole('status').filter({ hasText: 'PNG of the current 3D angle downloaded' })).toBeVisible();
  await page.screenshot({ path: 'evidence/designer-3d.png', fullPage: true });
  await page.getByRole('button', { name: 'Reset design' }).click();
  await expect(viewer).toHaveAttribute('data-colour', '#B82035');
  await expect(viewer).toHaveAttribute('data-text', 'Merry & bright');
  await expect(viewer).toHaveAttribute('data-motif', 'reindeer');
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
});

test('3D grab handles turn and tilt the jumper by mouse and keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${url}?scoutTheme=dark`);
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

  await expect(viewer).toHaveAttribute('data-arm-angle', '55');
  await viewer.screenshot({ path: 'evidence/designer-3d-handles.png' });
  expect(errors).toEqual([]);
});

test('without WebGL the designer explains and keeps editing available', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto(`${url}?scoutTheme=light`);
  await expect(page.getByRole('status').filter({ hasText: '3D needs WebGL' })).toBeVisible();
  await expect(page.getByTestId('jumper-3d')).toHaveCount(0);
  await expect(page.getByRole('group', { name: '3D view controls' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download design' })).toBeDisabled();
  await section(page, 'Make it personal').click();
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Still editable');
  await expect(page.locator('#context')).toContainText('Still editable');
});

test('local image appears, exports, removes cleanly and rejects invalid files', async ({ page }) => {
  await page.goto(`${url}?scoutTheme=light`);
  const viewer = page.getByTestId('jumper-3d');
  await rendered(viewer);
  await section(page, 'Choose your artwork').click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=', 'base64');
  await repaints(viewer, () => page.getByLabel('Your own image', { exact: true }).setInputFiles({ name: 'personal.png', mimeType: 'image/png', buffer: png }));
  await expect(viewer).toHaveAttribute('data-motif', 'custom');
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('slider', { name: 'Artwork size', exact: true }).focus();
  await page.keyboard.press('End');
  await expect(viewer).toHaveAttribute('data-image-size', '140');
  await expect(page.locator('#context')).toContainText('local front image');
  await expect(page.locator('#context')).not.toContainText('personal.png');
  await downloadPng(page, 'evidence/image-jumper.png');
  await page.getByRole('button', { name: 'Remove your image' }).click();
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveCount(0);
  await expect(viewer).toHaveAttribute('data-motif', 'reindeer');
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
      await rendered(page.getByTestId('jumper-3d'));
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
  await section(page, 'Make it personal').click();
  await page.getByLabel('Text on your jumper', { exact: true }).focus();
  await page.keyboard.type('Keyboard');
  await expect(page.getByTestId('jumper-3d')).toHaveAttribute('data-text', /Keyboard/);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Lettering colour', { exact: true })).toBeFocused();
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'evidence/designer-zoom-200.png', fullPage: true });
});

test('design sections expand independently and retain edits when collapsed', async ({ page }) => {
  await page.goto(`${url}?scoutTheme=light`);
  const colours = section(page, 'Choose your colours');
  const personal = section(page, 'Make it personal');
  const artwork = section(page, 'Choose your artwork');
  await expect(colours.locator('..')).toHaveAttribute('open', '');
  await expect(personal.locator('..')).not.toHaveAttribute('open');
  await expect(artwork.locator('..')).not.toHaveAttribute('open');
  await expect(page.getByLabel('Text on your jumper', { exact: true })).not.toBeVisible();
  await expect(page.getByLabel('Your own image', { exact: true })).not.toBeVisible();

  await personal.focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Happy holidays');
  await artwork.click();
  await expect(colours.locator('..')).toHaveAttribute('open', '');
  await expect(personal.locator('..')).toHaveAttribute('open', '');
  await expect(page.getByLabel('Your own image', { exact: true })).toBeVisible();
  await personal.click();
  await expect(page.getByLabel('Text on your jumper', { exact: true })).not.toBeVisible();
  await personal.click();
  await expect(page.getByLabel('Text on your jumper', { exact: true })).toHaveValue('Happy holidays');
  await colours.focus();
  await page.keyboard.press('Space');
  await expect(colours.locator('..')).not.toHaveAttribute('open');
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Still open');
  await expect(colours.locator('..')).not.toHaveAttribute('open');
});

test('named saves restore settings and uploaded artwork only after explicit confirmation', async ({ page }) => {
  const network: string[] = [];
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(`${url}?scoutTheme=light`);
  const viewer = page.getByTestId('jumper-3d');
  await rendered(viewer);
  await section(page, 'Save & load designs').click();
  await expect(page.getByText('No OneDrive connection.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh saved designs', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'No saved jumper designs yet.' })).toBeVisible();
  await section(page, 'Make it personal').click();
  await section(page, 'Choose your artwork').click();
  await page.getByLabel('Text on your jumper', { exact: true }).fill('Saved with artwork');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=', 'base64');
  await repaints(viewer, () => page.getByLabel('Your own image', { exact: true }).setInputFiles({ name: 'private.png', mimeType: 'image/png', buffer: png }));
  await page.getByRole('slider', { name: 'Text height', exact: true }).focus();
  await page.keyboard.press('End');
  await page.getByLabel('Design name', { exact: true }).fill('Family party');
  await page.getByRole('button', { name: 'Save new design', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'saved in this preview session only' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset design', exact: true }).click();
  await page.getByLabel('Design name', { exact: true }).fill('Fresh start');
  await page.getByRole('button', { name: 'Save new design', exact: true }).click();
  await expect(page.getByLabel('Saved designs', { exact: true }).locator('option')).toHaveCount(2);
  await page.setViewportSize({ width: 360, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByLabel('Saved designs', { exact: true }).selectOption('1');
  await page.getByRole('button', { name: 'Load saved design', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const dialog = await page.getByRole('dialog').boundingBox();
  expect(dialog!.x).toBeGreaterThanOrEqual(0);
  expect(dialog!.x + dialog!.width).toBeLessThanOrEqual(360);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(viewer).toHaveAttribute('data-text', 'Merry & bright');
  await page.getByRole('button', { name: 'Load saved design', exact: true }).click();
  await page.getByRole('button', { name: 'Load and replace', exact: true }).click();
  await expect(viewer).toHaveAttribute('data-text', 'Saved with artwork');
  await expect(viewer).toHaveAttribute('data-text-offset', '100');
  await expect(viewer).toHaveAttribute('data-motif', 'custom');
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Saved designs', { exact: true }).selectOption('2');
  await page.getByRole('button', { name: 'Load saved design', exact: true }).click();
  await page.getByRole('button', { name: 'Load and replace', exact: true }).click();
  await expect(viewer).toHaveAttribute('data-motif', 'reindeer');
  await expect(page.getByRole('button', { name: 'Your image', exact: true })).toHaveCount(0);
  await page.getByLabel('Design name', { exact: true }).fill('../not a file');
  await page.getByRole('button', { name: 'Save new design', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('file-path characters');
  await expect(page.getByLabel('Saved designs', { exact: true }).locator('option')).toHaveCount(2);
  await expect(page.locator('#context')).not.toContainText('private.png');
  await expect(page.locator('#context')).not.toContainText('base64');
  expect(network).toEqual([]);
});
