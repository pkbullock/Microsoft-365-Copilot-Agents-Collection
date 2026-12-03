import assert from 'node:assert/strict';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const catalog = await json('component-catalog.json');
const pkg = await json('package.json');
const solution = await json('config/package-solution.json');
const config = await json('config/copilot-agent.json');
const plugin = await json('copilot/ai-plugin.json');
const manifest = await json('copilot/manifest.json');
const agent = await json('copilot/declarativeAgent.json');
const scaffold = (await json('.yo-rc.json'))['@microsoft/generator-sharepoint'];
const pins = {
  react: '18.3.1', 'react-dom': '18.3.1', '@fluentui/react-components': '9.74.6',
  '@fluentui/react-icons': '2.0.314', '@griffel/react': '1.7.7',
  '@microsoft/sp-copilot-component': catalog.generator,
  '@types/react': '18.3.31', '@types/react-dom': '18.3.7'
};
for (const [name, version] of Object.entries(pins)) assert.equal(pkg.dependencies[name] || pkg.devDependencies[name], version, `${name} pin`);
assert.equal(pkg.dependencies['@fluentui/react'], undefined, 'No direct Fluent v8');
assert.equal(solution.solution.id, catalog.solutionId);
assert.equal(scaffold.libraryId, catalog.solutionId);
assert.equal(scaffold.solutionName, pkg.name);
assert.equal(solution.paths.zippedPackage, `solution/${pkg.name}.sppkg`);
assert.equal(manifest.name.short, 'Ugly Christmas Jumper Designer');
assert.equal(manifest.name.full, manifest.name.short);
assert.equal(agent.name, manifest.name.full);
assert.equal(solution.solution.metadata.shortDescription.default, manifest.name.full);
assert.equal(plugin.name_for_human, catalog.pluginName);
assert.ok(plugin.name_for_human.length <= 20);
assert.ok(plugin.description_for_human.length <= 100);
assert.ok(plugin.description_for_model.length <= 2048);
assert.ok(manifest.description.short.length <= 80);
assert.deepEqual(config.agents[0].components, catalog.components.map(component => component.id));
assert.equal(new Set(catalog.components.map(component => component.id)).size, catalog.components.length);
assert.equal(new Set(catalog.components.map(component => component.tool)).size, catalog.components.length);
assert.equal((await readdir('src/copilotComponents')).length, catalog.components.length);
for (const entry of catalog.components) {
  const base = `src/copilotComponents/${entry.folder}/${entry.name}CopilotComponent`;
  const component = await json(`${base}.manifest.json`);
  assert.equal(component.id, entry.id);
  assert.equal(component.componentType, 'CopilotComponent');
  assert.equal(component.copilotType, 'Ux');
  assert.deepEqual(component.capabilities.availableDisplayModes, ['inline', 'fullscreen']);
  assert.equal(component.tools.length, 1);
  assert.equal(component.tools[0].name, entry.tool);
  assert.match(component.tools[0].description.default, /Do not use/);
  const adapter = await readFile(`${base}.tsx`, 'utf8');
  assert.match(adapter, /createRoot\(this.context.domElement\)/);
  assert.match(adapter, /await super.onTeardown\(reason\)/);
  assert.doesNotMatch(adapter, /BaseClientSideWebPart|postMessage|spHttpClient/);
  const properties = await readFile(`${base}Properties.ts`, 'utf8');
  assert.doesNotMatch(properties, /\.(?:min|max|length)\(/);
  for (const parameter of entry.parameters) assert.match(properties, new RegExp(`\\b${parameter}: z\\.[^\\n]*\\.optional\\(\\)\\s*\\.describe\\(`));
}
assert.equal(manifest.developer.name, 'Paul Bullock');
assert.deepEqual(solution.solution.webApiPermissionRequests, [{ resource: 'Microsoft Graph', scope: 'Files.ReadWrite.AppFolder' }]);
for (const field of ['websiteUrl', 'privacyUrl', 'termsOfUseUrl']) assert.equal(manifest.developer[field], 'https://pkbullock.com/community-terms');
await mkdir('evidence', { recursive: true });
await writeFile('evidence/catalog-audit.json', JSON.stringify({ result: 'passed', components: catalog.components.length, pins, sourceGuid: catalog.components[0].id }, null, 2) + '\n');
console.log('Catalog, generated identities, metadata, portable source schemas and baseline pins passed.');
