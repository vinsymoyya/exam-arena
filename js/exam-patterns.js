import { patternGuides } from './exam-pattern-data.js?v=1.2.0';
import { shuffle } from './game.js?v=1.1.0';

export const PATTERN_SIZE = 25;
export { patternGuides };
const byId = new Map(patternGuides.map(guide=>[guide.id,guide]));
const num = value => String(Number(value.toFixed(2)));
const marks = value => num(value)+(value===1?' mark':' marks');
const timing = value => value+(Number(value)===1?' minute':' minutes');
export function guidesForTrack(track) {
  return patternGuides.filter(guide=>guide.tracks.includes(track));
}
export function patternDuration(stage) {
  return stage.minutes == null ? '—' : timing(stage.minutes);
}
const answer=(prompt,correct,other,reason)=>({prompt,correct,other,reason});

function stageFacts(guide,stage) {
  const where=stage.name+' ('+guide.title+')';
  const facts=[];
  if (stage.marks!=null) facts.push(answer('What are the maximum marks for '+where+'?',marks(stage.marks),
    [marks(stage.marks+25),marks(stage.marks+50),marks(Math.max(1,stage.marks-25))],
    where+' carries '+marks(stage.marks)+'.'));
  if (stage.questions!=null) facts.push(answer('How many questions are listed for '+where+'?',String(stage.questions),
    [stage.questions+10,stage.questions+25,Math.max(1,stage.questions-10)].map(String),
    'The scheme lists '+stage.questions+' questions for '+stage.name+'.'));
  if (stage.minutes!=null) facts.push(answer('What is the standard time allowed for '+where+'?',timing(stage.minutes),
    [timing(stage.minutes+15),timing(stage.minutes+30),timing(Math.max(5,stage.minutes-15))],
    'The standard duration is '+timing(stage.minutes)+'. The notice may set different timings for eligible candidates.'));
  for (const [label,points] of stage.parts) {
    facts.push(answer('How many marks does '+label+' carry in '+where+'?',marks(points),
      [marks(points+10),marks(points+25),marks(points>10?points-10:points+40)],
      'The marks breakdown assigns '+marks(points)+' to '+label+'.'));
  }
  if (stage.wrong!=null) facts.push(answer('How much is deducted for one wrong answer in '+where+'?',
    stage.wrong===0?'No deduction':marks(stage.wrong),
    stage.wrong===0?['0.25 marks','0.5 marks','1 mark']:['No deduction','0.75 marks','1.5 marks','2 marks'],
    stage.rule));
  return facts;
}

function applicationFacts(guide) {
  const facts=[];
  for (const stage of guide.stages) {
    const where=stage.name+' ('+guide.title+')';
    if (stage.wrong>0) {
      const penalty=stage.wrong*4;
      facts.push(answer('What is the total deduction for four wrong answers in '+where+'?',marks(penalty),
        [marks(penalty+0.5),marks(penalty+1),marks(penalty+2)],'Multiply '+marks(stage.wrong)+' by four.'));
    }
    if (stage.parts.length>1 && stage.marks!=null) {
      const [label,points]=[...stage.parts].sort((a,b)=>b[1]-a[1])[0];
      const percent=num(points*100/stage.marks);
      facts.push(answer('What percentage of the maximum marks comes from '+label+' in '+where+'?',percent+'%',
        [Number(percent)/2+'%',Number(percent)/4+'%',Number(percent)+5+'%'],
        'Divide the section’s '+points+' marks by the paper maximum of '+stage.marks+' and multiply by 100. Round to two decimal places if needed.'));
    }
  }
  for (const percentage of [50,75,60,80,40,25,90,30,20,70,35,85]) {
    for (const stage of guide.stages) {
      const where=stage.name+' ('+guide.title+')';
      if (stage.marks!=null) {
        const value=stage.marks*percentage/100;
        facts.push(answer('You earn '+percentage+'% of the maximum marks in '+where+'. What is your score?',marks(value),
          [marks(value+5),marks(value+10),marks(value+15)],
          'Multiply the official maximum of '+stage.marks+' by '+percentage+'/100. This is a practice calculation.'));
      }
      if (stage.minutes!=null) {
        const value=stage.minutes*percentage/100;
        facts.push(answer('Across '+where+', you spend '+percentage+'% of the standard duration answering questions. How many minutes have you used?',
          timing(num(value)),[timing(num(value+5)),timing(num(value+10)),timing(num(value+15))],
          'Multiply the standard duration of '+stage.minutes+' minutes by '+percentage+'/100. Follow any sectional timer in the notice.'));
      }
    }
  }
  return facts;
}

function deckFor(guide) {
  const facts = guide.stages.flatMap(stage=>stageFacts(guide,stage));
  const authored = guide.checks ?? [];
  const practice=applicationFacts(guide);
  const limit=PATTERN_SIZE-authored.length;
  const selected=[...authored,...facts.slice(0,limit-3),...practice].slice(0,PATTERN_SIZE);
  return selected.map(({prompt,correct,other,reason},i)=>{
    const options=shuffle([...new Set([correct,...other])].slice(0,4),i+guide.id.length);
    return {id:guide.id+'-q'+(i+1),prompt,options,answer:options.indexOf(correct),explanation:reason,
      source:{title:guide.cycle,url:guide.url,locator:guide.locator}};
  });
}
export function getPatternEpisode(id) {
  const guide=byId.get(id);
  if (!guide) return null;
  return {id:guide.id,title:guide.title+' exam pattern',subject:'Exam pattern',difficulty:'Read the scheme',
    size:PATTERN_SIZE,minutes:15,guide,brief:'Review the stages and marking rules for '+guide.cycle+', then check your understanding with 25 questions.',
    cue:'Use the official recruitment notice and any corrigenda for your application cycle.',
    questions:deckFor(guide)};
}
export function getPatternQuestion(id) {
  const match=/^(pattern-[a-z0-9-]+)-q([1-9][0-9]?)$/.exec(id);
  return match?getPatternEpisode(match[1])?.questions[Number(match[2])-1]??null:null;
}
