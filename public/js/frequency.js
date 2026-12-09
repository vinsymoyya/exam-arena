import { esc } from './catalog.js';
import { frequency } from './frequency-data.js';

const tracks = {
  'Structures and mechanics':206,'Soil and foundations':211,'Water and hydraulics':216,
  'Materials and concrete':208,'Environment and treatment':216,'Transportation':251,'Surveying':206
};
export function frequencyView() {
  if (!frequency?.totals.length) return '';
  const papers = frequency.papers.length;
  const questions = frequency.papers.reduce((total,paper)=>total+paper.questions,0);
  return '<section class="panel"><h2>Recurring GATE Civil topics</h2><p class="section-note">Keyword matches in '+questions+
    ' numbered questions across '+papers+' official GATE Civil papers from 2023–25. A question can match more than one topic.</p><ol class="frequency-list">'+
    frequency.totals.map(item=>'<li><a class="text-link" href="#season/'+tracks[item.topic]+'">'+esc(item.topic)+'</a> · '+item.matches+' matching questions</li>').join('')+
    '</ol><details><summary>Sample and method</summary><p class="microcopy">The app counts keyword matches in the extracted question text and choices. Figures and alternate terminology can be missed.</p><ul>'+
    frequency.papers.map(paper=>'<li><a class="text-link" href="'+paper.url+'" target="_blank" rel="noopener noreferrer">'+esc(paper.name)+' ↗</a> · '+paper.questions+' questions</li>').join('')+
    '</ul></details></section>';
}
