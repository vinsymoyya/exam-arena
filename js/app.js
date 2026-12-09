import { episodes, exams, officialSources } from './content.js';
import { cleanProgress, dailyQuestions, filterEpisodes, indiaDay, newProgress, orderedQuestions, remaining, streak, summarize } from './game.js';
import { resourcePage, supportEvent, staffPage, staffEvent, bindStaff } from './resources.js';

const main = document.querySelector('main');
const STORAGE = 'exam-arena-progress-v1';
const allQuestions = episodes.flatMap(e => e.questions);
const examOptions = ['All exams', ...exams];
let run = null;
let interval = null;
let exam = examOptions[0];
let term = '';
let progress = readProgress();
let storageProblem = false;
let lastRoute = '';

function readProgress() {
  try { return cleanProgress(JSON.parse(localStorage.getItem(STORAGE)), episodes); }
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
function episodeCard(e) {
  const n = episodes.indexOf(e) + 1;
  const best = progress.best[e.id];
  return `<a class="episode-card art-${e.art} tone-${e.colour}" href="#play/${e.id}">
    <span class="cover-art" aria-hidden="true"></span><span class="card-index">EP. ${String(n).padStart(2,'0')}</span>
    <span class="card-detail"><span class="card-subject">${e.subject}</span><h3>${e.title}</h3>
    <small>${e.questions.length} questions · ~${e.minutes} min${best === undefined ? '' : ' · Best ' + best + '/' + e.questions.length}</small></span>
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
    ${isHome ? '<a class="text-link" href="#episodes">Explore all ↗</a>' : ''}</div>
    <div class="filters" role="group" aria-label="Filter episodes by exam">${examOptions.map(name => `<button class="filter" data-exam="${name}" aria-pressed="${exam === name}">${name}</button>`).join('')}</div>
    ${isHome ? '' : '<input class="search-box" id="episode-search" type="search" aria-label="Search episodes" placeholder="Search topics or episodes">'}
    <div class="episode-grid" id="catalog-results">${cardResults()}</div>
    <span class="skip-link" id="filter-status" role="status"></span>
  </section>`;
}
function home() {
  const today = indiaDay();
  const d = streak(progress.days, today);
  return `<section class="hero" aria-labelledby="hero-title"><div class="hero-content">
    <p class="eyebrow"><span class="signal"></span> The competitive exam playground</p>
    <h1 id="hero-title">Train like a<br><em>contender.</em></h1>
    <p class="hero-copy">Play bite-sized quiz episodes, chase your personal best and make exam prep stick.</p>
    <div class="button-row"><a href="#play/polity" class="button primary"><span aria-hidden="true">▶</span> Play an episode</a>
    <a href="#episodes" class="button secondary">Browse episodes <span aria-hidden="true">↗</span></a></div></div></section>
    <div class="score-strip" aria-label="Your arena stats">
      <div class="score-cell"><span class="score-icon" aria-hidden="true">ϟ</span><div><strong>${progress.xp} XP</strong><small>earned</small></div></div>
      <div class="score-cell"><span class="score-icon" aria-hidden="true">◇</span><div><strong>${d} day${d === 1 ? '' : 's'}</strong><small>streak</small></div></div>
      <div class="score-cell"><span class="score-icon" aria-hidden="true">◎</span><div><strong>${Object.keys(progress.best).length}/${episodes.length}</strong><small>episodes played</small></div></div>
      <a href="#daily" class="score-cell share">${progress.sprints.includes(today) ? 'Replay today’s sprint' : 'Play today’s sprint'} &nbsp; ↗</a>
    </div>${library(true)}`;
}
function stats() {
  const accuracy = progress.answered ? Math.round(100 * progress.correct / progress.answered) + '%' : '—';
  return `<div class="page-narrow">${heading('Your scoreboard','See your personal bests and practise the questions you missed. Progress is saved in this browser.','MY STATS')}
    <div class="stats-grid"><div class="panel"><strong class="stat-big">${progress.xp}</strong>XP earned</div>
    <div class="panel"><strong class="stat-big">${streak(progress.days, indiaDay())}</strong>Day streak</div>
    <div class="panel"><strong class="stat-big">${accuracy}</strong>Accuracy</div></div>
    <section class="panel"><h2>Replay missed questions</h2><p>${progress.misses.length ? progress.misses.length + ' in your queue. Answer one correctly to clear it.' : 'Your queue is clear. Missed or skipped answers appear here after an episode.'}</p>
    <a class="button ${progress.misses.length ? 'primary' : 'secondary'}" href="${progress.misses.length ? '#replay' : '#episodes'}">${progress.misses.length ? 'Start a replay →' : 'Browse episodes →'}</a></section>
    <section class="section"><h2>Personal bests</h2><ul class="progress-list">${episodes.map(e => `<li><a href="#play/${e.id}"><span>${e.title}</span><strong>${e.id in progress.best ? progress.best[e.id] + '/' + e.questions.length : 'Play →'}</strong></a></li>`).join('')}</ul></section>
    <details class="section"><summary>Device data</summary><p>Clear your XP, streak, best scores and replay queue from this browser.</p>${action('reset','Reset local progress','clear-button')}</details></div>`;
}
function brief(mode, episode) {
  if (mode === 'replay' && !progress.misses.length) return `<div class="page-narrow">${heading('Replay queue clear','Miss an answer in any episode to add it to your queue.','REPLAY')}<a href="#episodes" class="button primary">Browse episodes →</a></div>`;
  const daily = mode === 'sprint';
  const title = episode?.title ?? (daily ? 'Daily Sprint' : 'Replay Round');
  const description = episode?.brief ?? (daily ? 'Five mixed-topic questions. Compare your score with a friend using the same set, refreshed at midnight India Standard Time.' : 'Try up to ten missed questions. Correct answers clear those questions from your replay queue.');
  return `<div class="page-narrow">${heading(title, description, episode ? episode.subject + ' · ' + episode.difficulty : 'LIVE PLAY')}
    <section class="panel brief"><h2>Before the whistle</h2><p>${episode ? episode.questions.length + ' questions, no timer. Get a worked explanation after each answer.' : daily ? 'Choose a 90-second sprint or an untimed run. See explanations at the finish.' : 'Take your time and see the reasoning after each answer.'}</p>
    ${episode ? `<blockquote>${episode.cue}</blockquote>` : ''}
    <div class="button-row">${action(daily ? 'start-timed' : 'start', daily ? 'Start 90-second sprint →' : 'Start round →')}
    ${daily ? action('start', 'Play untimed', 'secondary') : '<a class="button secondary" href="#episodes">More episodes</a>'}</div></section></div>`;
}
function quiz() {
  const q = run.questions[run.index];
  const elapsed = run.deadline !== null;
  const answered = run.answers[run.index];
  const marked = run.checked;
  return `<div class="page-narrow">
    <div class="run-head"><h1 class="heading">${run.title}</h1>${action('exit','Exit round','clear-button')}</div>
    <div class="quiz-label"><span>Question ${run.index + 1} of ${run.questions.length}</span>
    ${elapsed ? `<span class="timer" id="timer" role="timer" aria-label="Seconds remaining">${remaining(run.deadline)}s</span>` : '<span>Untimed</span>'}</div>
    <div class="quiz-progress" aria-hidden="true">${run.questions.map((_,i) => `<span class="${i < run.index ? 'done' : i === run.index ? 'active' : ''}"></span>`).join('')}</div>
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
    <section class="panel summary-panel"><div class="result-count">${correct}/${run.questions.length}</div>
      <p>${attempted} answered · <strong>+${xp} XP</strong>${storageProblem ? ' · Browser storage unavailable for this session' : ''}</p>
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
  if (current !== lastRoute) {
    clearInterval(interval);
    interval = null;
    run = null;
    exam = examOptions[0];
    term = '';
    lastRoute = current;
  }
  const active = current.startsWith('play/') ? 'episodes' : current;
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (current === 'home') main.innerHTML = home();
  else if (current === 'episodes') main.innerHTML = library(false);
  else if (current === 'progress') main.innerHTML = stats();
  else if (current === 'resources') main.innerHTML = resourcePage(officialSources);
  else if (current === 'staff') main.innerHTML = staffPage();
  else {
    const episode = episodes.find(e => current === 'play/' + e.id);
    if (episode || current === 'daily' || current === 'replay') {
      if (run?.result) main.innerHTML = results();
      else if (run) main.innerHTML = quiz();
      else main.innerHTML = brief(episode ? 'episode' : current === 'daily' ? 'sprint' : 'replay', episode);
    } else {
      main.innerHTML = `${heading('Off the track','This page could not be found.','EXAM ARENA')}<a class="button primary" href="#home">Back to Arena →</a>`;
    }
  }
}
function start(timed) {
  const current = route();
  const episode = episodes.find(e => current === 'play/' + e.id);
  const mode = episode ? 'episode' : current === 'daily' ? 'sprint' : 'replay';
  const day = indiaDay();
  const questions = episode?.questions ?? (mode === 'sprint' ? dailyQuestions(episodes, day) : allQuestions.filter(q => progress.misses.includes(q.id)).slice(0, 10));
  if (!questions.length) { render(); return; }
  const seed = mode === 'sprint' ? day : String(Date.now());
  run = { mode, episodeId: episode?.id, title: episode?.title ?? (mode === 'sprint' ? 'Daily Sprint' : 'Replay Round'), day,
    questions: orderedQuestions(questions, seed), index: 0, answers: [], selected: null, checked: false,
    deadline: timed ? Date.now() + 90_000 : null, result: null, timedOut: false };
  if (timed) interval = setInterval(tick, 200);
  render();
  focusTo('#question');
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
  render();
  focusTo('#feedback');
}
function next() {
  if (!run || run.result || (run.mode !== 'sprint' && !run.checked)) return;
  if (run.index + 1 === run.questions.length) { finish(false); return; }
  run.index++;
  run.selected = null;
  run.checked = false;
  render();
  focusTo('#question');
}
function finish(timedOut) {
  if (!run || run.result) return;
  clearInterval(interval);
  interval = null;
  run.timedOut = timedOut;
  const current = storageProblem ? progress : readProgress();
  run.result = summarize(run.questions, run.answers, current, run);
  storeProgress(run.result.progress);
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
  if (button.dataset.exam) {
    exam = button.dataset.exam;
    main.querySelectorAll('[data-exam]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    updateCatalog();
  }
  if (button.dataset.choice !== undefined) choose(Number(button.dataset.choice));
  switch (button.dataset.action) {
    case 'start': start(false); break;
    case 'start-timed': start(true); break;
    case 'check': submitAnswer(false); break;
    case 'skip': submitAnswer(true); break;
    case 'next': next(); break;
    case 'again': run = null; render(); focusTo('button'); break;
    case 'share': shareScore(); break;
    case 'exit': confirmAction('Leave this round?', 'Leave round', () => { location.hash = '#episodes'; }); break;
    case 'reset': confirmAction('Clear your device progress?', 'Clear progress', () => {
      storeProgress(newProgress()); render(); main.focus({ preventScroll:true });
    }); break;
  }
});
bindStaff(main);
render();
