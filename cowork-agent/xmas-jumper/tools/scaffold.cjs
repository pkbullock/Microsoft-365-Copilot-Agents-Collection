const path = require('node:path');
const fs = require('node:fs');
async function scaffold() {
if (fs.existsSync(path.resolve(__dirname, '../ugly-christmas-jumper-designer/.yo-rc.json'))) {
  throw new Error('The final-named solution already exists. Do not regenerate or transfer its identities.');
}
const { createEnv } = await import('yeoman-environment');
const environment = createEnv({ cwd: path.resolve(__dirname, '..') });
// Supply approved answers through Yeoman's adapter without requiring an interactive terminal.
environment.adapter.prompt = async questions => {
  const approved = {
    solutionName: 'ugly-christmas-jumper-designer',
    componentType: 'copilotComponent',
    componentName: 'ChristmasJumperDesigner',
    componentDescription: 'Design a Christmas jumper with colours, text, baubles, reindeer and local front artwork.',
    template: 'react',
    framework: 'react',
    environment: 'spo',
    skipFeatureDeployment: true
  };
  const answers = {};
  for (const question of questions) {
    if (question.when && !(typeof question.when === 'function' ? question.when(answers) : question.when)) continue;
    answers[question.name] = approved[question.name] ?? (typeof question.default === 'function' ? question.default(answers) : question.default);
    if (answers[question.name] === undefined) throw new Error(`Unapproved generator prompt: ${question.name}`);
  }
  return answers;
};
environment.register(path.join(__dirname, 'node_modules/@microsoft/generator-sharepoint/lib/generators/app/index.js'), '@microsoft/sharepoint');
await environment.run('@microsoft/sharepoint', {
  solutionName: 'ugly-christmas-jumper-designer',
  componentType: 'copilotComponent',
  componentName: 'ChristmasJumperDesigner',
  componentDescription: 'Design a Christmas jumper with colours, text, baubles, reindeer and local front artwork.',
  framework: 'react',
  environment: 'spo',
  'skip-install': true,
  'skip-cache': true,
  skipFeatureDeployment: true,
  isDomainIsolated: false,
  packageManager: 'npm'
});
}
scaffold().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
