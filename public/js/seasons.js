import { episodes as classics, officialSources } from './content.js';
import { generatedQuestion } from './drills.js';
import { shuffle } from './game.js?v=1.1.0';

export const EPISODE_SIZE = 25;
export const UNTIMED_SIZE = 35;
export const SEASONS_PER_TRACK = 25;
const roundsPerSeason = 10;
const blockSize = roundsPerSeason*EPISODE_SIZE + 2*UNTIMED_SIZE;
const studyStages = ['Foundations','Core Methods','Applied Problems','Mixed Revision','Exam Readiness'];
const groups = ['Entry & aptitude','General studies','Civil engineering','Other engineering'];
const upsPaper = 'https://www.upsc.gov.in/active-examinations/engineering-services-preliminary-examination-2026/';
const andhraSyllabus = 'https://portal-psc.ap.gov.in/HomePages/GroupsSyllabus';
const telanganaSyllabus = 'https://websitenew.tspsc.gov.in/preview/DIRECTRECRUITMENTNOTI/12-2022-AEES-NOTIFN20220916120651.pdf#page=20';
const gateArchive = 'https://gate2026.iitg.ac.in/download.html';
const jeSyllabus = 'https://ssc.gov.in/for-candidates/cgl-exam/g21irqg6pmtxbag';
const keralaAE = 'https://www.keralapsc.gov.in/assistant-engineer-civil-3';
const base = ['polity','quant','geography','reasoning','history','banking','science','english','data','arithmetic'];
const gs = ['polity','geography','history','science','banking','data','reasoning','quant','english','arithmetic'];
const entry = ['arithmetic','reasoning','english','data','quant','science','polity','geography','history','banking'];
const civil = ['strength','structures','concrete','soils','foundations','hydraulics','hydrology','survey','transport','environment'];
const aee = ['strength','structures','concrete','soils','hydraulics','hydrology','survey','environment','estimating','project'];
const gates = ['mechanics','strength','structures','soils','foundations','hydraulics','hydrology','environment','transport','quant'];
const field = ['survey','estimating','concrete','hydrology','hydraulics','environment','foundations','transport','soils','project'];
const entries = [
  ['foundation','Government Exam Foundations',0,base,['First Start','Core Skills','Everyday Calculations','Exam Skills','Mixed Practice'],officialSources[6].url],
  ['ssc-entry','SSC MTS & CHSL',0,entry,['Numerical Skills','Reasoning','English','General Awareness','Mixed Practice'],jeSyllabus],
  ['ssc-cgl','SSC CGL & CPO',0,entry,['Arithmetic','Reasoning and Data','English','General Awareness','Mixed Practice'],officialSources[1].url],
  ['rail-entry','RRB NTPC & Group D',0,entry,['Aptitude','Reasoning','General Science','General Awareness','Mixed Practice'],officialSources[2].url],
  ['bank-entry','IBPS & Banking Recruitment',0,['banking','quant','reasoning','english','data','arithmetic','computing','finance','geography','science'],['Banking Basics','Quick Maths','Reasoning','Language and Data','Mixed Practice'],officialSources[3].url],
  ['upsc-cse','UPSC Civil Services & CSAT',1,gs,['Constitution and Governance','History and Geography','Economy and Science','CSAT Skills','Mixed Practice'],officialSources[0].url],
  ['state-psc','State PSC & Group Services',1,gs,['General Studies','State Services Skills','Reasoning','Language and Data','Mixed Practice'],officialSources[4].url],
  ['defence','NDA, CDS & Defence Entry',1,['mechanics','science','quant','english','reasoning','geography','history','data','polity','arithmetic'],['Maths Skills','General Ability','Language','Science and Geography','Mixed Practice'],officialSources[5].url],
  ['appsc-aee','APPSC AEE Civil',2,aee,['Structures','Soils and Materials','Water and Irrigation','Field Engineering','Mixed Practice'],andhraSyllabus],
  ['tgpsc-aee','TGPSC AEE Civil',2,aee,['Structural Analysis','Soil Mechanics','Hydraulics and Irrigation','Survey and Estimating','Mixed Practice'],telanganaSyllabus],
  ['state-ae','State AE & Public Works Civil',2,field,['Surveying','Materials','Soil and Foundations','Public Works','Mixed Practice'],keralaAE],
  ['upsc-ese','UPSC ESE Civil',2,civil,['Engineering Mechanics','Structural Engineering','Geotechnical Engineering','Water and Environment','Mixed Practice'],upsPaper],
  ['gate-ce','GATE Civil Engineering',2,gates,['Mechanics and Structures','Geotechnical','Water and Environment','Transportation and Aptitude','Mixed Practice'],gateArchive],
  ['ssc-je','SSC JE Civil & Structural',2,civil,['Building Materials','Survey and Soils','Hydraulics','Structural Engineering','Mixed Practice'],jeSyllabus],
  ['rrb-je','RRB JE Civil',2,field,['Track and Roads','Surveying','Concrete and Materials','Construction Methods','Mixed Practice'],'https://www.rrbcdg.gov.in/uploads/202403/CEN%2003%202024_JE.pdf#page=39'],
  ['irrigation','Irrigation, PHE & Municipal Civil',2,['hydrology','hydraulics','environment','survey','estimating','concrete','soils','foundations','transport','project'],['Hydrology','Fluid Mechanics','Water and Sanitation','Field Engineering','Mixed Practice'],andhraSyllabus],
  ['technical-me','JE, ESE & GATE Mechanical',3,['mechanical','mechanics','strength','hydraulics','project','concrete','quant','data','electrical','computing'],['Engineering Mechanics','Fluids and Thermal','Strength and Power','Workshop Calculations','Mixed Practice'],gateArchive],
  ['technical-ee','JE, ESE & GATE Electrical',3,['electrical','electronics','mechanics','mechanical','quant','data','project','computing','strength','arithmetic'],['DC Networks','Power and Energy','Machines Basics','Measurements','Mixed Practice'],gateArchive],
  ['technical-ec','ESE & GATE Electronics',3,['electronics','electrical','computing','quant','data','science','arithmetic','reasoning','project','mechanics'],['Circuits','Signals','Digital Basics','Measurements','Mixed Practice'],gateArchive],
  ['technical-cs','Government IT & GATE CS',3,['computing','data','quant','reasoning','electronics','science','arithmetic','english','banking','project'],['Computing Basics','Data and Records','Digital Systems','Aptitude','Mixed Practice'],gateArchive]
];
export const tracks = entries.map(([id,title,group,units,themes,source],index) =>
  ({ id,title,group:groups[group],units,themes,source,start:index*SEASONS_PER_TRACK+1 }));
