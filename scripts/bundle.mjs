import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const types = {
  html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8', webp:'image/webp', png:'image/png', ttf:'font/ttf',
  txt:'text/plain; charset=utf-8'
};
async function collect(path, prefix, assets) {
  for (const entry of await readdir(path, { withFileTypes:true })) {
    const local = join(path,entry.name);
    const route = prefix + '/' + entry.name;
    if (entry.isDirectory()) await collect(local,route,assets);
    else {
      const type = types[entry.name.split('.').at(-1)];
      if (!type) throw new Error('Unhandled static file type: ' + local);
      assets[route] = [type,(await readFile(local)).toString('base64')];
    }
  }
}
export async function bundleAssets() {
  const assets = {};
  await collect('public','',assets);
  assets['/'] = assets['/index.html'];
  assets['/favicon.ico'] = assets['/assets/mark.png'];
  return assets;
}
