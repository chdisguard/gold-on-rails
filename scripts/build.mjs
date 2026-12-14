import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const binary = (path) => readFile(new URL(path, root));
const embed = async ({ path, mime }) =>
  'data:' + mime + ';base64,' + (await binary('assets/' + path)).toString('base64');

const [template, css, three, model, scene, manifestText] = await Promise.all([
  read('src/index.html'),
  read('src/style.css'),
  read('vendor/three.min.js'),
  read('src/model.js'),
  read('src/game.js'),
  read('assets/manifest.json')
]);
const manifest = JSON.parse(manifestText);
const sounds = Object.fromEntries(await Promise.all(
  Object.entries(manifest.sounds).map(async ([name, asset]) => [name, await embed(asset)])
));
const dealers = await Promise.all(manifest.dealers.map(async (asset) => ({
  name: asset.name,
  texture: await embed(asset),
  width: asset.width,
  height: asset.height,
  base: asset.base
})));

const app = 'const SOUND_DATA=' + JSON.stringify(sounds) + ';\n' +
  'const DEALER_LEVELS=' + JSON.stringify(dealers) + ';\n' + model + scene;
// Protect the generated HTML's script elements if source text includes a closing tag.
const inlineScript = (text) => '<script>' + text.replace(/<\/script/gi, '<\\/script') + '</script>';
const html = template
  .replace('<!-- INLINE_STYLES -->', () => css)
  .replace('<!-- INLINE_SCRIPTS -->', () => inlineScript(three) + inlineScript(app));
const dist = new URL('dist/', root);
await mkdir(dist, { recursive: true });
await writeFile(new URL('gold-on-rails.html', dist), html, 'utf8');
console.log('Built dist/gold-on-rails.html');
