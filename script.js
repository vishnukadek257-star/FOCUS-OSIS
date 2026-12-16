/* ====== SETTINGS ======
   1) Paste your Firebase web-app config below (see the setup steps) so ALL students see the same data.
   2) Until you do, the site runs in DEMO mode: data stays on this device only, and the admin password is ADMIN_PASS. */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDoprMVKZLwMF4qJ4Qhu0Wj5U0F1A63zXA',
  authDomain: 'focus-osis-database.firebaseapp.com',
  projectId: 'focus-osis-database',
  appId: '1:320030191601:web:dd473bc6d6b2c53f3d9e50'
};
const ADMIN_PASS = 'osis2728'; // demo mode only; with Firebase you log in with an email + password instead
/* ====================== */
const LOCAL = FIREBASE_CONFIG.apiKey.startsWith('YOUR_');
const $ = s => document.querySelector(s);
const KEY = 'focus_db_v1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const COLORS = ['#6b8b57','#3f5a35','#a8873f','#7f9a6c','#8a7a4a'];
const colorOf = id => COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const fmt = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric'}) : '';

function seed() {
  return {
    lomba: [
      {id:'l1', judul:'Math Olympiad', kat:'akademik', deadline:'2027-01-20', desc:'School-level selection for grades 10-12.', img:'', ic:''},
      {id:'l2', judul:'Scientific Writing Contest', kat:'akademik', deadline:'2027-02-05', desc:'Theme: innovation for a greener campus.', img:'', ic:''},
      {id:'l3', judul:'Inter-Class Futsal', kat:'non', deadline:'2027-01-30', desc:'Teams of up to 8 players.', img:'', ic:''},
      {id:'l4', judul:'Poster Design Contest', kat:'non', deadline:'2027-02-12', desc:'Entries may be digital or hand-drawn.', img:'', ic:''}
    ],
    prestasi: [
      {id:'p1', judul:'1st Place Science Olympiad', tahun:'2026', desc:'City level', img:''},
      {id:'p2', judul:"2nd Place Girls' Basketball", tahun:'2026', desc:'Provincial level', img:''},
      {id:'p3', judul:'Best Performer, School Choir', tahun:'2025', desc:'Student arts festival', img:''}
    ],
    event: [
      {id:'e0', judul:'Welcome Back Day', tanggal:'2026-11-20', tempat:'Main courtyard', desc:'Games and refreshments to welcome students back.', img:''},
      {id:'e1', judul:'FOCUS Arts Night', tanggal:'2027-01-24', tempat:'School hall', desc:'An evening of music, dance, and theatre performed by students.', img:''},
      {id:'e2', judul:'Campus Clean-Up Day', tanggal:'2027-02-07', tempat:'Main field', desc:'All students are invited to take part. Gloves will be provided.', img:''}
    ],
    aspirasi: [], daftar: [], recaps: {e0: {headline:'A warm welcome for the new semester', story:'The Student Council welcomed students back with a day of friendly games and refreshments in the main courtyard. Participation exceeded expectations, with every grade level taking part in the inter-class tug-of-war.\nThe day closed with a shared clean-up effort. The Student Council thanks everyone who attended, volunteered, and helped set up.', quote:'A great start to the semester.', photos:[]}}
  };
}
let db = LOCAL ? (JSON.parse(localStorage.getItem(KEY) || 'null') || seed()) : {lomba: [], prestasi: [], event: [], recaps: {}, aspirasi: [], daftar: []};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db, (k, v) => k === 'recap' ? undefined : v)); return true; } catch (e) { alert('Storage is full. Delete old items or use fewer or smaller photos.'); return false; } };
let admin = LOCAL && sessionStorage.getItem('focus_admin') === '1';
let recapPhotos = [];
let kat = 'akademik', aspKat = 'Facilities', pendingImg = null;
document.body.classList.toggle('admin', admin);

