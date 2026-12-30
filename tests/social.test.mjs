import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';
import { DiskBucket } from '../scripts/disk-bucket.mjs';

const origin='https://arena.example';
const client='exam-arena-test.apps.googleusercontent.com';
const fakeKey='z'.repeat(48);
const enc= new TextEncoder();
async function room(t,settings={}) {
  const dir=await mkdtemp(join(tmpdir(),'arena-accounts-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const env={BUCKET:new DiskBucket(dir)};
  const app=createApp({},'',settings);
  return async (path,{method='GET',body,siteUser,cookie,sameOrigin=true}={})=>{
    const headers=new Headers();
    if (siteUser) headers.set('oai-authenticated-user-id',siteUser);
    if (cookie) headers.set('Cookie',cookie);
    if (sameOrigin) headers.set('Origin',origin);
    if (body!==undefined) headers.set('Content-Type','application/json');
    return app.fetch(new Request(origin+'/api/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),env);
  };
}
async function googleRoom(t,settings={}) {
  const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const key={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'key-one',alg:'RS256'};
  const api=await room(t,{...settings,googleClient:client,sessionKey:fakeKey,fetch:async()=>Response.json({keys:[key]})});
  const segment=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  const jwt=async claims=>{
    const input=segment({alg:'RS256',kid:'key-one'})+'.'+segment(claims);
    const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,enc.encode(input));
    return input+'.'+Buffer.from(sig).toString('base64url');
  };
  const googleChallenge=async profile=>{
    const nonceRes=await api('account/nonce',{method:'POST'});
    assert.equal(nonceRes.status,200);
    const {nonce}=await nonceRes.json();
    const nonceCookie=nonceRes.headers.getSetCookie()[0].split(';')[0];
    const now=Math.floor(Date.now()/1000);
    const claims={aud:client,iss:'https://accounts.google.com',nonce,iat:now,exp:now+300,email_verified:true,...profile};
    return async (changes={})=>api('account/google',{
      method:'POST',body:{credential:await jwt({...claims,...changes})},cookie:nonceCookie
    });
  };
  return {api,googleChallenge};
}
test('anonymous browsers can read channels and local HTTP never trusts a supplied Sites identity',async t=>{
  const api=await room(t);
  const anon=await api('account/session',{siteUser:'untrusted_fake_profile'});
  assert.deepEqual(await anon.json(),{user:null,google:false,hosted:false,local:false,days:[]});
  assert.equal((await api('community/aee-civil')).status,200);
  assert.equal((await api('community/aee-civil',{method:'POST',siteUser:'untrusted_fake_profile',body:{title:'Topic',body:'Text'}})).status,401);
  assert.equal((await api('account/streak',{method:'POST'})).status,401);
});
test('verified hosted identities have private, idempotent IST streak days',async t=>{
  const api=await room(t,{sitesIdentity:true});
  const siteUser='hosted-account-first';
  const first=await api('account/streak',{method:'POST',siteUser});
  const days=(await first.json()).days;
  assert.equal(days.length,1);
  assert.equal(days[0],new Date(Date.now()+330*60_000).toISOString().slice(0,10));
  const duplicates = await Promise.all(Array.from({length:4},()=>api('account/streak',{method:'POST',siteUser})));
  for (const response of duplicates) assert.deepEqual((await response.json()).days,days);
  const other=await api('account/session',{siteUser:'hosted-account-other'});
  assert.deepEqual((await other.json()).days,[]);
});
test('community topics and replies stay in their channel and owners can remove posts',async t=>{
  const api=await room(t,{sitesIdentity:true});
  const first='engineering-student-1',second='engineering-student-2';
  const endpoint='community/aee-civil';
  const form={title:'Shear force question',body:'At which section does the shear change sign?'};
  const cross=await api(endpoint,{method:'POST',siteUser:first,body:form,sameOrigin:false});
  assert.equal(cross.status,403);
  const response=await api(endpoint,{method:'POST',siteUser:first,body:form});
  assert.equal(response.status,201);
  const {post}=await response.json();
  assert.equal(post.mine,true);
  assert.equal(post.author,undefined);
  const discussion=endpoint+'/'+post.id;
  const reply=await api(discussion,{method:'POST',siteUser:second,body:{body:'Use the vertical force balance on each side.'}});
  assert.equal(reply.status,201);
  const {post:answer}=await reply.json();
  const item=await(await api(discussion,{siteUser:second})).json();
  assert.equal(item.topic.mine,false);
  assert.equal(item.posts[0].mine,true);
  assert.equal((await api('community/civil-je/'+post.id)).status,404);
  assert.equal((await api(discussion+'/report/'+answer.id,{method:'POST',siteUser:first})).status,200);
  assert.equal((await api(discussion+'/hide/'+answer.id,{method:'POST',siteUser:first})).status,403);
  assert.equal((await api(discussion+'/hide/'+answer.id,{method:'POST',siteUser:second})).status,200);
  assert.deepEqual((await(await api(discussion)).json()).posts,[]);
});
test('Google exchange verifies RS256, audience, one-time nonce and secure session cookies',async t=>{
  const {api,googleChallenge}=await googleRoom(t);
  const exchange=await googleChallenge({sub:'synthetic-candidate'});
  assert.equal((await exchange({aud:'wrong-audience'})).status,401);
  assert.equal((await exchange({nonce:'other-nonce'})).status,401);
  const accepted=await exchange();
  assert.equal(accepted.status,200);
  const [authenticated,cleared]=accepted.headers.getSetCookie();
  assert.match(authenticated,/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
  assert.match(cleared,/arena_nonce=;.*Max-Age=0/);
  const cookie=authenticated.split(';')[0];
  const session=await api('account/session',{cookie});
  assert.match((await session.json()).user.alias,/^Player /);
  assert.equal((await exchange()).status,401);
  assert.equal((await api('account/streak',{method:'POST',cookie:cookie+'a'})).status,401);
  assert.equal((await api('account/streak',{method:'POST',cookie})).status,200);
});

test('signing out of Google enters guest mode even with a hosted identity and restores the streak on return',async t=>{
  const {api,googleChallenge}=await googleRoom(t,{sitesIdentity:true});
  const siteUser='hosted-test-identity';
  const signIn=async sub=>{
    const exchange=await googleChallenge({sub});
    const response=await exchange();
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const session=async cookie=>(await api('account/session',{cookie,siteUser})).json();
  const cookie=await signIn('first-player');
  const original=await session(cookie);
  assert.equal(original.user.provider,'google');
  const action={method:'POST',cookie,siteUser,body:{syncId:original.syncId}};
  const {days}=await (await api('account/streak',action)).json();
  assert.equal(days.length,1);
  const signedOut=await api('account/signout',action);
  const guest=signedOut.headers.getSetCookie()[0].split(';')[0];
  assert.equal((await session(guest)).user,null);
  const other=await signIn('other-player');
  assert.equal((await api('account/streak',{...action,cookie:other})).status,409);
  assert.deepEqual((await session(other)).days,[]);
  const returning=await session(await signIn('first-player'));
  assert.equal(returning.syncId,original.syncId);
  assert.deepEqual(returning.days,days);
});

test('three synthetic Google learners keep distinct streaks, aliases and discussion ownership',async t=>{
  const {api,googleChallenge}=await googleRoom(t);
  const profiles=[
    {sub:'synthetic-aee-learner',email:'aee-learner@example.test'},
    {sub:'synthetic-upsc-learner',email:'upsc-learner@example.test'},
    {sub:'synthetic-ssc-learner',email:'ssc-learner@example.test'}
  ];
  const signIn=async profile=>{
    const exchange=await googleChallenge(profile);
    const response=await exchange();
    assert.equal(response.status,200);
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const [aee,upsc,ssc]=await Promise.all(profiles.map(signIn));
  const streak=await api('account/streak',{method:'POST',cookie:aee});
  assert.equal(streak.status,200);
  const days=(await streak.json()).days;
  assert.equal(days.length,1);
  const sessions=await Promise.all([aee,upsc,ssc].map(async cookie=>(await api('account/session',{cookie})).json()));
  assert.deepEqual(sessions.map(session=>session.days),[days,[],[]]);
  assert.equal(new Set(sessions.map(session=>session.user.alias)).size,3);
  for (const {user} of sessions) assert.deepEqual(Object.keys(user).sort(),['alias','provider']);
  assert(sessions.every(session=>session.user.provider==='google'));

  const message=await api('community/aee-civil',{method:'POST',cookie:aee,body:{
    title:'Retaining wall practice',body:'How do I find the direction of active earth pressure?'
  }});
  assert.equal(message.status,201);
  const {post}=await message.json();
  const discussion='community/aee-civil/'+post.id;
  const reply=await api(discussion,{method:'POST',cookie:upsc,body:{body:'Start with a free-body diagram.'}});
  assert.equal(reply.status,201);
  assert.equal((await api(discussion+'/hide',{method:'POST',cookie:ssc})).status,403);
  const thread=await (await api(discussion,{cookie:ssc})).json();
  assert.equal(thread.topic.mine,false);
  assert.deepEqual(thread.posts.map(entry=>entry.alias),[sessions[1].user.alias]);
  assert.equal(thread.posts[0].mine,false);

  const returning=await signIn({...profiles[0],email:'updated-aee-learner@example.test'});
  const session=await (await api('account/session',{cookie:returning})).json();
  assert.deepEqual(session.days,days);
  assert.equal(session.user.alias,sessions[0].user.alias);
});
