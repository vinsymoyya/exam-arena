import assert from 'node:assert/strict';
import test from 'node:test';
import { getSeason,findQuestion,getRound,roundsForSeason,SEASON_COUNT,EPISODE_COUNT,MOCK_COUNT,SLOT_COUNT,searchSeasons,sprintForDay,tracks } from '../public/js/seasons.js';
import { getPaperRound,paperPacks } from '../public/js/papers.js';
import { getPatternEpisode,getPatternQuestion,guidesForTrack,patternGuides } from '../public/js/exam-patterns.js';
import { generatedQuestion } from '../public/js/drills.js';
import { cleanProgress, newProgress, summarize } from '../public/js/game.js';

test('every track links to a sourced exam-pattern episode with 25 valid, replayable questions',()=>{
  const trackIds=new Set(tracks.map(track=>track.id));
  const episodes=new Set();
  for (const track of tracks) assert(guidesForTrack(track.id).length,track.title);
  for (const guide of patternGuides) {
    assert(guide.tracks.every(id=>trackIds.has(id)),guide.title);
    assert(!episodes.has(guide.id),guide.id);
    episodes.add(guide.id);
    assert.equal(new URL(guide.url).protocol,'https:',guide.id);
    assert(guide.locator && guide.cycle && guide.stages.length);
    for (const stage of guide.stages) {
      if (stage.parts.length && stage.marks!==null) {
        assert.equal(stage.parts.reduce((total,[,marks])=>total+marks,0),stage.marks,guide.id+' '+stage.name);
      }
    }
    const episode=getPatternEpisode(guide.id);
    assert.equal(episode.questions.length,25,guide.id);
    assert.equal(new Set(episode.questions.map(q=>q.prompt)).size,25,guide.id);
    for (const [index,q] of episode.questions.entries()) {
      assert.equal(q.id,guide.id+'-q'+(index+1));
      assert.equal(new Set(q.options).size,4,q.id);
      assert(q.options[q.answer] && q.explanation);
      assert.deepEqual(q.source,{title:guide.cycle,url:guide.url,locator:guide.locator});
    }
    assert.deepEqual(getPatternQuestion(guide.id+'-q25'),episode.questions[24]);
    assert.equal(getPatternQuestion(guide.id+'-q26'),null);
  }
  assert.equal(getPatternEpisode('pattern-missing'),null);
});

test('AEE, Civil Services and CPO guides distinguish different paper weights and routes',()=>{
  const paperMarks = id => getPatternEpisode('pattern-'+id).guide.stages.map(stage=>stage.marks);
  assert.deepEqual(paperMarks('appsc-aee'),[150,150,150,100]);
  assert.deepEqual(paperMarks('tgpsc-aee'),[150,300]);
  assert.deepEqual(paperMarks('upsc-cse'),[400,1750,275]);
  assert.deepEqual(paperMarks('upsc-cds'),[300,200,null]);
  assert.deepEqual(paperMarks('ssc-cpo'),[100,null,320,null]);
});

test('all 500 seasons resolve to 10 valid episodes and two full untimed quizzes',()=>{
  const ids=new Set();
  let episodes=0,mocks=0;
  for (let number=1;number<=SEASON_COUNT;number++) {
    const rounds=roundsForSeason(getSeason(number));
    assert.equal(rounds.length,12);
    for (const entry of rounds) {
      const round=getRound(entry.id);
      assert.equal(round.id,entry.id);
      (round.isMock ? mocks++ : episodes++);
      assert.equal(round.questions.length,round.isMock?35:25);
      assert.equal(new Set(round.questions.map(q=>q.prompt)).size,round.questions.length,entry.id+' duplicates a prompt');
      for (const q of round.questions) {
        assert(!ids.has(q.id),'duplicate '+q.id);
        ids.add(q.id);
        assert.equal(new Set(q.options).size,4,q.id);
        assert(q.explanation.length>20 && q.options[q.answer]);
        assert(!q.prompt.includes('undefined'));
      }
    }
  }
  assert.equal(episodes,5000);
  assert.equal(mocks,1000);
  assert.equal(EPISODE_COUNT,episodes);
  assert.equal(MOCK_COUNT,mocks);
  assert.equal(SLOT_COUNT,160000);
  assert.equal(ids.size,SLOT_COUNT);
  assert.equal(getRound('s501-e1'),null);
  assert.equal(getRound('s15-u3'),null);
});
test('AEE tracks are searchable and keep source references',()=>{
  const appsc=searchSeasons('all','APPSC AEE');
  const tgpsc=searchSeasons('tgpsc-aee','');
  assert.equal(appsc.length,25);
  assert.equal(tgpsc.length,25);
  assert.match(appsc[0].track.source,/portal-psc.ap.gov.in/);
  assert.match(tgpsc[0].track.source,/tspsc.gov.in/);
  assert(searchSeasons('all','UPSC Civil Services').length>=25);
  assert(sprintForDay('2026-12-10').every(q=>findQuestion(q.id)?.prompt===q.prompt));
  assert.deepEqual(sprintForDay('2026-12-10'),sprintForDay('2026-12-10'));
});
test('50 previous-paper study packs have publishable reference links and playable drills',()=>{
  assert.equal(paperPacks.length,50);
  assert.equal(new Set(paperPacks.map(p=>p.title)).size,50);
  for (const pack of paperPacks) {
    assert.equal(new URL(pack.url).protocol,'https:');
    const round=getPaperRound(pack.id);
    assert.equal(round.questions.length,25);
    assert.equal(new Set(round.questions.map(q=>q.prompt)).size,25);
  }
});
test('civil formula variants match independent sample calculations',()=>{
  const answer=(kind,serial,choice)=>Number.parseFloat(generatedQuestion(kind,serial,'probe',choice).options[0]);
  assert.equal(answer('structures',0,0),0.56);
  assert.equal(answer('concrete',0,0),0.0243);
  assert.equal(answer('soils',0,2),75);
  assert.equal(answer('hydraulics',0,1),0.03);
  assert.equal(answer('hydrology',0,0),297);
  assert.equal(answer('survey',0,0),105.5);
  assert.equal(answer('environment',0,2),2.53);
});
test('legacy scores survive the 25-question migration and new round replay IDs resolve',()=>{
  const catalogue={size:id=>getRound(id)?.size,hasQuestion:id=>Boolean(findQuestion(id))};
  const legacy=cleanProgress({best:{polity:6},misses:['p1']},catalogue);
  assert.equal(legacy.best.polity,6);
  assert.deepEqual(legacy.misses,['p1']);
  const round=getRound('s201-e1');
  const saved=summarize(round.questions,[round.questions[0].answer],newProgress(),{mode:'episode',episodeId:round.id,day:'2026-12-10'}).progress;
  const restored=cleanProgress(saved,catalogue);
  assert.equal(restored.misses.length,24);
  assert.equal(restored.best[round.id],1);
});
