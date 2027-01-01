import { APP, MONTHS, SERVICES, SHAPES, TIMES } from '../config.js';
import { paint, scene, tile } from './art.js';
import * as store from './store.js';

const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const D = { clients: [], appts: [], looks: [], set: {} };   // the whole client book, minus photos
const S = { hand: 'L', f: 2, filt: 'All', q: {}, day: null, ed: null, form: null, zip: null, peek: false };

/* ---------- dates and times ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) };
const today = () => iso(new Date());
const plus = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d) };
const gap = (a, b) => Math.round((date(b) - date(a)) / 864e5);
const fmt = (s, o) => date(s).toLocaleDateString('en-US', o);
const long = s => fmt(s, { weekday: 'long', month: 'long', day: 'numeric' });
const short = s => fmt(s, { month: 'short', day: 'numeric', ...(s.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) });
const wday = s => fmt(s, { weekday: 'long' });
const near = s => ({ 0: 'today', 1: 'tomorrow' })[gap(today(), s)] || long(s);
const Cap = s => s[0].toUpperCase() + s.slice(1);
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m };
const clock = n => `${Math.floor(n / 60) % 12 || 12}:${String(n % 60).padStart(2, '0')}`;
const t12 = t => clock(mins(t));
const ampm = t => `${t12(t)} ${mins(t) % 1440 < 720 ? 'AM' : 'PM'}`;
const span = a => `${t12(a.time)} to ${clock(mins(a.time) + a.mins)}`;
const len = n => [n >= 60 && `${Math.floor(n / 60)} hr`, n % 60 && `${n % 60} min`].filter(Boolean).join(' ');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
const monday = s => plus(s, -((date(s).getDay() + 6) % 7));

/* ---------- finding things ---------- */
const client = id => D.clients.find(c => c.id === id);
const appt = id => D.appts.find(a => a.id === id);
const lookOf = id => D.looks.find(l => l.id === id);
const first = c => c.name.trim().split(/\s+/)[0];
const byTime = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
const looksOf = id => D.looks.filter(l => l.clientId === id).sort(newest);
const newest = (a, b) => b.date.localeCompare(a.date) || (b.made || 0) - (a.made || 0);
const live = a => a.status === 'confirmed' || a.status === 'requested';
const over = a => a.date < today() || (a.date === today() && mins(a.time) + a.mins <= nowMin());
const nextFor = id => D.appts.filter(a => a.clientId === id && live(a) && !over(a)).sort(byTime)[0];
const svc = a => a.services.join(' + ') || 'Service to decide';
const title = l => l.design || [l.color, l.shape].filter(Boolean).join(' ') || 'New set';
const lastVisit = id => [...D.looks, ...D.appts.filter(a => a.status === 'completed')].filter(x => x.clientId === id).map(x => x.date).sort().pop();

/* ---------- schedule ---------- */
const weekOne = () => { const m = monday(today()); return m === today() ? m : plus(m, 7) };   // next full Monday-to-Sunday
const twoWeeks = () => Array.from({ length: 14 }, (_, i) => plus(weekOne(), i));
const restOfWeek = () => Array.from({ length: gap(today(), weekOne()) }, (_, i) => plus(today(), i));
const sched = d => D.set.sched?.[d] || { s: 'tbd', t: [] };
const clash = (d, from, to, skip) => D.appts.find(a => a.id !== skip && a.date === d && (live(a) || a.status === 'completed') && mins(a.time) < to && from < mins(a.time) + a.mins);
const free = d => sched(d).s !== 'open' ? [] : [...sched(d).t].sort().filter(t => (d > today() || (d === today() && mins(t) > nowMin())) && !clash(d, mins(t), mins(t) + 1));
const tbds = () => twoWeeks().filter(d => sched(d).s === 'tbd').length;

