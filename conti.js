// 콘티: 영상 구간 담기, 컷 편집, 그림, 이어 보기, 인쇄(PDF)
export function createConti({ $, el, icon, say, colors, api, toast, ago, embed, isAdmin, onLeave, open, enter }) {
  const SHOTS = ['익스트림 와이드', '와이드', '풀샷', '미디엄', '바스트', '클로즈업', '익스트림 클로즈업', '오버 더 숄더', '인서트', '탑뷰'];
  const MOVES = ['고정', '팬', '틸트', '달리 인', '달리 아웃', '줌', '트래킹', '핸드헬드', '짐벌', '드론'];
  const RATIOS = { '16:9': '16 / 9', '9:16': '9 / 16', '1:1': '1 / 1', '2.39:1': '2.39 / 1' };
  const imgSrc = window.refroom?.pic || (n => '/img/' + n); // 폰 앱에서는 그림이 폰 안에 있다
  const box = $('#conti');
  let doc = null, me = null, list = [];
  const r1 = n => Math.round(n * 10) / 10;
  const clock = s => { s = r1(s); const m = Math.floor(s / 60), h = Math.floor(m / 60), x = r1(s % 60), t = String(Math.floor(x)).padStart(2, '0') + (x % 1 ? '.' + Math.round(x % 1 * 10) : ''); return h ? `${h}:${String(m % 60).padStart(2, '0')}:${t}` : `${m}:${t}`; };
  const parse = v => { v = v.trim(); return /^(\d+:){0,2}\d+(\.\d+)?$/.test(v) ? r1(v.split(':').reduce((n, x) => n * 60 + Number(x), 0)) : null; };
  const span = r => r.start == null && r.end == null ? '' : r.end == null ? `${clock(r.start)}부터` : `${clock(r.start ?? 0)}~${clock(r.end)}`;
  const length = d => r1(d.cuts.reduce((n, c) => n + c.secs, 0));
  const duration = s => s < 60 ? `${r1(s)}초` : `${Math.floor(r1(s) / 60)}분 ${r1(r1(s) % 60)}초`;
  const link = r => r.platform === 'youtube' ? `https://www.youtube.com/watch?v=${r.vid}${r.start ? '&t=' + Math.floor(r.start) : ''}` : r.platform === 'vimeo' ? `https://vimeo.com/${r.vid}${r.hash ? '/' + r.hash : ''}` : `https://www.instagram.com/p/${r.vid}/`;
  const btn = (text, onclick, { i, ...props } = {}) => el('button', { type: 'button', className: 'plain', onclick, ...props }, i ? icon(i) : null, text);
  const modal = (label, ...kids) => { const d = el('dialog', { 'aria-label': label }, ...kids); d.addEventListener('close', () => d.remove()); document.body.append(d); open(d); return d; };

  // 유튜브 공식 재생기. 불러오지 못해도 시간을 직접 적어 쓸 수 있다
  let yt;
  const youtube = () => yt ??= new Promise((ok, no) => {
    if (window.YT?.Player) return ok(window.YT);
    window.onYouTubeIframeAPIReady = () => ok(window.YT);
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => { yt = null; no(new Error('유튜브 재생기를 불러오지 못했습니다.')); } }));
  });

  // 지인은 이름과 암호로 구분한다. 접속 주소가 바뀌어도 같은 이름과 암호로 이어서 쓴다
  const whoami = async () => me ??= (await api('me')).name;
  function askName() {
    return new Promise(ok => {
      let name = null;
      const err = el('p', { className: 'err', role: 'alert' });
      const form = el('form', { className: 'sheetform', noValidate: true, onsubmit: async e => {
        e.preventDefault(); err.textContent = ''; const f = form.elements;
        try { name = me = (await api('me', 'POST', { name: f.who.value, pin: f.pin.value })).name; ok(name); d.close(); } catch (x) { err.textContent = x.message; }
      } }, el('h2', {}, '콘티에 쓸 이름'), el('p', {}, '이름과 암호를 정하면 내 콘티를 나만 고칠 수 있습니다. 접속 주소가 바뀌어도 같은 이름과 암호를 넣으면 이어서 쓸 수 있습니다.'),
        el('label', {}, '이름', el('input', { name: 'who', maxLength: 20, autocomplete: 'username' })), el('label', {}, '암호 (4자 이상)', el('input', { name: 'pin', type: 'password', maxLength: 100, autocomplete: 'current-password' })), err,
        el('div', { className: 'actions' }, btn('취소', () => d.close()), el('button', { className: 'primary', type: 'submit' }, '계속')));
      const d = modal('콘티에 쓸 이름', form); d.addEventListener('close', () => ok(name));
    });
  }
  const ready = async () => (await whoami()) || (await askName());

  // 재생 중인 영상에서 시작과 끝을 찍는 칸
  function range(frame, r, init = {}) {
    let player = null, watch;
    const err = el('p', { className: 'err', role: 'alert' });
    const field = (name, v) => el('input', { value: v == null ? '' : clock(v), placeholder: '0:00', inputMode: 'decimal', 'aria-label': name, className: 'time', oninput: () => { err.textContent = ''; } });
    const a = field('시작 시간', init.start), b = field('끝 시간', init.end);
    const mark = f => () => { f.value = clock(player.getCurrentTime()); err.textContent = ''; };
    const nowA = btn('지금을 시작으로', mark(a), { hidden: true, i: 'in' }), nowB = btn('지금을 끝으로', mark(b), { hidden: true, i: 'out' });
    const get = () => {
      const s = a.value.trim() ? parse(a.value) : null, e = b.value.trim() ? parse(b.value) : null;
      if ((a.value.trim() && s == null) || (b.value.trim() && e == null)) { err.textContent = '시간은 0:20처럼 적어 주세요.'; return null; }
      if (e != null && e <= (s ?? 0)) { err.textContent = '끝 시간이 시작 시간보다 뒤여야 합니다.'; return null; }
      return { start: s, end: e };
    };
    const play = btn('구간 재생', () => {
      const g = get(); if (!g) return; clearInterval(watch); player.seekTo(g.start ?? 0, true); player.playVideo();
      if (g.end != null) watch = setInterval(() => { if (!frame.isConnected) return clearInterval(watch); const t = player.getCurrentTime(); if (t >= g.end && t < g.end + 2) { player.pauseVideo(); clearInterval(watch); } }, 100);
    }, { hidden: true, i: 'play' });
    const node = r.platform === 'instagram' ? el('div', {}, err) : el('div', { className: 'range' },
      el('div', { className: 'pt' }, el('label', {}, '시작', a), nowA), el('div', { className: 'pt' }, el('label', {}, '끝', b), nowB), play, err);
    if (r.platform === 'youtube') youtube().then(YT => { if (frame.isConnected) player = new YT.Player(frame, { events: { onReady: () => { for (const x of [nowA, nowB, play]) x.hidden = false; } } }); }).catch(() => {});
    return { node, get };
  }
  const player = (r, at) => { const f = el('iframe', { src: embed(r) + (r.platform === 'youtube' ? `&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${at ? '&start=' + Math.floor(at) : ''}` : r.platform === 'vimeo' && at ? '#t=' + Math.floor(at) + 's' : ''), title: r.title, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' }); f.allowFullscreen = true; return f; };

  // 영상 보기 창 안의 "콘티에 담기"
  function collector(frame, r, close) {
    const pick = el('select', { 'aria-label': '담을 콘티' }), where = el('select', { 'aria-label': '담을 컷' }), msg = el('p', { className: 'said', role: 'status' }), g = range(frame, r);
    const spots = async () => { const id = pick.value, cuts = id ? (await api('contis/' + id)).cuts : []; if (pick.value === id) where.replaceChildren(el('option', { value: '' }, '새 컷으로 추가'), ...cuts.map((c, i) => el('option', { value: c.id }, `${i + 1}번 컷${c.ref ? '의 레퍼런스 바꾸기' : '에 붙이기'}${c.desc ? ': ' + c.desc.slice(0, 24) : ''}`))); };
    pick.addEventListener('change', () => spots().catch(e => { msg.textContent = e.message; }));
    const fill = async on => { const mine = (await api('contis')).filter(c => c.mine); pick.replaceChildren(...mine.map(c => el('option', { value: c.id }, c.title)), el('option', { value: '' }, '새 콘티 만들기')); if (on) pick.value = on; await spots(); };
    fill().catch(e => { msg.textContent = e.message; });
    const go = el('button', { type: 'button', className: 'primary', onclick: async () => {
      const t = g.get(); if (!t) return; go.disabled = true; msg.textContent = '';
      try {
        const had = me; if (!await ready()) return;
        if (had !== me && !pick.value) await fill(); // 방금 이름을 넣었으면 내 콘티가 새로 보인다
        let id = pick.value; if (!id) { id = (await api('contis', 'POST', { title: '' })).id; await fill(id); }
        const cut = where.value || undefined, { no } = await api(`contis/${id}/cuts`, 'POST', { ref: r.id, ...t, cut });
        await spots(); msg.replaceChildren(cut ? `${no}번 컷에 붙였습니다. ` : `${no}번 컷으로 담았습니다. `, el('button', { type: 'button', className: 'link', onclick: () => { close(); show(id); } }, '콘티 열기'));
      } catch (e) { msg.textContent = e.message; } finally { go.disabled = false; msg.scrollIntoView({ block: 'nearest' }); }
    } }, icon('conti'), '콘티에 담기');
    return el('div', { className: 'collect' }, el('h3', {}, '콘티에 담기'), g.node, pick, where, go, msg);
  }

  // 유형별 틀 고르기. 고르면 틀을, 빈 콘티를 고르면 null을, 닫으면 undefined를 준다
  let tpls;
  async function pickTemplate(title, blank) {
    tpls ??= await api('contis/templates');
    return new Promise(ok => {
      const take = v => () => { ok(v); d.close(); };
      const item = (name, info, first, v) => el('button', { type: 'button', className: 'tpl', c: colors[v?.id] || '#c4c4c4', onclick: take(v) }, el('b', {}, icon(colors[v?.id] ? v.id : 'conti'), name), el('span', {}, info), el('small', {}, first));
      const d = modal(title, el('div', { className: 'tpls' }, el('h2', {}, title), el('p', {}, '고른 뒤에 컷을 고치고, 빼고, 더할 수 있습니다. [대괄호]는 작품에 맞게 채울 자리입니다.'),
        el('div', { className: 'tplgrid' }, blank ? item('빈 콘티', '컷 없이 시작', '처음부터 직접 짭니다', null) : null, ...tpls.map(t => item(t.name, `컷 ${t.cuts.length}개, ${duration(length(t))}, ${t.ratio}`, t.cuts.slice(0, 3).map(c => c.desc).join(' / '), t))),
        el('div', { className: 'actions' }, btn('취소', () => d.close()))));
      d.className = 'tplbox'; d.addEventListener('close', () => ok());
    });
  }
  async function addTemplate() {
    try {
      const t = await pickTemplate('틀 컷 추가', false), d = doc; if (!t || !d) return; if (d.cuts.length + t.cuts.length > 200) return toast('컷은 200개까지 넣을 수 있습니다');
      const add = t.cuts.map(c => ({ ...blankCut(), ...c })), was = d.ratio, empty = !d.cuts.length; d.cuts.push(...add); if (empty) d.ratio = t.ratio; touch(); editor(true);
      notice(`${t.name} 틀의 컷 ${add.length}개를 추가했습니다. `, () => { d.cuts = d.cuts.filter(c => !add.includes(c)); if (empty) d.ratio = was; touch(); editor(true); });
    } catch (e) { toast(e.message); }
  }

  // 저장: 고칠 때마다 잠깐 뒤에 저절로
  let timer, saving = null, dirty = false, stuck = false;
  const state = t => { const s = $('#cstate'); if (s) s.textContent = t; };
  const pack = d => ({ title: d.title, ratio: d.ratio, cuts: d.cuts, rev: d.rev });
  const touch = () => { dirty = true; if (stuck) return; state('저장 중'); clearTimeout(timer); timer = setTimeout(flush, 700); const n = $('#csum'); if (n) n.textContent = sum(doc); lengths(); };
  const sum = d => `컷 ${d.cuts.length}개, 총 ${duration(length(d))}`;
  async function flush() {
    clearTimeout(timer); if (saving) { await saving; } if (!dirty || !doc || stuck) return;
    const d = doc; dirty = false;
    saving = (async () => {
      try { const r = await api('contis/' + d.id, 'PUT', pack(d)); Object.assign(d, r); if (d === doc && !dirty) state('저장됨'); }
      catch (e) {
        dirty = true; if (d !== doc) return toast(e.message);
        if (e.status === 409) { stuck = true; $('#cstate').replaceChildren(e.message + ' ', btn('새로 불러오기', () => { dirty = stuck = false; show(d.id); }, { className: 'link' })); }
        else { $('#cstate').replaceChildren('저장하지 못했습니다. ', btn('다시 저장', () => { state('저장 중'); flush(); }, { className: 'link' })); }
      }
    })(); await saving; saving = null;
    if (dirty && d === doc && !stuck && $('#cstate')?.textContent === '저장 중') return flush();
  }
  addEventListener('beforeunload', e => { if (doc && dirty) { flush(); e.preventDefault(); } });

  // 그림: 붙여넣기, 파일, 끌어다 놓기, 그리기
  async function shrink(src) {
    let bmp; try { bmp = src instanceof HTMLCanvasElement ? src : await createImageBitmap(src); } catch { throw new Error('이 그림은 열 수 없습니다. JPG나 PNG로 바꿔 넣어 주세요.'); }
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)), c = el('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) }), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85).split(',')[1];
  }
  async function putImage(cut, src) {
    const d = doc;
    try { const { img } = await api(`contis/${d.id}/images`, 'POST', { data: await shrink(src) }); if (!d.cuts.includes(cut)) return; cut.img = img; if (d === doc) { touch(); redraw(cut); } }
    catch (e) { toast(e.message); }
  }
  const imageIn = dt => [...dt?.files || []].find(f => f.type.startsWith('image/'));
  document.addEventListener('paste', e => {
    const f = imageIn(e.clipboardData); if (!f || !doc?.mine || box.hidden || document.querySelector('dialog[open]')) return;
    const cut = doc.cuts.find(c => c.id === (document.activeElement?.closest?.('.cut')?.dataset.id || picked));
    e.preventDefault(); cut ? putImage(cut, f) : toast('그림을 넣을 컷을 먼저 눌러 주세요');
  });
  let picked = null;
  function draw(cut) {
    const [w, h] = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [1000, 1000], '2.39:1': [1280, 536] }[doc.ratio];
    const c = el('canvas', { width: w, height: h, className: 'pad', 'aria-label': '그림판' }), x = c.getContext('2d', { willReadFrequently: true }), past = [];
    let size = 5, ink = '#191919', on = false;
    const wipe = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); };
    const keep = () => { past.push(x.getImageData(0, 0, w, h)); if (past.length > 20) past.shift(); };
    wipe(); if (cut.img) { const i = new Image(); i.onload = () => { const k = Math.min(w / i.width, h / i.height); x.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); }; i.src = imgSrc(cut.img); }
    const at = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * w / b.width, (e.clientY - b.top) * h / b.height]; };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); keep(); on = true; x.strokeStyle = ink; x.lineWidth = ink === '#fff' ? size * 6 : size; x.lineCap = x.lineJoin = 'round'; x.beginPath(); const p = at(e); x.moveTo(...p); x.lineTo(...p); x.stroke(); };
    c.onpointermove = e => { if (!on) return; for (const q of e.getCoalescedEvents?.() || [e]) x.lineTo(...at(q)); x.stroke(); };
    c.onpointerup = c.onpointercancel = () => { on = false; };
    const tools = [['가는 펜', '#191919', 5], ['굵은 펜', '#191919', 14], ['회색 칠', '#b9b9b9', 40], ['지우개', '#fff', 8]].map(([n, i, s], k) => btn(n, e => { ink = i; size = s; tools.forEach(t => t.setAttribute('aria-pressed', t === e.target)); }, { 'aria-pressed': k === 0 }));
    const d = modal('컷 그리기', el('div', { className: 'draw' }, el('div', { className: 'row' }, ...tools, btn('되돌리기', () => { const p = past.pop(); if (p) x.putImageData(p, 0, 0); }, { i: 'undo' }), btn('모두 지우기', () => { keep(); wipe(); }, { i: 'trash' })), c,
      el('div', { className: 'actions' }, btn('취소', () => d.close()), el('button', { type: 'button', className: 'primary', onclick: async e => { e.target.disabled = true; await putImage(cut, c); d.close(); } }, icon('check'), '그림 넣기'))));
    d.className = 'drawbox';
  }

  // 레퍼런스 구간 다시 보기와 바꾸기
  function openRef(cut) {
    const r = cut.ref, f = player(r, r.start), d = modal(r.title);
    d.id = 'view'; d.className = r.vertical ? 'tall' : '';
    const info = el('div', { className: 'info' }, el('h2', {}, r.title), el('p', {}, r.author), el('a', { href: link(r), target: '_blank', rel: 'noopener' }, icon(r.platform), '원본에서 보기'));
    d.append(el('div', { className: 'v' }, el('div', { className: 'player' }, f), info));
    const t = range(f, r, r);
    if (!doc.mine) { info.append(el('p', {}, span(r))); }
    else info.append(t.node, el('div', { className: 'row' }, r.platform === 'instagram' ? null : btn('구간 바꾸기', () => { const v = t.get(); if (!v) return; Object.assign(r, v); if (v.end != null) cut.secs = Math.max(.5, r1(v.end - (v.start ?? 0))); touch(); redraw(cut); d.close(); }, { i: 'check' }), btn('레퍼런스 떼기', () => { cut.ref = null; touch(); redraw(cut); d.close(); }, { i: 'trash' })));
    info.append(el('div', { className: 'row foot' }, btn('닫기', () => d.close(), { i: 'close' })));
  }

  const picture = (c, big) => c.img ? el('img', { src: imgSrc(c.img), alt: '' }) : c.ref?.thumb ? el('span', { className: 'stand' }, el('img', { src: c.ref.thumb, alt: '' }), el('small', {}, '영상 대표 이미지')) : el('span', { className: 'blank' }, big ? c.desc || '그림 없음' : '그림 없음');
  const redraw = c => { const old = box.querySelector(`.cut[data-id="${c.id}"]`); if (old) old.replaceWith(cutRow(c)); strip(); const n = $('#csum'); if (n) n.textContent = sum(doc); };
  function cutRow(c) {
    const ro = !doc.mine, i = doc.cuts.indexOf(c), row = el('article', { className: 'cut', 'aria-label': `${i + 1}번 컷` }); row.dataset.id = c.id;
    const area = (k, name, hint) => el('label', {}, name, el('textarea', { rows: 2, maxLength: 1000, value: c[k], readOnly: ro, placeholder: ro ? '' : hint, oninput: e => { c[k] = e.target.value; touch(); } }));
    const pick = (k, name, l) => { const f = el('input', { value: c[k], maxLength: 40, readOnly: ro, oninput: e => { c[k] = e.target.value; touch(); } }); if (!ro) f.setAttribute('list', l); return el('label', {}, name, f); };
    const move = by => { const j = i + by; if (j < 0 || j >= doc.cuts.length) return; doc.cuts.splice(i, 1); doc.cuts.splice(j, 0, c); touch(); drawCuts(); const b = box.querySelector(`.cut[data-id="${c.id}"] .${by < 0 ? 'up' : 'down'}`); (b.disabled ? b.parentNode.querySelector('button:enabled') : b).focus(); };
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (file.files[0]) putImage(c, file.files[0]); file.value = ''; } });
    const no = el('span', { className: 'no', draggable: !ro, title: ro ? '' : '끌어서 순서 바꾸기' }, String(i + 1));
    no.addEventListener('dragstart', e => { e.dataTransfer.setData('text/cut', c.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setDragImage(row, 20, 20); });
    const pic = el('div', { className: 'pic', tabIndex: ro ? -1 : 0 }, picture(c)); pic.style.aspectRatio = RATIOS[doc.ratio];
    if (!ro) {
      pic.setAttribute('aria-label', `${i + 1}번 컷 그림. 여기를 누르고 캡처를 붙여넣을 수 있습니다`); row.addEventListener('focusin', () => { picked = c.id; });
      row.addEventListener('dragover', e => { e.preventDefault(); row.classList.add('over'); }); row.addEventListener('dragleave', e => { if (!row.contains(e.relatedTarget)) row.classList.remove('over'); });
      row.addEventListener('drop', e => {
        e.preventDefault(); row.classList.remove('over'); const f = imageIn(e.dataTransfer); if (f) return putImage(c, f);
        const from = doc.cuts.findIndex(x => x.id === e.dataTransfer.getData('text/cut')), to = doc.cuts.indexOf(c); if (from < 0 || from === to) return;
        const [x] = doc.cuts.splice(from, 1); doc.cuts.splice(to, 0, x); touch(); drawCuts();
      });
    }
    const secs = el('input', { type: 'number', min: .5, max: 600, step: .5, value: c.secs, readOnly: ro, inputMode: 'decimal', oninput: e => { const n = Number(e.target.value); if (n >= .5 && n <= 600) { c.secs = r1(n); touch(); } }, onchange: e => { e.target.value = c.secs; } });
    row.append(el('div', { className: 'side' }, no, ...ro ? [] : [btn('위로', () => move(-1), { className: 'up', disabled: i === 0, i: 'up' }), btn('아래로', () => move(1), { className: 'down', disabled: i === doc.cuts.length - 1, i: 'down' })]),
      el('div', { className: 'left' }, pic, ro ? null : el('div', { className: 'pics' }, btn('사진', () => file.click(), { className: 'link', i: 'photo' }), btn('그리기', () => draw(c), { className: 'link', i: 'pen' }), c.img ? btn('그림 빼기', () => { c.img = null; touch(); redraw(c); }, { className: 'link', i: 'trash' }) : el('span', {}, '캡처 붙여넣기 가능'), file)),
      el('div', { className: 'texts' }, area('desc', '화면', '무엇이 보이는지, 인물이 무엇을 하는지'), area('line', '대사·자막', '대사, 내레이션, 자막, 효과음'), c.ref ? btn(['레퍼런스', span(c.ref), c.ref.title].filter(Boolean).join(' '), () => openRef(c), { className: 'refchip', i: c.ref.platform }) : null),
      el('div', { className: 'specs' }, pick('shot', '샷', 'shots'), pick('move', '카메라', 'moves'), el('label', {}, '길이(초)', secs),
        ro ? null : el('div', { className: 'pics' }, btn('컷 복제', () => { doc.cuts.splice(i + 1, 0, { ...structuredClone(c), id: newId() }); touch(); drawCuts(); }, { className: 'link', i: 'copy' }), btn('컷 삭제', () => { doc.cuts.splice(i, 1); touch(); drawCuts(); undo(c, i); }, { className: 'link', i: 'trash' }))));
    return row;
  }
  const newId = () => Math.random().toString(36).slice(2, 14);
  function notice(text, back) { const d = doc, u = $('#undo'); clearTimeout(u.t); u.replaceChildren(text, btn('되돌리기', () => { u.hidden = true; if (d === doc) back(); }, { className: 'link' })); u.hidden = false; u.t = setTimeout(() => { u.hidden = true; }, 10000); }
  const undo = (c, i) => notice(`${i + 1}번 컷을 삭제했습니다. `, () => { doc.cuts.splice(i, 0, c); touch(); drawCuts(); });
  const blankCut = () => ({ id: newId(), img: null, desc: '', line: '', shot: '', move: '', secs: 3, ref: null });
  // 컷 길이대로 이어 붙인 띠. 전체 호흡을 한눈에 보고, 누르면 그 컷으로 간다
  function strip() {
    const s = $('#cstrip'); if (!s) return; s.hidden = !doc.cuts.length;
    s.replaceChildren(...doc.cuts.map((c, i) => { const src = c.img ? imgSrc(c.img) : c.ref?.thumb; return el('button', { type: 'button', className: src ? 'has' : '', title: `${i + 1}번 컷, ${c.secs}초`, 'aria-label': `${i + 1}번 컷으로 가기, ${c.secs}초`, onclick: () => box.querySelectorAll('.cut')[i].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }) }, src ? el('img', { src, alt: '' }) : null, el('span', {}, String(i + 1))); })); lengths();
  }
  const lengths = () => { const s = $('#cstrip'); if (s && doc && s.childElementCount === doc.cuts.length) doc.cuts.forEach((c, i) => { s.children[i].style.flexGrow = c.secs; }); };
  function drawCuts() {
    strip();
    $('#cuts').replaceChildren(...doc.cuts.length ? doc.cuts.map(cutRow) : [el('p', { className: 'empty' }, doc.mine ? '아직 컷이 없습니다. 영상을 보다가 콘티에 담기를 누르거나, 아래에서 빈 컷이나 유형별 틀을 추가하세요.' : '아직 컷이 없습니다.')]);
  }

  // 이어 보기: 컷 길이대로 그림이나 레퍼런스 구간을 차례로 보여준다
  function playAll() {
    const cuts = doc.cuts, ratio = RATIOS[doc.ratio]; let i = 0, t = 0, last = 0, on = true, ok = true, raf, wait, real = false, P = null, made = null;
    const still = el('div', { className: 'still' }), film = el('div', { className: 'film', hidden: true }), stage = el('div', { className: 'stage' }, still, film); stage.style.aspectRatio = ratio; stage.style.setProperty('--r', ratio.split(' / ').reduce((a, b) => a / b));
    const cap = el('p', { className: 'cap' }), info = el('p', { className: 'meta' }), clockEl = el('span'), bars = cuts.map((c, k) => { const b = el('button', { type: 'button', 'aria-label': `${k + 1}번 컷으로`, onclick: () => to(k) }, el('i')); b.style.flex = c.secs; return b; });
    const face = (i, t) => toggle.replaceChildren(icon(i), t);
    const toggle = btn('멈춤', () => { on = !on; face(on ? 'pause' : 'play', on ? '멈춤' : '재생'); if (real && ok && P) on ? P.playVideo() : P.pauseVideo(); }, { i: 'pause' });
    const usable = c => real && c.ref?.platform === 'youtube';
    const clip = c => P.loadVideoById({ videoId: c.ref.vid, startSeconds: (c.ref.start ?? 0) + (t || 0), ...(c.ref.end != null && { endSeconds: c.ref.end }) });
    const fallback = () => { clearTimeout(wait); ok = true; film.hidden = true; still.hidden = false; P?.pauseVideo?.(); };
    async function to(k) {
      if (k >= cuts.length) { on = false; face('undo', '처음부터'); toggle.onclick = null; t = cuts[i].secs; paint(); return ended = true; }
      ended = false; i = Math.max(0, k); t = 0; const c = cuts[i]; clearTimeout(wait);
      if (!on) { on = true; face('pause', '멈춤'); }
      still.replaceChildren(picture(c, true)); cap.textContent = c.line; info.textContent = [`${i + 1}번 컷`, c.shot, c.move, c.desc].filter(Boolean).join(', ');
      if (!usable(c)) return fallback();
      ok = false; still.hidden = false; film.hidden = true; wait = setTimeout(fallback, 8000);
      try { await (made ??= youtube().then(YT => new Promise(done => { const spot = el('div'); film.append(spot); film.hidden = false; P = new YT.Player(spot, { width: '100%', height: '100%', playerVars: { controls: 0, playsinline: 1, rel: 0, disablekb: 1, origin: location.origin }, events: { onReady: () => { P.mute(); done(); }, onError: fallback,
        onStateChange: e => { if (e.data === 1 && !ok && usable(cuts[i])) { clearTimeout(wait); ok = true; film.hidden = false; still.hidden = true; if (!on) P.pauseVideo(); } else if (e.data === 0 && ok && on && usable(cuts[i]) && t < cuts[i].secs - .2) P.seekTo(cuts[i].ref.start ?? 0, true); } } }); }))); } catch { made = null; return fallback(); }
      if (cuts[i] === c && !ok && d.isConnected) { film.hidden = false; clip(c); }
    }
    let ended = false;
    toggle.addEventListener('click', () => { if (ended) to(0); });
    const paint = () => { bars.forEach((b, k) => { b.firstChild.style.width = (k < i ? 100 : k > i ? 0 : Math.min(100, t / cuts[i].secs * 100)) + '%'; }); clockEl.textContent = `${clock(cuts.slice(0, i).reduce((n, c) => n + c.secs, 0) + Math.min(t, cuts[i].secs))} / ${clock(length(doc))}`; };
    const tick = now => { if (on && ok && last) t += Math.min(1, (now - last) / 1000); last = now; if (on && t >= cuts[i].secs) to(i + 1); paint(); raf = requestAnimationFrame(tick); };
    const mode = [['그림으로', false], ['레퍼런스로', true]].map(([n, v]) => btn(n, () => { real = v; mode.forEach((m, k) => m.setAttribute('aria-pressed', !!k === v)); to(i); }, { 'aria-pressed': !v }));
    const d = modal('이어 보기', el('div', { className: 'play' }, stage, cap, info, el('div', { className: 'bars' }, ...bars), el('div', { className: 'row' }, btn('이전 컷', () => to(i - 1), { i: 'prev' }), toggle, btn('다음 컷', () => { if (i < cuts.length - 1) to(i + 1); }, { i: 'next' }), clockEl, cuts.some(c => c.ref?.platform === 'youtube') ? el('span', { className: 'row modes' }, ...mode) : null, btn('닫기', () => d.close(), { i: 'close' }))));
    d.className = 'playbox'; d.addEventListener('close', () => { cancelAnimationFrame(raf); clearTimeout(wait); P?.destroy?.(); }); to(0); raf = requestAnimationFrame(tick);
  }

  // 인쇄용 표. 브라우저의 인쇄 창에서 PDF로 저장한다
  let withRef = true;
  function sheet() {
    if (!doc) return; const cell = (name, v) => v ? el('p', {}, el('b', {}, name), v) : null;
    $('#sheet').replaceChildren(el('header', {}, el('h1', {}, doc.title), el('p', {}, [doc.owner, sum(doc), '화면비 ' + doc.ratio, new Date(doc.updatedAt).toLocaleDateString('ko-KR')].filter(Boolean).join(', '))),
      el('table', { className: doc.ratio === '9:16' ? 'slim' : '' }, el('thead', {}, el('tr', {}, ...['컷', '그림', '화면', '대사·자막', '샷·카메라', '길이'].map(t => el('th', {}, t)))), el('tbody', {}, ...doc.cuts.map((c, i) => {
        const p = el('div', { className: 'pic' }, picture(withRef || c.img ? c : { ...c, ref: null })); p.style.aspectRatio = RATIOS[doc.ratio];
        return el('tr', {}, el('td', {}, String(i + 1)), el('td', {}, p), el('td', {}, el('p', {}, c.desc), withRef && c.ref ? el('p', { className: 'src' }, '레퍼런스: ', el('a', { href: link(c.ref) }, c.ref.title), ' ' + span(c.ref)) : null), el('td', {}, c.line), el('td', {}, cell('', c.shot), cell('', c.move)), el('td', {}, `${c.secs}초`));
      }))));
  }
  addEventListener('beforeprint', () => { if (doc && !box.hidden) { sheet(); document.body.classList.add('printing'); } });
  addEventListener('afterprint', () => document.body.classList.remove('printing'));
  async function print() {
    await flush(); sheet(); await Promise.all([...$('#sheet').querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    const t = document.title; document.title = doc.title; window.print(); document.title = t;
  }

  function editor(again) { // again: 고치던 내용을 둔 채 화면만 다시 그린다
    const ro = !doc.mine; let armed = false; if (!again) { stuck = false; dirty = false; }
    const title = el('input', { className: 'ctitle', value: doc.title, maxLength: 100, readOnly: ro, 'aria-label': '콘티 제목', oninput: e => { doc.title = e.target.value; touch(); } });
    const ratio = el('select', { 'aria-label': '화면비', disabled: ro, onchange: e => { doc.ratio = e.target.value; touch(); drawCuts(); } }, ...Object.keys(RATIOS).map(k => el('option', { value: k, selected: k === doc.ratio }, k)));
    const check = el('input', { type: 'checkbox', checked: withRef, onchange: e => { withRef = e.target.checked; } });
    const del = btn('콘티 삭제', async () => { if (!armed) { armed = true; say(del, '정말 삭제'); return; } try { dirty = false; await api('contis/' + doc.id, 'DELETE'); doc = null; toast('콘티를 삭제했습니다'); show(); } catch (e) { toast(e.message); } }, { i: 'trash' });
    const copy = btn(ro ? '내 콘티로 복사' : '사본 만들기', async () => { try { await flush(); if (!await ready()) return; const c = await api('contis', 'POST', { from: doc.id }); toast('복사했습니다'); show(c.id); } catch (e) { toast(e.message); } }, { i: 'copy' });
    const some = f => () => doc.cuts.length ? f() : toast('컷을 먼저 추가해 주세요');
    box.replaceChildren(btn('콘티 목록', () => show(), { className: 'link back', i: 'back' }), el('div', { className: 'chead' }, title, el('div', { className: 'row' }, el('button', { type: 'button', className: 'primary', onclick: some(playAll) }, icon('play'), '이어 보기'), btn('PDF로 저장', some(print), { i: 'pdf' }))),
      el('div', { className: 'csub' }, el('span', { id: 'csum' }, sum(doc)), el('span', { id: 'cstate', role: 'status' }, ro ? `${doc.owner}님의 콘티, 보기만 할 수 있습니다` : again ? '저장 중' : '저장됨'), el('label', {}, '화면비', ratio), el('label', {}, check, 'PDF에 레퍼런스 넣기')),
      el('div', { id: 'cstrip', role: 'group', 'aria-label': '컷 길이 띠' }), el('div', { id: 'cuts' }), el('p', { id: 'undo', hidden: true, role: 'status' }), el('div', { className: 'row cfoot' }, ro ? null : btn('빈 컷 추가', () => { doc.cuts.push(blankCut()); touch(); drawCuts(); box.querySelector('.cut:last-child textarea').focus(); }, { i: 'plus' }), ro ? null : btn('틀 컷 추가', addTemplate, { i: 'template' }), copy, ro && !isAdmin() ? null : del),
      el('datalist', { id: 'shots' }, ...SHOTS.map(s => el('option', { value: s }))), el('datalist', { id: 'moves' }, ...MOVES.map(s => el('option', { value: s }))));
    drawCuts();
  }
  function shelf() {
    const tile = c => { const pic = el('span', { className: 'pic' }, picture({ img: c.img, ref: c.thumb ? { thumb: c.thumb } : null })); return el('article', { className: 'card' }, el('button', { type: 'button', className: 'open', onclick: () => show(c.id) }, pic, el('span', { className: 't' }, c.title), el('span', { className: 'a' }, [c.mine ? '' : c.owner, `컷 ${c.count}개`, duration(c.secs), ago(c.updatedAt)].filter(Boolean).join(', ')))); };
    const mine = list.filter(c => c.mine), rest = list.filter(c => !c.mine);
    const group = (n, l) => l.length ? el('section', {}, el('header', {}, el('h2', {}, n)), el('div', { className: 'grid' }, ...l.map(tile))) : null;
    const make = el('button', { type: 'button', className: 'primary', onclick: async () => { try { if (!await ready()) return; const t = await pickTemplate('새 콘티', true); if (t === undefined) return; const c = await api('contis', 'POST', { title: '', template: t?.id }); await show(c.id); box.querySelector('.ctitle').select(); } catch (e) { toast(e.message); } } }, icon('plus'), '새 콘티');
    box.replaceChildren(el('div', { className: 'bar' }, el('h1', {}, '콘티'), make), ...[me && !isAdmin() ? el('p', { className: 'csub' }, `${me} 이름으로 쓰는 중`, btn('이름 바꾸기', async () => { if (await askName()) show(); }, { className: 'link' })) : !me ? el('p', { className: 'csub' }, '전에 만든 콘티가 있다면', btn('내 이름 넣기', async () => { if (await askName()) show(); }, { className: 'link' })) : null,
      group('내 콘티', mine), group('다른 사람의 콘티', rest), list.length ? null : el('p', { className: 'empty' }, '아직 콘티가 없습니다. 새 콘티를 만들거나, 영상을 보다가 콘티에 담기를 눌러 시작하세요.')].filter(Boolean));
  }
  async function show(id) {
    if (doc) { await flush(); if (dirty && !confirm('아직 저장하지 못한 내용이 있습니다. 그래도 나갈까요?')) return; }
    onLeave(id ? 'conti/' + id : 'conti'); doc = null; dirty = false; picked = null; box.replaceChildren(el('p', { className: 'empty' }, '불러오는 중'));
    try { await whoami(); if (id) { doc = await api('contis/' + id); editor(); } else { list = await api('contis'); shelf(); } }
    catch (e) { box.replaceChildren(el('p', { className: 'empty' }, e.message + ' ', btn('콘티 목록', () => show(), { className: 'link' }))); }
    scrollTo(0, 0); enter(box, id ? 28 : 0, id ? 0 : 14);
  }
  async function leave() { if (!doc) return true; await flush(); if (dirty && !confirm('아직 저장하지 못한 내용이 있습니다. 그래도 나갈까요?')) return false; doc = null; dirty = false; return true; }
  return { show, leave, collector, player };
}
