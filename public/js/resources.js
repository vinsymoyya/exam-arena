const apiRoot = new URL('../../api/', import.meta.url);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const reviewToken = new WeakMap();

async function request(path, options) {
  const response = await fetch(new URL(path, apiRoot), { cache:'no-store', ...options });
  if (!(response.headers.get('content-type') || '').includes('application/json')) throw new Error('Resource intake isn’t available on this host.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
export function resourcePage(sources) {
  return `<div class="subhead"><p class="eyebrow">STUDY MATERIAL</p><h1 class="heading">Resource locker</h1>
    <p>Use official exam references and send study materials for editorial review.</p></div>
    <div class="resource-grid"><section class="panel"><h2>Official references</h2>
    <ul class="source-list">${sources.map(source => `<li><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title} ↗<span>${source.desc}</span></a></li>`).join('')}</ul></section>
    <section class="panel"><h2>Suggest a study resource</h2><p class="section-note">Share an accessible HTTPS source, a file, or both. The review team sees submissions privately.</p>
    <form id="resource-form" enctype="multipart/form-data">
      <label class="field">Resource title<input name="title" maxlength="100" required></label>
      <div class="field"><label for="resource-topic">Subject</label><select id="resource-topic" name="topic" required><option value="">Pick a subject</option>
      ${['Indian Polity','Quantitative Aptitude','Indian Geography','Logical Reasoning','Modern History','Banking & Economy','General Science','English','Other'].map(topic => `<option>${escape(topic)}</option>`).join('')}</select></div>
      <label class="field">Public source link<input type="url" maxlength="1200" name="url" placeholder="https://"></label>
      <label class="field">Attachment <span class="microcopy">PDF, PNG, JPG or TXT · up to 4 MiB</span><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt"></label>
      <label class="field">What should an editor check? <span class="microcopy">Include useful pages or topics.</span><textarea name="notes" maxlength="700"></textarea></label>
      <label class="checkbox"><input name="consent" type="checkbox" value="yes" required><span>I have permission to share this material. It contains no personal or confidential information.</span></label>
      <button class="button primary" type="submit">Send for review →</button><p role="status" class="form-message" id="support-status"></p>
    </form><p class="microcopy"><a href="#staff" class="text-link">Editor workspace ↗</a></p></section></div>`;
}
export async function supportEvent(event) {
  event.preventDefault();
  const form = event.target;
  const submit = form.querySelector('button');
  const status = form.querySelector('[role=status]');
  const data = new FormData(form);
  if (submit.disabled) return;
  status.classList.remove('error');
  if (!String(data.get('url')).trim() && !data.get('file')?.size) {
    status.textContent = 'Add a source link or attach a file.';
    status.classList.add('error');
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending your resource…';
  try {
    const receipt = await request('resources', { method:'POST', body:data, signal:AbortSignal.timeout(25_000) });
    form.reset();
    status.textContent = 'Received for private review. Receipt: ' + receipt.id;
  } catch (error) {
    status.textContent = error.name === 'TimeoutError' ? 'The request timed out. Wait a moment before trying again.' : error.message;
    status.classList.add('error');
  } finally {
    submit.disabled = false;
  }
}
export function staffPage() {
  return `<div class="page-narrow"><div class="subhead"><p class="eyebrow">EDITOR WORKSPACE</p><h1 class="heading">Review queue</h1>
    <p>Read submitted material, verify its source and record an editorial decision.</p></div>
    <section class="panel"><form id="staff-form"><label class="field">Reviewer access key<input name="key" type="password" required autocomplete="off" minlength="32" maxlength="128"></label>
    <button class="button primary" type="submit">Open review queue</button></form>
    <p class="form-message" role="status" id="staff-status"></p><div class="staff-list" id="staff-list"></div></section></div>`;
}
function card(item) {
  return `<article class="panel" data-receipt="${escape(item.id)}"><h3>${escape(item.title)}</h3>
    <small>${escape(item.topic)} · ${escape(item.createdAt)} · ${escape(item.decision?.status ?? 'pending')}</small>
    ${item.url ? `<p><a href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(new URL(item.url).hostname)} ↗</a></p>` : ''}
    ${item.notes ? `<p>${escape(item.notes)}</p>` : ''}
    ${item.filename ? `<button class="button secondary" type="button" data-download>Download ${escape(item.filename)}</button>` : ''}
    ${item.decision ? `<p>${escape(item.decision.note)}</p>` :
    `<form data-decision class="section"><div class="field"><label for="decision-${escape(item.id)}">Decision</label><select id="decision-${escape(item.id)}" name="status" required><option value="">Select a decision</option>
    <option value="approved">Approve as reference</option><option value="needs-work">Needs more evidence</option><option value="declined">Decline</option></select></div>
    <label class="field">Review note<textarea name="note" maxlength="500" required></textarea></label>
    <button class="button primary" type="submit">Record decision</button><p class="form-message" role="status"></p></form>`}
    </article>`;
}
export async function staffEvent(event, main) {
  event.preventDefault();
  const form = event.target;
  const token = String(new FormData(form).get('key'));
  const status = main.querySelector('#staff-status');
  const list = main.querySelector('#staff-list');
  const submit = form.querySelector('button');
  if (submit.disabled) return;
  list.replaceChildren();
  submit.disabled = true;
  status.textContent = 'Loading review queue…';
  try {
    await loadQueue(list, token);
    status.textContent = 'Review queue unlocked for this page.';
    form.reset();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
}
async function loadQueue(list, token, cursor = '') {
  const { submissions, next } = await request('review' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''), {
    headers:{ Authorization:'Bearer ' + token }, signal:AbortSignal.timeout(15_000)
  });
  list.replaceChildren();
  reviewToken.set(list, token);
  list.innerHTML = submissions.length ? submissions.map(card).join('') : '<p>There are no submissions on this page.</p>';
  if (next) list.insertAdjacentHTML('beforeend', `<button class="button secondary" type="button" data-review-next="${escape(next)}">Older submissions →</button>`);
  if (cursor) list.insertAdjacentHTML('beforeend','<button class="button secondary" type="button" data-review-restart>Back to newest</button>');
}
export function bindStaff(main) {
  main.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('[data-decision]')) return;
    event.preventDefault();
    const list = main.querySelector('#staff-list');
    const article = form.closest('[data-receipt]');
    const submit = form.querySelector('button');
    const status = form.querySelector('[role=status]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const decision = Object.fromEntries(new FormData(form));
      const { submission } = await request('review/' + encodeURIComponent(article.dataset.receipt), {
        method:'POST', headers:{ Authorization:'Bearer ' + reviewToken.get(list), 'Content-Type':'application/json' },
        body:JSON.stringify(decision), signal:AbortSignal.timeout(15_000)
      });
      const heading = document.createElement('template');
      heading.innerHTML = card(submission);
      article.replaceWith(heading.content);
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
    }
  });
  main.addEventListener('click', async event => {
    const button = event.target.closest('[data-download],[data-review-next],[data-review-restart]');
    if (!button || button.disabled) return;
    const list = main.querySelector('#staff-list');
    const token = reviewToken.get(list);
    const status = main.querySelector('#staff-status');
    button.disabled = true;
    try {
      if (!button.hasAttribute('data-download')) {
        await loadQueue(list, token, button.dataset.reviewNext);
        list.querySelector('button')?.focus();
        return;
      }
      const id = button.closest('[data-receipt]').dataset.receipt;
      const response = await fetch(new URL('review/' + encodeURIComponent(id) + '/file', apiRoot), {
        headers:{ Authorization:'Bearer ' + token }, signal:AbortSignal.timeout(20_000)
      });
      if (!response.ok) throw new Error('The attachment could not be downloaded.');
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = href;
      link.download = response.headers.get('x-arena-filename') || 'attachment';
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}