export const SEASON_COUNT = tracks.length*SEASONS_PER_TRACK;
export const EPISODE_COUNT = SEASON_COUNT*roundsPerSeason;
export const MOCK_COUNT = SEASON_COUNT*2;
export const SLOT_COUNT = SEASON_COUNT*blockSize;

const names = {
  polity:'Indian Polity',quant:'Quantitative Aptitude',geography:'Indian Geography',reasoning:'Logical Reasoning',
  history:'Modern History',banking:'Banking & Economy',science:'General Science',english:'English',data:'Data Interpretation',
  arithmetic:'Numerical Skills',finance:'Personal and Banking Arithmetic',mechanics:'Engineering Mechanics',strength:'Strength of Materials',
  structures:'Structural Analysis',concrete:'Concrete and Materials',soils:'Soil Mechanics',foundations:'Foundations',
  hydraulics:'Fluid Mechanics and Hydraulics',hydrology:'Hydrology and Irrigation',survey:'Surveying and Geomatics',
  transport:'Transportation Engineering',environment:'Environmental Engineering',estimating:'Estimating and Quantity Surveying',
  project:'Construction Planning and Management',mechanical:'Thermal and Mechanical Systems',
  electrical:'Electrical Circuits and Power',electronics:'Electronics and Signals',computing:'Computing and Digital Systems'
};
const technicalUnits = new Set([...civil,'estimating','project','mechanics','mechanical','electrical','electronics','computing']);
const classicById = new Map(classics.map(e => [e.id,e]));
const classicQuestions = new Map(classics.flatMap(e => e.questions.map(q => [q.id,q])));