/* ---------- little reminders ---------- */
function nextBirthday(c) {
  if (!c.bm || !c.bd) return null;
  const y = +today().slice(0, 4), on = n => iso(new Date(n, c.bm - 1, c.bd)), d = on(y) >= today() ? on(y) : on(y + 1);
  return { date: d, age: c.by ? +d.slice(0, 4) - c.by : 0 };
}
function nudges() {
  const out = [], t = today();
  for (const c of D.clients) {
    const b = nextBirthday(c);
    if (b && gap(t, b.date) <= 14) out.push([gap(t, b.date), c, `${b.age > 0 ? `Turns ${b.age}` : 'Birthday'} ${gap(t, b.date) < 2 ? near(b.date) : gap(t, b.date) < 7 ? 'on ' + wday(b.date) : 'on ' + short(b.date)}`, 'Birthday 🎂', 'birthday']);
    if (nextFor(c.id)) continue;
    const seen = lastVisit(c.id), fill = looksOf(c.id)[0]?.nextFill, late = fill ? gap(fill, t) : null, away = seen ? gap(seen, t) : 0;
    if (away >= 35 && (late === null || late > 14)) out.push([20, c, `${Math.floor(away / 7)} weeks since last visit`, 'Rebook', 'rebook']);
    else if (late !== null && late >= -3) out.push([-late, c, late > 0 ? `Fill was due ${late < 7 ? wday(fill) : short(fill)}` : `Fill is due ${near(fill)}`, 'Fill 💅', 'fill']);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
// Backup: one calendar month after the last one. The very first is asked for after a week.
function backupDue() {
  if (!D.clients.length) return false;
  if (!D.set.lastBackup) return Date.now() - Math.min(...D.clients.map(c => c.made || 0)) > 7 * 864e5;
  const d = date(D.set.lastBackup), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return today() >= iso(d);
}

/* ---------- saving ---------- */
const WHERE = { clients: 'clients', appts: 'appts', looks: 'looks' };
async function save(ops) {   // true only if the phone really kept it
  try { await store.commit(ops) }
  catch (e) { console.error(e); say(e?.name === 'QuotaExceededError' ? "Your phone is out of space, so that didn't save" : "That didn't save. Please try again"); return false }
  for (const [s, v, del] of ops) {
    if (s === 'kv') { D.set = v; continue }
    const list = D[WHERE[s]], i = list.findIndex(x => x.id === (del ? v : v.id));
    if (del) { if (i >= 0) list.splice(i, 1) } else i >= 0 ? list[i] = v : list.push(v);
  }
  return true;
}
const setting = o => save([['kv', { ...D.set, ...o, id: 'settings' }]]);

/* ---------- moving around ---------- */
const route = () => location.hash.slice(1) || 'today';
const blocked = to => S.form?.dirty && S.form.key !== to && !confirm('Leave without saving?');
const drop = () => { S.form = null; localStorage.removeItem('cams-nails-draft') };
function go(to) {
  if (to === route()) return draw();
  if (blocked(to)) return;
  if (S.form && S.form.key !== to) drop();
  history.pushState({ d: (history.state?.d || 0) + 1, prev: route() }, '', '#' + to); draw();
}
function back(to) { if (history.state?.d) history.back(); else { if (blocked(to)) return; drop(); history.replaceState({ d: 0 }, '', '#' + to); draw() } }
function finish(to, msg) {   // leave a form after it saved
  drop();
  if (history.state?.prev === to) history.back(); else { history.replaceState({ ...history.state }, '', '#' + to); draw() }
  if (msg) say(msg);
}
addEventListener('popstate', () => {
  if (blocked(route())) return history.pushState({ d: (history.state?.d || 0) + 1, prev: route() }, '', '#' + S.form.key);
  if (S.form && S.form.key !== route()) drop();
  draw();
});

/* ---------- forms: typed things are kept as a draft until saved ---------- */
function form(make) {
  const key = route();
  if (S.form?.key !== key) S.form = { key, dirty: false, v: make() };
  return S.form.v;
}
function touch() { S.form.dirty = true; try { localStorage.setItem('cams-nails-draft', JSON.stringify(S.form)) } catch { } }

/* ---------- pieces of screens ---------- */
const img = (id, alt = '', big) => `<img data-photo="${esc(id)}" ${big ? 'data-big="1"' : ''} alt="${esc(alt)}">`;
const pic = l => l.photo ? img(l.photo, title(l)) : '<span class="nopic" aria-hidden="true">💅</span>';
const av = (c, x = '') => { const l = looksOf(c.id).find(l => l.photo); return `<span class="av" ${x}>${l ? img(l.photo) : esc([...c.name.trim()][0]?.toUpperCase())}</span>` };
const top = (t, b, r = '') => `<div class="top">${b ? `<button class="round" data-act="back" data-v="${b}" aria-label="Back">‹</button>` : ''}<h2>${t}</h2>${r}</div>`;
const sec = (t, go, l) => `<div class="sec"><h3>${t}</h3>${go ? `<button data-go="${go}">${l}</button>` : ''}</div>`;
const WORD = { requested: 'Requested', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', 'no-show': 'No-show' };
const stTag = s => `<span class="tag ${s === 'requested' ? 'req' : s === 'confirmed' ? 'full-c' : ''}">${WORD[s] || ''}</span>`;
const person = (c, sub, go, tag = '', x = '') => `<button class="row" data-go="${go}" ${x}>${av(c)}<span class="g"><b>${esc(c.name)}</b><br><span class="sub">${sub}</span></span>${tag}</button>`;
const press = (act, v, on, l, x = '') => `<button data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}" ${x}>${l}</button>`;
const chips = (k, arr, v) => `<div class="chips">${arr.map(x => press(Array.isArray(v) ? 'multi' : 'pick', x, Array.isArray(v) ? v.includes(x) : v === x, esc(x), `data-k="${k}"`)).join('')}</div>`;
const field = (l, k, v, x = '') => `<label>${l}<input data-f="${k}" value="${esc(v)}" ${x}></label>`;
const area = (l, k, v, x = '') => `<label>${l}<textarea data-f="${k}" ${x}>${esc(v)}</textarea></label>`;
const opts = (arr, v) => arr.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${esc(b)}</option>`).join('');
const sw = (act, on, l) => `<button class="sw" role="switch" aria-checked="${!!on}" data-act="${act}" aria-label="${l}"></button>`;
const dl = rows => { const r = rows.filter(x => x[1]); return r.length ? `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '' };
const note = (cls, h, t) => t ? `<div class="card ${cls}"><h3>${h}</h3><p class="pre">${esc(t)}</p></div>` : '';
const hero = (h, sub, btn = '') => `<div class="hero">${scene(theme())}<div><h2>${h}</h2><p>${sub}</p></div>${btn}</div>`;
const theme = () => D.set.month == null ? new Date().getMonth() : D.set.month;
const gone = (what, b) => `${top('', b)}<div class="card pinkc"><h3>That ${what} isn't here anymore</h3></div>`;
const noClients = () => `<div class="card pinkc" style="text-align:center;padding:30px 16px"><h3>Your client book is ready 💕</h3><p>Add your first client to get started. Only a name is needed.</p><button class="btn full" data-go="newclient">Add a client</button></div>`;

/* ---------- hands ---------- */
const FN = ['Pinky', 'Ring', 'Middle', 'Index', 'Thumb'];
const noTips = () => ({ L: Array(5).fill(null), R: Array(5).fill(null) });
const size = n => Number.isInteger(n) ? String(n) : '–';
function handSvg(tips, h, big) {
  const X = [22, 53, 85, 117], T = [62, 32, 18, 32], m = x => h === 'L' ? x : 170 - x, t = tips[h];
  const fin = i => {
    const on = big && S.f === i, x = i < 4 ? m(X[i]) : m(150), y = i < 4 ? T[i] : 96, r = i < 4 ? 0 : h === 'L' ? 24 : -24;
    const line = i < 4 ? `<path d="M${x} ${y + 14}V150"/>` : `<path d="M${m(146)} ${y + 15}L${m(112)} 172"/>`;
    return `<g ${big ? `data-act="finger" data-v="${i}" role="button" tabindex="0"` : ''} aria-label="${FN[i]}, size ${size(t[i])}"><g stroke="#f8d2bb" stroke-width="28" stroke-linecap="round">${line}</g><g transform="translate(${i < 4 ? x : m(147)} ${y + 12}) rotate(${r})"><rect x="-11.5" y="-17" width="23" height="31" rx="10" fill="${on ? 'var(--hot)' : 'var(--mid)'}"/><text y="5" text-anchor="middle" font-family="Fredoka,ui-rounded,sans-serif" font-weight="600" font-size="17" fill="${on ? '#fff' : 'var(--ink)'}" transform="rotate(${-r})">${size(t[i])}</text></g>${big ? `<text x="${i < 4 ? x : m(152)}" y="${y + (i < 4 ? 38 : -10)}" text-anchor="middle" font-size="7.6" font-weight="800" fill="var(--ink)">${FN[i]}</text>` : ''}</g>`;
  };
  return `<svg viewBox="0 0 170 200" ${big ? '' : `role="img" aria-label="${h === 'L' ? 'Left' : 'Right'} hand, pinky to thumb: ${t.map(size).join(', ')}"`}><rect x="${h === 'L' ? 8 : 39}" y="118" width="123" height="96" rx="32" fill="#f8d2bb"/>${[4, 0, 1, 2, 3].map(fin).join('')}</svg>`;
}
const tipsCard = c => `<div class="card">${sec('Tip sizes', 'tips/' + c.id, 'Edit')}<div class="hands"><div>${handSvg(c.tips, 'L')}Left</div><div>${handSvg(c.tips, 'R')}Right</div></div>${D.set.brand ? `<p class="sub" style="text-align:center">${esc(D.set.brand)}</p>` : ''}</div>`;

/* ---------- texts to copy ---------- */
function openTimes() {
  const days = [...restOfWeek(), ...twoWeeks()], list = days.map(d => [d, free(d)]).filter(x => x[1].length);
  const unsure = days.some(d => sched(d).s === 'tbd');
  return !list.length ? '' : `\n${list.map(([d, t]) => `• ${long(d)} at ${t.map(ampm).join(', ').replace(/, ([^,]+)$/, ' or $1')}`).join('\n')}\n${unsure ? "I don't know my schedule for the other days yet, so just ask! " : ''}Which one works for you?`;
}
const TPL = {
  reminder: ['Reminder', (n, c) => { const a = c && nextFor(c.id); return a ? `Hi ${n}! 💕 Just a reminder that your nail appointment is ${near(a.date)} at ${t12(a.time)}. Can't wait to see you!` : '' }, 'Book an appointment first, and this fills itself in.'],
  booked: ["You're booked", (n, c) => { const a = c && nextFor(c.id); return a ? `Hi ${n}! You're booked for ${near(a.date)} at ${t12(a.time)}. See you then! 💕` : '' }, 'Book an appointment first, and this fills itself in.'],
  times: ['My open times', n => { const t = openTimes(); return t && `Hi${n ? ' ' + n : ''}! 💕 Here's when I have room:${t}` }, 'Mark some days Open in My next 2 weeks first.'],
  fill: ['Time for a fill', (n, c) => { const s = c && lastVisit(c.id), w = s ? Math.round(gap(s, today()) / 7) : 0; return `Hi ${n}! 💅 ${w > 1 ? `It's been about ${w} weeks, so you're` : "You're"} ready for a fill. Want me to save you a spot?` }],
  rebook: ['Come back soon', n => `Hi ${n}! 💕 It's been a little while and I'd love to do your nails again. Want me to save you a spot?`],
  birthday: ['Birthday', n => `Happy birthday, ${n}! 🎂 Hope your day is as pretty as you are. Birthday nails soon?`],
  care: ['Care tips', (n, c) => c?.care ? `Hi ${n}! Here's how to keep your nails pretty 💅\n${c.care}` : '', 'Add care tips to their profile first.']
};

/* ---------- one appointment, one look ---------- */
const apptCard = a => { const c = client(a.clientId); return c ? `<div class="card"><div class="sec"><h3>${span(a)}</h3>${stTag(a.status)}</div>${person(c, esc(svc(a)), 'appt/' + a.id)}${a.status === 'requested' ? ask(a, 'b2') : ''}</div>` : '' };
const ask = (a, b = 'b3') => `<div class="two">${`<button class="btn" data-act="status" data-id="${a.id}" data-v="confirmed">Confirm</button><button class="btn ${b}" data-act="status" data-id="${a.id}" data-v="cancelled">Can't do it</button>`}</div>`;
const lookBtn = l => `<button data-go="look/${l.id}"><span class="pic">${pic(l)}${l.repeat ? '<em aria-label="Repeat this look">♥</em>' : ''}</span><b>${esc(title(l))}</b><span class="sub">${short(l.date)}</span></button>`;
const lookWords = l => [title(l), client(l.clientId)?.name, l.shape, l.length, l.color, l.design, l.polish, l.notes, l.services.join(' '), l.date, fmt(l.date, { month: 'long', day: 'numeric', year: 'numeric' }), short(l.date)].join(' ').toLowerCase();
function lookGrid() {
  const q = (S.q.looks || '').trim().toLowerCase().split(/\s+/).filter(Boolean), f = S.filt;
  const r = D.looks.filter(l => (f === 'All' || (f === 'Repeat ♥' ? l.repeat : l.shape === f || l.services.includes(f))) && q.every(w => lookWords(l).includes(w))).sort(newest);
  return r.length ? `<div class="gal">${r.map(lookBtn).join('')}</div>` : `<div class="card pinkc"><h3>${D.looks.length ? 'No looks match' : 'No looks yet'}</h3><p>${D.looks.length ? 'Try a different word.' : 'Finished sets show up here.'}</p></div>`;
}
function clientList() {
  const q = (S.q.clients || '').trim().toLowerCase();
  const r = D.clients.filter(c => c.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  const sub = c => { const a = nextFor(c.id), s = lastVisit(c.id); return a ? `${Cap(near(a.date))} at ${t12(a.time)}` : s ? `Last visit ${short(s)}` : 'Nothing booked yet' };
  return r.length ? `<div class="card">${r.map(c => person(c, sub(c), 'client/' + c.id)).join('')}</div>` : `<div class="card pinkc"><h3>Nobody by that name</h3></div>`;
}
const MON = Array.from({ length: 12 }, (_, i) => [i + 1, MONTHS[i][0]]);
const slot = (k, v, e, l) => `<label class="add ${v ? 'has' : ''}">${v ? `${img(v, l)}<b>Change photo</b>` : `<span>${e}</span>${l}`}<input type="file" accept="image/*" data-photo-for="${k}" aria-label="${v ? 'Change' : 'Add'} ${l.replace(/<[^>]+>/g, ' ')}"></label>`;
const dayRow = d => {
  const x = sched(d), on = S.ed === d, k = x.t.length, times = [...new Set([...TIMES, ...x.t])].sort();
  return `<button class="row" style="min-height:48px" data-act="ed" data-v="${d}" aria-expanded="${on}"><span class="g"><b>${wday(d)}</b> <span class="sub">${date(d).getDate()}</span></span><span class="tag ${x.s === 'tbd' ? 'req' : x.s === 'open' ? 'full-c' : ''}">${x.s === 'tbd' ? 'TBD' : x.s === 'off' ? 'Off' : k ? `${k} ${k === 1 ? 'time' : 'times'}` : 'Add times'}</span></button>${on ? `<div class="seg">${[['open', 'Open'], ['off', 'Off'], ['tbd', 'TBD']].map(([v, l]) => press('dst', v, x.s === v, l)).join('')}</div>${x.s === 'open' ? `<div class="chips" style="padding:6px 0">${times.map(t => press('dt', t, x.t.includes(t), t12(t))).join('')}</div><label style="padding-bottom:10px">Another time<input type="time" data-addtime></label>` : ''}` : ''}`;
};
const week = ds => `${fmt(ds[0], { month: 'long', day: 'numeric' })}${ds.length > 1 ? ` to ${fmt(ds.at(-1), ds[0].slice(5, 7) === ds.at(-1).slice(5, 7) ? { day: 'numeric' } : { month: 'long', day: 'numeric' })}` : ''}`;

/* ---------- screens ---------- */
const browserOnly = () => 'standalone' in navigator && !navigator.standalone;   // iPhone Safari, not the Home Screen app
const V = {
  welcome: () => `${hero(esc(D.set.name || APP.name), 'Your client book')}<div class="card"><h3>Put me on your Home Screen first 💕</h3><ol><li>Tap the <b>Share</b> button (the square with an arrow). If you don't see it, tap <b>•••</b> first.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li><li>Close Safari and open <b>${esc(APP.name)}</b> from your Home Screen.</li></ol></div><div class="card butter"><h3>Why it matters</h3><p>Clients you add here in Safari won't show up in the Home Screen app. Always open it from the icon.</p></div><button class="link" data-act="peek">Just look around for now</button>`,

  today: () => {
    const t = today(), day = D.appts.filter(a => a.date === t && a.status === 'confirmed').sort(byTime);
    const up = day.find(a => !over(a)), rest = [...day.filter(a => a !== up && !over(a)), ...D.appts.filter(a => a.date === plus(t, 1) && a.status === 'confirmed').sort(byTime)];
    const done = D.appts.filter(a => a.status === 'confirmed' && over(a)).sort(byTime), asks = D.appts.filter(a => a.status === 'requested' && !over(a)).sort(byTime);
    const n = tbds(), rd = D.set.remindDay || 'Sunday', N = nudges(), m = MONTHS[theme()];
    return `${hero(`Hi, ${esc(APP.owner)}! ${m[2]}`, long(t), '<button class="round" data-go="settings" aria-label="Settings">⚙︎</button>')}
    ${browserOnly() ? '<div class="card butter"><h3>You\'re in Safari</h3><p>Open the app from your Home Screen before adding real clients.</p><button class="btn b3" data-go="welcome">Show me how</button></div>' : ''}
    ${backupDue() ? `<div class="card butter"><h3>Time to back up 💾</h3><p>${D.set.lastBackup ? `Your last backup was ${short(D.set.lastBackup)}.` : "You haven't backed up yet."} It keeps your clients and photos safe if anything happens to your phone.</p><button class="btn full" data-go="backup">Back up now</button></div>` : ''}
    ${!D.clients.length ? noClients() : `
    ${done.map(a => `<div class="card pinkc"><h3>How did ${esc(first(client(a.clientId)))}'s nails turn out?</h3><p>${Cap(near(a.date))}, ${span(a)}</p><div class="two"><button class="btn" data-go="finish/${a.id}">Finish up 💅</button><button class="btn b3" data-act="status" data-id="${a.id}" data-v="no-show">No-show</button></div></div>`).join('')}
    ${up ? `<div class="card" style="background:var(--mid)">${sec('Up next')}<div class="row">${av(client(up.clientId))}<div class="g"><h3>${esc(client(up.clientId).name)}</h3>${span(up)}<br>${esc(svc(up))}</div></div><button class="btn full" data-go="appt/${up.id}">Get ready for ${esc(first(client(up.clientId)))}</button></div>` : ''}
    ${rest.length ? `<div class="card">${rest.map(a => person(client(a.clientId), `${a.date === t ? '' : 'Tomorrow at '}${t12(a.time)}, ${esc(svc(a))}`, 'appt/' + a.id, stTag(a.status))).join('')}</div>` : ''}
    ${!up && !rest.length ? '<div class="card pinkc" style="text-align:center"><h3>Nothing booked today or tomorrow</h3><p>Enjoy it, or text someone your open times.</p></div>' : ''}
    ${asks.map(a => `<div class="card butter"><h3>${esc(first(client(a.clientId)))} would like ${near(a.date)} at ${t12(a.time)}</h3><p>${esc(svc(a))}, about ${len(a.mins)}</p>${ask(a)}</div>`).join('')}`}
    ${n ? `<div class="card pinkc"><h3>${wday(t) === rd ? `It's ${rd}! Plan` : 'Plan'} your next 2 weeks 🗓️</h3><p>${n} ${n === 1 ? 'day is' : 'days are'} still TBD.</p><button class="btn full" data-go="times">Fill in my schedule</button></div>` : ''}
    ${D.clients.length ? `${sec('Little reminders', 'texts', 'Write a text')}<div class="card">${N.length ? N.map(([, c, sub, tag, k]) => person(c, sub, `texts/${c.id}/${k}`, `<span class="tag">${tag}</span>`)).join('') : '<p>All caught up! 💕</p>'}</div>` : ''}`;
  },

  clients: () => `${top('Clients', '', '<button class="round" data-go="newclient" aria-label="Add client">+</button>')}${D.clients.length ? `<input type="search" placeholder="Search by name" aria-label="Search clients by name" data-q="clients" value="${esc(S.q.clients)}"><div id="results">${clientList()}</div>` : noClients()}`,

  newclient: () => clientForm(form(() => ({ name: '', tips: noTips() })), true),
  editclient: id => { const c = client(id); return c ? clientForm(form(() => structuredClone(c))) : gone('client', 'clients') },

  client: id => {
    const c = client(id); if (!c) return gone('client', 'clients');
    const n = esc(first(c)), a = nextFor(id), L = looksOf(id), past = D.appts.filter(x => x.clientId === id && (!live(x) || over(x))).sort(byTime).reverse();
    const bday = c.bm && c.bd ? `Birthday ${MONTHS[c.bm - 1][0]} ${c.bd}` : '', ph = c.phone ? `<a href="sms:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>` : '';
    return `${top('', 'clients', `<button class="round" data-go="editclient/${id}" aria-label="Edit profile">✎</button>`)}
    <div style="display:grid;justify-items:center;gap:6px;margin-top:-52px;text-align:center"><span>${av(c, 'style="width:92px;height:92px;font-size:38px"')}</span><h2 style="font-size:28px;max-width:240px">${esc(c.name)}</h2><span class="sub">${[ph, bday].filter(Boolean).join(' · ')}</span></div>
    <div class="two"><button class="btn" data-go="book/${id}">Book</button><button class="btn b2" data-go="texts/${id}">Write a text</button></div>
    ${a ? `<button class="card" style="background:var(--mid);width:100%" data-go="appt/${a.id}"><span><b>${Cap(near(a.date))} at ${t12(a.time)}</b><br>${esc(svc(a))}</span></button>` : ''}
    ${tipsCard(c)}${note('butter', 'Be careful', c.careful)}
    ${sec(`${n}'s nails`)}<div class="gal">${L.map(lookBtn).join('')}<button class="add" data-go="newlook/${id}"><span>+</span>Add a set</button></div>
    ${(x => x && `<div class="card"><h3>What ${n} likes</h3>${x}</div>`)(dl([['Shape', [c.shape, c.length].filter(Boolean).join(', ')], ['Colors', c.colors], ['Loves', c.loves], ['Skip', c.skip], ['Contact', c.contact], ['Notes', c.notes]]))}
    ${note('pinkc', `🔒 Only ${esc(APP.owner)} sees this`, c.priv)}
    ${c.care ? `<div class="card">${sec(`Care tips for ${n}`, `texts/${id}/care`, 'Text it')}<p class="pre">${esc(c.care)}</p></div>` : ''}
    ${past.length ? `<div class="card"><h3>Past appointments</h3>${past.slice(0, 20).map(x => `<button class="row" style="min-height:48px" data-go="appt/${x.id}"><span class="g"><b>${short(x.date)}</b><br><span class="sub">${esc(svc(x))}</span></span>${stTag(x.status)}</button>`).join('')}</div>` : ''}`;
  },

  tips: id => {
    const c = client(id); if (!c) return gone('client', 'clients');
    const v = form(() => structuredClone(c.tips)), n = v[S.hand][S.f], hist = (c.tipLog || []).filter(x => x.h === S.hand && x.f === S.f), was = hist.at(-1);
    return `${top(`${esc(first(c))}'s tip sizes`, 'client/' + id)}<div class="two">${['L', 'R'].map(h => `<button class="btn ${S.hand === h ? '' : 'b2'}" data-act="hand" data-v="${h}" aria-pressed="${S.hand === h}">${h === 'L' ? 'Left hand' : 'Right hand'}</button>`).join('')}</div>
    <div class="card bighand">${handSvg(v, S.hand, 1)}</div>
    <div class="card"><div class="row"><div class="g"><h3>${S.hand === 'L' ? 'Left' : 'Right'} ${FN[S.f].toLowerCase()}</h3><span class="sub">${was ? `Was size ${size(was.from)} until ${short(was.date)}` : 'Tap a number to change it'}</span></div><span class="num" style="font-size:44px;color:var(--hot)">${size(n)}</span></div><div class="step">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => press('size', x, x === n, x, 'class="num"')).join('')}</div></div>
    <button class="btn full" data-act="saveTips" data-id="${id}">Save sizes</button>`;
  },

  looks: () => `${top('Looks')}<input type="search" placeholder="Client, color, shape, design or date" aria-label="Search looks" data-q="looks" value="${esc(S.q.looks)}"><div class="chips slide">${['All', 'Repeat ♥', ...SHAPES, ...SERVICES].map(x => press('filt', x, S.filt === x, esc(x))).join('')}</div><div id="results">${lookGrid()}</div>`,

  look: id => {
    const l = lookOf(id); if (!l) return gone('look', 'looks');
    const c = client(l.clientId), w = l.wear || {};
    return `${top(esc(title(l)), 'looks', `<button class="round" data-act="repeat" data-id="${id}" aria-pressed="${!!l.repeat}" aria-label="Repeat this look">${l.repeat ? '♥' : '♡'}</button><button class="round" data-go="editlook/${id}" aria-label="Edit this look">✎</button>`)}
    ${l.photo ? `<button class="pic big" data-act="zoom" data-v="${l.photo}" aria-label="See it bigger">${img(l.photo, title(l), 1)}</button>` : `<div class="pic big">${pic(l)}</div>`}
    <div class="row"><button class="g" data-go="client/${c.id}"><b>${esc(c.name)}</b><br><span class="sub">${fmt(l.date, { month: 'long', day: 'numeric', year: 'numeric' })}</span></button>${l.repeat ? '<span class="tag full-c">Repeat this look ♥</span>' : ''}</div>
    ${l.photo ? `<button class="btn b2 full" data-act="sharePhoto" data-id="${id}">Send this photo</button>` : ''}
    <div class="card">${dl([['Service', l.services.join(', ')], ['Shape', l.shape], ['Length', l.length], ['Color', l.color], ['Design', l.design], ['Polish', l.polish], ['Next fill', l.nextFill && short(l.nextFill)]]) || '<p>No details yet. Tap ✎ to add some.</p>'}</div>
    ${l.inspo ? `<div class="card"><h3>Inspo photo</h3><button class="pic" data-act="zoom" data-v="${l.inspo}" aria-label="See the inspo photo bigger">${img(l.inspo, 'Inspiration photo', 1)}</button></div>` : ''}
    ${note('pinkc', 'Notes for next time', l.notes)}
    <div class="card"><h3>How it wore</h3>${dl([['Lasted', w.lasted], ['Chipping', w.chipping], ['Lifting', w.lifting], ['Breakage', w.breakage], ['Removal', w.removal], ['Notes', w.notes]])}<button class="btn b2" data-go="wear/${id}">${l.wear ? 'Edit follow-up note' : 'Add a follow-up note'}</button></div>`;
  },
  wear: id => {
    const l = lookOf(id); if (!l) return gone('look', 'looks');
    const v = form(() => ({ ...l.wear }));
    return `${top('How it wore', 'look/' + id)}<div class="card">${field('How long it lasted', 'lasted', v.lasted, 'placeholder="19 days"')}${field('Chipping', 'chipping', v.chipping, 'placeholder="None"')}${field('Lifting', 'lifting', v.lifting, 'placeholder="A little, left ring"')}${field('Breakage', 'breakage', v.breakage, 'placeholder="None"')}${field('Removal or fill notes', 'removal', v.removal)}${area('Anything else', 'notes', v.notes)}</div><button class="btn full" data-act="saveWear" data-id="${id}">Save follow-up</button>`;
  },

  finish: id => { const a = appt(id); return a ? a.lookId && lookOf(a.lookId) ? V.look(a.lookId) : lookForm(client(a.clientId), form(() => ({ ...newLook(a.clientId, a.date > today() ? today() : a.date), services: [...a.services], apptId: id })), 'appt/' + id) : gone('appointment', 'calendar') },
  newlook: id => { const c = client(id); return c ? lookForm(c, form(() => newLook(id, today())), 'client/' + id) : gone('client', 'clients') },
  editlook: id => { const l = lookOf(id); return l ? lookForm(client(l.clientId), form(() => structuredClone(l)), 'look/' + id, true) : gone('look', 'looks') },

  calendar: () => {
    const t = today(), sel = S.day ||= t, m = monday(sel), D7 = Array.from({ length: 7 }, (_, i) => plus(m, i)), e = D.appts.filter(a => a.date === sel).sort(byTime);
    return `${top(fmt(sel, { month: 'long', ...(sel.slice(0, 4) === t.slice(0, 4) ? {} : { year: 'numeric' }) }), '', `<button class="round" data-act="week" data-v="-7" aria-label="Week before">‹</button><button class="round" data-act="week" data-v="7" aria-label="Week after">›</button><button class="round" data-go="book//${sel}" aria-label="Add appointment">+</button>`)}
    <div class="week">${D7.map(d => press('day', d, sel === d, `${fmt(d, { weekday: 'short' })}<span class="num">${date(d).getDate()}</span><u class="${D.appts.some(a => a.date === d && a.status !== 'cancelled') ? '' : 'o'}"></u>`, `aria-label="${long(d)}" class="${d === t ? 'tdy' : ''}"`)).join('')}</div>
    <h3>${Cap(near(sel))}</h3>${e.length ? e.map(apptCard).join('') : '<div class="card pinkc" style="text-align:center;padding:34px 16px"><h3>Nothing booked</h3><p>Enjoy it, or text someone your open times.</p></div>'}
    ${sel !== t ? press('day', t, false, 'Back to today', 'class="link"') : ''}<button class="btn b2 full" data-go="times">My next 2 weeks</button>`;
  },
  times: () => {
    const w = twoWeeks(), r = restOfWeek();
    return `${top('My next 2 weeks', 'calendar')}<p>Tap a day to set it. It saves as you go.</p>${[r, w.slice(0, 7), w.slice(7)].filter(x => x.length).map(ds => `<h3>${ds === r ? 'Rest of this week' : week(ds)}</h3><div class="card" style="gap:4px">${ds.map(dayRow).join('')}</div>`).join('')}<button class="btn full" data-go="texts//times">Copy my open times</button><p class="sub">Times that are already booked are left out.</p>`;
  },

  book: (id, d) => apptForm(form(() => ({ clientId: client(id) ? id : '', date: d || today(), time: '', mins: 90, services: [], where: D.set.place ?? APP.place, notes: '', status: 'confirmed' }))),
  editappt: id => { const a = appt(id); return a ? apptForm(form(() => structuredClone(a)), true) : gone('appointment', 'calendar') },
  appt: id => {
    const a = appt(id); if (!a) return gone('appointment', 'calendar');
    const c = client(a.clientId), n = esc(first(c)), l = looksOf(c.id)[0], open = live(a);
    return `${top(`${n} at ${t12(a.time)}`, 'today', `${stTag(a.status)}<button class="round" data-go="editappt/${id}" aria-label="Edit appointment">✎</button>`)}<p class="sub" style="margin-top:-10px">${[Cap(near(a.date)), len(a.mins), a.where].filter(Boolean).map(esc).join(', ')}<br>${esc(svc(a))}</p>
    ${a.status === 'requested' ? ask(a, 'b2') : ''}${tipsCard(c)}${note('butter', 'Be careful', c.careful)}
    <div class="card">${sec('Last time', 'client/' + c.id, 'Profile')}${l ? `<button data-go="look/${l.id}" class="row" style="align-items:flex-start"><span class="pic" style="width:118px;flex:none">${pic(l)}</span><span class="g"><b>${esc(title(l))}</b><br>${esc([l.shape, l.length].filter(Boolean).join(', '))}<br><span class="sub">${esc(l.notes)}</span></span></button>` : '<p>This will be the first set in your book!</p>'}</div>
    ${note('pinkc', 'For this visit', a.notes)}${note('pinkc', `🔒 Only ${esc(APP.owner)} sees this`, c.priv)}
    ${open ? `${a.status === 'confirmed' ? `<button class="btn b2 full" data-go="texts/${c.id}/reminder">Write a reminder text</button><button class="btn full" data-go="finish/${id}">All done! Finish up 💅</button>` : ''}<div class="two"><button class="btn b2" data-act="status" data-id="${id}" data-v="no-show">No-show</button><button class="btn b2" data-act="status" data-id="${id}" data-v="cancelled">Cancel it</button></div>`
      : a.status === 'completed' ? lookOf(a.lookId) ? `<button class="btn full" data-go="look/${a.lookId}">See the finished set</button>` : '' : `<button class="btn b2 full" data-act="status" data-id="${id}" data-v="confirmed">Put it back on the calendar</button>`}`;
  },

  texts: (id, k) => {
    const c = client(id); k = TPL[k] ? k : 'reminder';
    if (!c && k !== 'times') k = 'times';
    const msg = TPL[k][1](c ? first(c) : '', c);
    return `${top('Write a text', 'today')}<div class="card"><label>Who is it for?<select data-nav="texts/*/${k}">${opts([['', 'Anyone'], ...[...D.clients].sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])], c?.id)}</select></label>${c?.phone ? `<p class="sub">${esc(c.phone)}</p>` : ''}</div>
    <div class="chips">${Object.keys(TPL).filter(x => c || x === 'times').map(x => press('tpl', `texts/${c?.id || ''}/${x}`, x === k, TPL[x][0])).join('')}</div>
    ${msg ? `<div class="card pinkc"><textarea id="msg" aria-label="Text message" style="min-height:190px;font-size:18px">${esc(msg)}</textarea><button class="btn full" data-act="copy">Copy text</button></div><p class="sub">The app never sends anything. Copy this, then paste it into Messages.</p>` : `<div class="card butter"><p>${TPL[k][2]}</p></div>`}`;
  },

  settings: () => {
    const auto = D.set.month == null, m = new Date().getMonth(), rd = D.set.remindDay || 'Sunday';
    return `${top('Settings', 'today')}<div class="card"><div class="row"><div class="g"><h3>Change with the month</h3><span class="sub">${auto ? `On. It's ${MONTHS[m][1].toLowerCase()} for ${MONTHS[m][0]}` : `Off. Staying on ${MONTHS[D.set.month][1].toLowerCase()}`}</span></div>${sw('auto', auto, 'Change with the month')}</div><p>Or pick the one you're in the mood for:</p><div class="pal">${MONTHS.map((x, i) => press('month', i, theme() === i, `<i>${tile(i)}</i><b>${x[0]}</b><br>${x[1]}`)).join('')}</div></div>
    <div class="card"><h3>Keep it safe</h3><p>Last backup: ${D.set.lastBackup ? fmt(D.set.lastBackup, { month: 'long', day: 'numeric', year: 'numeric' }) : 'not yet'}</p><button class="btn full" data-go="backup">Back up everything</button><button class="btn b2 full" data-go="photos">Download client photos</button><button class="link" data-go="restore">Bring back a backup</button></div>
    <div class="card"><h3>Weekly schedule reminder</h3><p>A nudge to fill in the next 2 weeks, every:</p><div class="chips">${['Friday', 'Sunday', 'Monday'].map(x => press('rday', x, x === rd, x)).join('')}</div><a class="btn b2" href="reminders/schedule-${rd.toLowerCase()}.ics" target="_blank" rel="noopener">Add it to my iPhone calendar</a></div>
    <div class="card"><h3>Monthly backup reminder</h3><p>The app reminds you on the Today screen. Your calendar can nudge you too, on the 1st of every month.</p><a class="btn b2" href="reminders/backup-monthly.ics" target="_blank" rel="noopener">Add it to my iPhone calendar</a></div>
    <div class="card"><label>App name<input data-set="name" value="${esc(D.set.name || APP.name)}"></label><label>Tip brand<input data-set="brand" value="${esc(D.set.brand)}" placeholder="The brand you use"></label><label>Where you do nails<input data-set="place" value="${esc(D.set.place ?? APP.place)}"></label></div>`;
  },
  backup: () => zipPage('backup', 'Back up everything', `One file with all ${D.clients.length} ${D.clients.length === 1 ? 'client' : 'clients'}, notes, appointments and photos.`),
  photos: () => zipPage('photos', 'Download client photos', 'Every nail photo, sorted into a folder for each client.'),
  restore: () => `${top('Bring back a backup', 'settings')}${S.old ? `<div class="card butter"><h3>Backup from ${new Date(S.old.b.made).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</h3><p>It has ${some(S.old.b.clients, 'client')}, ${some(S.old.b.appts, 'appointment')} and ${some(S.old.b.files, 'photo')}.</p><p><b>It replaces everything in the app right now</b> (${some(D.clients, 'client')}). That can't be undone.</p><button class="btn full" data-act="restore">Replace with this backup</button><button class="btn b3 full" data-act="noRestore">Never mind</button></div>` : `<div class="card"><p>Use this on a new phone, or if something went wrong. Choose the backup file you saved, which ends in <b>.zip</b>.</p><label class="add"><span>📂</span>Choose backup file<input type="file" data-restore accept=".zip,application/zip" aria-label="Choose backup file"></label></div>`}`
};
const some = (a, w) => `${a.length} ${w}${a.length === 1 ? '' : 's'}`;
const zipPage = (kind, h, p) => `${top(h, 'settings')}${S.zip?.kind !== kind ? `<div class="card"><p>${p}</p><button class="btn full" data-act="zip" data-v="${kind}">Get it ready</button></div>`
  : S.zip.sent && kind === 'backup' ? `<div class="card butter"><h3>Did it save?</h3><p>Check that you picked <b>Save to Files</b> and <b>iCloud Drive</b>, so it isn't only on this phone.</p><button class="btn full" data-act="backedUp">Yes, it saved</button><button class="btn b3 full" data-act="send">Try again</button></div>`
  : `<div class="card pinkc"><h3>It's ready! 💕</h3><p>Tap the button, then <b>Save to Files</b>, and choose <b>iCloud Drive</b>.</p><p class="sub">${esc(S.zip.file.name)} (${(S.zip.file.size / 1048576).toFixed(1)} MB)</p><button class="btn full" data-act="send">Save the file</button></div>`}
  <div class="card butter"><h3>Keep it private</h3><p>${kind === 'backup' ? 'This file has your clients\' details and your private notes. Keep it somewhere only you can open.' : 'These are your clients\' photos, so keep them somewhere only you can open.'}</p></div>`;

function clientForm(c, isNew) {
  return `${top(isNew ? 'New client' : 'Edit profile', isNew ? 'clients' : 'client/' + c.id)}
  <div class="card">${field('Name', 'name', c.name, 'placeholder="First and last name" autocomplete="off" autocapitalize="words"')}${field('Phone', 'phone', c.phone, 'type="tel" autocomplete="off" placeholder="(555) 555-0100"')}
  <div class="two"><label>Birthday month<select data-f="bm">${opts([['', '–'], ...MON], c.bm)}</select></label><label>Day<select data-f="bd">${opts([['', '–'], ...Array.from({ length: 31 }, (_, i) => [i + 1, i + 1])], c.bd)}</select></label></div>${field('Birth year (optional)', 'by', c.by, 'inputmode="numeric" maxlength="4"')}${field('Best way to reach them', 'contact', c.contact, 'placeholder="Text after 3 is best"')}</div>
  <div class="card">${area('Allergies, sensitivities or nail concerns', 'careful', c.careful, 'placeholder="Anything to be careful with"')}<div class="two">${field('Favorite shape', 'shape', c.shape)}${field('Length', 'length', c.length)}</div>${field('Favorite colors', 'colors', c.colors)}${area('Styles they love', 'loves', c.loves)}${field('Styles to skip', 'skip', c.skip)}${area('Other notes', 'notes', c.notes)}</div>
  <div class="card pinkc">${area(`🔒 Only ${esc(APP.owner)} sees this`, 'priv', c.priv, 'placeholder="Things to remember and ask about"')}</div>
  <div class="card">${area('Care tips to text them', 'care', c.care, 'placeholder="Cuticle oil every night!"')}</div>
  ${isNew ? '<div class="two"><button class="btn b2" data-act="saveClient" data-v="tips">Save + tip sizes</button><button class="btn" data-act="saveClient">Save client</button></div><p class="sub">Only the name is needed. Fill in the rest as you get to know them.</p>' : `<button class="btn full" data-act="saveClient">Save changes</button><button class="link" data-act="delClient" data-id="${c.id}">Delete this client</button>`}`;
}
function apptForm(a, edit) {
  if (!D.clients.length) return top('New appointment', 'calendar') + noClients();
  const f = a.date ? free(a.date) : [], durations = [...new Set([30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, a.mins])].sort((x, y) => x - y);
  return `${top(edit ? 'Edit appointment' : 'New appointment', edit ? 'appt/' + a.id : 'calendar')}<div class="card"><label>Client<select data-f="clientId">${opts([['', 'Choose a client'], ...[...D.clients].sort((x, y) => x.name.localeCompare(y.name)).map(c => [c.id, c.name])], a.clientId)}</select></label><div class="two">${field('Date', 'date', a.date, 'type="date" data-redraw')}${field('Time', 'time', a.time, 'type="time" data-redraw')}</div>${f.length ? `<span class="sub">Your open times that day:</span><div class="chips">${f.map(t => press('pick', t, a.time === t, t12(t), 'data-k="time"')).join('')}</div>` : ''}</div>
  <div class="card"><h3>Service</h3>${chips('services', SERVICES, a.services)}</div>
  <div class="card"><div class="two"><label>How long<select data-f="mins">${opts(durations.map(n => [n, len(n)]), a.mins)}</select></label>${field('Where', 'where', a.where)}</div>${area('Notes', 'notes', a.notes, 'placeholder="Bringing an inspo photo"')}</div>
  ${live(a) ? `<div class="card"><h3>Is it for sure?</h3><div class="two seg" style="grid-template-columns:1fr 1fr">${press('pick', 'confirmed', a.status === 'confirmed', 'Confirmed', 'data-k="status"')}${press('pick', 'requested', a.status === 'requested', 'Just asked', 'data-k="status"')}</div></div>` : ''}
  <button class="btn full" data-act="saveAppt">Save appointment</button>${edit ? `<button class="link" data-act="delAppt" data-id="${a.id}">Delete this appointment</button>` : ''}`;
}
const newLook = (clientId, d) => ({ clientId, date: d, services: [], shape: client(clientId)?.shape || '', length: client(clientId)?.length || '', color: '', design: '', polish: '', notes: '', repeat: false, photo: '', inspo: '', weeks: 3 });
function lookForm(c, l, b, edit) {
  return `${top(edit ? 'Edit this set' : `${esc(first(c))}'s new set`, b)}<div class="two">${slot('photo', l.photo, '📷', 'Finished photo')}${slot('inspo', l.inspo, '✨', 'Inspo photo<br>(optional)')}</div>
  <div class="card">${field('Date', 'date', l.date, 'type="date" data-redraw')}</div>
  <div class="card"><h3>What did you do?</h3>${chips('services', SERVICES, l.services)}</div><div class="card"><h3>Shape</h3>${chips('shape', [...new Set([...SHAPES, l.shape].filter(Boolean))], l.shape)}<div class="two">${field('Length', 'length', l.length, 'placeholder="Medium"')}${field('Color', 'color', l.color, 'placeholder="Blush pink"')}</div>${field('Design', 'design', l.design, 'placeholder="Tiny white bows"')}${field('Polish brand and shade', 'polish', l.polish, 'placeholder="Optional"')}</div>
  <div class="card">${area('Notes for next time', 'notes', l.notes, 'placeholder="What worked, what they loved, what to change"')}<div class="row"><b class="g">Repeat this look ♥</b>${sw('formRepeat', l.repeat, 'Repeat this look')}</div></div>
  <div class="card pinkc"><h3>Next fill</h3><div class="chips">${[2, 3, 4, 0].map(n => press('weeks', n, l.weeks === n, n ? n + ' weeks' : 'None', l.weeks === n ? '' : 'style="background:#fff"')).join('')}</div>${l.weeks && l.date ? `<p>We'll remind you on <b>${long(plus(l.date, l.weeks * 7))}</b>.</p>` : ''}</div>
  <button class="btn full" data-act="saveLook">${edit ? 'Save changes' : 'Save this set'}</button>${edit ? `<button class="link" data-act="delLook" data-id="${l.id}">Delete this set</button>` : ''}`;
}

/* ---------- drawing the screen ---------- */
const TABS = { today: ['Today', '<path d="M4 11l8-7 8 7v9H4z"/>'], clients: ['Clients', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-9 15-9 16 0"/>'], calendar: ['Calendar', '<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M4 10h16M9 3v4M15 3v4"/>'], looks: ['Looks', '<path d="M12 20C2 13 4 4 12 8c8-4 10 5 0 12z"/>'] };
const OWN = { newclient: 'clients', editclient: 'clients', client: 'clients', tips: 'clients', newlook: 'clients', look: 'looks', editlook: 'looks', wear: 'looks', times: 'calendar', book: 'calendar', editappt: 'calendar' };
let shown = '', shownDay = '';
function draw() {
  let [n, ...args] = route().split('/');
  if (!Object.hasOwn(V, n)) [n, args] = ['today', []];
  if (n === 'today' && browserOnly() && !S.peek) n = 'welcome';
  paint(theme()); document.title = D.set.name || APP.name;
  const y = shown === route() ? scrollY : 0, tab = k => `<button data-go="${k}" ${(OWN[n] || (TABS[n] ? n : 'today')) === k ? 'aria-current="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TABS[k][1]}</svg>${TABS[k][0]}</button>`;
  $('app').innerHTML = `<main class="view">${V[n](...args)}</main>${n === 'welcome' ? '' : `<nav class="tabs">${tab('today')}${tab('clients')}<button class="plus" data-go="book" aria-label="New appointment"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>${tab('calendar')}${tab('looks')}</nav>`}`;
  shown = route(); shownDay = today(); scrollTo(0, y); photosIn($('app'));
}
const urls = new Map();
const photoUrl = (id, small) => { const k = id + !!small; if (!urls.has(k)) urls.set(k, store.photo(id, small).then(b => b ? URL.createObjectURL(b) : '').catch(() => { urls.delete(k); return '' })); return urls.get(k) };
const show = async el => { const u = await photoUrl(el.dataset.photo, !el.dataset.big); if (u) el.src = u };
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); show(e.target) } }), { rootMargin: '400px' });
const photosIn = el => { seen.disconnect(); el.querySelectorAll('img[data-photo]').forEach(i => seen.observe(i)) };
let tt; function say(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800) }

