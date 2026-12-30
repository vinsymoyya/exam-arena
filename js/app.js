import { episodes, exams, officialSources } from './content.js';
import { cleanProgress, filterEpisodes, indiaDay, newProgress, orderedQuestions, remaining, streak, summarize } from './game.js?v=1.3.0';
import { resourcePage, supportEvent, staffPage, staffEvent, bindStaff } from './resources.js';
import { EPISODE_COUNT, EPISODE_SIZE, getSeason, getRound, findQuestion, sprintForDay, tracks } from './seasons.js';
import { getPaperRound } from './papers.js';
import { seasonShortcut, seasonDirectory, seasonResults, seasonPage, paperVault, paperResults, patternDirectory, patternBrief } from './catalog.js?v=1.2.0';
import { getPatternEpisode, getPatternQuestion } from './exam-patterns.js?v=1.2.0';
import { accountPage, communityPage, bindSocial, authState, refreshSession, recordStreak, mountGoogleSignIn } from './community.js?v=1.3.0';
import { frequencyView } from './frequency.js';
import { raceSetup, raceBoard, positionRunners, raceFinish, trophyCase, cupFor } from './race.js?v=1.3.0';

const main = document.querySelector('main');
const onPages = location.hostname === 'vinsymoyya.github.io';
const liveOrigin = 'https://exam-arena.vinsyoffice.chatgpt.site/';
const STORAGE = 'exam-arena-progress-v1';
const DRAFT = 'exam-arena-round-v1';
const playable = id => getRound(id) ?? getPaperRound(id) ?? getPatternEpisode(id);
const questionById = id => {
  if (id.startsWith('pattern-')) return getPatternQuestion(id);
  const paper = /^(paper-[1-9]\d?)-q([1-9]\d?)$/.exec(id);
  return paper ? getPaperRound(paper[1])?.questions[Number(paper[2])-1] : findQuestion(id);
};
const catalogue = { size:id=>playable(id)?.size,hasQuestion:id=>Boolean(questionById(id)) };
const examOptions = ['All exams', ...exams];
let run = null;
let interval = null;
let exam = examOptions[0];
let term = '';
let progress = readProgress();
let storageProblem = false;
let lastRoute = '';
let seasonTrack = 'all';
let seasonTerm = '';
let seasonPageNumber = 1;
let savingStreak = false;
let failedStreak = null;
const currentDays = () => authState.user ? authState.days : progress.days;

function streakMessage() {
  if (onPages) return `<a class="text-link" href="${liveOrigin}#account">Play on the live app to sync your streak ↗</a>`;
  if (!authState.user) return '<a class="text-link" href="#account">Sign in before your next round to save a streak →</a>';
  if (savingStreak) return 'Saving your streak…';
  if (failedStreak===indiaDay()) return 'Couldn’t save your streak. '+action('retry-streak','Retry save','secondary');
  return authState.days.includes(indiaDay()) ? 'Today’s streak saved to your account.' : '';
}
async function syncStreak(day) {
  const {syncId} = authState;
  if (!syncId || day!==indiaDay() || savingStreak) return;
  const key = 'arena-pending-day-'+syncId;
  savingStreak = true;
  failedStreak = null;
  const status = main.querySelector('#streak-status');
  if (status) status.textContent = 'Saving your streak…';
  try {
    try { localStorage.setItem(key,day); } catch { /* Retry in this tab if needed. */ }
    await recordStreak(day);
    try { localStorage.removeItem(key); } catch { /* Repeated saves are idempotent. */ }
  } catch {
    if (authState.syncId===syncId) failedStreak = day;
  } finally {
    if (authState.syncId===syncId) {
      savingStreak = false;
      const message = main.querySelector('#streak-status');
      if (message) message.innerHTML = streakMessage();
      if (['account','home','progress'].includes(route())) render();
    }
  }
}

