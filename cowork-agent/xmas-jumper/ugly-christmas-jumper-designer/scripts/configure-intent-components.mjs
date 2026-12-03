import { readFile, writeFile } from 'node:fs/promises';
const catalog = JSON.parse(await readFile('component-catalog.json', 'utf8'));
const config = JSON.parse(await readFile('config/copilot-agent.json', 'utf8'));
config.agents[0].components = catalog.components.map(component => component.id);
config.agents[0].name.default = catalog.pluginName;
await writeFile('config/copilot-agent.json', JSON.stringify(config, null, 2) + '\n');
console.log('Agent membership configured from the approved generated catalog.');
