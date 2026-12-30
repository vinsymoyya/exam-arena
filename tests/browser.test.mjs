import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { indiaDay } from '../public/js/game.js';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const names = (process.env.ARENA_BROWSERS || 'chromium,firefox,webkit').split(',');
let server, url, directory, reviewerKey;
before(async () => {
  directory = await mkdtemp(join(tmpdir(),'arena-browser-'));
  server = spawn(process.execPath,['scripts/serve.mjs'],{
    env:{ ...process.env,PORT:'0',ARENA_DATA_DIR:directory },
    stdio:['ignore','pipe','pipe']
  });
  url = await new Promise((resolveURL,reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('Server did not start: ' + output)),12000);
    server.stdout.on('data',bytes => {
      output += bytes;
      const address = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (address) { clearTimeout(timer); resolveURL(address); }
    });
    server.stderr.on('data',bytes => { output += bytes; });
    server.once('exit',code => { clearTimeout(timer); reject(new Error('Server exited ' + code + ': ' + output)); });
  });
  reviewerKey = (await readFile(join(directory,'review-key.txt'),'utf8')).trim();
});
after(async () => {
  if (server && server.exitCode === null) { server.kill(); await once(server,'exit'); }
  if (directory) await rm(directory,{recursive:true,force:true});
});
const screenshot = async (page, name) => {
  if (!process.env.ARENA_SCREENSHOTS) return;
  await mkdir(process.env.ARENA_SCREENSHOTS,{recursive:true});
  await page.screenshot({path:resolve(process.env.ARENA_SCREENSHOTS,name + '.png'),fullPage:false});
};
async function pageFor(t, name, viewport) {
  const browser = await playwright[name].launch(name === 'chromium' && process.env.ARENA_CHROME
    ? { executablePath:process.env.ARENA_CHROME } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport, reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors,[]));
  await page.goto(url);
  return page;
}
for (const name of names) {
  test(name + ': filters, keyboard quiz, replay, and persisted score', {timeout:60_000}, async t => {
    const page = await pageFor(t,name,{width:1440,height:1000});
    await page.getByRole('heading',{ name:'Train like a contender.' }).waitFor();
    await screenshot(page,'desktop-' + name);
    await page.getByRole('button',{name:'Banking',exact:true}).click();
    assert.equal(await page.locator('.episode-card').count(),4);
    await page.getByRole('link',{name:'Browse episodes'}).click();
    await page.getByRole('searchbox',{name:'Search episodes'}).fill('constitution');
    assert.equal(await page.locator('.episode-card').count(),1);
    await page.getByRole('link',{name:/The Constitution Cup/}).click();
    await page.getByRole('radio',{name:/Bronze/}).check();
    await page.getByRole('button',{name:'Start round'}).click();
    await page.getByText('Race to 15 correct',{exact:true}).waitFor();
    await page.keyboard.press('1');
    assert.equal(await page.locator('[data-choice="0"]').getAttribute('aria-pressed'),'true');
    await screenshot(page,'quiz-' + name);
    for (let i=0;i<25;i++) {
      if (i === 0) {
        await page.getByRole('button',{name:'Check answer'}).click();
        await page.getByText(/enforcement of Part III rights/).waitFor();
      } else await page.getByRole('button',{name:'Skip',exact:true}).click();
      await page.getByRole('button',{name:i === 24 ? 'See results' : 'Next question'}).click();
    }
    await page.getByRole('heading',{name:'Round complete'}).waitFor();
    await page.getByText(/short of your target/).waitFor();
    assert.equal(await page.locator('.review-list details').count(),25);
    await page.getByRole('link',{name:'My stats',exact:true}).last().click();
    await page.reload();
    await page.getByRole('heading',{name:'Your scoreboard'}).waitFor();
    await page.getByRole('link',{name:'Start a replay'}).click();
    await page.getByRole('button',{name:'Start round'}).click();
    await page.getByRole('button',{name:'Exit round'}).click();
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    await page.locator('#question').waitFor();
    await page.getByRole('button',{name:'Exit round'}).click();
    await page.getByRole('button',{name:'Leave round'}).click();
    await page.getByRole('heading',{name:'Pick your episode'}).waitFor();
  });
  test(name + ': mobile layout, untimed choice, and expiration', {timeout:60_000}, async t => {
    const page = await pageFor(t,name,{width:360,height:820});
    await screenshot(page,'mobile-' + name);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({width:320,height:720});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole('link',{name:'Daily Sprint',exact:true}).click();
    await page.getByRole('link',{name:'Find 35-question untimed quizzes'}).click();
    await page.getByRole('link',{name:/Quiz 1 Core Mock/i}).click();
    await page.getByRole('button',{name:'Start untimed quiz'}).click();
    await page.getByText('Question 1 of 35',{exact:true}).waitFor();
    assert.equal(await page.locator('#timer').count(),0);
    await page.getByRole('button',{name:'Skip',exact:true}).click();
    await page.getByRole('button',{name:'Next question'}).click();
    await page.reload();
    await page.getByText('Question 2 of 35',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Exit round'}).click();
    await page.getByRole('button',{name:'Leave round'}).click();
    await page.getByRole('link',{name:'Daily Sprint',exact:true}).click();
    await page.clock.install();
    await page.getByRole('button',{name:'Start 90-second sprint'}).click();
    assert.equal(await page.locator('#timer').textContent(),'90s');
    await page.clock.fastForward(91_000);
    await page.getByRole('heading',{name:'Time’s up'}).waitFor();
    assert.match(await page.locator('.result-count').textContent(),/0\/5/);
  });
}
test('AEE learner navigates a 10-episode season, paper archive and guest-readable community', {timeout:45_000}, async t => {
  const page = await pageFor(t,names[0],{width:1280,height:900});
  await page.getByRole('link',{name:/APPSC AEE/}).first().click();
  await page.getByText('25 seasons found',{exact:true}).waitFor();
  await page.getByRole('link',{name:/SEASON 201/}).click();
  await page.getByRole('heading',{name:'Untimed quizzes'}).waitFor();
  assert.equal(await page.locator('.episode-card').count(),10);
  await page.getByRole('link',{name:'APPSC AEE Civil pattern'}).click();
  await page.getByRole('heading',{name:'How the exam works'}).waitFor();
  await page.getByText(/450 written merit marks/).waitFor();
  await page.getByRole('heading',{name:'Computer Proficiency Test'}).waitFor();
  assert.match(await page.getByRole('link',{name:'Official exam notice'}).getAttribute('href'),/psc\.ap\.gov\.in/);
  await page.setViewportSize({width:320,height:780});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=320));
  await page.getByRole('button',{name:'Start round'}).click();
  await page.getByText('Question 1 of 25',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Skip',exact:true}).click();
  await page.getByRole('link',{name:'APPSC Notification 27/2026'}).waitFor();
  await page.reload();
  await page.getByText('Question 1 of 25',{exact:true}).waitFor();
  await page.setViewportSize({width:1280,height:900});
  await page.getByRole('link',{name:'Exam Patterns',exact:true}).click();
  await page.getByLabel('Exam track').selectOption('tgpsc-aee');
  await page.getByText('1 pattern episode',{exact:true}).waitFor();
  await page.getByRole('link',{name:/TGPSC AEE Civil/}).click();
  await page.getByText(/technical paper carries two-thirds/).waitFor();
  await page.getByRole('link',{name:'Paper Vault',exact:true}).click();
  await page.getByText('50 paper packs found',{exact:true}).waitFor();
  await page.getByLabel('Search by exam, year or paper code').fill('19/2022');
  await page.getByText('2 paper packs found',{exact:true}).waitFor();
  await page.getByRole('link',{name:'Community',exact:true}).click();
  await page.getByText('This group has no topics yet.',{exact:true}).waitFor();
  await page.getByRole('link',{name:'Civil AE & JE',exact:true}).click();
  await page.getByRole('heading',{name:'Civil AE & JE'}).waitFor();
  await page.getByRole('link',{name:'Sign in',exact:true}).last().click();
  await page.getByRole('heading',{name:'Your account'}).waitFor();
});

