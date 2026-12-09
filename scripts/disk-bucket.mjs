import { randomUUID } from 'node:crypto';
import { link, mkdir, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export class DiskBucket {
  constructor(root) { this.root = root; }
  path(key) {
    if (!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(key)) throw new Error('Invalid storage key');
    return join(this.root,...key.split('/'));
  }
  async head(key) {
    try { return { key, size:(await stat(this.path(key))).size }; }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }
  async get(key, { range } = {}) {
    const object = await this.head(key);
    if (!object) return null;
    let body;
    if (!range) body = await readFile(this.path(key));
    else {
      const handle = await open(this.path(key),'r');
      const length = Math.min(object.size - range.offset,range.length ?? object.size);
      try {
        body = Buffer.alloc(length);
        const { bytesRead } = await handle.read(body,0,length,range.offset);
        body = body.subarray(0,bytesRead);
      } finally { await handle.close(); }
    }
    const response = new Response(body);
    return { ...object, body:response.body, json:() => response.json(), arrayBuffer:() => response.arrayBuffer() };
  }
  async put(key, value, options = {}) {
    const path = this.path(key);
    await mkdir(dirname(path),{recursive:true});
    const body = Buffer.from(value instanceof Blob ? await value.arrayBuffer() : value);
    if (options.onlyIf?.etagDoesNotMatch !== '*') throw new Error('Disk storage requires create-only writes');
    const temp = path + '.tmp-' + randomUUID();
    try {
      await writeFile(temp,body,{ mode:0o600 });
      await link(temp,path);
      return { key, size:body.length };
    } catch (error) { if (error.code === 'EEXIST') return null; throw error; }
    finally { await rm(temp,{force:true}); }
  }
  async list({ prefix, cursor, limit }) {
    const directory = prefix.replace(/\/$/,'');
    let names;
    try { names = await readdir(this.path(directory)); }
    catch (error) {
      if (error.code === 'ENOENT') return { objects:[],truncated:false };
      throw error;
    }
    const keys = names.filter(name => !name.includes('.') && (!cursor || name > cursor)).sort().slice(0,limit+1);
    const objects = await Promise.all(keys.slice(0,limit).map(name => this.head(prefix + name)));
    return { objects:objects.filter(Boolean), truncated:keys.length>limit,cursor:keys[limit-1] };
  }
}