/* ---- data layer: same calls for demo mode and Firebase ---- */
let ready = LOCAL, put, remove, putRecap, removeRecap, getPhotos, addRec, doSignIn, doSignOut;
const coverOf = r => r.cover || (r.photos && r.photos[0] && r.photos[0].src) || '';
const emp = m => `<p class="empty">${ready ? m : 'Loading the latest…'}</p>`;
const rebuild = () => { db.event.forEach(e => e.recap = db.recaps[e.id]); render(); };
const run = async fn => { try { await fn(); return true; } catch (e) { console.error(e); alert(e.code === 'permission-denied' ? 'You don’t have permission to do that. Please log in as admin.' : 'Something went wrong. Please check your connection and try again.'); return false; } };
if (LOCAL) {
  $('#demo').hidden = false;
  put = async (c, o) => { const {recap, ...d} = o; const i = db[c].findIndex(x => x.id === d.id); if (i < 0) db[c].push(d); else db[c][i] = d; save(); rebuild(); };
  remove = async (c, id) => { db[c] = db[c].filter(x => x.id !== id); save(); rebuild(); };
  putRecap = async (id, r) => { db.recaps[id] = {...r, n: r.photos.length}; if (!save()) throw new Error('storage'); rebuild(); };
  removeRecap = async id => { delete db.recaps[id]; save(); rebuild(); };
  getPhotos = async id => (db.recaps[id] && db.recaps[id].photos) || [];
  addRec = async (c, o) => { db[c].unshift(o); if (!save()) throw new Error('storage'); };
  doSignIn = async (_, pw) => { if (pw !== ADMIN_PASS) throw new Error('bad'); admin = true; sessionStorage.setItem('focus_admin', '1'); document.body.classList.add('admin'); };
  doSignOut = async () => { admin = false; sessionStorage.removeItem('focus_admin'); document.body.classList.remove('admin'); };
}

function go(v) {
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === v));
  render(); window.scrollTo({top: 0});
}
const adm = (t, id) => `<div class="adm"><button data-act="edit" data-t="${t}" data-id="${id}">Edit</button><button class="del" data-act="del" data-t="${t}" data-id="${id}">Delete</button></div>`;
const pic = x => x.img ? `<img src="${x.img}" alt="${esc(x.judul)}">` : `<div class="pt">${esc(x.judul)}</div>`;

function render() {
  $('#kat').innerHTML = ['Facilities','Activities','Academics','Other'].map(k => `<button class="chip ${k === aspKat ? 'on' : ''}" data-k="${k}">${k}</button>`).join('');
  $('#pList').innerHTML = db.prestasi.map(p => `<div class="exh"><div class="frame">${p.img ? `<img src="${p.img}" alt="${esc(p.judul)}">` : `<div class="pt noimg">${esc(p.judul)}</div>`}</div>
    <div class="plaque"><b>${esc(p.judul)}</b><small>${esc(p.tahun)} · ${esc(p.desc)}</small></div>${adm('prestasi', p.id)}</div>`).join('') || emp('No achievements have been published yet.');
  const ls = db.lomba.filter(l => l.kat === kat);
  $('#lList').innerHTML = ls.map(l => `<div><button class="poster" data-act="open" data-id="${l.id}"><span class="klik">Register</span>
    <div class="pic" style="background:${colorOf(l.id)}">${pic(l)}</div><h3>${esc(l.judul)}</h3><small>Register by ${fmt(l.deadline)}</small></button>${adm('lomba', l.id)}</div>`).join('') || emp('No competitions are listed in this category yet.');
  const t0 = today();
  const up = db.event.filter(e => e.tanggal >= t0).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const past = db.event.filter(e => e.tanggal < t0).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  $('#eList').innerHTML = up.map(e => { const d = new Date(e.tanggal + 'T00:00:00');
    return `<div class="ev"><div class="date"><b>${d.getDate()}</b>${d.toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</div>
    <div><h3>${esc(e.judul)}</h3><p>Venue: ${esc(e.tempat)}</p><p>${esc(e.desc)}</p>${e.img ? `<img src="${e.img}" alt="${esc(e.judul)}">` : ''}${adm('event', e.id)}</div></div>`; }).join('') || emp('No upcoming events have been announced.');
  $('#rList').innerHTML = past.map(e => { const cv = e.recap ? coverOf(e.recap) : '';
    const body = e.recap
      ? `<button class="mag" style="--c:${colorOf(e.id)}" data-act="mag" data-id="${e.id}" aria-label="Open recap: ${esc(e.judul)}">${cv ? `<img src="${cv}" alt="">` : ''}<span class="mast">FOCUS</span><span class="badge">Recap</span><h3>${esc(e.judul)}<br><small>${fmt(e.tanggal)}</small></h3></button>`
      : `<div class="mag soon"><span class="mast" style="opacity:.5">FOCUS</span><h3>${esc(e.judul)}<br><small>Recap coming soon</small></h3></div>`;
    return `<div>${body}<div class="adm"><button data-act="recap" data-id="${e.id}">${e.recap ? 'Edit recap' : 'Add recap'}</button>${e.recap ? `<button class="del" data-act="delrecap" data-id="${e.id}">Delete recap</button>` : ''}</div>${adm('event', e.id)}</div>`; }).join('') || emp('No recaps have been published yet.');
}

