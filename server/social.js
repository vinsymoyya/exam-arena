const channelIds = new Set(['aee-civil','civil-je','upsc-ese-gate','upsc-state','foundation','technical']);
const tokenChars = /^[A-Za-z0-9_-]+$/;
const postId = /^\d{13}-[0-9a-f-]{36}$/;
const socialEncoder = new TextEncoder();

function b64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function fromB64url(value) {
  if (!tokenChars.test(value)) throw new Error('Invalid token data');
  return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));
}
function decode(value) {
  return JSON.parse(new TextDecoder().decode(fromB64url(value)));
}
function getCookie(request,name) {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const entry = part.trim();
    if (entry.startsWith(name+'=')) return entry.slice(name.length+1);
  }
  return '';
}
function sessionCookie(request,name,value,age) {
  return name+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+
    (new URL(request.url).protocol==='https:' ? '; Secure' : '');
}
const socialTimestamp = () => new Date().toISOString();
const socialId = time => String(9_999_999_999_999-Date.parse(time))+'-'+crypto.randomUUID();
const todayIST = () => new Date(Date.now()+330*60_000).toISOString().slice(0,10);
const accountAlias = id => 'Player '+id.slice(0,7).toUpperCase();

export function createSocial(config, { json, readBody, checkOrigin, digest, ApiError, createdOnly }) {
  let googleKeys = { expires:0, keys:[] };
  const http = config.fetch ?? fetch;
  async function googleKey(id) {
    if (googleKeys.expires < Date.now()) {
      const response = await http('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(7_000)});
      if (!response.ok) throw new Error('Google key lookup failed');
      const { keys } = await response.json();
      if (!Array.isArray(keys)) throw new Error('Invalid Google keys');
      const maxAge = Number((response.headers.get('cache-control') ?? '').match(/max-age=(\d+)/)?.[1] ?? 300);
      googleKeys = { keys, expires:Date.now()+Math.min(3600,maxAge)*1000 };
    }
    return googleKeys.keys.find(key=>key.kid===id && key.kty==='RSA' && key.alg==='RS256');
  }
  async function personForGoogle(jwt, client, nonce) {
    try {
      if (!nonce || jwt.length>8192) return null;
      const parts = jwt.split('.');
      if (parts.length!==3) return null;
      const [head,payload,signature] = parts;
      const meta = decode(head);
      const claims = decode(payload);
      const now = Date.now()/1000;
      if (meta.alg!=='RS256' || typeof meta.kid!=='string' || !meta.kid || claims.aud!==client ||
          !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) ||
          !Number.isFinite(claims.exp) || claims.exp<=now || !Number.isFinite(claims.iat) || claims.iat>now+60 ||
          claims.iat<now-3700 || claims.nonce!==nonce || claims.email_verified!==true ||
          typeof claims.sub!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(claims.sub)) return null;
      const key = await googleKey(meta.kid);
      if (!key) return null;
      const publicKey = await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
      const isValid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5',publicKey,fromB64url(signature),socialEncoder.encode(head+'.'+payload));
      return isValid ? await digest('google:'+claims.sub) : null;
    } catch { return null; }
  }
  async function sign(payload,key) {
    const algorithm = {name:'HMAC',hash:'SHA-256'};
    const keyMaterial = await crypto.subtle.importKey('raw',socialEncoder.encode(key),algorithm,false,['sign']);
    return b64url(new Uint8Array(await crypto.subtle.sign(algorithm,keyMaterial,socialEncoder.encode(payload))));
  }
  function compare(first,second) {
    if (first.length!==second.length) return false;
    let difference = 0;
    for (let i=0;i<first.length;i++) difference |= first.charCodeAt(i)^second.charCodeAt(i);
    return difference===0;
  }
  async function account(request,settings) {
    const value = getCookie(request,'arena_account');
    if (value==='guest') return null;
    if (value && settings.key && (settings.google || settings.local)) {
      try {
        const [payload,signature,...more] = value.split('.');
        if (payload && signature && !more.length && value.length<500 &&
            compare(await sign(payload,settings.key),signature)) {
          const { id,exp,provider } = decode(payload);
          const enabled = provider==='google' ? settings.google : provider==='local' ? settings.local : false;
          if (enabled && /^[0-9a-f]{64}$/.test(id) && Number.isSafeInteger(exp) && exp>Date.now()) return {id,provider};
        }
      } catch { /* Invalid cookies do not authenticate a user. */ }
    }
    if (settings.sites) {
      const id = request.headers.get('oai-authenticated-user-id');
      if (id && /^[A-Za-z0-9_-]{8,200}$/.test(id)) return {id:await digest('sites:'+id),provider:'site'};
    }
    return null;
  }
  async function jsonInput(request,bytes=4096) {
    checkOrigin(request);
    if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) throw new ApiError(415,'Send a JSON request.');
    const body = await readBody(request,bytes);
    try { return JSON.parse(await body.text()); }
    catch { throw new ApiError(400,'This request could not be read.'); }
  }
  function requireAccount(user) {
    if (!user) throw new ApiError(401,'Sign in to use this feature.');
    return user;
  }
  async function passwordDigest(password,salt) {
    const source = await crypto.subtle.importKey('raw',socialEncoder.encode(password),'PBKDF2',false,['deriveBits']);
    return b64url(new Uint8Array(await crypto.subtle.deriveBits({
      name:'PBKDF2',hash:'SHA-256',salt:fromB64url(salt),iterations:210000
    },source,256)));
  }
  async function localProfile(request,bucket,settings) {
    if (!settings.local || !settings.key || !bucket) throw new ApiError(404,'Local profiles are available only on this computer.');
    const input = await jsonInput(request,2048);
    const name = typeof input?.name==='string' ? input.name.trim().toLowerCase() : '';
    const password = input?.password;
    if (!/^[a-z0-9_-]{3,30}$/.test(name) || typeof password!=='string' || password.length<8 || password.length>128) {
      throw new ApiError(400,'Enter a profile name of 3–30 letters, digits, hyphens or underscores, and a passphrase of 8–128 characters.');
    }
    const localId = await digest('local:'+name);
    const key = 'local-users/'+localId;
    if (input.create === true) {
      const salt = b64url(crypto.getRandomValues(new Uint8Array(18)));
      const saved = await bucket.put(key,JSON.stringify({salt,hash:await passwordDigest(password,salt)}),createdOnly);
      if (!saved) throw new ApiError(409,'That profile name is already in use. Choose another name or sign in.');
    } else {
      const saved = await bucket.get(key);
      const stored = saved ? await saved.json() : null;
      const salt = stored?.salt ?? 'AAAAAAAAAAAAAAAAAAAAAAAA';
      const hash = await passwordDigest(password,salt);
      if (!stored || !compare(hash,stored.hash)) throw new ApiError(401,'That profile name or passphrase did not match.');
    }
    return issueSession(request,settings,localId,'local');
  }
  async function issueSession(request,settings,id,provider,clearNonce=false) {
    const expires = 30*24*60*60;
    const value = b64url(socialEncoder.encode(JSON.stringify({id,provider,exp:Date.now()+expires*1000})));
    const response = json({ok:true});
    response.headers.append('Set-Cookie',sessionCookie(request,'arena_account',value+'.'+await sign(value,settings.key),expires));
    if (clearNonce) response.headers.append('Set-Cookie',sessionCookie(request,'arena_nonce','',0));
    return response;
  }
  async function streakDays(bucket,user) {
    const page = await bucket.list({prefix:'streak/'+user.id+'/',limit:366});
    return page.objects.map(item=>item.key.slice(-10)).filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day)).sort();
  }
  async function writeStreak(bucket,user) {
    const day = todayIST();
    const reverseDay = String(9_999_999-Math.floor(Date.parse(day)/86_400_000));
    await bucket.put('streak/'+user.id+'/'+reverseDay+'-'+day,'',createdOnly);
    return streakDays(bucket,user);
  }
  async function allowPost(bucket,user) {
    const hour = socialTimestamp().slice(0,13).replace(':','-');
    for (let slot=0;slot<8;slot++) {
      if (await bucket.put('posting/'+user.id+'/'+hour+'/'+slot,'',createdOnly)) return;
    }
    throw new ApiError(429,'Posting limit reached. Try again next hour.');
  }
  function publicPost(item,user) {
    const {id,title,body,alias,createdAt}=item;
    return {id,title,body,alias,createdAt,mine:user?.id===item.author};
  }
  async function itemAt(bucket,key,user) {
    const data = await bucket.get(key);
    if (!data) return null;
    const item = await data.json();
    return { item,post:await bucket.head('hidden/'+item.id) ? null : publicPost(item,user) };
  }
  async function listPosts(bucket,prefix,user,cursor) {
    const page = await bucket.list({prefix,limit:24,...(cursor?{cursor}:{})});
    const loaded = await Promise.all(page.objects.map(obj=>itemAt(bucket,obj.key,user)));
    return {posts:loaded.map(item=>item?.post).filter(Boolean),next:page.truncated?page.cursor:null};
  }
  async function community(request,url,bucket,user,env) {
    const [,channel,thread,task,reply] = /^\/api\/community\/([a-z-]+)(?:\/([0-9a-f-]+))?(?:\/(report|hide)(?:\/([0-9a-f-]+))?)?$/.exec(url.pathname) ?? [];
    if (!channelIds.has(channel) || (thread && !postId.test(thread)) || (reply && !postId.test(reply))) throw new ApiError(404,'Discussion not found.');
    const topics = 'topics/'+channel+'/';
    const root = thread && await itemAt(bucket,topics+thread,user);
    const replies = thread ? 'replies/'+channel+'/'+thread+'/' : null;
    const cursor = url.searchParams.get('cursor');
    if (cursor && cursor.length>2048) throw new ApiError(400,'Invalid discussion page.');
    if (task && request.method==='POST') {
      checkOrigin(request);
      const target = reply ? await itemAt(bucket,replies+reply,user) : root;
      if (!target?.post) throw new ApiError(404,'Discussion not found.');
      if (task==='hide') {
        const moderator = env.ARENA_REVIEW_DIGEST && request.headers.get('authorization');
        const supplied = moderator && moderator.match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
        const canRemove = supplied && compare(await digest(supplied),env.ARENA_REVIEW_DIGEST);
        if (!canRemove && (!user || target.item.author!==user.id)) throw new ApiError(403,'Only the author or a moderator can remove this post.');
        await bucket.put('hidden/'+target.item.id,'',createdOnly);
      } else {
        requireAccount(user);
        await bucket.put('reports/'+target.item.id+'/'+user.id,
          JSON.stringify({channel,thread,reply:reply??null,at:socialTimestamp()}),createdOnly);
      }
      return json({ok:true});
    }
    if (thread && !root?.post) throw new ApiError(404,'Discussion not found.');
    if (request.method==='GET' && !task) {
      const list = await listPosts(bucket,replies??topics,user,cursor);
      return json(thread ? {topic:root.post,...list} : list);
    }
    if (request.method==='POST' && !task) {
      requireAccount(user);
      const input = await jsonInput(request,5500);
      const title = typeof input?.title==='string' ? input.title.trim() : '';
      const body = typeof input?.body==='string' ? input.body.trim() : '';
      if ((!thread && (!title || title.length>120)) || !body || body.length>1000) throw new ApiError(400,'Enter a title and message within the field limits.');
      await allowPost(bucket,user);
      const createdAt = socialTimestamp();
      const id = socialId(createdAt);
      const item = {id,title:thread?'':title,body,author:user.id,alias:accountAlias(user.id),createdAt};
      if (!await bucket.put((replies??topics)+id,JSON.stringify(item),createdOnly)) throw new ApiError(409,'Try posting again.');
      return json({post:publicPost(item,user)},201);
    }
    throw new ApiError(405,'Method not supported.');
  }
  return async function social(request,url,env) {
    const bucket = env.BUCKET;
    const settings = {
      google:env.ARENA_GOOGLE_CLIENT_ID || config.googleClient || '',
      key:env.ARENA_SESSION_KEY || config.sessionKey || '',
      sites:config.sitesIdentity === true,
      local:env.ARENA_LOCAL_IDENTITY===true && ['127.0.0.1','localhost','[::1]'].includes(url.hostname)
    };
    const person = await account(request,settings);
    if (url.pathname==='/api/account/session' && request.method==='GET') {
      return json({ user:person ? { provider:person.provider,alias:accountAlias(person.id) } : null,
        ...(person ? {syncId:person.id.slice(0,32)} : {}),
        google:Boolean(settings.google && settings.key), hosted:settings.sites,local:settings.local,
        days:person && bucket ? await streakDays(bucket,person) : [] });
    }
    if (url.pathname==='/api/account/local' && request.method==='POST') {
      return localProfile(request,bucket,settings);
    }
    if (url.pathname==='/api/account/nonce' && request.method==='POST') {
      checkOrigin(request);
      if (!settings.google || !settings.key || !bucket) throw new ApiError(503,'Google sign-in is not configured on this deployment.');
      const nonce = b64url(crypto.getRandomValues(new Uint8Array(24)));
      const response = json({nonce,client:settings.google});
      response.headers.set('Set-Cookie',sessionCookie(request,'arena_nonce',nonce,300));
      return response;
    }
    if (url.pathname==='/api/account/google' && request.method==='POST') {
      if (!settings.google || !settings.key || !bucket) throw new ApiError(503,'Google sign-in is not configured on this deployment.');
      const input = await jsonInput(request,9000);
      const nonce = getCookie(request,'arena_nonce');
      const id = typeof input?.credential==='string' && await personForGoogle(input.credential,settings.google,nonce);
      if (!id || !await bucket.put('login-nonces/'+nonce,'',createdOnly)) throw new ApiError(401,'Google sign-in could not be verified. Try signing in again.');
      return issueSession(request,settings,id,'google',true);
    }
    if (url.pathname==='/api/account/signout' && request.method==='POST') {
      checkOrigin(request);
      const response = json({ok:true});
      // Suppress the host's automatic profile while the learner is signed out.
      response.headers.set('Set-Cookie',settings.sites
        ? sessionCookie(request,'arena_account','guest',30*24*60*60)
        : sessionCookie(request,'arena_account','',0));
      return response;
    }
    if (settings.sites && url.pathname==='/api/account/use-site' && request.method==='POST') {
      checkOrigin(request);
      const response = json({ok:true});
      response.headers.set('Set-Cookie',sessionCookie(request,'arena_account','',0));
      return response;
    }
    if (!bucket) throw new ApiError(503,'Account services are unavailable.');
    if (url.pathname==='/api/account/streak' && request.method==='POST') {
      checkOrigin(request);
      requireAccount(person);
      if (request.body) {
        const input = await jsonInput(request,256);
        if (input?.syncId!=null && input.syncId!==person.id.slice(0,32)) {
          throw new ApiError(409,'Your account changed. Refresh to check the active profile.');
        }
      }
      return json({days:await writeStreak(bucket,person)});
    }
    if (url.pathname.startsWith('/api/community/')) return community(request,url,bucket,person,env);
    throw new ApiError(404,'This endpoint was not found.');
  };
}
