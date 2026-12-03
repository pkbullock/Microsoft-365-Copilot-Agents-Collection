import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { unzipSync, strFromU8 } from 'fflate';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const catalog = JSON.parse(await readFile('component-catalog.json', 'utf8'));
const file = 'sharepoint/solution/ugly-christmas-jumper-designer.sppkg';
const bytes = await readFile(file);
assert.ok(bytes.length > 10000 && bytes.length < 5 * 1024 * 1024, 'Package size budget: 10 KB–5 MB');
const files = unzipSync(bytes);
const appManifest = strFromU8(files['AppManifest.xml']);
assert.ok(appManifest.includes(`ProductID="${catalog.solutionId}"`), 'Packaged solution ID matches its catalog');
const permissionRequests = [...appManifest.matchAll(/<WebApiPermissionRequest\s[^>]*>/g)].map(match => match[0]);
assert.equal(permissionRequests.length, 1, 'Only the app-folder Graph scope is requested');
assert.match(permissionRequests[0], /ResourceId="Microsoft Graph"/);
assert.match(permissionRequests[0], /Scope="Files.ReadWrite.AppFolder"/);
const bundles = Object.entries(files).filter(([name]) => name.endsWith('.js'));
assert.ok(bundles.length > 0, 'Package must embed runtime JS');
const bundleText = bundles.map(([, content]) => strFromU8(content)).join('\n');
assert.match(bundleText, /Merry & bright/);
assert.match(bundleText, /Your Christmas jumper/);
const embeddedZip = Object.entries(files).find(([name]) => name.endsWith('.zip'));
const teamZips = (await readdir('teams')).filter(name => name.endsWith('.zip'));
assert.equal(teamZips.length, 1);
const agentFiles = unzipSync(embeddedZip ? embeddedZip[1] : await readFile(`teams/${teamZips[0]}`));
const pluginEntry = Object.entries(agentFiles).find(([name]) => name.endsWith('ai-plugin.json'));
const manifestEntry = Object.entries(agentFiles).find(([name]) => name.endsWith('manifest.json'));
assert.ok(pluginEntry && manifestEntry, 'Generated plugin and Teams manifest must exist');
const plugin = JSON.parse(strFromU8(pluginEntry[1]));
const manifest = JSON.parse(strFromU8(manifestEntry[1]));
const authoredManifest = JSON.parse(await readFile('copilot/manifest.json', 'utf8'));
const agentEntry = Object.entries(agentFiles).find(([name]) => name.endsWith('declarativeAgent.json'));
assert.ok(agentEntry);
const agent = JSON.parse(strFromU8(agentEntry[1]));
assert.equal(manifest.name.short, authoredManifest.name.short);
assert.equal(manifest.name.full, authoredManifest.name.full);
assert.equal(agent.name, authoredManifest.name.full);
assert.equal(plugin.name_for_human, catalog.pluginName);
assert.ok(plugin.name_for_human.length <= 20);
assert.equal(manifest.developer.name, 'Paul Bullock');
assert.ok(Object.keys(agentFiles).some(name => name.endsWith('color.png')));
assert.ok(Object.keys(agentFiles).some(name => name.endsWith('outline.png')));
const compiledSchema = require('../lib-commonjs/copilotComponents/christmasJumperDesigner/ChristmasJumperDesignerCopilotComponentProperties.js').default;
assert.equal(compiledSchema.$schema, 'http://json-schema.org/draft-07/schema#');
assert.deepEqual(Object.keys(compiledSchema.properties), catalog.components[0].parameters);
assert.equal(compiledSchema.required, undefined);
assert.doesNotMatch(JSON.stringify(compiledSchema), /maxLength|minLength|minimum|maximum|maxItems/);
for (const parameter of Object.values(compiledSchema.properties)) {
  assert.ok(parameter.description);
  assert.ok(['string', 'boolean', 'number', 'integer', 'array'].includes(parameter.type));
}
const componentXml = Object.entries(files).filter(([name]) => /CopilotComponent_.*\.xml$/.test(name));
assert.equal(componentXml.length, catalog.components.length);
const attribute = strFromU8(componentXml[0][1]).match(/ComponentManifest="([^"]+)"/)?.[1];
assert.ok(attribute, 'Packaged component manifest XML must exist');
const actualManifest = JSON.parse(attribute.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
assert.equal(actualManifest.id, catalog.components[0].id);
assert.equal(actualManifest.tools[0].name, catalog.components[0].tool);
assert.deepEqual(actualManifest.tools[0].propertiesSchema, compiledSchema);
await writeFile('evidence/package-audit.json', JSON.stringify({
  result: 'passed',
  package: file,
  bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  javascriptFiles: bundles.map(([name]) => name),
  agentArchiveEmbedded: !!embeddedZip,
  teamsArchive: `teams/${teamZips[0]}`,
  pluginName: plugin.name_for_human,
  graphPermission: 'Files.ReadWrite.AppFolder',
  compiledSchemaValidated: true,
  runtimeTypes: (plugin.runtimes || []).map(runtime => runtime.type)
}, null, 2) + '\n');
console.log(`Production package audited: ${bytes.length} bytes; ${bundles.length} embedded JS files; generated plugin and icons verified.`);