const openModal = (h, cls = '') => { $('#mbox').className = 'mbox ' + cls; $('#mbox').innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button>` + h; $('#modal').classList.add('on'); };
const closeModal = () => { $('#modal').classList.remove('on'); pendingImg = null; recapPhotos = []; };

function openLomba(id) {
  const l = db.lomba.find(x => x.id === id);
  openModal(`<div class="split"><div>${l.img ? `<img src="${l.img}" alt="${esc(l.judul)}">` : `<div class="pic" style="background:${colorOf(l.id)}">${pic(l)}</div>`}</div>
  <div><h2 class="title" style="font-size:1.7rem">${esc(l.judul)}</h2><p>${esc(l.desc)}</p><p><b>Register by:</b> ${fmt(l.deadline)}</p>
  <label for="rn">Full name</label><input id="rn" maxlength="80">
  <label for="rk">Class</label><input id="rk" placeholder="e.g. Grade 11-B" maxlength="20">
  <label for="rt">Phone / WhatsApp number</label><input id="rt" type="tel" inputmode="tel" maxlength="20">
  <button class="btn" data-act="reg" data-id="${l.id}">Submit registration</button><div id="regOk"></div></div></div>`);
}

const FIELDS = {
  lomba: [['judul','Competition name'],['kat','Category','select',[['akademik','Academic'],['non','Non-Academic']]],['deadline','Registration deadline','date'],['desc','Description','textarea']],
  prestasi: [['judul','Achievement title'],['tahun','Year'],['desc','Details (level, winners, etc.)','textarea']],
  event: [['judul','Event name'],['tanggal','Date','date'],['tempat','Location'],['desc','Description','textarea']]
};
const NAMES = {lomba:'competition', prestasi:'achievement', event:'event'};
function openForm(t, id) {
  const it = id ? db[t].find(x => x.id === id) : {};
  const f = FIELDS[t].map(([k, lb, ty, op]) => {
    const v = esc(it[k] || (k === 'kat' ? kat : ''));
    const inp = ty === 'select' ? `<select id="f_${k}">${op.map(o => `<option value="${o[0]}" ${o[0] === v ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`
      : ty === 'textarea' ? `<textarea id="f_${k}">${v}</textarea>` : `<input id="f_${k}" type="${ty || 'text'}" value="${v}">`;
    return `<label for="f_${k}">${lb}</label>${inp}`; }).join('');
  pendingImg = it.img || '';
  openModal(`<h2 class="title" style="font-size:1.6rem">${id ? 'Edit' : 'Add'} ${NAMES[t]}</h2>${f}
  <label for="f_img">Poster / image (choose from your gallery or computer)</label><input id="f_img" type="file" accept="image/*">
  <p id="prev">${pendingImg ? `<img src="${pendingImg}" style="max-height:160px;border-radius:10px;margin-top:8px">` : ''}</p>
  <button class="btn" data-act="saveItem" data-t="${t}" data-id="${id || ''}">Save</button>`);
  $('#f_img').onchange = e => shrink(e.target.files[0]);
}
function shrink(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(1, 800 / im.width), c = document.createElement('canvas');
    c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    pendingImg = c.toDataURL('image/jpeg', .78);
    $('#prev').innerHTML = `<img src="${pendingImg}" style="max-height:160px;border-radius:10px;margin-top:8px">`; };
    im.src = r.result; };
  r.readAsDataURL(file);
}

