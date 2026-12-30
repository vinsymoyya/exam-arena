import { createSocial } from './social.js';

const FILE_LIMIT = 4 * 1024 * 1024;
const BODY_LIMIT = FILE_LIMIT + 32 * 1024;
const HEADER_LIMIT = 8192;
const createdOnly = { onlyIf:{ etagDoesNotMatch:'*' } };
const idPattern = /^\d{13}-[0-9a-f-]{36}$/;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const topics = new Set(['Indian Polity','Quantitative Aptitude','Indian Geography','Logical Reasoning','Modern History','Banking & Economy','General Science','English','Other']);
const decisions = new Set(['approved','needs-work','declined']);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const json = (value, status = 200) => Response.json(value, { status, headers:{
  'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'
} });
export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2,'0')).join('');
}
function sameDigest(first, second) {
  if (!/^[0-9a-f]{64}$/.test(second)) return false;
  let different = 0;
  for (let i = 0; i < 64; i++) different |= first.charCodeAt(i) ^ second.charCodeAt(i);
  return different === 0;
}
function checkOrigin(request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) throw new ApiError(403,'Send requests from Exam Arena.');
}
async function readBody(request, limit) {
  const length = Number(request.headers.get('content-length'));
  if (length > limit) throw new ApiError(413,'This upload is too large.');
  if (!request.body) throw new ApiError(400,'A request body is required.');
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new ApiError(413,'This upload is too large.');
    }
    chunks.push(value);
  }
  return new Blob(chunks);
}
const startsWithBytes = (bytes, signature) => signature.every((value,i) => bytes[i] === value);
async function validateAttachment(file) {
  if (!(file instanceof File) || !file.size) return '';
  if (file.size > FILE_LIMIT) throw new ApiError(413,'Attachments must be 4 MiB or smaller.');
  const name = file.name.replace(/[^a-zA-Z0-9 ._-]/g,'_').replace(/^[ .]+/,'').slice(-110);
  const ext = name.split('.').at(-1)?.toLowerCase();
  const bytes = new Uint8Array(await file.slice(0,8).arrayBuffer());
  if (ext === 'pdf' && startsWithBytes(bytes,[37,80,68,70,45])) return name;
  if (ext === 'png' && startsWithBytes(bytes,[137,80,78,71,13,10,26,10])) return name;
  if (['jpeg','jpg'].includes(ext) && startsWithBytes(bytes,[255,216,255])) return name;
  if (ext === 'txt') {
    try {
      const value = new TextDecoder('utf-8',{ fatal:true }).decode(await file.arrayBuffer());
      if (!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) return name;
    } catch { /* Report an invalid format below. */ }
  }
  throw new ApiError(415,'Attach a PDF, PNG, JPG or UTF-8 text file that matches its extension.');
}
function readURL(raw) {
  if (!raw) return '';
  if (raw.length > 1200) throw new ApiError(400,'Use a shorter source link.');
  let url;
  try { url = new URL(raw); }
  catch { throw new ApiError(400,'Enter a valid HTTPS source link.'); }
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.') ||
      /^(\d+\.){3}\d+$/.test(url.hostname) || /\.(local|localhost|internal|test|invalid)$/.test(url.hostname)) {
    throw new ApiError(400,'Enter a public HTTPS source link.');
  }
  if (url.href.length > 1200) throw new ApiError(400,'Use a shorter source link.');
  return url.href;
}
async function takeQuota(bucket, request, salt) {
  const hour = new Date().toISOString().slice(0,13);
  const ip = (request.headers.get('cf-connecting-ip') ?? 'unknown').slice(0,64);
  const hashed = (await digest(salt + hour + ip)).slice(0,24);
  for (let slot = 0; slot < 5; slot++) {
    const reserved = await bucket.put('quota/' + hour + '/' + hashed + '/' + slot, '', createdOnly);
    if (reserved) return;
  }
  throw new ApiError(429,'Submission limit reached. Please try again next hour.');
}
async function submit(request, bucket, salt) {
  checkOrigin(request);
  const type = request.headers.get('content-type') ?? '';
  if (!type.startsWith('multipart/form-data;') || type.length > 200) throw new ApiError(415,'Submit materials through the resource form.');
  const body = await readBody(request, BODY_LIMIT);
  let form;
  try { form = await new Response(body,{headers:{'Content-Type':type}}).formData(); }
  catch { throw new ApiError(400,'This upload could not be read.'); }
  const text = key => typeof form.get(key) === 'string' ? form.get(key).trim() : '';
  const title = text('title');
  const topic = text('topic');
  const notes = text('notes');
  const url = readURL(text('url'));
  const file = form.get('file');
  if (!title || title.length > 100 || !topics.has(topic) || notes.length > 700 || text('consent') !== 'yes') {
    throw new ApiError(400,'Provide a title, subject and permission to share the material.');
  }
  const filename = await validateAttachment(file);
  if (!url && !filename) throw new ApiError(400,'Add a source link or attach a file.');
  await takeQuota(bucket, request, salt);
  const createdAt = new Date().toISOString();
  const id = String(9_999_999_999_999 - Date.parse(createdAt)) + '-' + crypto.randomUUID();
  const submission = { id, title, topic, notes, url, filename, createdAt };
  const header = JSON.stringify(submission) + '\n';
  if (encoder.encode(header).length > HEADER_LIMIT) throw new ApiError(400,'Use shorter resource details.');
  const saved = await bucket.put('resource/' + id, new Blob(filename ? [header,file] : [header]), createdOnly);
  if (!saved) throw new ApiError(409,'Try submitting this resource again.');
  return json({ id, status:'pending' }, 201);
}
async function getSubmission(bucket, object) {
  const data = await bucket.get(object.key,{ range:{ offset:0,length:Math.min(object.size,HEADER_LIMIT) } });
  if (!data) return null;
  const bytes = new Uint8Array(await data.arrayBuffer());
  const newline = bytes.indexOf(10);
  if (newline < 1) throw new Error('Invalid submission header');
  const entry = JSON.parse(decoder.decode(bytes.subarray(0,newline)));
  const decision = await bucket.get('decision/' + entry.id);
  return { entry:{ ...entry, decision:decision ? await decision.json() : null }, fileOffset:newline+1 };
}
async function auth(request, expected) {
  const key = (request.headers.get('authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
  if (!key || !sameDigest(await digest(key), expected)) throw new ApiError(401,'Enter a valid reviewer access key.');
}
async function review(request, bucket, path, url, expected) {
  await auth(request, expected);
  if (path === '/api/review' && request.method === 'GET') {
    const cursor = url.searchParams.get('cursor');
    if (cursor && cursor.length > 2048) throw new ApiError(400,'Invalid review page.');
    const page = await bucket.list({ prefix:'resource/', limit:15, ...(cursor ? {cursor} : {}) });
    const items = await Promise.all(page.objects.map(object => getSubmission(bucket, object)));
    return json({ submissions:items.filter(Boolean).map(item => item.entry), next:page.truncated ? page.cursor : null });
  }
  const [,id,file] = path.match(/^\/api\/review\/([^/]+)(\/file)?$/) ?? [];
  if (!id || !idPattern.test(id)) throw new ApiError(404,'Resource not found.');
  if ((file && request.method !== 'GET') || (!file && request.method !== 'POST')) {
    throw new ApiError(405,'Method not supported.');
  }
  const key = 'resource/' + id;
  const object = await bucket.head(key);
  const item = object && await getSubmission(bucket, object);
  if (!item) throw new ApiError(404,'Resource not found.');
  if (file) {
    if (!item.entry.filename) throw new ApiError(404,'No attachment for this resource.');
    const data = await bucket.get(key,{range:{offset:item.fileOffset}});
    if (!data) throw new ApiError(404,'Attachment not found.');
    return new Response(data.body,{ headers:{
      'Content-Type':'application/octet-stream','Content-Disposition':'attachment',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Arena-Filename':item.entry.filename
    } });
  }
  checkOrigin(request);
  if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) throw new ApiError(415,'Send a JSON review decision.');
  let input;
  const body = await readBody(request, 4096);
  try { input = JSON.parse(await body.text()); }
  catch { throw new ApiError(400,'Review decision could not be read.'); }
  const note = typeof input?.note === 'string' ? input.note.trim() : '';
  if (!decisions.has(input?.status) || !note || note.length > 500) throw new ApiError(400,'Provide a valid decision and a review note.');
  const decision = { status:input.status, note, at:new Date().toISOString() };
  const accepted = await bucket.put('decision/' + id, JSON.stringify(decision), createdOnly);
  if (!accepted) throw new ApiError(409,'This resource already has a decision. Reload the queue to see it.');
  return json({ submission:{ ...item.entry,decision } });
}
export function createApp(assets = {}, bundledDigest = '', config = {}) {
  const social = createSocial(config,{json,readBody,checkOrigin,digest,ApiError,createdOnly});
  return { async fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path.startsWith('/api/')) {
      try {
        if (path === '/api/health' && request.method === 'GET') return json({ ok:true, intake:Boolean(env.BUCKET) });
        if (path.startsWith('/api/account/') || path.startsWith('/api/community/')) {
          return await social(request,url,{...env,ARENA_REVIEW_DIGEST:env.ARENA_REVIEW_DIGEST || bundledDigest});
        }
        if (!env.BUCKET) throw new ApiError(503,'The resource review service is unavailable.');
        const expected = env.ARENA_REVIEW_DIGEST || bundledDigest;
        if (!expected) throw new ApiError(503,'The resource review service is not configured.');
        if (path === '/api/resources' && request.method === 'POST') return await submit(request,env.BUCKET,expected);
        if (path === '/api/review' || path.startsWith('/api/review/')) return await review(request,env.BUCKET,path,url,expected);
        throw new ApiError(404,'This endpoint was not found.');
      } catch (error) {
        return error instanceof ApiError ? json({error:error.message},error.status) : json({error:'The resource service encountered a problem. Try again.'},500);
      }
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405});
    const asset = Object.hasOwn(assets,path) ? assets[path] : null;
    if (!asset) return new Response('Not found',{status:404});
    const [type, bytes] = asset;
    const google = Boolean((env.ARENA_GOOGLE_CLIENT_ID || config.googleClient) && (env.ARENA_SESSION_KEY || config.sessionKey));
    const identityHost = google ? ' https://accounts.google.com/gsi/' : '';
    return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(bytes), char => char.charCodeAt(0)),{ headers:{
      'Content-Type':type,'Cache-Control':path === '/' ? 'public, max-age=300' : 'public, max-age=3600',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':google && url.protocol === 'http:' ? 'no-referrer-when-downgrade' : 'strict-origin-when-cross-origin',
      'Permissions-Policy':'camera=(), geolocation=(), microphone=()',
      ...(google ? {'Cross-Origin-Opener-Policy':'same-origin-allow-popups'} : {}),
      'Content-Security-Policy':"default-src 'self'; img-src 'self' blob:"+(google?' data:':'')+"; style-src 'self'"+identityHost+"; script-src 'self'"+identityHost+
        "; font-src 'self'; connect-src 'self'"+identityHost+"; frame-src 'self'"+identityHost+
        "; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'"
    } });
  } };
}