test('Google sign-in UI recovers from a rejected token, syncs the account and signs out', {timeout:45_000}, async t => {
  const page = await pageFor(t,names[0],{width:320,height:780});
  let user = {alias:'Player Hosted',provider:'site'};
  let exchanges = 0;
  let saves = 0;
  let days = [];
  await page.addInitScript(()=>{
    window.google = {accounts:{id:{
      initialize(settings) {
        if (settings.ux_mode!=='popup' || settings.use_fedcm_for_button!==false) throw new Error('Expected Google popup');
        this.settings = settings;
      },
      renderButton(target) {
        const button = document.createElement('button');
        button.textContent = 'Continue with Google';
        button.onclick = () => this.settings.callback({credential:this.settings.nonce});
        target.append(button);
      }
    }}};
  });
  await page.route('**/api/account/*',async route=>{
    const path=new URL(route.request().url()).pathname;
    switch (path) {
      case '/api/account/session':
        return route.fulfill({json:{user,days:user?.provider==='google'?days:[],syncId:user?.provider,google:true,hosted:true,local:false}});
      case '/api/account/streak':
        assert.deepEqual(route.request().postDataJSON(),{syncId:'google'});
        if (++saves===1) return route.fulfill({status:503,json:{error:'Temporary error'}});
        days = [indiaDay()];
        return route.fulfill({json:{days}});
      case '/api/account/nonce':
        return route.fulfill({json:{nonce:'fixture-challenge',client:'test.apps.googleusercontent.com'}});
      case '/api/account/google':
        assert.deepEqual(route.request().postDataJSON(),{credential:'fixture-challenge'});
        if (++exchanges===1) return route.fulfill({status:401,json:{error:'The sign-in expired. Try again.'}});
        user={alias:'Player Synthetic',provider:'google'};
        return route.fulfill({json:{user}});
      case '/api/account/signout':
        user=null;
        return route.fulfill({json:{user}});
      default:
        return route.continue();
    }
  });
  await page.goto(url+'/?fixture=google#account');
  await page.getByRole('heading',{name:'Switch to Google'}).waitFor();
  await page.getByRole('button',{name:'Continue with Google'}).click();
  await page.getByText('The sign-in expired. Try again.').waitFor();
  await page.getByRole('button',{name:'Retry Google sign-in'}).click();
  await page.getByRole('button',{name:'Continue with Google'}).click();
  await page.getByRole('heading',{name:'Player Synthetic'}).waitFor();
  await page.getByRole('link',{name:'Daily Sprint',exact:true}).click();
  await page.getByRole('button',{name:'Start 90-second sprint'}).click();
  await page.locator('[data-choice="0"]').click();
  await page.getByRole('button',{name:'Submit answer'}).click();
  for (let i=0;i<4;i++) await page.getByRole('button',{name:'Skip',exact:true}).click();
  await page.getByRole('button',{name:'Retry save'}).click();
  await page.getByText('Today’s streak saved to your account.').waitFor();
  await page.getByRole('link',{name:'Account',exact:true}).click();
  await page.getByRole('button',{name:'Sign out'}).click();
  await page.getByRole('button',{name:'Continue with Google'}).click();
  await page.getByText(/1 day synced streak.*Google/).waitFor();
  await page.reload();
  await page.getByText(/1 day synced streak.*Google/).waitFor();
  assert.equal(exchanges,3);
  assert.equal(saves,2);
});
test('offline local profile records an IST streak and posts a topic and reply', {timeout:45_000}, async t => {
  const page = await pageFor(t,names[0],{width:1280,height:900});
  await page.getByRole('link',{name:'Sign in',exact:true}).click();
  await page.getByLabel('Profile name').fill('local-student');
  await page.getByLabel('Passphrase').fill('local synthetic passphrase');
  await page.getByRole('button',{name:'Create local profile'}).click();
  await page.getByRole('heading',{name:/^Player /}).waitFor();
  await page.getByRole('link',{name:'Daily Sprint',exact:true}).click();
  await page.getByRole('button',{name:'Start 90-second sprint'}).click();
  await page.locator('[data-choice="0"]').click();
  await page.getByRole('button',{name:'Submit answer'}).click();
  for (let i=0;i<4;i++) await page.getByRole('button',{name:'Skip',exact:true}).click();
  await page.getByRole('heading',{name:'Round complete'}).waitFor();
  await page.getByRole('link',{name:'Account',exact:true}).click();
  await page.getByText(/1 day synced streak.*Local profile/).waitFor();
  await page.getByRole('link',{name:'Community',exact:true}).click();
  await page.getByLabel('Topic title').fill('Offline revision question');
  await page.getByLabel('Message').fill('Why is the reaction symmetric for a central point load?');
  await page.getByRole('button',{name:'Post topic'}).click();
  await page.getByRole('heading',{name:'Offline revision question'}).waitFor();
  await page.getByLabel('Reply',{exact:true}).fill('Because both loading and support placement are symmetric.');
  await page.getByRole('button',{name:'Post reply'}).click();
  await page.getByText('Because both loading and support placement are symmetric.').waitFor();
  await page.getByRole('link',{name:'Account',exact:true}).click();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByLabel('Profile name').fill('another-player');
  await page.getByLabel('Passphrase').fill('another synthetic passphrase');
  await page.getByRole('button',{name:'Create local profile'}).click();
  await page.getByText(/0 day synced streak.*Local profile/).waitFor();
  await page.reload();
  await page.getByText(/0 day synced streak.*Local profile/).waitFor();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByLabel('Profile name').fill('local-student');
  await page.getByLabel('Passphrase').fill('local synthetic passphrase');
  await page.getByRole('button',{name:'Sign in locally',exact:true}).click();
  await page.getByText(/1 day synced streak.*Local profile/).waitFor();
});
test('real UI persists anonymous upload and reviewer decisions', {timeout:70_000}, async t => {
  const page = await pageFor(t,names[0],{width:1280,height:900});
  await page.getByRole('link',{name:'Resources',exact:true}).click();
  await page.getByLabel('Resource title').fill('Browser evidence sample');
  await page.getByLabel('Subject',{exact:true}).selectOption('English');
  await page.getByLabel('Public source link').fill('https://example.org/proof');
  await page.getByLabel('Attachment').setInputFiles({name:'browser-proof.txt',mimeType:'text/plain',buffer:Buffer.from('A synthetic test submission.')});
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Send for review'}).click();
  await page.getByText('Received for private review.',{exact:false}).waitFor();
  await page.getByRole('link',{name:'Editor workspace'}).click();
  await page.getByLabel('Reviewer access key').fill(reviewerKey);
  await page.getByRole('button',{name:'Open review queue'}).click();
  const item = page.locator('article').filter({hasText:'Browser evidence sample'});
  await item.getByRole('heading').waitFor();
  const downloaded = page.waitForEvent('download');
  await item.getByRole('button',{name:'Download browser-proof.txt'}).click();
  assert.equal((await downloaded).suggestedFilename(),'browser-proof.txt');
  await item.getByLabel('Decision',{exact:true}).selectOption('approved');
  await item.getByLabel('Review note').fill('Synthetic evidence recorded.');
  await item.getByRole('button',{name:'Record decision'}).click();
  await item.getByText('Synthetic evidence recorded.').waitFor();
});
