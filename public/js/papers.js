import { generatedQuestion } from './drills.js';
const gate = 'https://gate2026.iitg.ac.in/download.html';
const esePre = 'https://cms.upsc.gov.in/previous-exam-details/?q=Engineering+Services+%28Preliminary%29+Examination';
const eseMain = 'https://cms.upsc.gov.in/previous-exam-details/?q=Engineering+Services+%28Main%29+Examination';
const cse = 'https://www.upsc.gov.in/exam-documents/question-papers/?field_exam_name_value=Civil+services-new';
const ap = 'https://portal-psc.ap.gov.in/HomePages/KeysToPapers';
const ce = ['strength','structures','soils','hydraulics','environment','transport'];
const water = ['hydraulics','hydrology','environment','survey','estimating'];
const gs = ['arithmetic','reasoning','data','finance'];
const civilFrequency = ['strength','structures','soils','hydraulics','survey','transport'];
const gateYears = [2025,2024,2023,2022,2021];
const upscYears = [2026,2025,2024,2023,2022];
const gateDisciplines = [
  ['GATE Civil','CE',ce],['GATE Mechanical','ME',['mechanical','mechanics','hydraulics','strength']],
  ['GATE Electrical','EE',['electrical','electronics','mechanical','data']],
  ['GATE Electronics','EC',['electronics','electrical','computing','quant']],
  ['GATE Computer Science','CS',['computing','data','reasoning','arithmetic']]
];
const statePapers = [
  ['APPSC AEE Civil · 19/2022','Open final keys for Notification 19/2022 and choose Civil Engineering.',ap,ce],
  ['APPSC AEE Civil & Mechanical · 19/2022','Open final keys for Notification 19/2022 and choose Civil & Mechanical Engineering (Common).',ap,['strength','hydraulics','mechanical','mechanics']],
  ['APPSC AEE Main · Civil Engineering','Question paper and key for EEA/505 (Eng.).','https://portal-psc.ap.gov.in/HomePages/AEEMainsKeys',ce],
  ['APPSC AEE Main · Civil & Mechanical','Question paper and key for EEA/501 (Eng.).','https://portal-psc.ap.gov.in/HomePages/AEEMainsKeys',['strength','mechanics','mechanical','hydraulics']],
  ['APPSC AEE Civil & Mechanical · 09/2018','Open the final key for Paper Code 500C.',ap,ce],
  ['APPSC AE Civil & Environmental · 11/2021','Open final keys and choose Environmental Engineering / Civil (Common).',ap,water],
  ['Kerala PSC AEE · 39/2022','Final key with question text for the Apex Societies examination.','https://www.keralapsc.gov.in/sites/default/files/2022-08/key.pdf',ce],
  ['Kerala PSC AE Civil · 4/2025','KSEB paper questions and final answers.','https://keralapsc.gov.in/sites/default/files/2025-01/Final%204-2025.pdf',ce],
  ['Kerala PSC AE Civil · 062/2023','Paper and answer-key record for universities, PWD, and irrigation.','https://keralapsc.gov.in/university-engineer-assistant-engineer-civil-universities-kerala-pwd-irrigation-etc',water],
  ['Kerala PSC AE Civil · 64/2026','Paper code and final-key record for category 537/2025, 538/2025 and 878/2025.','https://www.keralapsc.gov.in/assistant-engineer-civil-3',ce]
];
const upsc = [
  ['UPSC ESE Civil Prelims','Open the year’s Question Paper documents and choose Civil Engineering Paper II.',esePre,ce],
  ['UPSC ESE Civil Mains','Open the year’s Question Paper documents and choose Civil Engineering Paper I or II.',eseMain,ce],
  ['UPSC Civil Services Prelims','Find Civil Services Preliminary for the year and compare GS Paper I with CSAT Paper II.',cse,gs]
];
const sourcePacks = [
  ...statePapers,
  ...upsc.flatMap(([name,desc,link,units]) => upscYears.map(year => [name+' · '+year,desc,link,units])),
  ...gateDisciplines.flatMap(([name,code,units]) => gateYears.map(year => [name+' · '+year,'Select '+year+' in the official archive and open the '+code+' paper or its answer key.',gate,units]))
];
const art = {art:'parliament',colour:'gold'};
export const paperPacks = sourcePacks.map(([title,note,url,units],index) =>
  ({ id:'paper-'+(index+1), number:index+1, title,note,url,units, ...art }));

export function getPaperRound(id) {
  const match = /^paper-([1-9][0-9]?)$/.exec(id);
  const paper = match && paperPacks[Number(match[1])-1];
  if (!paper) return null;
  const questionCount = 25;
  const subjects = paper.units.length >= 6 ? civilFrequency : paper.units;
  return { ...paper,size:questionCount,minutes:20,subject:'Previous paper study',
    difficulty:'Source and practice',brief:paper.note,
    cue:'Open the official paper alongside this original practice round. Use the worked explanations to revisit methods.',
    source:paper.url, questions:Array.from({length:questionCount},(_,i) => generatedQuestion(subjects[i%subjects.length],
      160000+(paper.number-1)*questionCount+i,paper.id+'-q'+(i+1),i+paper.number))
  };
}
