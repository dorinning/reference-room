// 폰 앱 안에서 맥 서버를 대신한다. 화면 코드는 그대로 두고 /api 요청을 여기서 처리한다.
import { lookup } from './lookup.mjs';
import { resolveChannel, pull, checkDead, EVERY } from './refresh.mjs';
import { TEMPLATES } from './templates.mjs';
import { RATIOS, IMG, hex, str, cleanRef, cleanCut, cleanTags } from './clean.mjs';
const TYPES = ['reel','fashion','film','brand','ad','product','interview','show','sketch','wedding','mv','motion','space','travel','stage','craft','effect','short'];
const HOSTS = ['www.youtube.com', 'vimeo.com', 'www.instagram.com'], MAX_CUTS = 200;

// 앱 껍데기에 부탁하기. 답의 앞 세 글자가 결과 번호다
const real = window.fetch.bind(window);
async function shell(path) { const t = await (await real('/_app/' + path, { headers: { 'x-refroom': '1' }, cache: 'no-store' })).text(); return [Number(t.slice(0, 3)), t.slice(4)]; }
async function net(url, signal) {
  const stop = signal && new Promise((_, no) => { if (signal.aborted) no(signal.reason); signal.addEventListener('abort', () => no(signal.reason)); });
  const [code, text] = await Promise.race([shell('net?u=' + encodeURIComponent(url)), stop].filter(Boolean));
  if (!code) throw new TypeError('연결 실패');
  return new Response(text, { status: code < 200 || [204, 205, 304].includes(code) ? 502 : code });
}
window.fetch = async (u, o = {}) => {
  const url = new URL(u, location.href);
  if (url.origin !== location.origin) return HOSTS.includes(url.hostname) ? net(url.href, o.signal) : real(u, o);
  if (!url.pathname.startsWith('/api/')) return real(u, o);
  let code = 500, d = { error: '저장하지 못했습니다. 다시 시도해 주세요.' };
  try { await ready; [code, d] = await handle(o.method || 'GET', url.pathname.slice(5), url.searchParams, o.body ? JSON.parse(o.body) : {}); } catch (e) { console.error(e); }
  return new Response(JSON.stringify(d), { status: code, headers: { 'content-type': 'application/json' } });
};

