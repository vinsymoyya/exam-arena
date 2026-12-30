import { esc } from './catalog.js?v=1.2.0';
import { indiaDay, streak } from './game.js?v=1.3.0';

export const channels = [
  ['aee-civil','AEE Civil'],
  ['civil-je','Civil AE & JE'],
  ['upsc-ese-gate','UPSC ESE & GATE'],
  ['upsc-state','UPSC & State PSC'],
  ['foundation','SSC, Railways & Banking'],
  ['technical','Other Technical Exams']
];
const root = new URL('../../api/',import.meta.url);
export const authState = {ready:false,user:null,days:[],google:false,hosted:false,local:false};
const topicId = /^\d{13}-[0-9a-f-]{36}$/;
const post = (body = {}) => ({ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body) });
async function api(path,options) {
  const response = await fetch(new URL(path,root),{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15_000),...options});
  if (!(response.headers.get('content-type') ?? '').includes('application/json')) throw new Error('The account service is unavailable.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Try again.');
  return data;
}
export async function refreshSession() {
  try { Object.assign(authState,{syncId:null},await api('account/session')); }
  finally { authState.ready = true; }
  return authState;
}
export async function recordStreak(day) {
  const {syncId} = authState;
  if (!syncId || day!==indiaDay()) return null;
  if (!authState.days.includes(day)) {
    const data = await api('account/streak',post({syncId}));
    if (syncId!==authState.syncId) return null;
    if (!data.days.includes(day)) throw new Error('The server did not confirm today’s streak.');
    authState.days = data.days;
  }
  return authState.days;
}
function signPath() {
  const hash = /^#(?:community|account|progress)/.test(location.hash) ? location.hash : '#account';
  return '/signin-with-chatgpt?return_to='+encodeURIComponent('/'+hash);
}
let googleLibrary;
function googleService() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!googleLibrary) {
    googleLibrary = new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error('Google sign-in could not load. Check your internet connection and try again.'));
      };
      const timer = setTimeout(fail,12000);
      script.onload = () => {
        if (!window.google?.accounts?.id) { fail(); return; }
        clearTimeout(timer);
        resolve(window.google.accounts.id);
      };
      script.onerror = fail;
      document.head.append(script);
    }).catch(error=>{ googleLibrary=null; throw error; });
  }
  return googleLibrary;
}
export async function mountGoogleSignIn(main,onSession) {
  const target = main.querySelector('#google-button');
  if (!target || target.dataset.loading === 'true') return;
  const retry = main.querySelector('[data-account=google]');
  const status = main.querySelector('#account-status');
  target.dataset.loading = 'true';
  retry.hidden = true;
  status.textContent = 'Loading Google sign-in…';
  const showError = error => {
    if (!target.isConnected) return;
    target.replaceChildren();
    status.textContent = error.message;
    retry.hidden = false;
  };
  try {
    const [settings,google] = await Promise.all([api('account/nonce',post()),googleService()]);
    if (!target.isConnected) return;
    google.initialize({
      // Some embedded browsers expose FedCM but cannot finish a credential request.
      client_id:settings.client,nonce:settings.nonce,ux_mode:'popup',use_fedcm_for_button:false,
      callback:async ({credential})=>{
        if (!target.isConnected) return;
        status.textContent = 'Signing in…';
        try {
          await api('account/google',post({credential}));
          const session = await refreshSession();
          if (session.user?.provider!=='google') throw new Error('Google verified your account, but this browser did not save the session. Allow cookies for Exam Arena and retry.');
          onSession(session);
        } catch (error) { showError(error); }
      }
    });
    target.replaceChildren();
    google.renderButton(target,{type:'standard',theme:'outline',size:'large',text:'continue_with'});
    status.textContent = '';
  } catch (error) { showError(error); }
  finally { target.dataset.loading = 'false'; }
}
function headline(title,description) {
  return `<div class="subhead"><h1 class="heading">${title}</h1><p>${description}</p></div>`;
}
export function accountPage(days) {
  const user = authState.user;
  const hostedLink = authState.hosted ? '<button type="button" class="button secondary" data-account="site">Continue with ChatGPT</button>' : '';
  const localForm = authState.local ? `<form class="community-compose" id="local-profile">
      <h2>Local profile</h2><p>Use a profile name and passphrase. Your streak and discussion posts are saved on this computer.</p>
      <label>Profile name<input name="name" autocomplete="username" minlength="3" maxlength="30" pattern="[A-Za-z0-9_\\-]{3,30}" required></label>
      <label>Passphrase<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
      <div class="button-row"><button class="button primary" name="mode" value="signin">Sign in locally</button>
      <button class="button secondary" name="mode" value="create">Create local profile</button></div>
    </form>` : '';
  const alternatives = localForm || hostedLink;
  const googleButton = '<div id="google-button"></div><button type="button" class="button secondary" data-account="google" hidden>Retry Google sign-in</button>';
  const signIn = !authState.ready ? '<p>Checking account availability…</p>' :
    authState.google ? `<h2>Sign in with Google</h2><p>Use your Gmail or Google Account for your study streak and discussion groups.</p>
      ${googleButton}
      ${alternatives ? `<details class="section"><summary>${authState.local?'Use an offline profile':'Use an existing ChatGPT profile'}</summary>${alternatives}</details>` : ''}` :
    alternatives || '<p class="section-note">Sign-in is unavailable on this deployment. Guest practice is open.</p>';
  return `<div class="page-narrow">${headline('Your account','Sign in to save your study streak and join exam discussion groups.')}
  <div class="panel">
  ${user ? `<h2>${esc(user.alias)}</h2><p>${streak(days,indiaDay())} day synced streak · ${user.provider==='google'?'Google':user.provider==='local'?'Local profile':'ChatGPT'}</p>
    <button class="button secondary" data-account="signout" type="button">Sign out</button>
    ${user.provider==='site' && authState.google ? `<section class="section"><h2>Switch to Google</h2>
      <p>Your Google profile has its own streak and discussion history.</p>${googleButton}</section>` : ''}` :
    signIn}
  <p id="account-status" class="form-message" role="status"></p></div></div>`;
}
function composer(thread) {
  if (!authState.user) return '<p class="section-note"><a class="text-link" href="#account">Sign in</a> to start a topic or reply.</p>';
  return `<form class="panel community-compose" data-compose>
    <h2>${thread?'Reply to this topic':'Start a topic'}</h2>
    ${thread?'':'<label>Topic title<input name="title" maxlength="120" required></label>'}
    <label>${thread?'Reply':'Message'}<textarea name="body" maxlength="1000" required></textarea></label>
    <p class="microcopy">Your player alias appears publicly. Share study questions and methods.</p>
    <button class="button primary">${thread?'Post reply':'Post topic'} →</button><p class="form-message" role="status"></p></form>`;
}
function postCard(item,{channel,thread,rootTopic=false}) {
  const target = rootTopic ? item.id : thread ? thread+'/'+item.id : item.id;
  const actions = item.mine ? `<button class="button clear-button" data-hide="${target}">Remove my post</button>` :
    authState.user ? `<button class="button clear-button" data-report="${target}">Report</button>` : '';
  const title = !thread ? `<h3><a class="text-link" href="#community/${channel}/${item.id}">${esc(item.title)} ↗</a></h3>` :
    rootTopic ? `<h2>${esc(item.title)}</h2>` : '';
  const raw = new Date(item.createdAt);
  const date = Number.isFinite(raw.getTime()) ? raw.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}) : '';
  return `<article class="panel community-post">${title}<span class="metadata">${esc(item.alias)} · ${esc(date)}</span>
    <p>${esc(item.body)}</p><div class="button-row">${actions}</div></article>`;
}
async function displayDiscussion(view,cursor) {
  const channel = view.dataset.channel;
  const thread = view.dataset.thread;
  const feed = view.querySelector('#community-feed');
  const progress = view.querySelector('#community-status');
  try {
    const endpoint = 'community/'+channel+(thread?'/'+thread:'')+(cursor?'?cursor='+encodeURIComponent(cursor):'');
    const {topic,posts,next} = await api(endpoint);
    if (!view.isConnected) return;
    feed.innerHTML = `${topic?postCard(topic,{channel,thread,rootTopic:true}):''}
    ${posts.length?posts.map(item=>postCard(item,{channel,thread})).join(''):'<p class="section-note">'+(thread?'There are no replies yet.':'This group has no topics yet.')+'</p>'}
    ${next?'<button class="button secondary" data-more="'+esc(next)+'">Older '+(thread?'replies':'topics')+' →</button>':''}
    ${cursor?'<button class="button secondary" data-latest>Back to newest</button>':''}`;
    progress.textContent = '';
  } catch (error) {
    progress.textContent = error.message;
    feed.replaceChildren();
  }
}
export function communityPage(candidate,selectedThread) {
  const group = channels.find(([id])=>id===candidate) ?? channels[0];
  const [channel, name] = group;
  const thread = topicId.test(selectedThread ?? '') ? selectedThread : '';
  queueMicrotask(()=>{
    const view = document.querySelector('#community-view');
    if (view?.dataset.channel===channel && view?.dataset.thread===thread) displayDiscussion(view);
  });
  return `${headline('Community groups','Ask a question, compare approaches and study with candidates on the same exam track.')}
  <div class="channel-grid"><nav class="panel channel-list" aria-label="Discussion groups">
  ${channels.map(([id,label])=>`<a href="#community/${id}" ${id===channel?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
  <div id="community-view" data-channel="${channel}" data-thread="${thread}"><h2>${name}</h2>
  ${thread?' <a class="text-link" href="#community/'+channel+'">← All topics</a>':''}
  <p id="community-status" class="form-message" role="status">Loading discussions…</p>
  <div class="community-thread" id="community-feed"></div>${composer(thread)}</div></div>`;
}
export function bindSocial(main,onSession) {
  main.addEventListener('submit',async event=>{
    const form = event.target;
    if (!form.matches('#local-profile')) return;
    event.preventDefault();
    const buttons = [...form.querySelectorAll('button')];
    if (buttons.some(button=>button.disabled)) return;
    const status = main.querySelector('#account-status');
    const {name,password} = Object.fromEntries(new FormData(form));
    buttons.forEach(button=>{button.disabled=true;});
    status.textContent='Opening your profile…';
    try {
      await api('account/local',post({name,password,create:event.submitter?.value==='create'}));
      onSession(await refreshSession());
    } catch (error) {
      status.textContent=error.message;
    } finally { buttons.forEach(button=>{button.disabled=false;}); }
  });
  main.addEventListener('click',async event=>{
    const button = event.target.closest('[data-account],[data-report],[data-hide],[data-more],[data-latest]');
    if (!button || button.disabled) return;
    button.disabled = true;
    const status = main.querySelector('#account-status,#community-status');
    try {
      if (button.dataset.account==='google') {
        await mountGoogleSignIn(main,onSession);
      } else if (button.dataset.account==='signout') {
        await api('account/signout',post());
        window.google?.accounts?.id?.disableAutoSelect?.();
        onSession(await refreshSession());
      } else if (button.dataset.account==='site') {
        await api('account/use-site',post());
        const session = await refreshSession();
        if (session.user?.provider==='site') onSession(session);
        else location.assign(signPath());
      } else {
        const view = main.querySelector('#community-view');
        const channel = view.dataset.channel;
        if (button.hasAttribute('data-more') || button.hasAttribute('data-latest')) {
          await displayDiscussion(view,button.dataset.more);
        } else if (button.dataset.hide && window.confirm('Remove this post from the discussion?')) {
          const [thread,reply] = button.dataset.hide.split('/');
          await api('community/'+channel+'/'+thread+'/hide'+(reply?'/'+reply:''),post());
          if (view.dataset.thread===thread && !reply) location.hash='#community/'+channel;
          else await displayDiscussion(view);
        } else if (button.dataset.report) {
          const [thread,reply] = button.dataset.report.split('/');
          await api('community/'+channel+'/'+thread+'/report'+(reply?'/'+reply:''),post());
          status.textContent = 'Report received.';
        }
      }
    } catch (error) {
      if (status) status.textContent = error.message;
    } finally { button.disabled = false; }
  });
  main.addEventListener('submit',async event=>{
    const form = event.target;
    if (!form.matches('[data-compose]')) return;
    event.preventDefault();
    const view = main.querySelector('#community-view');
    const {channel,thread} = view.dataset;
    const submit = form.querySelector('button');
    const status = form.querySelector('[role=status]');
    if (submit.disabled) return;
    submit.disabled=true;
    try {
      const data = await api('community/'+channel+(thread?'/'+thread:''),post(Object.fromEntries(new FormData(form))));
      form.reset();
      if (thread) await displayDiscussion(view);
      else location.hash='#community/'+channel+'/'+data.post.id;
    } catch (error) { status.textContent = error.message; }
    finally { submit.disabled=false; }
  });
}
