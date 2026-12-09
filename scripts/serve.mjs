import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { bundleAssets } from './bundle.mjs';
import { DiskBucket } from './disk-bucket.mjs';
import { createApp, digest } from '../server/app.js';

const port = Number(process.env.PORT ?? 4173);
const host = process.env.ARENA_BIND ?? '127.0.0.1';
const localProfiles = host === '127.0.0.1' && !process.env.ARENA_ORIGIN;
let googleClient = process.env.ARENA_GOOGLE_CLIENT_ID;
if (!googleClient && localProfiles && port === 4173) {
  try { googleClient = (await readFile('.arena/google-client-id.txt','utf8')).trim(); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
if (googleClient && !/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(googleClient)) {
  throw new Error('The Google setting must contain a Web client ID.');
}
const dir = resolve(process.env.ARENA_DATA_DIR ?? '.arena/local');
const filename = resolve(dir,'review-key.txt');
const bucket = new DiskBucket(resolve(dir,'objects'));
const app = createApp(await bundleAssets());
let credential = process.env.ARENA_REVIEW_DIGEST;
if (!credential) {
  if (host !== '127.0.0.1') throw new Error('Set ARENA_REVIEW_DIGEST before listening on an external interface.');
  await mkdir(dir,{recursive:true});
  try { await writeFile(filename,randomBytes(32).toString('base64url') + '\n',{flag:'wx',mode:0o600}); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  credential = await digest((await readFile(filename,'utf8')).trim());
  console.log('Local reviewer key file: ' + filename);
}
if (!/^[0-9a-f]{64}$/.test(credential)) throw new Error('ARENA_REVIEW_DIGEST must contain a lowercase SHA-256 digest.');
let sessionKey = process.env.ARENA_SESSION_KEY;
if (localProfiles && !sessionKey) {
  await mkdir(dir,{recursive:true});
  const keyPath = resolve(dir,'session-key.txt');
  try { await writeFile(keyPath,randomBytes(32).toString('base64url')+'\n',{flag:'wx',mode:0o600}); }
  catch (error) { if (error.code!=='EEXIST') throw error; }
  sessionKey = (await readFile(keyPath,'utf8')).trim();
}
if (sessionKey && !/^[A-Za-z0-9_-]{32,128}$/.test(sessionKey)) throw new Error('ARENA_SESSION_KEY must be generated from a high-entropy random value.');
const server = createServer(async (incoming,outgoing) => {
  try {
    const header = new Headers(incoming.headers);
    header.set('CF-Connecting-IP',incoming.socket.remoteAddress ?? 'unknown');
    const origin = process.env.ARENA_ORIGIN ?? 'http://127.0.0.1:' + server.address().port;
    const localURL = new URL(origin);
    if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//')) { outgoing.writeHead(400).end(); return; }
    localURL.pathname = '/';
    const request = new Request(new URL(incoming.url,localURL),{
      method:incoming.method,headers:header,
      ...(['GET','HEAD'].includes(incoming.method) ? {} : {body:Readable.toWeb(incoming),duplex:'half'})
    });
    const response = await app.fetch(request,{ BUCKET:bucket,ARENA_REVIEW_DIGEST:credential,
      ARENA_GOOGLE_CLIENT_ID:googleClient,ARENA_SESSION_KEY:sessionKey,ARENA_LOCAL_IDENTITY:localProfiles });
    const cookies = response.headers.getSetCookie();
    outgoing.writeHead(response.status,{...Object.fromEntries(response.headers),...(cookies.length?{'Set-Cookie':cookies}:{})});
    if (response.body) await pipeline(Readable.fromWeb(response.body),outgoing);
    else outgoing.end();
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
});
server.listen(port,host,() => console.log('Exam Arena listening at http://' + host + ':' + server.address().port));
