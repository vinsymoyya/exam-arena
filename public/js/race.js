const goals = [
  {percent:60, cup:'Bronze'},
  {percent:80, cup:'Silver'},
  {percent:100, cup:'Gold'}
];

export function cupFor(correct,total) {
  if (!total) return null;
  return goals.findLast(goal=>correct*100>=goal.percent*total)?.cup ?? null;
}

export function raceState({questions,answers,goal}) {
  const total = questions.length;
  const percent = goals.find(item=>item.percent===goal)?.percent ?? 80;
  const target = Math.ceil(percent*total/100);
  let correct = 0;
  let combo = 0;
  let longest = 0;
  for (const [index,answer] of answers.entries()) {
    if (answer===questions[index]?.answer && Number.isInteger(answer)) {
      correct++;
      combo++;
      longest = Math.max(longest,combo);
    } else combo = 0;
  }
  return {correct,combo,longest,target,total,cup:cupFor(correct,total)};
}

export function raceSetup(total) {
  return `<fieldset class="race-setup"><legend>Pick your race target</legend>
    <div class="race-goals">${goals.map(({percent,cup})=>`<label>
      <input type="radio" name="race-goal" value="${percent}" ${percent===80?'checked':''}>
      <img src="./assets/cup-${cup.toLowerCase()}.png" alt="" width="66" height="66">
      <span><strong>${cup}</strong><small>${Math.ceil(total*percent/100)} of ${total}</small></span>
    </label>`).join('')}</div>
    <p>Each correct answer moves you forward. Reach the finish before the pacer or tie to win.</p></fieldset>`;
}

function lane(label,kind,score) {
  return `<div class="race-lane ${kind}"><strong>${label}</strong><div class="race-strip">
    <img src="./assets/runner.png" data-runner="${kind}" alt="" width="44" height="44">
    </div><span>${score}</span></div>`;
}

export function raceBoard(run) {
  const race = raceState(run);
  const sprint = run.mode==='sprint';
  const status = race.correct>=race.target ? 'Target reached' : race.combo>=2 ? race.combo+' correct in a row' : 'Race to '+race.target+' correct';
  return `<section class="race-board" aria-label="Race progress">
    <div class="race-call"><strong>${sprint?'Daily Sprint':status}</strong>
      <span>${sprint?'Answers revealed at the finish':race.correct*10+' XP on track'}</span></div>
    ${sprint ? lane('Pace','pace',run.answers.length+'/'+race.total) :
      lane('You','player',race.correct+'/'+race.target)+lane('Pacer','pace',run.answers.length+'/'+race.total)}
  </section>`;
}

export function positionRunners(main,run) {
  const {correct,target,total} = raceState(run);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const runner of main.querySelectorAll('[data-runner]')) {
    const player = runner.dataset.runner==='player';
    const distance = player ? correct : run.answers.length;
    const steps = player ? target : total;
    const moved = run.checked && (!player || run.answers.at(-1)===run.questions[run.index].answer);
    const position = n => 100*Math.min(1,n/steps)+'%';
    runner.style.left = position(distance);
    if (moved && !reduced && distance<=steps) {
      runner.animate([{left:position(distance-1)},{left:position(distance)}],
        {duration:460,easing:'cubic-bezier(.25,.8,.4,1)'});
    }
  }
}

export function raceFinish(run) {
  const {correct,target,longest,cup} = raceState(run);
  const title = run.mode==='sprint' ? 'Sprint finish' :
    correct>=target ? 'Race won!' : (target-correct)+' short of your target';
  return `<div class="race-finish">
    <img src="./assets/${cup ? 'cup-'+cup.toLowerCase() : 'runner'}.png" alt="" width="125" height="125">
    <div><h2>${title}</h2><p>${cup ? cup+' cup · ' : ''}Best run of correct answers · ${longest}</p></div>
  </div>`;
}

export function trophyCase(best,size) {
  const counts = {Gold:0,Silver:0,Bronze:0};
  for (const [id,score] of Object.entries(best)) {
    const cup = cupFor(score,size(id));
    if (cup) counts[cup]++;
  }
  return `<section class="podium"><h2>Trophy cabinet</h2>
    <p>Each episode or quiz keeps your highest cup. Earn bronze at 60%, silver at 80% and gold at 100%.</p>
    <div class="cup-shelf">${Object.entries(counts).map(([name,n])=>`<div>
      <img src="./assets/cup-${name.toLowerCase()}.png" width="86" height="86" alt="">
      <strong>${n} ${name}</strong></div>`).join('')}</div></section>`;
}