function csv(rows, name) {
  const t = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], {type:'text/csv'})); a.download = name; a.click();
}
function showData() {
  openModal(`<h2 class="title" style="font-size:1.6rem">Opinions (${db.aspirasi.length})</h2>
  <table><tr><th>Time</th><th>Category</th><th>From</th><th>Message</th></tr>${db.aspirasi.map(a => `<tr><td>${esc(a.waktu)}</td><td>${esc(a.kat)}</td><td>${esc(a.nama)}</td><td>${esc(a.isi)}</td></tr>`).join('')}</table>
  <h2 class="title" style="font-size:1.6rem">Competition registrations (${db.daftar.length})</h2>
  <table><tr><th>Competition</th><th>Name</th><th>Class</th><th>Phone</th></tr>${db.daftar.map(d => `<tr><td>${esc(d.lomba)}</td><td>${esc(d.nama)}</td><td>${esc(d.kelas)}</td><td>${esc(d.telp)}</td></tr>`).join('')}</table>
  <button class="btn s" data-act="csvA">Download opinions (CSV)</button> <button class="btn s" data-act="csvD">Download registrations (CSV)</button>`);
}

const today = () => new Date().toLocaleDateString('en-CA');
const toData = file => new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
  const s = Math.min(1, 640 / im.width), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .7)); }; im.src = r.result; }; r.readAsDataURL(file); });