/* ---------- what buttons do ---------- */
const f = () => S.form.v, trim = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
const A = {
  back: d => back(d.v), peek: () => { S.peek = true; draw() },
  finger: d => { S.f = +d.v; draw() }, hand: d => { S.hand = d.v; draw() },
  size: d => { f()[S.hand][S.f] = +d.v; touch(); draw() },
  pick: d => { f()[d.k] = f()[d.k] === d.v && d.k === 'shape' ? '' : d.v; touch(); draw() },
  multi: d => { const a = f()[d.k], i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); touch(); draw() },
  weeks: d => { f().weeks = +d.v; touch(); draw() }, formRepeat: () => { f().repeat = !f().repeat; touch(); draw() },
  filt: d => { S.filt = d.v; draw() }, day: d => { S.day = d.v; draw() }, week: d => { S.day = plus(S.day, +d.v); draw() },
  tpl: d => { history.replaceState(history.state, '', '#' + d.v); draw() },
  auto: async () => { await setting({ month: D.set.month == null ? new Date().getMonth() : null }); draw() },
  month: async d => { if (await setting({ month: +d.v })) say(`${MONTHS[+d.v][1]} it is! ${MONTHS[+d.v][2]}`); draw() },
  rday: async d => { await setting({ remindDay: d.v }); draw() },

  saveClient: async d => {
    const c = trim(f()), y = +c.by;
    if (!c.name) return say('Add a name first');
    if (!!c.bm !== !!c.bd) return say('Pick both a birthday month and day');
    if (c.bm && new Date(2000, c.bm - 1, c.bd).getDate() !== +c.bd) return say("That birthday isn't a real day");
    if (c.by && !(y > 1900 && y <= new Date().getFullYear())) return say('Check the birth year');
    const isNew = !c.id, r = { ...c, id: c.id || store.newId(), made: c.made || Date.now() };
    if (!await save([['clients', r]])) return;
    if (d.v === 'tips') { drop(); history.replaceState(history.state, '', '#client/' + r.id); go('tips/' + r.id); say('Client saved 💕') }
    else finish('client/' + r.id, isNew ? 'Client saved 💕' : 'Saved 💕');
  },
  delClient: async d => {
    const c = client(d.id), L = D.looks.filter(l => l.clientId === d.id), P = D.appts.filter(a => a.clientId === d.id);
    if (!confirm(`Delete ${c.name}, with ${L.length} ${L.length === 1 ? 'set' : 'sets'} of photos and ${P.length} ${P.length === 1 ? 'appointment' : 'appointments'}? This can't be undone.`)) return;
    if (await save([['clients', d.id, true], ...L.map(l => ['looks', l.id, true]), ...P.map(a => ['appts', a.id, true])])) { finish('clients', 'Deleted'); sweep() }
  },
  saveTips: async d => {
    const c = client(d.id), t = f(), log = [...(c.tipLog || [])];
    for (const h of ['L', 'R']) for (let i = 0; i < 5; i++) if (c.tips[h][i] !== null && c.tips[h][i] !== t[h][i]) log.push({ h, f: i, from: c.tips[h][i], date: today() });
    if (await save([['clients', { ...c, tips: t, tipLog: log }]])) finish('client/' + d.id, 'Tip sizes saved 💅');
  },
  saveAppt: async () => {
    const a = trim(f());
    if (!a.clientId) return say('Choose a client first');
    if (!a.date || !a.time) return say('Pick a date and time');
    const x = live(a) && clash(a.date, mins(a.time), mins(a.time) + a.mins, a.id);
    if (x && !confirm(`${client(x.clientId).name} is already booked ${span(x)} that day. Save anyway?`)) return;
    const r = { ...a, id: a.id || store.newId(), made: a.made || Date.now() };
    if (await save([['appts', r]])) { S.day = r.date; finish(a.id ? 'appt/' + a.id : 'calendar', a.id ? 'Saved 💕' : 'Booked! 💕') }
  },
  delAppt: async d => { if (confirm("Delete this appointment? This can't be undone.") && await save([['appts', d.id, true]])) { drop(); history.replaceState({ d: 0 }, '', '#calendar'); draw(); say('Deleted') } },
  status: async d => {
    const a = appt(d.id), n = first(client(a.clientId));
    if (d.v === 'confirmed' && a.status === 'cancelled') { const x = clash(a.date, mins(a.time), mins(a.time) + a.mins, a.id); if (x && !confirm(`${client(x.clientId).name} is booked ${span(x)} that day. Put it back anyway?`)) return }
    if (await save([['appts', { ...a, status: d.v }]])) { draw(); say(d.v === 'confirmed' ? `Confirmed! Text ${n} to let them know 💕` : d.v === 'cancelled' ? `Cancelled. Text ${n} to let them know` : 'Marked as a no-show') }
  },
  saveLook: async () => {
    if (S.adding) return say('Your photo is still being added. Try again in a second');
    const l = trim(f());
    if (!l.date) return say('Pick a date');
    if (l.date > today()) return say("That date hasn't happened yet");
    const isNew = !l.id, r = { ...l, id: l.id || store.newId(), made: l.made || Date.now(), nextFill: l.weeks ? plus(l.date, l.weeks * 7) : '' }, a = isNew && l.apptId && appt(l.apptId);
    if (await save([['looks', r], ...(a ? [['appts', { ...a, status: 'completed', lookId: r.id }]] : [])])) finish(isNew ? 'client/' + r.clientId : 'look/' + r.id, isNew && r.nextFill ? 'Saved! Fill reminder is set 💅' : 'Saved 💅');
  },
  delLook: async d => { if (confirm("Delete this set and its photos? This can't be undone.") && await save([['looks', d.id, true]])) { drop(); history.replaceState({ d: 0 }, '', '#looks'); draw(); say('Deleted'); sweep() } },
  saveWear: async d => { if (await save([['looks', { ...lookOf(d.id), wear: trim(f()) }]])) finish('look/' + d.id, 'Follow-up saved 💅') },
  repeat: async d => { const l = lookOf(d.id); await save([['looks', { ...l, repeat: !l.repeat }]]); draw() },

  ed: d => { S.ed = S.ed === d.v ? null : d.v; draw() },
  dst: async d => { const x = sched(S.ed); await setSched({ s: d.v, t: d.v === 'open' ? x.t : [] }) },
  dt: async d => { const t = sched(S.ed).t; await setSched({ s: 'open', t: t.includes(d.v) ? t.filter(x => x !== d.v) : [...t, d.v].sort() }) },

  copy: () => { const t = $('msg'), no = () => { t.select(); say('Press and hold the text to copy it') }; try { navigator.clipboard.writeText(t.value).then(() => say('Copied! Paste it in Messages 💕'), no) } catch { no() } },
  zoom: async d => {
    const u = await photoUrl(d.v), x = document.createElement('dialog'); if (!u) return;
    x.className = 'zoom'; x.innerHTML = '<img alt="Nail photo, bigger"><button class="round" aria-label="Close">✕</button>'; x.firstChild.src = u;
    x.onclick = () => x.close(); x.onclose = () => x.remove(); document.body.append(x); x.showModal();
  },
  sharePhoto: async d => { const l = lookOf(d.id), b = await store.photo(l.photo); if (b) await send(new File([b], 'nails.jpg', { type: 'image/jpeg' })) },
  zip: async (d, b) => {
    b.disabled = true; b.textContent = 'Getting it ready…';
    try { const z = await store.makeZip(D, { everything: d.v === 'backup' }); S.zip = { kind: d.v, at: today(), file: new File([z], `cams-nails-${d.v}-${today()}.zip`, { type: 'application/zip' }) } }
    catch (e) { console.error(e); say("That didn't work. Please try again") }
    draw();
  },
  send: async () => { if (await send(S.zip.file)) { S.zip.sent = true; draw() } },
  backedUp: async () => { if (await setting({ lastBackup: S.zip.at })) { S.zip = null; finish('settings', 'All backed up! 💕') } },
  noRestore: () => { S.old = null; draw() },
  restore: async (d, b) => {
    if (!confirm('Replace everything in the app with this backup?')) return;
    b.disabled = true;
    try { await store.restore(S.old, (n, of) => { b.textContent = `Photo ${n} of ${of}…` }); S.old = null; await load(); drop(); finish('today', 'Your client book is back 💕'); sweep() }
    catch (e) { console.error(e); say("That didn't work. Nothing was replaced"); draw() }
  }
};
async function setSched(x) {
  const all = { ...D.set.sched, [S.ed]: x }, old = plus(today(), -30);
  for (const k in all) if (k < old) delete all[k];
  await setting({ sched: all }); draw();
}
// Opens the iPhone share sheet, or downloads the file where there isn't one.
async function send(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true }
    catch (e) { if (e.name === 'AbortError') return false; if (e.name === 'NotAllowedError') { say('Tap it one more time'); return false } }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
