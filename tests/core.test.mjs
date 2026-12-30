import test from 'node:test';
import assert from 'node:assert/strict';
import { cupFor, raceState } from '../public/js/race.js';
import { episodes, exams, officialSources } from '../public/js/content.js';
import { cleanProgress, dailyQuestions, filterEpisodes, indiaDay, newProgress, orderedQuestions, remaining, streak, summarize } from '../public/js/game.js';

test('the published catalogue has complete, unique questions and working reference shapes', () => {
  const questions = episodes.flatMap(episode => episode.questions);
  assert.equal(episodes.length,8);
  assert.equal(questions.length,48);
  assert.equal(new Set(questions.map(q => q.id)).size,questions.length);
  assert.equal(new Set(questions.map(q => q.prompt)).size,questions.length);
  for (const episode of episodes) {
    assert(episode.exams.length && episode.exams.every(exam => exams.includes(exam)));
    assert(episode.cue.length > 30);
    for (const question of episode.questions) {
      assert.equal(question.options.length,4);
      assert.equal(new Set(question.options).size,4);
      assert(Number.isInteger(question.answer) && question.options[question.answer]);
      assert(question.explanation.length > 25);
      if (question.source) {
        assert.equal(new URL(question.source.url).protocol,'https:');
        assert(question.source.locator);
      }
    }
  }
  assert(officialSources.every(source => new URL(source.url).protocol === 'https:'));
});
test('quantitative answer keys agree with independent calculations', () => {
  const answers = episodes.find(e => e.id === 'quant').questions.map(q => Number(q.options[q.answer].replace(/[₹,%a-z ]/gi,'')));
  const expected = [100 - 100*1.2*.8,180/(54/3.6),840*5/12,1/(1/12+1/18),5000*8/100*18/12,(5*18+30)/6];
  answers.forEach((answer,i) => assert(Math.abs(answer - expected[i]) < 1e-9));
});
test('sprint day rolls over at midnight IST and is stable across sessions', () => {
  assert.equal(indiaDay(Date.parse('2026-12-09T18:29:59Z')),'2026-12-09');
  assert.equal(indiaDay(Date.parse('2026-12-09T18:30:00Z')),'2026-12-10');
  const ids = day => dailyQuestions(episodes,day).map(q => q.id);
  assert.deepEqual(ids('2026-12-09'),ids('2026-12-09'));
  assert.notDeepEqual(ids('2026-12-09'),ids('2026-12-10'));
  assert.equal(new Set(ids('2026-12-09').map(id => id[0])).size,5);
});
test('answer permutations preserve the correct answer text', () => {
  const bank = episodes.flatMap(e => e.questions);
  for (const seed of ['one','two','2026-12-09']) {
    orderedQuestions(bank,seed).forEach((q,i) => {
      assert.equal(q.options[q.answer],bank[i].options[bank[i].answer]);
    });
  }
});
test('scoring distinguishes attempted, skipped and unanswered questions, and replay clears hits', () => {
  const questions = episodes[0].questions.slice(0,3);
  const day = '2026-12-10';
  const scored = summarize(questions,[questions[0].answer,null],newProgress(),{mode:'episode',episodeId:'polity',day});
  assert.equal(scored.correct,1);
  assert.equal(scored.attempted,1);
  assert.equal(scored.xp,10);
  assert.equal(scored.progress.best.polity,1);
  assert.deepEqual(scored.progress.misses,['p2','p3']);
  const replay = summarize([questions[1]],[questions[1].answer],scored.progress,{mode:'replay',day});
  assert.deepEqual(replay.progress.misses,['p3']);
  assert.equal(replay.progress.xp,35);
});
test('daily completion bonus is only earned on the first answered sprint of the day', () => {
  const question = episodes[0].questions[0];
  const details = {mode:'sprint',day:'2026-12-10'};
  const blank = summarize([question],[],newProgress(),details);
  const first = summarize([question],[question.answer],blank.progress,details);
  const second = summarize([question],[question.answer],first.progress,details);
  assert.equal(blank.xp,0);
  assert.deepEqual(blank.progress.sprints,[]);
  assert.equal(first.xp,45);
  assert.equal(second.xp,25);
});
test('streak handles the day boundary and clock rounds remaining seconds up', () => {
  assert.equal(streak(['2026-12-08','2026-12-09'],'2026-12-10'),2);
  assert.equal(streak(['2026-12-07','2026-12-08'],'2026-12-10'),0);
  assert.equal(remaining(5000,4999),1);
  assert.equal(remaining(5000,5000),0);
  assert.equal(remaining(5000,9000),0);
});
test('race targets round up, misses break combos and cups include ties',()=>{
  const questions=Array.from({length:5},()=>({answer:1}));
  const result=raceState({questions,answers:[1,1,null,1,1],goal:80});
  assert.deepEqual(result,{correct:4,combo:2,longest:2,target:4,total:5,cup:'Silver'});
  assert.equal(raceState({questions:questions.slice(1),answers:[1],goal:60}).target,3);
  assert.equal(raceState({questions,answers:[1,0],goal:100}).combo,0);
  assert.equal(cupFor(14,25),null);
  assert.equal(cupFor(15,25),'Bronze');
  assert.equal(cupFor(28,35),'Silver');
  assert.equal(cupFor(35,35),'Gold');
});
test('stored progress is checked and exam filters intersect with search', () => {
  assert.deepEqual(cleanProgress(null,episodes),newProgress());
  const clean = cleanProgress({xp:-1,answered:1,correct:4,days:['bad'],best:{polity:6,quant:99},misses:['p1','p1','unknown']},episodes);
  assert.equal(clean.xp,0);
  assert.equal(clean.correct,1);
  assert.deepEqual(clean.best,{polity:6});
  assert.deepEqual(clean.misses,['p1']);
  assert.deepEqual(filterEpisodes(episodes,'Banking',' number ').map(e => e.id),['quant']);
  assert.equal(filterEpisodes(episodes,'Banking','constitution').length,0);
});
