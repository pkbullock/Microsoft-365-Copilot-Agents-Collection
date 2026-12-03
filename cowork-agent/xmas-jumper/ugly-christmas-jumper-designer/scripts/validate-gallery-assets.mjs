import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
const samples = JSON.parse(await readFile('assets/sample.json', 'utf8'));
const catalog = JSON.parse(await readFile('component-catalog.json', 'utf8'));
const runtimeMedia = catalog.media.filter(entry => entry.file).map(entry => entry.file.replace(/^assets\//, ''));
assert.equal(new Set(samples.map(sample => sample.name)).size, samples.length);
for (const sample of samples) {
  assert.equal(sample.source, 'pnp');
  for (const field of ['title', 'shortDescription', 'longDescription', 'products', 'authors', 'references']) assert.ok(sample[field]?.length);
  for (const key of ['SAMPLE-TYPE', 'CLIENT-SIDE-DEV', 'SPFX-VERSION']) assert.ok(sample.metadata.some(entry => entry.key === key && entry.value));
  assert.equal(sample.thumbnails.length, 4);
  assert.equal(new Set(sample.thumbnails.map(image => image.order)).size, 4);
  for (const image of sample.thumbnails) {
    assert.ok(image.alt.length > 20);
    const bytes = await readFile(`assets/${image.file}`);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(bytes.readUInt32BE(16) >= 360 && bytes.readUInt32BE(20) >= 300);
    assert.equal(image.url, `https://raw.githubusercontent.com/pkbullock/Microsoft-365-Copilot-Agents-Collection/main/cowork-agent/xmas-jumper/ugly-christmas-jumper-designer/assets/${image.file}`);
  }
  assert.deepEqual((await readdir('assets')).filter(name => name.endsWith('.png') && !runtimeMedia.includes(name)).sort(), sample.thumbnails.map(image => image.file).sort());
}
console.log('Gallery metadata, PNG dimensions, alt text and asset references passed.');