const sweep = () => store.sweepPhotos(new Set([...D.looks.flatMap(l => [l.photo, l.inspo]), S.form?.v?.photo, S.form?.v?.inspo].filter(Boolean))).catch(console.error);

/* ---------- listening ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-act]'); if (!b) return; if (b.dataset.go) go(b.dataset.go); else if (!b.busy) { b.busy = true; Promise.resolve(A[b.dataset.act](b.dataset, b)).finally(() => { b.busy = false }) } });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); A.finger(e.target.dataset) } });
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.f) { f()[d.f] = d.f === 'mins' ? +e.target.value : e.target.value; touch() }
  if (d.q) { S.q[d.q] = e.target.value; $('results').innerHTML = d.q === 'looks' ? lookGrid() : clientList(); photosIn($('app')) }
});
document.addEventListener('change', async e => {
  const el = e.target, d = el.dataset, file = el.files?.[0];
  if ('redraw' in d) draw();
  if (d.nav) { history.replaceState(history.state, '', '#' + d.nav.replace('*', el.value)); draw() }
  if (d.set) { if (await setting({ [d.set]: el.value.trim() })) say('Saved 💕') }
  if ('addtime' in d && el.value) await A.dt({ v: el.value });
  if (d.photoFor && file) {
    const key = S.form.key; S.adding = (S.adding || 0) + 1; say('Adding your photo…');
    try { const id = await store.addPhoto(file); if (S.form?.key === key) { f()[d.photoFor] = id; touch(); draw(); say('Photo added 💕') } }
    catch (x) { console.error(x); say("That photo didn't work. Try another one") }
    finally { S.adding-- }
  }
  if ('restore' in d && file) { try { S.old = await store.openBackup(file) } catch (x) { console.error(x); say("That isn't a Cam's Nails backup") } draw() }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !S.form && !$('msg') && (shownDay !== today() || route() === 'today')) { if (shownDay !== today()) S.day = null; draw() } });

/* ---------- start ---------- */
async function load() {
  const [clients, appts, looks, kv] = await Promise.all(['clients', 'appts', 'looks', 'kv'].map(store.all));
  Object.assign(D, { looks, clients: clients.map(c => ({ ...c, tips: c.tips?.L && c.tips?.R ? c.tips : noTips() })), set: kv.find(x => x.id === 'settings') || {} });
  const known = new Set(D.clients.map(c => c.id)); D.appts = appts.filter(a => known.has(a.clientId)); D.looks = looks.filter(l => known.has(l.clientId));
}
try {
  await load();
  try { const d = JSON.parse(localStorage.getItem('cams-nails-draft')); if (d?.key && d.v) { S.form = d; history.replaceState({ d: 0 }, '', '#' + d.key); setTimeout(() => say("Here's what you were typing 💕"), 300) } } catch { }
  if (!history.state) history.replaceState({ d: 0 }, '');
  draw(); sweep(); navigator.storage?.persist?.();
} catch (e) {
  console.error(e);
  $('app').innerHTML = '<main class="view"><div class="card"><h3>Your client book didn\'t open</h3><p>Close the app and open it again. Please don\'t delete it from your Home Screen, because your clients are saved inside it.</p></div></main>';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