function drawPh() {
  $('#phs').innerHTML = recapPhotos.map((p, i) => `<div class="phrow"><img src="${p.src}" alt=""><input data-cap="${i}" value="${esc(p.cap)}" placeholder="Caption (optional)" maxlength="80"><button class="x2" data-act="rmph" data-id="${i}" aria-label="Remove photo">×</button></div>`).join('') || '<p class="empty">No photos yet.</p>';
}
async function openRecapForm(id) {
  const e = db.event.find(x => x.id === id), r = e.recap || {};
  try { recapPhotos = (e.recap ? await getPhotos(id) : []).map(p => ({...p})); } catch (err) { console.error(err); return alert('Could not load the photos. Please try again.'); }
  openModal(`<h2 class="title" style="font-size:1.5rem">Recap: ${esc(e.judul)}</h2>
  <label for="rh">Headline</label><input id="rh" maxlength="90" placeholder="e.g. A successful Arts Night" value="${esc(r.headline)}">
  <label for="rs">Story (press Enter for a new paragraph)</label><textarea id="rs">${esc(r.story)}</textarea>
  <label for="rq">Pull quote (optional)</label><input id="rq" maxlength="100" value="${esc(r.quote)}">
  <label for="rp">Photos (up to 25, the first one becomes the cover)</label><input id="rp" type="file" multiple accept="image/*">
  <p id="phstat" style="margin-top:8px;font-weight:600"></p><div id="phs"></div><button class="btn" data-act="saveRecap" data-id="${id}">Publish recap</button>`);
  drawPh();
  $('#rp').onchange = async ev => {
    const files = [...ev.target.files], st = $('#phstat');
    for (let n = 0; n < files.length; n++) {
      if (recapPhotos.length >= 25) { alert('Maximum 25 photos per recap.'); break; }
      st.textContent = `Processing photo ${n + 1} of ${files.length}…`;
      recapPhotos.push({src: await toData(files[n]), cap: ''});
    }
    ev.target.value = ''; st.textContent = ''; drawPh();
  };
}
async function openMag(id) {
  const e = db.event.find(x => x.id === id), r = e && e.recap; if (!r) return;
  openModal('<p class="empty" style="margin:70px 24px">Loading recap…</p>', 'wide');
  let ph = []; try { ph = await getPhotos(id); } catch (err) { console.error(err); }
  if (!$('#modal').classList.contains('on')) return;
  const cv = ph[0] ? ph[0].src : coverOf(r), rots = [-3, 2, -1.5, 3, -2, 1.5, -2.5, 2.5];
  const paras = (r.story || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
  const items = ph.length ? ph.map(p => ({src: p.src, cap: p.cap})) : [{cap:'Photographs will be added soon'}];
  const pols = items.map((p, i) => `<figure class="pol" style="--rot:${rots[i % 8]}">${p.src ? `<img src="${p.src}" alt="${esc(p.cap || e.judul)}">` : `<div class="phd">Photo</div>`}${p.cap ? `<figcaption>${esc(p.cap)}</figcaption>` : ''}</figure>`).join('');
  openModal(`<article class="zine"><header class="zcover" style="--c:${colorOf(e.id)}"><div class="mast">FOCUS</div><p class="mtag">Student Council Event Recap</p>
  <div class="zpic">${cv ? `<img src="${cv}" alt="${esc(e.judul)}">` : '<div class="phd">Photo</div>'}</div>
  <h2>${esc(e.judul)}</h2><div class="stk">${fmt(e.tanggal)}<br>${esc(e.tempat)}</div></header>
  <section class="zpage"><h3>${esc(r.headline || e.judul)}</h3><div class="zstory">${paras}</div></section>
  ${r.quote ? `<blockquote class="zq">“${esc(r.quote)}”</blockquote>` : ''}
  <section class="zgrid">${pols}</section>
  <footer class="zend">Thank you to everyone who took part. We look forward to seeing you at the next event.</footer></article>`, 'wide');
}
document.addEventListener('input', e => { if (e.target.dataset.cap !== undefined) recapPhotos[+e.target.dataset.cap].cap = e.target.value; });
document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const k = e.target.closest('[data-k]'); if (k) { aspKat = k.dataset.k; return render(); }
  const tb = e.target.closest('[data-kat]'); if (tb) { kat = tb.dataset.kat; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === tb)); return render(); }
  if (e.target.id === 'modal') return closeModal();
  const b = e.target.closest('[data-act]'); if (!b) return;
  const {act, t, id} = b.dataset;
  if (act === 'mag') openMag(id);
  else if (act === 'recap') openRecapForm(id);
  else if (act === 'rmph') { recapPhotos.splice(+id, 1); drawPh(); }
  else if (act === 'delrecap') { if (confirm('Delete this recap?')) await run(() => removeRecap(id)); }
  else if (act === 'saveRecap') {
    const headline = $('#rh').value.trim();
    if (!headline && !recapPhotos.length) return alert('Add a headline or at least one photo.');
    const rec = {headline, story: $('#rs').value.trim(), quote: $('#rq').value.trim(), photos: recapPhotos};
    b.disabled = true; b.textContent = 'Publishing…';
    if (await run(() => putRecap(id, rec))) closeModal(); else { b.disabled = false; b.textContent = 'Publish recap'; }
  }
  else if (act === 'close') closeModal();
  else if (act === 'open') openLomba(id);
  else if (act === 'add') openForm(t);
  else if (act === 'edit') openForm(t, id);
  else if (act === 'del') { if (confirm('Delete this item?')) await run(async () => { await remove(t, id); if (t === 'event' && db.recaps[id]) await removeRecap(id); }); }
  else if (act === 'saveItem') {
    const o = id ? {...db[t].find(x => x.id === id)} : {id: uid()};
    FIELDS[t].forEach(([key]) => o[key] = $('#f_' + key).value.trim());
    if (!o.judul) return alert('A title is required.');
    o.img = pendingImg || '';
    if (JSON.stringify(o).length > 900000) return alert('That image is too large. Try a smaller one.');
    if (await run(() => put(t, o))) closeModal();
  }
  else if (act === 'sendAsp') {
    const isi = $('#ap').value.trim(); if (!isi) return $('#aspOk').innerHTML = '<div class="ok bad">Please write your opinion before submitting.</div>';
    const ok = await run(() => addRec('aspirasi', {waktu: new Date().toLocaleString('en-GB'), ts: Date.now(), kat: aspKat, nama: $('#an').value.trim() || 'Anonymous', isi}));
    if (!ok) return;
    $('#ap').value = ''; $('#an').value = ''; $('#aspOk').innerHTML = '<div class="ok">Thank you. Your opinion has been received by the Student Council.</div>';
  }
  else if (act === 'reg') {
    const n = $('#rn').value.trim(), kl = $('#rk').value.trim(), tp = $('#rt').value.trim();
    if (!n || !kl || !/^[0-9+\-\s]{8,16}$/.test(tp)) return $('#regOk').innerHTML = '<div class="ok bad">Please complete your name, class, and a valid phone number.</div>';
    const l = db.lomba.find(x => x.id === id);
    if (!(await run(() => addRec('daftar', {lomba: l.judul, nama: n, kelas: kl, telp: tp, waktu: new Date().toLocaleString('en-GB'), ts: Date.now()})))) return;
    $('#regOk').innerHTML = `<div class="ok">Registration received. Thank you, ${esc(n)}. You are registered for ${esc(l.judul)}.</div>`;
  }
  else if (act === 'login') openModal(`<h2 class="title" style="font-size:1.5rem">Admin login</h2>${LOCAL ? '' : '<label for="le">Email</label><input id="le" type="email" autocomplete="username">'}<label for="lp">Password</label><input id="lp" type="password" autocomplete="current-password"><button class="btn" data-act="doLogin">Log in</button><div id="lerr"></div>`);
  else if (act === 'doLogin') { try { await doSignIn(LOCAL ? '' : $('#le').value.trim(), $('#lp').value); closeModal(); } catch (err) { $('#lerr').innerHTML = '<div class="ok bad">Wrong email or password.</div>'; } }
  else if (act === 'logout') await run(doSignOut);
  else if (act === 'data') showData();
  else if (act === 'csvA') csv([['Time','Category','Name','Message'], ...db.aspirasi.map(a => [a.waktu, a.kat, a.nama, a.isi])], 'opinions.csv');
  else if (act === 'csvD') csv([['Competition','Name','Class','Phone','Time'], ...db.daftar.map(d => [d.lomba, d.nama, d.kelas, d.telp, d.waktu])], 'registrations.csv');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
