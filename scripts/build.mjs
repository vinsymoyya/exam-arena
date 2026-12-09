import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { bundleAssets } from './bundle.mjs';
import { digest } from '../server/app.js';

const siteKeyPath = process.env.ARENA_SITE_KEY_FILE;
const key = siteKeyPath ? (await readFile(siteKeyPath,'utf8')).trim() : '';
if (key && !/^[A-Za-z0-9_-]{32,128}$/.test(key)) throw new Error('Review key has an invalid format.');
const readSetting = async filename => filename ? (await readFile(filename,'utf8')).trim() : '';
const googleClient = await readSetting(process.env.ARENA_GOOGLE_CLIENT_FILE);
const sessionKey = await readSetting(process.env.ARENA_SESSION_KEY_FILE);
if (googleClient && (!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(googleClient) || !/^[A-Za-z0-9_-]{32,128}$/.test(sessionKey))) {
  throw new Error('Google sign-in requires a Web client ID and a separately generated session key.');
}
const settings = { googleClient,sessionKey,sitesIdentity:process.env.ARENA_SITE_ENABLE_IDENTITY==='1' };
const modules = await Promise.all(['server/social.js','server/app.js'].map(path=>readFile(path,'utf8')));
const server = modules.join('\n')
  .replace(/^import \{ createSocial \} from '\.\/social\.js';\s*$/m,'')
  .replaceAll('export async function','async function').replaceAll('export function','function');
const assets = await bundleAssets();
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
await writeFile('dist/server/index.js',server + '\nexport default createApp(' + JSON.stringify(assets) + ',' + JSON.stringify(key ? await digest(key) : '') + ',' + JSON.stringify(settings) + ');\n');
console.log('Built Worker with ' + Object.keys(assets).length + ' asset routes.');
