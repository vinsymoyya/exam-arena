import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { bundleAssets } from './bundle.mjs';
import { digest } from '../server/app.js';

const siteKeyPath = process.env.ARENA_SITE_KEY_FILE;
const key = siteKeyPath ? (await readFile(siteKeyPath,'utf8')).trim() : '';
if (key && !/^[A-Za-z0-9_-]{32,128}$/.test(key)) throw new Error('Review key has an invalid format.');
const server = (await readFile('server/app.js','utf8')).replaceAll('export async function','async function').replaceAll('export function','function');
const assets = await bundleAssets();
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
await writeFile('dist/server/index.js',server + '\nexport default createApp(' + JSON.stringify(assets) + ',' + JSON.stringify(key ? await digest(key) : '') + ');\n');
console.log('Built Worker with ' + Object.keys(assets).length + ' asset routes.');