// 폰 안의 저장소
const db = new Promise((ok, no) => { const r = indexedDB.open('refroom', 1); r.onupgradeneeded = () => { for (const s of ['kv', 'contis', 'img']) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (name, mode, f) => { const t = (await db).transaction(name, mode), r = f(t.objectStore(name)); return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
const read = (s, k) => store(s, 'readonly', o => o.get(k)), write = (s, k, v) => store(s, 'readwrite', o => o.put(v, k)), drop = (s, k) => store(s, 'readwrite', o => o.delete(k)), every = s => store(s, 'readonly', o => o.getAll());

// 맥에서 온 목록(base)은 그대로 두고, 이 폰에서 바꾼 것(mine)만 따로 적어 합친다
let base = { refs: [], channels: [], blocked: [], at: 0 }, refs = [], chans = [], rev = Date.now(), running = null;
let mine = { refs: [], hidden: [], patch: {}, seen: {}, added: [], left: [], since: {}, lastRun: 0, next: 0, lastDead: 0, lastAdded: 0, failed: 0 };
function merge() {
  const have = new Set(base.refs.map(r => r.id)), gone = new Set(base.blocked), hide = new Set(mine.hidden);
  for (const r of mine.refs) if (have.has(r.id) && r.note) mine.patch[r.id] = { note: r.note, ...mine.patch[r.id] };
  mine.refs = mine.refs.filter(r => !have.has(r.id) && !(r.auto && gone.has(r.id)));
  refs = [...mine.refs, ...base.refs.filter(r => !hide.has(r.id)).map(r => ({ ...r, ...mine.seen[r.id], ...mine.patch[r.id] }))];
  const own = new Set(mine.added.map(c => c.id)), left = new Set(mine.left);
  chans = [...mine.added, ...base.channels.filter(c => !own.has(c.id) && !left.has(c.id))].map(c => ({ ...c, since: Math.max(c.since || 0, mine.since[c.id] || 0) || undefined }));
  rev++;
}
const keep = () => { merge(); return write('kv', 'mine', mine); };
async function loadBase() { const d = await (await real('/_app/data', { headers: { 'x-refroom': '1' }, cache: 'no-store' })).json(); base = { ...base, ...d }; }

const pics = new Map(); // 그림 이름 -> 화면에 쓸 주소
async function showPics(names) { for (const n of names) if (n && !pics.has(n)) { const b = await read('img', n); if (b) pics.set(n, URL.createObjectURL(b)); } }
window.refroom = { pic: n => pics.get(n) || '', back };

const ready = (async () => {
  mine = { ...mine, ...await read('kv', 'mine') }; await loadBase(); merge();
  // 어떤 콘티에서도 쓰지 않는 그림을 정리한다
  const used = new Set((await every('contis')).flatMap(c => c.cuts.map(x => x.img)));
  for (const k of await store('img', 'readonly', o => o.getAllKeys())) if (!used.has(k)) await drop('img', k);
  navigator.storage?.persist?.();
})();

function refresh() {
  return running ??= (async () => {
    const list = structuredClone(chans), { fresh, failed } = await pull(list, refs, [...mine.hidden, ...base.blocked]);
    for (const c of list) if (c.since) mine.since[c.id] = c.since;
    const have = new Set(refs.map(r => r.id)), add = fresh.reverse().filter(r => !have.has(r.id) && !mine.hidden.includes(r.id) && chans.some(c => c.id === r.channel));
    mine.refs = [...add, ...mine.refs];
    if (Date.now() - mine.lastDead > 24 * 3600e3) {
      const copy = refs.map(r => ({ ...r })); await checkDead(copy, 100); copy.forEach((r, i) => { if (r.ck !== refs[i]?.ck) mine.seen[r.id] = { dead: !!r.dead, ck: r.ck }; }); mine.lastDead = Date.now();
    }
    // 연결이 끊겨 실패했으면 한 시간 뒤에 다시 한다
    Object.assign(mine, { lastRun: Date.now(), next: Date.now() + (failed > list.length / 2 ? 3600e3 : EVERY), lastAdded: add.length, failed }); await keep();
  })().finally(() => { running = null; });
}
const status = () => ({ role: 'admin', canLogout: false, channels: chans.map(({ id, name, type, all }) => ({ id, name, type, all })), lastRun: Math.max(mine.lastRun, base.at), lastAdded: mine.lastAdded, failed: mine.failed, running: !!running, rev, curator: base.curator || null, collect: { youtube: false, vimeo: false, err: {}, sources: 0, max: 0 } });

// 맥에서 올린 새 내용 받기. 목록은 바로 합치고, 화면이 바뀌었으면 하던 일이 없을 때 새로 연다
let asked = 0, reload = false, touched = false;
addEventListener('pointerdown', () => { touched = true; }, true);
const idle = () => !document.querySelector('dialog[open]') && !location.hash.startsWith('#conti') && !document.querySelector('#q').value;
async function update(force) {
  if (!force && Date.now() - asked < 600e3) return; asked = Date.now();
  const [code, what] = await shell('update').catch(() => [0, '']); if (code !== 200 || what === 'none') return;
  await loadBase(); merge(); if (what === 'web') { reload = true; if (!touched && idle()) location.reload(); }
}
async function tick() {
  await ready; await update().catch(() => {});
  // 맥에서 최근에 확인한 목록을 받았으면 폰에서 또 확인하지 않는다
  if (navigator.onLine && Date.now() >= Math.max(mine.next, base.at + EVERY)) await refresh().catch(e => console.error(e));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (reload && idle()) return location.reload(); tick(); });
addEventListener('load', () => setTimeout(() => ready.then(() => shell('ready')).then(tick), 500));

// 뒤로 가기: 열린 창, 콘티, 유형 순서로 닫고 더 닫을 것이 없으면 앱을 내린다
function back() {
  const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { d.close(); return true; }
  if (/^#conti\/./.test(location.hash)) { location.hash = '#conti'; return true; }
  if (location.hash.length > 1) { location.hash = ''; return true; }
  if (document.querySelector('#q').value) { document.querySelector('.brand').click(); return true; }
  return false;
}
window.print = async () => { dispatchEvent(new Event('beforeprint')); const [code] = await shell('print?title=' + encodeURIComponent(document.title)).catch(() => [0]); if (code !== 200) dispatchEvent(new Event('afterprint')); };

const total = c => Math.round(c.cuts.reduce((n, x) => n + x.secs, 0) * 10) / 10;
const out = c => ({ id: c.id, title: c.title, ratio: c.ratio, cuts: c.cuts, rev: c.rev, updatedAt: c.updatedAt, owner: '', mine: true });
const save = async c => { c.rev++; c.updatedAt = new Date().toISOString(); await write('contis', c.id, c); };
const no = (code, error) => [code, { error }];
const BADURL = '유튜브, 비메오, 인스타그램 영상 주소를 넣어 주세요.';

async function handle(method, p, q, b) {
  const is = (m, path) => method === m && p === path;
  if (is('GET', 'refs')) return [200, refs];
  if (is('GET', 'trend')) return [200, base.trend || { at: 0, list: [] }];
  if (is('GET', 'status')) return [200, status()];
  if (is('GET', 'me') || is('POST', 'me')) return [200, { name: '나' }];
  if (is('GET', 'lookup')) { const x = await lookup(str(q.get('url'), 500)); return x ? [200, x] : no(400, BADURL); }
  if (is('POST', 'refs')) {
    const x = await lookup(str(b.url, 500)); if (!x) return no(400, BADURL);
    if (!TYPES.includes(b.type)) return no(400, '영상 유형을 골라 주세요.');
    const id = x.platform + (x.account ? '-u-' : '-') + x.vid; if (refs.some(r => r.id === id)) return no(409, '이미 등록된 영상입니다.');
    const title = str(b.title, 200) || x.title; if (!title) return no(400, '제목을 적어 주세요.');
    const { found, status: _, ...v } = x, ref = { id, type: b.type, ...v, title, author: str(b.author, 100) || x.author, note: str(b.note, 2000), addedAt: new Date().toISOString() };
    mine.hidden = mine.hidden.filter(h => h !== id); if (!base.refs.some(r => r.id === id)) mine.refs.unshift(ref); else mine.patch[id] = { note: ref.note, type: ref.type, title };
    await keep(); return [201, ref];
  }
  if (is('POST', 'refresh')) { await update(true).catch(() => {}); await refresh(); return [200, status()]; }
  if (is('POST', 'channels')) {
    if (!TYPES.includes(b.type)) return no(400, '영상 유형을 골라 주세요.');
    const c = await resolveChannel(str(b.url, 500)).catch(() => null); if (!c) return no(400, '채널을 찾지 못했습니다. 유튜브 채널이나 그 채널의 영상 주소를 넣어 주세요.');
    if (chans.some(x => x.id === c.id)) return no(409, '이미 팔로우한 채널입니다.');
    mine.added.unshift({ ...c, type: b.type, all: !!b.all }); mine.left = mine.left.filter(x => x !== c.id); await keep(); return [201, status()];
  }
  let m = p.match(/^channels\/(UC[\w-]{22})$/);
  if (m && method === 'DELETE') { mine.added = mine.added.filter(c => c.id !== m[1]); if (!mine.left.includes(m[1])) mine.left.push(m[1]); await keep(); return [200, status()]; }
  m = p.match(/^refs\/([\w.-]+)$/);
  if (m) {
    const id = m[1], own = mine.refs.find(r => r.id === id); if (!refs.some(r => r.id === id)) return no(404, '영상을 찾을 수 없습니다.');
    if (method === 'PATCH') { const c = { ...('note' in b && { note: str(b.note, 2000) }), ...(TYPES.includes(b.type) && { type: b.type }), ...('tags' in b && { tags: cleanTags(b.tags) }), ...('what' in b && { what: str(b.what, 90) }), ...('why' in b && { why: str(b.why, 90) }) }; if (own) Object.assign(own, c); else mine.patch[id] = { ...mine.patch[id], ...c }; await keep(); return [200, refs.find(r => r.id === id)]; }
    if (method === 'DELETE') { mine.hidden.push(id); mine.refs = mine.refs.filter(r => r !== own); await keep(); return [200, { ok: true }]; }
  }
  return conti(method, p, b);
}
async function conti(method, p, b) {
  if (p === 'contis/templates') return [200, Object.entries(TEMPLATES).map(([id, t]) => ({ id, ...t }))];
  if (p === 'contis' && method === 'GET') {
    const l = (await every('contis')).sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)).map(c => { const { cuts, ...o } = out(c), f = cuts.find(x => x.img) || cuts.find(x => x.ref?.thumb); return { ...o, count: cuts.length, secs: total(c), img: f?.img || null, thumb: f?.img ? null : f?.ref.thumb || null }; });
    await showPics(l.map(c => c.img)); return [200, l];
  }
  if (p === 'contis' && method === 'POST') {
    const from = b.from == null ? null : await read('contis', b.from); if (b.from != null && !from) return no(404, '콘티를 찾을 수 없습니다.');
    const tpl = b.template == null ? null : TEMPLATES[b.template]; if (b.template != null && !tpl) return no(400, '없는 콘티 틀입니다.');
    const c = { id: hex(8), title: str(b.title, 100) || (from ? str(from.title + ' 사본', 100) : tpl ? tpl.name + ' 콘티' : '제목 없는 콘티'), ratio: from?.ratio || tpl?.ratio || '16:9', cuts: from ? from.cuts : tpl ? tpl.cuts.map(cleanCut) : [], rev: 0, createdAt: new Date().toISOString() };
    await save(c); return [201, out(c)];
  }
  const m = p.match(/^contis\/([0-9a-f]{16})(\/cuts|\/images)?$/); if (!m) return no(404, '없는 주소입니다.');
  const c = await read('contis', m[1]), sub = m[2]; if (!c) return no(404, '콘티를 찾을 수 없습니다. 지워졌을 수 있습니다.');
  if (method === 'GET' && !sub) { await showPics(c.cuts.map(x => x.img)); return [200, out(c)]; }
  if (method === 'DELETE' && !sub) { await drop('contis', c.id); return [200, { ok: true }]; }
  if (method === 'PUT' && !sub) {
    if (b.rev !== c.rev) return no(409, '다른 창에서 이 콘티가 바뀌었습니다.');
    if (!Array.isArray(b.cuts) || b.cuts.length > MAX_CUTS) return no(400, `컷은 ${MAX_CUTS}개까지 넣을 수 있습니다.`);
    c.title = str(b.title, 100) || '제목 없는 콘티'; if (RATIOS.includes(b.ratio)) c.ratio = b.ratio; c.cuts = b.cuts.map(cleanCut); await save(c); return [200, { rev: c.rev, updatedAt: c.updatedAt }];
  }
  if (method === 'POST' && sub === '/cuts') {
    const r = refs.find(x => x.id === b.ref); if (!r || r.account) return no(404, '영상을 찾을 수 없습니다.');
    const ref = cleanRef({ ...r, start: b.start, end: b.end });
    if (b.cut != null) { const i = c.cuts.findIndex(x => x.id === b.cut); if (i < 0) return no(404, '그 컷을 찾을 수 없습니다. 콘티를 다시 골라 주세요.'); c.cuts[i].ref = ref; await save(c); return [200, { no: i + 1 }]; }
    if (c.cuts.length >= MAX_CUTS) return no(400, `컷은 ${MAX_CUTS}개까지 넣을 수 있습니다.`);
    c.cuts.push(cleanCut({ ref, secs: ref.end != null ? ref.end - (ref.start ?? 0) : 3 })); await save(c); return [201, { no: c.cuts.length }];
  }
  if (method === 'POST' && sub === '/images') {
    const data = Uint8Array.from(atob(String(b.data ?? '')), x => x.charCodeAt(0)); if (data.length < 100 || data[0] !== 0xff || data[1] !== 0xd8) return no(400, '그림 파일이 아닙니다.');
    const name = hex(12) + '.jpg'; await write('img', name, new Blob([data], { type: 'image/jpeg' })); await showPics([name]); return [201, { img: name }];
  }
  return no(404, '없는 주소입니다.');
}
