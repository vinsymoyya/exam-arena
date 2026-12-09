import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DiskBucket } from '../scripts/disk-bucket.mjs';
import { createApp, digest } from '../server/app.js';

const origin = 'https://example.test';
async function setup(t) {
  const folder = await mkdtemp(join(tmpdir(),'arena-test-'));
  t.after(() => rm(folder,{force:true,recursive:true}));
  const key = randomBytes(32).toString('base64url');
  const env = { BUCKET:new DiskBucket(folder), ARENA_REVIEW_DIGEST:await digest(key) };
  const app = createApp();
  return (path, { method = 'GET', body, review = false, sameOrigin = true } = {}) => {
    const headers = new Headers({ 'CF-Connecting-IP':'192.0.2.7' });
    if (sameOrigin) headers.set('Origin',origin);
    if (review) headers.set('Authorization','Bearer ' + key);
    if (typeof body === 'string') headers.set('Content-Type','application/json');
    return app.fetch(new Request(origin + path,{ method, headers, body }),env);
  };
}
function contribution(entries = {}) {
  const data = new FormData();
  for (const [key,value] of Object.entries({ title:'Chapter notes',topic:'Indian Polity',consent:'yes',url:'https://example.org/reference',...entries })) {
    data.append(key,value);
  }
  return data;
}
test('anonymous document intake, private download, a single decision and persisted review', async t => {
  const call = await setup(t);
  const file = new File(['A short reference explanation.'],'reference.txt',{type:'text/plain'});
  const sent = await call('/api/resources',{ method:'POST',body:contribution({file,notes:'Look at chapter 3.'}) });
  assert.equal(sent.status,201);
  const { id } = await sent.json();
  const path = '/api/review/' + id;
  assert.equal((await call('/api/review')).status,401);
  assert.equal((await call(path + '/file')).status,401);
  const before = await (await call('/api/review',{review:true})).json();
  assert.equal(before.submissions[0].decision,null);
  const download = await call(path + '/file',{review:true});
  assert.equal(download.headers.get('Content-Type'),'application/octet-stream');
  assert.equal(download.headers.get('X-Arena-Filename'),'reference.txt');
  assert.equal(await download.text(),await file.text());
  const options = { method:'POST',review:true,body:JSON.stringify({status:'approved',note:'Primary source checked.'}) };
  const concurrent = await Promise.all([call(path,options),call(path,options)]);
  assert.deepEqual(concurrent.map(response => response.status).sort(),[200,409]);
  const after = await (await call('/api/review',{review:true})).json();
  assert.equal(after.submissions[0].decision.status,'approved');
});
test('intake refuses missing permission, missing material, unsupported content and excessive files', async t => {
  const call = await setup(t);
  for (const [data, status] of [
    [contribution({consent:'no'}),400],
    [contribution({url:''}),400],
    [contribution({url:'http://example.org'}),400],
    [contribution({url:'https://127.0.0.1/private'}),400],
    [contribution({file:new File(['label'],'notes.pdf')}),415],
    [contribution({file:new File([new Uint8Array(4*1024*1024+1)],'notes.txt')}),413]
  ]) {
    const result = await call('/api/resources',{ method:'POST',body:data });
    assert.equal(result.status,status,await result.text());
  }
  assert.equal((await call('/api/resources',{ method:'POST',body:contribution(),sameOrigin:false })).status,403);
  assert.equal((await call('/api/review/not-a-receipt/file',{review:true})).status,404);
});
test('anonymous submissions share a bounded five-per-hour quota under concurrent calls', async t => {
  const call = await setup(t);
  const results = await Promise.all(Array.from({length:7}, () => call('/api/resources',{method:'POST',body:contribution()})));
  assert.equal(results.filter(r => r.status === 201).length,5);
  assert.equal(results.filter(r => r.status === 429).length,2);
});
test('healthy learner route can serve with a disabled intake binding', async () => {
  const app = createApp({'/':['text/html',btoa('exam arena')]});
  const page = await app.fetch(new Request(origin));
  assert.equal(await page.text(),'exam arena');
  assert(page.headers.get('Content-Security-Policy').includes("script-src 'self'"));
  const status = await app.fetch(new Request(origin + '/api/health'));
  assert.deepEqual(await status.json(),{ok:true,intake:false});
});