function restoreDraft(current) {
  if (!/^(play\/|daily$|replay$)/.test(current)) return null;
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT));
    if (draft?.route !== current || !Array.isArray(draft.ids) || !draft.ids.length || draft.ids.length>35 ||
        !Number.isInteger(draft.index) || draft.index<0 || draft.index>=draft.ids.length ||
        typeof draft.seed !== 'string' || !Array.isArray(draft.answers) ||
        !['episode','sprint','replay'].includes(draft.mode)) return null;
    const original = draft.ids.map(questionById);
    if (original.some(q=>!q)) return null;
    return {...draft,questions:orderedQuestions(original,draft.seed),result:null,timedOut:false};
  } catch { return null; }
}
function saveDraft() {
  try {
    if (!run || run.result) { sessionStorage.removeItem(DRAFT); return; }
    const {questions,result,timedOut,...draft} = run;
    sessionStorage.setItem(DRAFT,JSON.stringify({...draft,route:route(),ids:questions.map(q=>q.id)}));
  } catch { /* The active tab can continue even if session storage is blocked. */ }
}

function readProgress() {
  try { return cleanProgress(JSON.parse(localStorage.getItem(STORAGE)), catalogue); }
  catch { return newProgress(); }
}
function storeProgress(value) {
  progress = value;
  try { localStorage.setItem(STORAGE, JSON.stringify(value)); }
  catch { storageProblem = true; }
}
function sourceLink(q) {
  return q.source ? `<a href="${q.source.url}" target="_blank" rel="noopener noreferrer">${q.source.title} ↗</a> · ${q.source.locator}` : '';
}
const action = (id, label, kind = 'primary') => `<button type="button" class="button ${kind}" data-action="${id}">${label}</button>`;
const heading = (title, description, eyebrow) => `<div class="subhead"><p class="eyebrow">${eyebrow}</p><h1 class="heading">${title}</h1><p>${description}</p></div>`;
function focusTo(selector) {
  main.querySelector(selector)?.focus({ preventScroll: true });
}
function showQuestion() {
  render();
  focusTo('#question');
  const track = main.querySelector('.race-board');
  const controls = main.querySelector('.play-actions');
  if (controls.getBoundingClientRect().bottom > innerHeight || track.getBoundingClientRect().top < 0) {
    track.scrollIntoView({block:'start'});
  }
}
function episodeCard(e) {
  const n = e.number ?? episodes.indexOf(e) + 1;
  const best = progress.best[e.id];
  const count = e.size ?? EPISODE_SIZE;
  const cup = cupFor(best,count);
  return `<a class="episode-card art-${e.art} tone-${e.colour}" href="#play/${e.id}">
    <span class="cover-art" aria-hidden="true"></span><span class="card-index">EP. ${String(n).padStart(2,'0')}</span>
    <span class="card-detail"><span class="card-subject">${e.subject}</span><h3>${e.title}</h3>
    <small>${count} questions · ~${e.size ? e.minutes : 20} min${best === undefined ? '' : ' · Best ' + best + '/' + count}</small></span>
    ${cup ? `<img class="card-cup" width="48" height="48" src="./assets/cup-${cup.toLowerCase()}.png" alt="${cup} cup">` : ''}
    <span class="card-play" aria-hidden="true">↗</span></a>`;
}
function cardResults() {
  const shown = filterEpisodes(episodes, exam, term);
  return shown.length ? shown.map(episodeCard).join('') : '<p class="section-note">No episodes match. Try a different search or exam.</p>';
}
function library(isHome) {
  return `<section class="section" id="episodes-section" aria-labelledby="catalog-heading">
    <div class="section-bar"><div><p class="eyebrow"><span class="signal"></span> The episode library</p>
    <h${isHome ? '2' : '1'} class="heading" id="catalog-heading">Pick your episode</h${isHome ? '2' : '1'}></div>
    <a class="text-link" href="#seasons">All seasons ↗</a></div>
    <div class="filters" role="group" aria-label="Filter episodes by exam">${examOptions.map(name => `<button class="filter" data-exam="${name}" aria-pressed="${exam === name}">${name}</button>`).join('')}</div>
    ${isHome ? '' : '<input class="search-box" id="episode-search" type="search" aria-label="Search episodes" placeholder="Search topics or episodes">'}
    <div class="episode-grid" id="catalog-results">${cardResults()}</div>
    <span class="skip-link" id="filter-status" role="status"></span>
  </section>`;
}
function home() {
  const today = indiaDay();
  const d = streak(currentDays(), today);
  return `<section class="hero" aria-labelledby="hero-title"><div class="hero-content">
    <p class="eyebrow"><span class="signal"></span> Indian competitive exams</p>
    <h1 id="hero-title">Train like a<br><em>contender.</em></h1>
    <p class="hero-copy">Race the pacer, build a streak and win cups in 25-question exam challenges.</p>
    <div class="button-row"><a href="#play/polity" class="button primary"><span aria-hidden="true">▶</span> Play an episode</a>
    <a href="#episodes" class="button secondary">Browse episodes <span aria-hidden="true">↗</span></a></div></div></section>
    ${onPages ? `<p class="pages-notice">Guest play saves progress here. <a class="text-link" href="${liveOrigin}#account">Play with a Google streak ↗</a></p>` : ''}
    <div class="score-strip" aria-label="Your arena stats">
      <div class="score-cell"><span class="score-icon" aria-hidden="true">ϟ</span><div><strong>${progress.xp} XP</strong><small>earned</small></div></div>
      <div class="score-cell"><span class="score-icon" aria-hidden="true">◇</span><div><strong>${d} day${d === 1 ? '' : 's'}</strong><small>streak</small></div></div>
      <div class="score-cell"><span class="score-icon" aria-hidden="true">◎</span><div><strong>${Object.keys(progress.best).filter(id=>!/-u\d+$/.test(id) && !/^(paper|pattern)-/.test(id)).length}/${EPISODE_COUNT.toLocaleString('en-IN')}</strong><small>episodes played</small></div></div>
      <a href="#daily" class="score-cell share">${progress.sprints.includes(today) ? 'Replay today’s sprint' : 'Play today’s sprint'} &nbsp; ↗</a>
    </div>${seasonShortcut()}${library(true)}`;
}
function stats() {
  const accuracy = progress.answered ? Math.round(100 * progress.correct / progress.answered) + '%' : '—';
  const savedIds = Object.keys(progress.best);
  const recent = (savedIds.length ? savedIds.slice(-20).reverse() : episodes.map(e=>e.id)).map(playable).filter(Boolean);
  return `<div class="page-narrow">${heading('Your scoreboard','See your personal bests and practise the questions you missed. Scores and the replay queue stay in this browser.','MY STATS')}
    <div class="stats-grid"><div class="panel"><strong class="stat-big">${progress.xp}</strong>XP earned</div>
    <div class="panel"><strong class="stat-big">${streak(currentDays(), indiaDay())}</strong>Day streak <a class="text-link" href="#account">${authState.user?'Account':'Sign in →'}</a></div>
    <div class="panel"><strong class="stat-big">${accuracy}</strong>Accuracy</div></div>
    ${trophyCase(progress.best,catalogue.size)}
    <section class="panel"><h2>Replay missed questions</h2><p>${progress.misses.length ? progress.misses.length + ' in your queue. Answer one correctly to clear it.' : 'Your queue is clear. Missed or skipped answers appear here after an episode.'}</p>
    <a class="button ${progress.misses.length ? 'primary' : 'secondary'}" href="${progress.misses.length ? '#replay' : '#episodes'}">${progress.misses.length ? 'Start a replay →' : 'Browse episodes →'}</a></section>
    <section class="section"><h2>Personal bests</h2><ul class="progress-list">${recent.map(e => `<li><a href="#play/${e.id}"><span>${e.title}${e.season ? ' · Season '+e.season : ''}</span><strong>${e.id in progress.best ? progress.best[e.id] + '/' + e.size : 'Play →'}</strong></a></li>`).join('')}</ul></section>
    <details class="section"><summary>Device data</summary><p>Clear your XP, streak, best scores and replay queue from this browser.</p>${action('reset','Reset local progress','clear-button')}</details></div>`;
}
function brief(mode, episode) {
  if (mode === 'replay' && !progress.misses.length) return `<div class="page-narrow">${heading('Replay queue clear','Miss an answer in any episode to add it to your queue.','REPLAY')}<a href="#episodes" class="button primary">Browse episodes →</a></div>`;
  const daily = mode === 'sprint';
  const title = episode?.title ?? (daily ? 'Daily Sprint' : 'Replay Round');
  const description = episode?.brief ?? (daily ? 'Five mixed-topic questions. Compare your score with a friend using the same set, refreshed at midnight India Standard Time.' : 'Try up to ten missed questions. Correct answers clear those questions from your replay queue.');
  return `<div class="page-narrow">${heading(title, description, episode ? episode.subject + ' · ' + episode.difficulty : 'LIVE PLAY')}
    ${episode?.guide ? patternBrief(episode.guide) : ''}
    <section class="panel brief"><h2>Before the whistle</h2><p>${episode ? episode.questions.length + ' questions. Get a worked explanation after each answer.' : daily ? 'You have 90 seconds to finish five questions. See explanations at the finish.' : 'Take your time and see the reasoning after each answer.'}</p>
    ${episode ? `<blockquote>${episode.cue}</blockquote>` : ''}
    ${daily ? '<p>Three correct answers earn bronze, four earn silver and five earn gold.</p>' : raceSetup(episode?.questions.length ?? Math.min(progress.misses.length,10))}
    <div class="button-row">${action(daily ? 'start-timed' : 'start', daily ? 'Start 90-second sprint →' : episode?.isMock ? 'Start untimed quiz →' : 'Start round →')}
    ${daily ? '<a class="button secondary" href="#season/1">Find 35-question untimed quizzes</a>' : episode?.guide ? '<a class="button secondary" href="#patterns">More exam patterns</a>' : '<a class="button secondary" href="#episodes">More episodes</a>'}
    ${episode?.source ? '<a class="button secondary" target="_blank" rel="noopener noreferrer" href="'+episode.source+'">Official paper ↗</a>' : ''}</div></section></div>`;
}
function quiz() {
  const q = run.questions[run.index];
  const elapsed = run.deadline !== null;
  const answered = run.answers[run.index];
  const marked = run.checked;
  return `<div class="page-narrow">
    <div class="run-head"><h1 class="heading">${run.title}</h1>${action('exit','Exit round','clear-button')}</div>
    <div class="quiz-label"><span>Question ${run.index + 1} of ${run.questions.length}</span>
    ${elapsed ? `<span class="timer" id="timer" role="timer" aria-label="Seconds remaining">${remaining(run.deadline)}s</span>` : '<span>'+ (run.isMock ? 'Untimed quiz' : 'Guided practice') +'</span>'}</div>
    <div class="quiz-progress" aria-hidden="true">${run.questions.map((_,i) => `<span class="${i < run.index ? 'done' : i === run.index ? 'active' : ''}"></span>`).join('')}</div>
    ${raceBoard(run)}
    <section class="panel question-panel"><h2 id="question" tabindex="-1">${q.prompt}</h2>
    <div class="answers" role="group" aria-labelledby="question">${q.options.map((option, i) => {
      const state = marked && i === q.answer ? ' right' : marked && i === answered ? ' wrong' : '';
      const label = state === ' right' ? '<span class="status-label">Correct</span>' : state === ' wrong' ? '<span class="status-label">Your answer</span>' : '';
      return `<button type="button" class="answer${state}" data-choice="${i}" aria-pressed="${i === run.selected}" ${marked ? 'disabled' : ''}><span class="letter" aria-hidden="true">${'ABCD'[i]}</span><span>${option}</span>${label}</button>`;
    }).join('')}</div>
    ${marked ? `<div class="feedback" id="feedback" tabindex="-1"><strong>${answered === q.answer ? 'Correct!' : answered === null ? 'Skipped' : 'Keep this one for the replay'}</strong><p>${q.explanation}</p>${sourceLink(q)}</div>` : ''}
    <div class="play-actions">${marked ? '<span></span>' : action('skip','Skip','clear-button')}
    ${marked ? action('next',run.index === run.questions.length - 1 ? 'See results →' : 'Next question →') :
      `<button type="button" class="button primary" data-action="check" ${run.selected === null ? 'disabled' : ''}>${run.mode === 'sprint' ? 'Submit answer →' : 'Check answer →'}</button>`}</div>
    </section></div>`;
}
function results() {
  const { correct, xp, attempted } = run.result;
  return `<div class="page-narrow">${heading(run.timedOut ? 'Time’s up' : 'Round complete',run.title,'THE SCOREBOARD')}
    <section class="panel summary-panel">${raceFinish(run)}<div class="result-count">${correct}/${run.questions.length}</div>
      <p>${attempted} answered · <strong>+${xp} XP</strong>${storageProblem ? ' · Browser storage unavailable for this session' : ''}</p>
      ${attempted ? `<div role="status" id="streak-status">${streakMessage()}</div>` : ''}
      <div class="button-row">${action('again','Play again →')}<a href="#episodes" class="button secondary">More episodes</a><a href="#progress" class="button clear-button">My stats</a>
      ${run.mode !== 'replay' ? action('share','Share score','clear-button') : ''}</div>
      <p class="form-message" id="share-status" role="status" hidden></p></section>
    <h2>Round review</h2>
    <ol class="review-list">${run.questions.map((q,i) => `<li><details><summary>${q.answer === run.answers[i] ? '✓' : '↺'} ${q.prompt}</summary>
      <p>Your answer: ${q.options[run.answers[i]] ?? 'Skipped'}</p><p>Correct answer: <strong>${q.options[q.answer]}</strong></p>
      <p>${q.explanation}</p>${sourceLink(q)}</details></li>`).join('')}</ol></div>`;
}
function route() {
  return location.hash.slice(1) || 'home';
}
function render() {
  const current = route();
  if (onPages && /^(account|community|resources|staff)(\/|$)/.test(current)) {
    location.replace(liveOrigin+'#'+current);
    return;
  }
  if (current !== lastRoute) {
    clearInterval(interval);
    interval = null;
    run = restoreDraft(current);
    if (run?.deadline != null) interval = setInterval(tick,200);
    exam = examOptions[0];
    term = '';
    const candidate = current.split('/')[1];
    seasonTrack = tracks.some(track=>track.id===candidate) ? candidate : 'all';
    seasonTerm = '';
    seasonPageNumber = 1;
    lastRoute = current;
  }
  const active = current.startsWith('play/pattern-') ? 'patterns' : /^(play\/|season\/|seasons|episodes)/.test(current) ? 'seasons' : current.split('/')[0];
  document.querySelectorAll('.site-header nav a').forEach(a => {
    if (a.hash === '#' + active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (current === 'home') main.innerHTML = home();
  else if (current === 'episodes') main.innerHTML = library(false);
  else if (current === 'seasons' || current.startsWith('seasons/')) {
    main.innerHTML = seasonDirectory(seasonTrack);
    main.querySelector('#season-track').value = seasonTrack;
    updateSeasonCards();
  }
  else if (/^season\/\d+$/.test(current) && getSeason(Number(current.slice(7)))) {
    main.innerHTML = seasonPage(getSeason(Number(current.slice(7))),episodeCard);
  }
  else if (current === 'patterns' || current.startsWith('patterns/')) {
    main.innerHTML = patternDirectory(seasonTrack);
    main.querySelector('#pattern-track').value = seasonTrack;
  }
  else if (current === 'papers') main.innerHTML = paperVault(frequencyView());
  else if (current === 'account') {
    main.innerHTML = accountPage(authState.days);
    if (authState.user) main.querySelector('.panel').insertAdjacentHTML('beforeend',`<div role="status" id="streak-status">${streakMessage()}</div>`);
    void mountGoogleSignIn(main,updateSession);
  }
  else if (current === 'community' || current.startsWith('community/')) {
    const [,channel,thread] = current.split('/');
    main.innerHTML = communityPage(channel,thread);
  }
  else if (current === 'progress') main.innerHTML = stats();
  else if (current === 'resources') main.innerHTML = resourcePage(officialSources);
  else if (current === 'staff') main.innerHTML = staffPage();
  else {
    const episode = current.startsWith('play/') ? playable(current.slice(5)) : null;
    if (episode || current === 'daily' || current === 'replay') {
      if (run?.result) main.innerHTML = results();
      else if (run) {
        main.innerHTML = quiz();
        positionRunners(main,run);
      }
      else main.innerHTML = brief(episode ? 'episode' : current === 'daily' ? 'sprint' : 'replay', episode);
    } else {
      main.innerHTML = `${heading('Off the track','This page could not be found.','EXAM ARENA')}<a class="button primary" href="#home">Back to Arena →</a>`;
    }
  }
}
function start(timed) {
  const current = route();
  const episode = current.startsWith('play/') ? playable(current.slice(5)) : null;
  const mode = episode ? 'episode' : current === 'daily' ? 'sprint' : 'replay';
  const day = indiaDay();
  const questions = episode?.questions ?? (mode === 'sprint' ? sprintForDay(day) : progress.misses.slice(0,10).map(questionById).filter(Boolean));
  if (!questions.length) { render(); return; }
  const seed = mode === 'sprint' ? day : String(Date.now());
  run = { mode, episodeId: episode?.id, isMock:episode?.isMock, title: episode?.title ?? (mode === 'sprint' ? 'Daily Sprint' : 'Replay Round'), day,
    questions: orderedQuestions(questions, seed), index: 0, answers: [], selected: null, checked: false,
    goal:Number(main.querySelector('[name=race-goal]:checked')?.value ?? 80),syncId:authState.syncId,
    seed,deadline: timed ? Date.now() + 90_000 : null, result: null, timedOut: false };
  saveDraft();
  if (timed) interval = setInterval(tick, 200);
  showQuestion();
}
function tick() {
  if (!run || run.result || run.deadline === null) return;
  const seconds = remaining(run.deadline);
  if (seconds === 0) { finish(true); return; }
  const el = document.getElementById('timer');
  if (el && el.textContent !== seconds + 's') {
    el.textContent = seconds + 's';
    el.classList.toggle('urgent', seconds <= 15);
  }
}
function choose(index) {
  if (!run || run.result || run.checked || index < 0 || index > 3) return;
  run.selected = index;
  saveDraft();
  main.querySelectorAll('[data-choice]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.choice) === index)));
  main.querySelector('[data-action=check]').disabled = false;
}
function submitAnswer(skip) {
  if (!run || run.checked || run.result || (!skip && run.selected === null)) return;
  tick();
  if (run.result) return;
  run.answers[run.index] = skip ? null : run.selected;
  if (run.mode === 'sprint') { next(); return; }
  run.checked = true;
  saveDraft();
  render();
  focusTo('#feedback');
  const feedback = main.querySelector('#feedback');
  if (main.querySelector('.play-actions').getBoundingClientRect().bottom - feedback.getBoundingClientRect().top > innerHeight) {
    feedback.scrollIntoView({block:'start'});
  } else main.querySelector('.play-actions').scrollIntoView({block:'nearest'});
}
function next() {
  if (!run || run.result || (run.mode !== 'sprint' && !run.checked)) return;
  if (run.index + 1 === run.questions.length) { finish(false); return; }
  run.index++;
  run.selected = null;
  run.checked = false;
  saveDraft();
  showQuestion();
}
function finish(timedOut) {
  if (!run || run.result) return;
  clearInterval(interval);
  interval = null;
  run.timedOut = timedOut;
  const current = storageProblem ? progress : readProgress();
  run.result = summarize(run.questions, run.answers, current, run);
  saveDraft();
  storeProgress(run.result.progress);
  if (run.result.attempted && run.syncId===authState.syncId) void syncStreak(indiaDay());
  window.scrollTo(0, 0);
  render();
  main.focus({ preventScroll: true });
}
function confirmAction(message, label, onConfirm) {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `<form method="dialog"><h2>${message}</h2><p>This action cannot be undone.</p><div class="button-row"><button class="button secondary" value="cancel" autofocus>Cancel</button><button class="button primary" value="yes">${label}</button></div></form>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => { dialog.remove(); if (dialog.returnValue === 'yes') onConfirm(); }, { once:true });
  dialog.showModal();
}
async function shareScore() {
  const url = new URL(location.href);
  const date = run.mode === 'sprint' ? ' (' + run.day + ' IST)' : '';
  const score = 'Exam Arena · ' + run.title + date + ' · ' + run.result.correct + '/' + run.questions.length;
  const status = main.querySelector('#share-status');
  try {
    if (navigator.share) await navigator.share({ text:score, url:url.href });
    else {
      await navigator.clipboard.writeText(score + '\n' + url.href);
      status.hidden = false;
      status.textContent = 'Score and challenge link copied.';
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    status.hidden = false;
    status.textContent = score + ' · ' + url.href;
  }
}
function updateCatalog() {
  main.querySelector('#catalog-results').innerHTML = cardResults();
  main.querySelector('#filter-status').textContent = filterEpisodes(episodes, exam, term).length + ' episodes found';
}
function updateSeasonCards() {
  main.querySelector('#season-cards').innerHTML = seasonResults(seasonTrack,seasonTerm,seasonPageNumber);
}
function updateSession() {
  savingStreak = false;
  failedStreak = null;
  const current = route();
  if (['home','progress','account'].includes(current) || current.startsWith('community')) render();
  document.querySelector('#account-link').textContent = authState.user ? 'Account' : 'Sign in';
  if (authState.syncId) {
    const key = 'arena-pending-day-'+authState.syncId;
    try {
      if (localStorage.getItem(key)===indiaDay() && !authState.days.includes(indiaDay())) void syncStreak(indiaDay());
      else localStorage.removeItem(key);
    } catch { /* Storage can be unavailable in private browsing. */ }
  }
}
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
window.addEventListener('storage', event => {
  if (event.key === STORAGE || event.key === null) {
    progress = readProgress();
    if (route() === 'progress') render();
  }
});
main.addEventListener('input', event => {
  if (event.target.id === 'episode-search') { term = event.target.value; updateCatalog(); }
  if (event.target.id === 'season-search') { seasonTerm = event.target.value; seasonPageNumber = 1; updateSeasonCards(); }
  if (event.target.id === 'paper-search') main.querySelector('#paper-results').innerHTML = paperResults(event.target.value);
});
main.addEventListener('change', event => {
  if (event.target.id === 'season-track') { seasonTrack = event.target.value; seasonPageNumber = 1; updateSeasonCards(); }
  if (event.target.id === 'pattern-track') location.hash = event.target.value === 'all' ? 'patterns' : 'patterns/'+event.target.value;
});
main.addEventListener('submit', event => {
  if (event.target.id === 'resource-form') supportEvent(event);
  if (event.target.id === 'staff-form') staffEvent(event, main);
});
main.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('dialog,input,textarea,select')) return;
  if (/^[1-4]$/.test(event.key) && run && !run.result && !run.checked) {
    event.preventDefault();
    const index = Number(event.key) - 1;
    choose(index);
    main.querySelector('[data-choice="' + index + '"]').focus();
  }
});
main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.seasonPage) {
    seasonPageNumber = Number(button.dataset.seasonPage);
    updateSeasonCards();
    main.querySelector('#season-cards').scrollIntoView({block:'start'});
    main.querySelector('.catalog-card')?.focus({preventScroll:true});
  }
  if (button.dataset.exam) {
    exam = button.dataset.exam;
    main.querySelectorAll('[data-exam]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    updateCatalog();
  }
  if (button.dataset.choice !== undefined) choose(Number(button.dataset.choice));
  switch (button.dataset.action) {
    case 'retry-streak':
      if (failedStreak===indiaDay()) void syncStreak(failedStreak);
      else render();
      break;
    case 'start': start(false); break;
    case 'start-timed': start(true); break;
    case 'check': submitAnswer(false); break;
    case 'skip': submitAnswer(true); break;
    case 'next': next(); break;
    case 'again': run = null; saveDraft(); render(); focusTo('button'); break;
    case 'share': shareScore(); break;
    case 'exit': confirmAction('Leave this round?', 'Leave round', () => {
      run = null; saveDraft(); location.hash = '#episodes';
    }); break;
    case 'reset': confirmAction('Clear your device progress?', 'Clear progress', () => {
      storeProgress(newProgress()); render(); main.focus({ preventScroll:true });
    }); break;
  }
});
bindStaff(main);
bindSocial(main,updateSession);
render();
if (onPages) {
  for (const link of document.querySelectorAll('a[href="#account"],a[href="#resources"],a[href="#community"]')) {
    link.href = liveOrigin+link.hash;
  }
} else {
  refreshSession().then(updateSession).catch(updateSession);
}