export function getSeason(number) {
  if (!Number.isInteger(number) || number<1 || number>SEASON_COUNT) return null;
  const track = tracks[Math.floor((number-1)/SEASONS_PER_TRACK)];
  const index = number-track.start;
  const stage = studyStages[index%studyStages.length];
  const focus = track.themes[Math.floor(index/studyStages.length)];
  return { number,track,stage,focus,title:track.title + ' · ' + focus, index };
}
export const allSeasons = Array.from({length:SEASON_COUNT},(_,i) => getSeason(i+1));
function seasonUnits(season) {
  const {units} = season.track;
  const shift = Math.floor(season.index/studyStages.length)*2;
  return units.slice(shift).concat(units.slice(0,shift));
}
function episodeArt(unit) {
  if (['polity','history','structures','concrete','strength'].includes(unit)) return {art:'parliament',colour:'gold'};
  if (['geography','soils','environment','survey','hydrology','foundations'].includes(unit)) return {art:'mountains',colour:'lilac'};
  return {art:'track',colour:'mint'};
}
function metadata(season, position, isMock) {
  const first = season.number === 1 && !isMock ? classics[position-1] : null;
  const unit = seasonUnits(season)[position-1];
  const id = first?.id ?? ('s' + season.number + (isMock ? '-u' : '-e') + position);
  const art = first ? {art:first.art,colour:first.colour} : episodeArt(unit);
  const title = isMock ? (position === 1 ? 'Core Mock' : 'Mixed Mock') : first?.title ?? names[unit];
  return { ...art,id,title, number:position, season:season.number, isMock,
    subject:isMock ? season.track.title : names[unit], difficulty:season.stage,
    exams:first?.exams ?? [season.track.title],
    brief:isMock ? 'Work through 35 questions drawn from this season. Check worked answers as you play.' :
      first?.brief ?? ('Train in ' + names[unit].toLowerCase() + ' with original practice variants.'),
    cue:first?.cue ?? (technicalUnits.has(unit) ? 'Write down the units and the assumptions before choosing a formula.' :
      'Read the wording carefully and explain your chosen method before checking the answer.'),
    minutes:isMock ? 35 : 20, size:isMock ? UNTIMED_SIZE : EPISODE_SIZE };
}
export function roundsForSeason(season) {
  return [...Array.from({length:roundsPerSeason},(_,i)=>metadata(season,i+1,false)),
    metadata(season,1,true),metadata(season,2,true)];
}
function variantKind(unit, position) {
  const related = { polity:'data',geography:'data',history:'data',banking:'finance',english:'reasoning',science:'mechanics',quant:'arithmetic' };
  return related[unit] ?? (unit === 'data' && position%3 === 0 ? 'arithmetic' : unit);
}
function factFor(unit, index, offset, roundId) {
  if (index%8 !== 0) return null;
  const anchor = classicById.get(unit);
  if (!anchor) return null;
  if (anchor.id===roundId) return null;
  return anchor.questions[(Math.floor(index/8)+offset)%anchor.questions.length];
}
function buildRound(season, position, isMock) {
  const item = metadata(season,position,isMock);
  const first = classicById.get(item.id);
  const anchor = first?.questions ?? [];
  const units = seasonUnits(season);
  const offset = isMock ? roundsPerSeason*EPISODE_SIZE+(position-1)*UNTIMED_SIZE : (position-1)*EPISODE_SIZE;
  const serial = (season.number-1)*blockSize+offset;
  const questions = Array.from({length:item.size},(_,i) => {
    if (anchor[i]) return anchor[i];
    let unit = isMock ? units[(position === 1 ? i%5 : i%10)] : units[position-1];
    if (!isMock && i%5 === 4) unit = units[(position+season.index)%units.length];
    const id = item.id + '-q' + (i+1);
    const factual = factFor(unit,i,season.index+position,item.id);
    if (factual) return { ...factual,id };
    return generatedQuestion(variantKind(unit,i),serial+i,id,season.index+position+i);
  });
  return { ...item,questions };
}
export function getRound(id) {
  if (classicById.has(id)) return buildRound(getSeason(1),classics.findIndex(e => e.id === id)+1,false);
  const match = /^s([1-9]\d{0,2})-([eu])([1-9]\d?)$/.exec(id);
  if (!match) return null;
  const season = getSeason(Number(match[1]));
  const position = Number(match[3]);
  const mock = match[2] === 'u';
  if (!season || position>(mock ? 2 : roundsPerSeason)) return null;
  const item = buildRound(season,position,mock);
  return item.id === id ? item : null;
}
export function findQuestion(id) {
  if (classicQuestions.has(id)) return classicQuestions.get(id);
  const match = /^(.*)-q([1-9]\d?)$/.exec(id);
  if (!match) return null;
  return getRound(match[1])?.questions[Number(match[2])-1] ?? null;
}
export function sprintForDay(day) {
  const seed = Number(day.replaceAll('-',''));
  const candidates = shuffle(tracks,seed).slice(0,5);
  return candidates.map((track,i) => {
    const season = getSeason(track.start+(seed+i)%SEASONS_PER_TRACK);
    const data = buildRound(season,(seed+i)%roundsPerSeason+1,false);
    return data.questions[(seed+i*7)%EPISODE_SIZE];
  });
}
export function searchSeasons(track, search) {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return allSeasons.filter(season => {
    if (track !== 'all' && season.track.id !== track) return false;
    const description = [season.title,season.stage,season.track.group,season.number,...season.track.units.map(unit=>names[unit])].join(' ').toLowerCase();
    return terms.every(term=>description.includes(term));
  });
}