rebuild();

/* ---- Firebase (shared, real-time) ---- */
if (!LOCAL) {
  const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [{initializeApp}, F, A] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js'), import(V + 'firebase-auth.js')]);
  const app = initializeApp(FIREBASE_CONFIG), fs = F.getFirestore(app), auth = A.getAuth(app);
  put = (c, o) => { const {recap, ...d} = o; return F.setDoc(F.doc(fs, c, d.id), d); };
  remove = (c, id) => F.deleteDoc(F.doc(fs, c, id));
  // Recap photos live in their own documents (recapPhotos), so a recap can hold up to 25 photos.
  const thumb = src => new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, 360 / im.width), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .65)); }; im.src = src; });
  const photoDocs = async rid => (await F.getDocs(F.query(F.collection(fs, 'recapPhotos'), F.where('rid', '==', rid)))).docs;
  getPhotos = async rid => { const l = (await photoDocs(rid)).map(d => d.data()).sort((a, b) => a.i - b.i); return l.length ? l : ((db.recaps[rid] || {}).photos || []); };
  putRecap = async (id, r) => {
    const old = await photoDocs(id), b = F.writeBatch(fs), {photos, ...meta} = r;
    old.forEach(d => b.delete(d.ref));
    photos.forEach((p, i) => b.set(F.doc(fs, 'recapPhotos', id + '_' + i), {rid: id, i, src: p.src, cap: p.cap || ''}));
    b.set(F.doc(fs, 'recaps', id), {...meta, cover: photos[0] ? await thumb(photos[0].src) : '', n: photos.length});
    await b.commit();
  };
  removeRecap = async id => { const b = F.writeBatch(fs); (await photoDocs(id)).forEach(d => b.delete(d.ref)); b.delete(F.doc(fs, 'recaps', id)); await b.commit(); };
  addRec = (c, o) => F.addDoc(F.collection(fs, c), o);
  doSignIn = (em, pw) => A.signInWithEmailAndPassword(auth, em, pw);
  doSignOut = () => A.signOut(auth);
  const fail = c => e => { console.error(c, e); ready = true; render(); };
  const list = (c, done) => F.onSnapshot(F.collection(fs, c), snap => { done(snap.docs.map(d => ({...d.data(), id: d.id}))); ready = true; rebuild(); }, fail(c));
  list('lomba', r => db.lomba = r); list('prestasi', r => db.prestasi = r); list('event', r => db.event = r);
  list('recaps', r => { db.recaps = {}; r.forEach(x => db.recaps[x.id] = x); });
  let un = [];
  A.onAuthStateChanged(auth, u => {
    admin = !!u; document.body.classList.toggle('admin', admin); un.forEach(f => f()); un = [];
    if (admin) ['aspirasi', 'daftar'].forEach(c => un.push(F.onSnapshot(F.collection(fs, c), snap => { db[c] = snap.docs.map(d => d.data()).sort((a, b) => (b.ts || 0) - (a.ts || 0)); }, e => console.error(c, e))));
  });
}