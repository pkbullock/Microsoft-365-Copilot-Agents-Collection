import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
const catalog = JSON.parse(await readFile('component-catalog.json', 'utf8'));
if (catalog.components.length !== 1) throw new Error('Extend gallery routes when adding another intent.');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const view of [
    { width: 640, theme: 'light', mode: 'inline', file: 'designer-inline.png' },
    { width: 1280, theme: 'light', mode: 'fullscreen', file: 'designer-fullscreen.png' },
    { width: 360, theme: 'dark', mode: 'inline', file: 'designer-dark-mobile.png' },
    { width: 1280, theme: 'light', mode: 'fullscreen', file: 'designer-3d.png', query: '&view=3d&motif=copilot&text=Merry%20Christmas%20from%20Mindweave&textWrap=wrap' }
  ]) {
    const page = await browser.newPage({ viewport: { width: view.width, height: 1000 }, reducedMotion: 'reduce' });
    await page.goto(`${pathToFileURL(path.resolve('preview/index.html')).href}?scoutTheme=${view.theme}&mode=${view.mode}${view.query || ''}`);
    await page.waitForFunction(() => document.getElementById('context')?.textContent?.includes('Christmas jumper designer'));
    if (view.query?.includes('view=3d')) await page.waitForFunction(() => Number(document.querySelector('[data-testid="jumper-3d"]')?.getAttribute('data-frames')) > 0);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) throw new Error('Gallery overflow');
    await page.getByRole('main').screenshot({ path: `assets/${view.file}`, animations: 'disabled' });
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Captured four current, clipped component gallery screenshots.');
