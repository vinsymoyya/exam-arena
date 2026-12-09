import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('.arena',{recursive:true});
try { await writeFile('.arena/site-review-key.txt',randomBytes(32).toString('base64url') + '\n',{flag:'wx',mode:0o600}); }
catch (error) { if (error.code !== 'EEXIST') throw error; }
console.log('Hosted review key file: .arena/site-review-key.txt');
