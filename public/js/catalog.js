import { EPISODE_COUNT, EPISODE_SIZE, MOCK_COUNT, SEASON_COUNT, UNTIMED_SIZE, roundsForSeason, searchSeasons, tracks } from './seasons.js';
import { paperPacks } from './papers.js';
import { guidesForTrack, patternDuration, patternGuides, PATTERN_SIZE } from './exam-patterns.js?v=1.2.0';

const pad = n => String(n).padStart(3,'0');
const pageSize = 20;
export const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const heading = (title,description,label) => `<div class="subhead"><p class="eyebrow">${label}</p><h1 class="heading">${title}</h1><p>${description}</p></div>`;
const number = value => value.toLocaleString('en-IN');
const options = tracks.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('');
export function seasonShortcut() {
  return `<div class="season-shortcut">
    <a href="#seasons/appsc-aee" class="panel"><span class="eyebrow">CIVIL ENGINEERING</span><strong>APPSC AEE &nbsp; ↗</strong><small>Structures, soils, water and field engineering</small></a>
    <a href="#seasons/tgpsc-aee" class="panel"><span class="eyebrow">CIVIL ENGINEERING</span><strong>TGPSC AEE &nbsp; ↗</strong><small>Degree-level Civil Engineering practice</small></a>
    <a href="#papers" class="panel"><span class="eyebrow">PREVIOUS PAPERS</span><strong>Paper Vault &nbsp; ↗</strong><small>50 official-paper study packs</small></a>
  </div>`;
}
export function seasonDirectory(selected) {
  return `${heading('Find your season',number(SEASON_COUNT)+' seasons, '+number(EPISODE_COUNT)+' episodes and '+number(MOCK_COUNT)+' untimed quizzes.','EXAM TRACKS')}
  ${selected === 'all' ? seasonShortcut() : ''}
  <div class="button-row"><a class="button secondary" href="${selected === 'all' ? '#patterns' : '#patterns/'+esc(selected)}">Explore exam patterns →</a></div>
  <div class="catalog-controls">
    <label class="field">Exam track<select id="season-track"><option value="all">All tracks</option>${options}</select></label>
    <label class="field">Search seasons<input id="season-search" type="search" placeholder="AEE, geotechnical, CSAT…"></label>
  </div><div id="season-cards"></div>`;
}
export function seasonResults(track, term, page) {
  const items = searchSeasons(track,term);
  const maxPage = Math.max(1,Math.ceil(items.length/pageSize));
  const current = Math.min(Math.max(1,page),maxPage);
  const shown = items.slice((current-1)*pageSize,current*pageSize);
  return `<p class="section-note" role="status">${number(items.length)} seasons found</p>
  <div class="season-grid">${shown.map(item=>`<a class="panel catalog-card" href="#season/${item.number}">
    <span class="eyebrow">SEASON ${pad(item.number)} · ${esc(item.stage)}</span>
    <h2>${esc(item.track.title)}</h2><p>${esc(item.focus)}</p>
    <span class="microcopy">10 episodes · 2 untimed quizzes <span aria-hidden="true">↗</span></span></a>`).join('')}</div>
  ${maxPage>1 ? `<nav class="pagination" aria-label="Season pages">
  <button class="button secondary" data-season-page="${current-1}" ${current===1?'disabled':''}>← Previous</button>
  <span>Page ${current} of ${maxPage}</span>
  <button class="button secondary" data-season-page="${current+1}" ${current===maxPage?'disabled':''}>Next →</button></nav>` : ''}`;
}
export function seasonPage(season,card) {
  const rounds = roundsForSeason(season);
  return `<a class="text-link" href="#seasons/${season.track.id}">← ${esc(season.track.title)} seasons</a>
    ${heading(esc(season.title),'Season '+pad(season.number)+' · '+esc(season.stage),'SEASON PLAYBOOK')}
    <div class="button-row"><a class="button primary" href="#play/${rounds[0].id}">Start episode 1 →</a>
    <a class="button secondary" href="${season.track.source}" target="_blank" rel="noopener noreferrer">Official reference ↗</a></div>
    <section class="section" aria-labelledby="season-patterns"><div class="section-bar"><div>
    <h2 class="heading" id="season-patterns">Exam patterns</h2><p>Learn the selection stages, time limits and marks before you train.</p></div></div>
    <div class="button-row">${guidesForTrack(season.track.id).map(guide=>`<a class="button secondary" href="#play/${guide.id}">${esc(guide.title)} pattern →</a>`).join('')}</div></section>
    <section class="section"><div class="section-bar"><div><h2 class="heading">Ten episodes</h2><p>${EPISODE_SIZE} questions in each episode</p></div></div>
    <div class="episode-grid">${rounds.filter(r=>!r.isMock).map(card).join('')}</div></section>
    <section class="section"><div class="section-bar"><div><h2 class="heading">Untimed quizzes</h2><p>${UNTIMED_SIZE} questions each · no countdown</p></div></div>
    <div class="season-grid">${rounds.filter(r=>r.isMock).map(r=>`<a class="panel catalog-card" href="#play/${r.id}">
    <span class="eyebrow">QUIZ ${r.number}</span><h3>${r.title}</h3><p>${r.size} questions <span aria-hidden="true">→</span></p></a>`).join('')}</div></section>`;
}
export function patternDirectory(selected) {
  const track = tracks.find(track=>track.id===selected);
  const guides = track ? guidesForTrack(track.id) : patternGuides;
  return `${heading('Exam patterns','Learn how each exam is scored and try a '+PATTERN_SIZE+'-question episode on its format.','EXAM PLAYBOOK')}
    <div class="catalog-controls"><label class="field">Exam track
    <select id="pattern-track"><option value="all">All tracks</option>${options}</select></label></div>
    <p class="section-note" role="status">${guides.length} pattern episode${guides.length === 1 ? '' : 's'}</p>
    <div class="season-grid">${guides.map(guide=>`<a class="panel catalog-card" href="#play/${guide.id}">
    <h2>${esc(guide.title)}</h2><p>${esc(guide.cycle)}</p>
    <span class="microcopy">${PATTERN_SIZE} questions <span aria-hidden="true">↗</span></span></a>`).join('')}</div>`;
}
export function patternBrief(guide) {
  return `<section class="pattern-brief" aria-labelledby="pattern-breakdown">
    <div class="section-bar"><div><h2 id="pattern-breakdown" class="heading">How the exam works</h2><p>${esc(guide.cycle)}</p></div></div>
    <ol class="pattern-stages">${guide.stages.map(stage=>`<li class="panel pattern-stage"><h3>${esc(stage.name)}</h3>
      <dl class="pattern-metrics">
      ${stage.marks == null ? '' : `<div><dt>Max marks</dt><dd>${number(stage.marks)}</dd></div>`}
      ${stage.minutes == null ? '' : `<div><dt>Standard time</dt><dd>${patternDuration(stage)}</dd></div>`}
      ${stage.questions == null ? '' : `<div><dt>Questions</dt><dd>${number(stage.questions)}</dd></div>`}</dl>
      ${stage.parts.length ? `<dl class="pattern-parts">${stage.parts.map(([part,marks])=>`<div><dt>${esc(part)}</dt><dd>${number(marks)} marks</dd></div>`).join('')}</dl>` : ''}
      ${stage.rule ? `<p>${esc(stage.rule)}</p>` : ''}</li>`).join('')}</ol>
    ${guide.notes.length ? `<ul class="pattern-notes">${guide.notes.map(note=>`<li>${esc(note)}</li>`).join('')}</ul>` : ''}
    <p class="section-note"><a class="text-link" href="${esc(guide.url)}" target="_blank" rel="noopener noreferrer">Official exam notice ↗</a> · ${esc(guide.locator)}</p>
    </section>`;
}
export function paperVault(frequencies) {
  return `${heading('Previous papers and revision','50 paper study packs. Start with an exam authority’s paper or answer key, then replay a worked drill.','PAPER VAULT')}
    ${frequencies}<div class="catalog-controls"><label class="field">Search by exam, year or paper code<input id="paper-search" type="search" placeholder="APPSC, 19/2022, GATE Civil…"></label></div>
    <div id="paper-results">${paperResults('')}</div>`;
}
export function paperResults(search) {
  const term = search.trim().toLowerCase();
  const list = paperPacks.filter(item=>[item.title,item.note,item.number].join(' ').toLowerCase().includes(term));
  if (!list.length) return '<p role="status" class="section-note">No paper packs match this search.</p>';
  return `<p class="section-note" role="status">${list.length} paper packs found</p><div class="season-grid">${list.map(paper=>`<article class="panel catalog-card">
    <span class="eyebrow">PAPER PACK ${String(paper.number).padStart(2,'0')}</span>
    <h2>${esc(paper.title)}</h2><p>${esc(paper.note)}</p>
    <div class="button-row"><a class="button secondary" href="${paper.url}" target="_blank" rel="noopener noreferrer">Official material ↗</a>
    <a class="button primary" href="#play/${paper.id}">25-question drill →</a></div></article>`).join('')}</div>`;
}
