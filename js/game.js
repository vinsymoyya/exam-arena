export const DAY = 86_400_000;
const IST = 330 * 60_000;
const digits = /^\d{4}-\d{2}-\d{2}$/;
export function indiaDay(now = Date.now()) {
  return new Date(now + IST).toISOString().slice(0, 10);
}
export function shiftDay(day, count) {
  return new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
}
export function shuffle(items, seed) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function hash(text) {
  return Array.from(text).reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
}
export function dailyQuestions(episodes, day) {
  return shuffle(episodes, hash(day)).slice(0, 5).map((episode, i) =>
    shuffle(episode.questions, hash(day + episode.id + i))[0]);
}
export function orderedQuestions(questions, seed) {
  return questions.map(question => {
    const order = shuffle(question.options.map((_, i) => i), hash(seed + question.id));
    return { ...question, options: order.map(i => question.options[i]), answer: order.indexOf(question.answer) };
  });
}
export function newProgress() {
  return { xp: 0, attempts: 0, answered: 0, correct: 0, best: {}, misses: [], days: [], sprints: [] };
}
const nonnegative = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const dayList = values => Array.isArray(values) ? [...new Set(values.filter(day => typeof day === 'string' && digits.test(day) && Number.isFinite(Date.parse(day))))].sort().slice(-366) : [];
export function cleanProgress(value, episodes) {
  const clean = newProgress();
  if (!value || typeof value !== 'object') return clean;
  for (const key of ['xp','attempts','answered','correct']) clean[key] = nonnegative(value[key]);
  clean.correct = Math.min(clean.correct, clean.answered);
  for (const episode of episodes) {
    const score = value.best?.[episode.id];
    if (Number.isInteger(score) && score >= 0 && score <= episode.questions.length) clean.best[episode.id] = score;
  }
  const ids = new Set(episodes.flatMap(e => e.questions.map(q => q.id)));
  if (Array.isArray(value.misses)) clean.misses = [...new Set(value.misses.filter(id => ids.has(id)))];
  clean.days = dayList(value.days);
  clean.sprints = dayList(value.sprints);
  return clean;
}
export function streak(days, today) {
  const played = new Set(days);
  let current = played.has(today) ? today : shiftDay(today, -1);
  let total = 0;
  while (played.has(current)) {
    total++;
    current = shiftDay(current, -1);
  }
  return total;
}
export function summarize(questions, answers, previous, { mode, episodeId, day }) {
  const attempted = answers.filter(value => Number.isInteger(value)).length;
  const correct = questions.filter((q, i) => q.answer === answers[i]).length;
  const misses = new Set(previous.misses);
  questions.forEach((q, i) => {
    if (q.answer === answers[i]) misses.delete(q.id);
    else misses.add(q.id);
  });
  const firstSprint = mode === 'sprint' && !previous.sprints.includes(day);
  const xp = correct * 10 + (correct === questions.length ? 15 : 0) + (firstSprint && attempted ? 20 : 0);
  const best = { ...previous.best };
  if (mode === 'episode') best[episodeId] = Math.max(best[episodeId] ?? 0, correct);
  const progress = { xp: previous.xp + xp, attempts: previous.attempts + 1, answered: previous.answered + attempted,
    correct: previous.correct + correct, best, misses: [...misses],
    days: attempted ? dayList([...previous.days,day]) : previous.days,
    sprints: mode === 'sprint' && attempted ? dayList([...previous.sprints,day]) : previous.sprints };
  return { correct, attempted, xp, progress };
}
export function remaining(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export function filterEpisodes(episodes, exam, search) {
  const term = search.trim().toLowerCase();
  return episodes.filter(e => (exam === 'All exams' || e.exams.includes(exam)) &&
    (!term || [e.title,e.subject,e.difficulty,...e.exams].join(' ').toLowerCase().includes(term)));
}
