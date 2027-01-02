import { createConti } from '/conti.js';
import { finder, fresh, tagsOf, countTags, known, hashes, has } from '/search.js';
import { icon, art } from '/icons.js';
import { enter, pop, roll, spot, glide, open, openFrom, toast } from '/motion.js';
// 유형마다 편집 프로그램의 클립 라벨처럼 색을 하나씩 준다
const TYPES = { reel:['숏폼 스케치','#35c5a0'], fashion:['패션 숏폼','#f07aa8'], film:['감성 필름','#f4bcae'], brand:['브랜드필름','#8d9bff'], ad:['광고','#ff7f6b'], product:['제품','#e6cd4c'], interview:['인터뷰','#4fb4e8'], show:['예능·음식','#f2cf5b'], sketch:['스케치','#7cc36a'],
  wedding:['웨딩','#dba9ef'], mv:['뮤직비디오','#b48af7'], motion:['모션그래픽','#41c9d6'], space:['공간','#cdb28c'], travel:['여행 다큐','#a9cf5a'], stage:['공연','#e2905f'], craft:['촬영·조명','#a9b6c6'], effect:['편집·이펙트','#e07be0'], short:['숏폼','#f2a541'] };
// 화면에서 고르는 주제: 이름, 그림, 들어갈 영상, 이름만 봐도 아는 태그, 처음 열 때 보는 방식, 먼저 보여줄 태그
// 쇼츠는 엉뚱한 곳에 섞이지 않게 한다. 음식은 음식에만, 행사는 행사에만, 패션·화장품·주얼리 브랜드가 올린 것은 브랜드필름에도 넣는다
const food = r => has(r, '음식'), any = (r, l) => l.some(t => has(r, t)), clip = (r, ...tags) => !!r.vertical && r.type === 'short' && !food(r) && any(r, tags), said = (r, re) => !!r.vertical && r.type === 'short' && !food(r) && re.test(r.title + ' ' + r.author);
const near = (type, ...tags) => r => r.type === type || clip(r, ...tags);
const HOUSE = /loewe|jacquemus|gucci|bottega|celine|north face|^zara|^cos$|margiela|miu miu|dior|chanel|burberry|balenciaga|prada|new ?balance|뉴발란스|^nike|나이키|^coach|cartier|omega|tag heuer|van cleef|tiffany|bulgari|bvlgari|rolex|herm[eè]s|louis vuitton|saint laurent|fendi|valentino|chlo[eé]|kenzo|gentle monster|tamburins|탬버린즈|nonfiction|논픽션|a[eē]sop|이솝|jo malone|sulwhasoo|설화수|^hera|헤라|shiseido|資生堂|lanc[oô]me|laneige|라네즈|innisfree|이니스프리|est[eé]e lauder|maybelline|l'or[eé]al|dyson/i;
// 한국 대기업이 올린 광고와 제품 영상, 제목에 브랜드필름이라고 적힌 영상은 원래 주제와 브랜드필름 양쪽에 나온다
const CORP = /네이버|naver|카카오|kakao|삼성|samsung|^lg|lg전자|현대(?!무용)|hyundai|제네시스|genesis|기아|\bkia\b|^sk(?![a-z])|롯데|lotte|포스코|posco|한화|hanwha|대한항공|korean air|아모레|토스|^toss|^kt\b|신한|두산|효성|gs칼텍스|쿠팡|당근|우아한형제들/i;
const alsoBrand = r => !r.account && ['ad', 'product', 'interview', 'film', 'motion', 'space', 'travel', 'effect'].includes(r.type) && (CORP.test(r.author || '') || /브랜드 ?(?:필름|다큐)|brand film|현대모비스/i.test(r.title));
const TOPICS = {
  food: ['음식', 'food', food, ['푸드필름'], 'tall'], wedding: ['웨딩', 'wedding', r => near('wedding', '웨딩')(r) || said(r, /신부|신랑|결혼|예식|본식|필름나무|onemore film/i)], event: ['행사 스케치', 'sketch', r => r.type === 'sketch' || r.type === 'reel'], fashion: ['패션', 'fashion', near('fashion', '패션')],
  brand: ['브랜드필름', 'brand', r => !food(r) && (r.type === 'brand' || alsoBrand(r) || !!r.vertical && r.type !== 'reel' && !has(r, '스케치') && HOUSE.test(r.author || '')), ['브랜드콘텐츠'], '', ['패션', '뷰티', '주얼리·시계']], ad: ['광고', 'ad', r => near('ad', '광고', 'TV광고', 'CGI광고', '바이럴', '마케팅')(r) || said(r, /광고|red bull|bose/i)], product: ['제품', 'product', near('product', '제품영상', '테크', '카메라·렌즈', '드론', '자동차')], film: ['감성 필름', 'film', near('film', '감성', '인물', '스냅')],
  mv: ['뮤직비디오', 'mv', near('mv', '뮤직비디오')], interview: ['인터뷰', 'interview', near('interview', '인터뷰')], effect: ['편집·이펙트', 'effect', near('effect', '이펙트', '합성·VFX')], motion: ['모션그래픽', 'motion', near('motion', '모션그래픽', '애니메이션')],
  craft: ['촬영·조명', 'craft', near('craft', '촬영기법', '메이킹')], stage: ['공연', 'stage', r => near('stage', '공연', '무용·발레', '오케스트라')(r) || said(r, /국립극장|아시아문화전당|안무/)], space: ['공간', 'space', near('space', '공간', '인테리어', '건축')], travel: ['여행 다큐', 'travel', near('travel', '여행', '자연·아웃도어')],
  show: ['예능·토크', 'show', r => r.type === 'show' ? !food(r) : clip(r, '스케치코미디', '편의점', '토스', '토크쇼')], shorts: ['쇼츠 모음', 'short', r => !!r.vertical], insta: ['인스타그램', 'insta', r => !!r.account], all: ['전체 보기', 'all', () => true] };
const topicOf = r => food(r) && (r.type === 'short' || r.type === 'show' || r.type === 'brand') ? 'food' : r.type === 'reel' || r.type === 'sketch' ? 'event' : TOPICS[r.type] ? r.type : Object.keys(TOPICS).find(k => !['shorts', 'insta', 'all'].includes(k) && TOPICS[k][2](r)) || 'shorts';
const PLATFORMS = { all:'전체', youtube:'유튜브', vimeo:'비메오', instagram:'인스타그램' };
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k === 'c' ? n.style.setProperty('--c', v) : k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.filter(k => k != null)); return n;
};
for (const n of document.querySelectorAll('[data-i]')) n.prepend(icon(n.dataset.i));
// 단추의 글자만 바꾸고 아이콘은 둔다
const say = (b, t) => { b.lastChild.data = t; };
let refs = [], stat = null, trend = { at: 0, list: [] }, rising = { by: 'day', type: '' }, bin = 'home', form = '', pick = '', platform = 'all', query = '', from = 'home', allTags = false;
async function api(path, method = 'GET', data) {
  let r; try { r = await fetch('/api/' + path, { method, headers: { 'content-type': 'application/json' }, body: data && JSON.stringify(data) }); }
  catch { throw new Error('서버에 연결할 수 없습니다. 서버가 켜져 있는지 확인해 주세요.'); }
  if (r.status === 401) location.reload();
  const d = await r.json(); if (!r.ok) throw Object.assign(new Error(d.error), { status: r.status }); return d;
}
// 저장 목록은 보는 사람마다 다르므로 각자의 브라우저에 둔다
let saves; try { saves = new Set(JSON.parse(localStorage.saves || '[]')); } catch { saves = new Set(); }
const admin = () => stat?.role === 'admin';
const ago = t => { const m = (Date.now() - new Date(t)) / 6e4; return m < 1 ? '방금' : m < 60 ? `${m | 0}분 전` : m < 1440 ? `${m / 60 | 0}시간 전` : m < 43200 ? `${m / 1440 | 0}일 전` : m < 525600 ? `${m / 43200 | 0}개월 전` : `${m / 525600 | 0}년 전`; };
const matches = r => !r.dead && (platform === 'all' || r.platform === platform);
// 많은 영상을 한꺼번에 그리지 않고, 아래로 내려가면 이어서 보여준다
const STEP = 60; let shown = STEP, watcher;
function pages(g, rest) {
  if (!rest.length) return g;
  const end = el('div', { className: 'more' }, el('button', { className: 'plain', onclick: () => add() }, '더 보기'));
  const add = () => { const l = rest.splice(0, STEP); shown += l.length; g.append(...l.map(card)); if (!rest.length) { watcher.disconnect(); end.remove(); } };
  watcher = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { watcher.unobserve(end); add(); if (rest.length) requestAnimationFrame(() => watcher.observe(end)); } }, { rootMargin: '900px' });
  watcher.observe(end); return el('div', {}, g, end);
}
const inBin = (r, b) => b === 'saved' ? saves.has(r.id) : b === 'new' ? isNew(r) : b === 'picks' ? r.by === 'curator' : !!TOPICS[b]?.[2](r);

const shown1 = new Set(); // 이미 화면에 나온 그림
function card(r) {
  const tag = el('span', { className: 'tag' }, art(TOPICS[topicOf(r)][1]), name(r)), shot = el('span', { className: 'shot' });
  if (r.thumb) {
    // 유튜브 세로 영상은 세로 대표 이미지가 따로 있고, 없으면 가로 이미지를 쓴다
    let still = r.vertical && r.platform === 'youtube' ? `https://i.ytimg.com/vi/${r.vid}/oar2.jpg` : r.thumb;
    const img = el('img', { loading: 'lazy', src: still, alt: '', draggable: false }); shot.append(img); if (!shown1.has(still)) { img.className = 'wait'; const on = () => { shown1.add(still); img.className = ''; }; img.addEventListener('load', on); img.addEventListener('error', on); } if (still !== r.thumb) { const back = () => { if (still !== r.thumb) img.src = still = r.thumb; }; img.addEventListener('error', back); img.addEventListener('load', () => { if (img.naturalWidth <= 120) back(); }); } // 없는 이미지는 120px짜리 회색 그림으로 온다
    if (r.platform === 'youtube') {
      // 마우스 위치에 따라 영상 앞·중간·뒤 장면을 보여준다
      const frames = [1, 2, 3].map(n => `https://i.ytimg.com/vi/${r.vid}/hq${n}.jpg`), head = el('b'); let loaded; shot.append(head);
      shot.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        loaded ??= frames.map(src => { const i = new Image(); i.src = src; return i; });
        const box = shot.getBoundingClientRect(), x = Math.min(.999, Math.max(0, (e.clientX - box.left) / box.width)), f = loaded[Math.floor(x * 3)];
        shot.classList.add('scrub'); head.style.left = x * 100 + '%'; if (f.complete && f.naturalWidth && img.src !== f.src) img.src = f.src;
      });
      shot.addEventListener('pointerleave', () => { shot.classList.remove('scrub'); img.src = still; });
    }
  } else shot.append(el('span', { className: 'none' }, PLATFORMS[r.platform] + '에서 가져온 영상'));
  const save = el('button', { className: 'save', 'aria-pressed': saves.has(r.id), 'aria-label': `${r.title} 저장`, title: '저장', onclick: () => toggle(r) }, icon('marker'));
  save.dataset.id = r.id;
  if (r.account) return el('article', { className: 'card' }, el('div', { className: 'feed' }, el('iframe', { loading: 'lazy', src: embed(r), title: `${r.title} 최신 게시물` })),
    el('button', { className: 'open', onclick: () => view(r) }, tag, el('span', { className: 't' }, r.title), r.what ? el('span', { className: 'what' }, r.what) : null, el('span', { className: 'a' }, r.author)), save);
  return el('article', { className: 'card' },
    el('button', { className: 'open', onclick: () => view(r, shot) }, shot, tag, el('span', { className: 't' }, r.title), r.what ? el('span', { className: 'what' }, r.what) : null, el('span', { className: 'a' }, (r.author || PLATFORMS[r.platform]) + (r.publishedAt ? ', ' + ago(r.publishedAt) : ''))), save);
}
// 해시태그를 누르면 주제를 가리지 않고 그 태그가 달린 영상을 모은다
const hash = (t, props = {}, ...kids) => el('button', { className: 'ht', onclick: () => pickTag(t), ...props }, '#' + t, ...kids);
function pickTag(t) {
  if ($('#view').open) $('#view').close();
  if (!query) from = bin === 'conti' ? 'home' : bin;
  $('#q').value = '#' + t; query = $('#q').value.toLowerCase(); bin = 'all'; platform = 'all'; form = pick = ''; allTags = false; shown = STEP;
  move('tag/' + encodeURIComponent(t)); render(); scrollTo(0, 0); enter($('#list'), 28); enter($('#heading'), 28);
}
function toggle(r) {
  saves.has(r.id) ? saves.delete(r.id) : saves.add(r.id);
  try { localStorage.saves = JSON.stringify([...saves]); } catch {}
  const on = saves.has(r.id);
  if (bin === 'saved') render(); else { drawBins(); document.querySelectorAll('.save').forEach(b => { if (b.dataset.id === r.id) { b.setAttribute('aria-pressed', on); if (on) pop(b.firstChild); } }); }
  if (on) pop($('#tabs [data-k=saved] .i'));
  toast(on ? '저장했습니다' : '저장을 취소했습니다');
}

// 가장 최근에 영상이 들어온 날의 영상
const dayOf = t => new Date(t).toDateString();
let newDay = ''; const isNew = r => dayOf(r.addedAt) === newDay;
function drawBins() {
  const live = refs.filter(r => !r.dead), saved = live.filter(r => saves.has(r.id)).length, last = live.reduce((m, r) => r.addedAt > m ? r.addedAt : m, ''); newDay = last ? dayOf(last) : '';
  const tabs = $('#tabs'), was = spot(tabs), before = tabs.querySelector('[aria-pressed=true]');
  if (!tabs.childElementCount) for (const [k, n, i] of [['home', '홈', 'home'], ['trend', '요즘 뜨는', 'trend'], ['conti', '콘티', 'conti'], ['saved', '저장', 'marker']]) { const b = el('button', { onclick: () => k === 'conti' ? conti.show() : go(k) }, icon(i), n, k === 'saved' ? el('small') : null); b.dataset.k = b.dataset.n = k; tabs.append(b); }
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.k === group(bin)); tabs.querySelector('small').textContent = saved || '';
  glide(tabs, was); const now = tabs.querySelector('[aria-pressed=true]'); if (before && now !== before) pop(now.querySelector('.i'));
  const home = bin === 'home' && !query, box = $('#bins'); box.hidden = !home; if (!home || !refs.length) return;
  // 오늘 새 영상이 들어온 주제에는 점을 찍는다
  const today = newDay === new Date().toDateString() ? live.filter(isNew) : [];
  box.replaceChildren(...Object.entries(TOPICS).map(([k, [n, i]]) => { const dot = k !== 'all' && today.some(r => inBin(r, k)); return el('button', { onclick: () => go(k) }, art(i), el('span', {}, n, dot ? el('i', { role: 'img', 'aria-label': '오늘 새 영상 있음' }) : null)); }));
}
const group = b => ['conti', 'saved', 'trend'].includes(b) ? b : 'home', settle = () => enter($('#list'), 0, 12);
function render() { const was = spot($('#platforms')); draw(); if (bin !== 'conti') glide($('#platforms'), was); }
function draw() {
  drawBins(); drawWho(); $('#add').hidden = !admin(); const board = bin === 'conti', home = bin === 'home' && !query;
  document.body.dataset.page = board ? 'conti' : home ? 'home' : 'in'; $('#conti').hidden = !board; $('#main').hidden = $('#seek').hidden = board; $('#hero').hidden = !home; if (board) return;
  watcher?.disconnect(); $('#top').hidden = $('#platforms').hidden = home; $('#hash').hidden = true; $('#status').hidden = !home;
  if (home) return drawHome(); if (bin === 'trend' && !query) return drawTrend(); drawPage();
}
const name = r => TOPICS[topicOf(r)][0];

// 보는 방식: 어느 화면에서나 같은 자리에서 쇼츠만, 가로 영상만 골라 본다
const FORMS = [['', '전체', 'all'], ['tall', '쇼츠만', 'short'], ['wide', '가로 영상만', 'wide']];
const fits = (r, f) => !f || (f === 'tall' ? !!r.vertical : !r.vertical && !r.account);
function formBar(l, now, set) {
  return FORMS.map(([f, n, i]) => { const c = f ? l.filter(r => fits(r, f)).length : l.length; return el('button', { 'aria-pressed': now === f, disabled: !c && now !== f, onclick: () => { set(f); settle(); $('#platforms [aria-pressed=true]')?.focus({ preventScroll: true }); } }, icon(i), n, el('small', {}, c.toLocaleString())); });
}
// 여러 주제가 섞인 화면에서는 주제로, 한 주제 안에서는 태그로 더 좁힌다
const MIXED = ['all', 'shorts', 'insta', 'saved', 'new', 'picks'];
const picked = (r, p) => !p || (TOPICS[p] ? inBin(r, p) : has(r, p === '대기업' ? '대기업행사' : p));
function narrow(l) {
  if (MIXED.includes(bin)) return Object.keys(TOPICS).filter(k => !['all', 'shorts', 'insta'].includes(k)).map(k => [k, l.filter(r => inBin(r, k)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const t = TOPICS[bin], skip = new Set(['숏폼', '스케치', '예능', '하이라이트', ...(t[3] || []), ...t[0].split('·')]);
  return countTags(l).filter(([n, c]) => c > 2 && c < l.length * .9 && !skip.has(n) && !known(t[1], n)).sort((x, y) => (t[5]?.includes(y[0]) || 0) - (t[5]?.includes(x[0]) || 0)).slice(0, 40);
}
function drawNarrow(l) {
  const box = $('#hash'), all = narrow(l), few = allTags ? all : all.slice(0, 9); if (pick && !few.some(x => x[0] === pick)) few.push([pick, l.filter(r => picked(r, pick)).length]);
  box.hidden = all.length < 2 && !pick; if (box.hidden) return;
  const b = (k, n, c) => el('button', { className: 'chip', 'aria-pressed': pick === k, onclick: () => { pick = pick === k ? '' : k; shown = STEP; stay(); render(); settle(); $('#hash [aria-pressed=true]')?.focus({ preventScroll: true }); } }, TOPICS[k] ? art(TOPICS[k][1]) : null, n, c == null ? null : el('small', {}, c.toLocaleString()));
  box.replaceChildren(b('', '모두'), ...few.map(([k, c]) => b(k, TOPICS[k]?.[0] || k, c)), all.length > 9 ? el('button', { className: 'link', 'aria-expanded': allTags, onclick: () => { allTags = !allTags; drawNarrow(l); $('#hash .link').focus(); } }, allTags ? '접기' : '더 보기') : '');
}
const TITLES = { saved: ['저장한 영상', 'all'], picks: ['담당자가 고른 영상', 'all'], new: ['', 'all'] };
const newTitle = () => newDay === new Date().toDateString() ? '오늘 들어온 새 영상' : newDay ? `${new Date(newDay).getMonth() + 1}월 ${new Date(newDay).getDate()}일에 들어온 영상` : '새 영상';

function drawPage() {
  let l = refs.filter(r => matches(r) && inBin(r, query ? 'all' : bin));
  if (query) { refs.forEach(tagsOf); const rank = finder(query, r => (r.type === 'show' ? '' : TYPES[r.type][0]) + ' ' + PLATFORMS[r.platform]); l = l.map(r => [rank(r), r]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
  if (form && !l.some(r => fits(r, form))) { form = ''; stay(); }
  const inForm = l.filter(r => fits(r, form)); if (pick && !inForm.some(r => picked(r, pick))) { pick = ''; stay(); } const hit = inForm.filter(r => picked(r, pick));
  const [title, pic] = query ? [/^(#\S+\s*)+$/.test(query) && hashes(query).length ? $('#q').value.trim() : `'${$('#q').value.trim()}' 검색 결과`, ''] : bin === 'new' ? [newTitle(), 'all'] : TITLES[bin] || TOPICS[bin];
  $('#heading').replaceChildren(pic && !TITLES[bin] ? art(pic) : '', el('b', {}, title)); $('#count').hidden = false; roll($('#count'), hit.length, $('#heading'));
  const sites = el('select', { 'aria-label': '사이트', onchange: e => { platform = e.target.value; shown = STEP; render(); settle(); } }, ...Object.entries(PLATFORMS).map(([k, n]) => el('option', { value: k, selected: platform === k }, k === 'all' ? '모든 사이트' : n)));
  $('#platforms').replaceChildren(...(['insta', 'shorts'].includes(bin) && !query ? [] : [el('div', { className: 'seg', role: 'group', 'aria-label': '보는 방식' }, ...formBar(l, form, f => { form = f; pick = MIXED.includes(bin) ? pick : ''; shown = STEP; stay(); render(); }))]));
  $('#side').replaceChildren(bin === 'insta' && !query ? '' : sites); $('#platforms').hidden = !$('#platforms').childElementCount; $('#list').className = query || MIXED.includes(bin) ? '' : 'one';
  drawNarrow(inForm);
  const plainGrid = (list, tall) => el('div', { className: 'grid' + (tall ? ' tall' : '') }, ...list.map(card)), grid = (list, tall) => pages(plainGrid(list.slice(0, shown), tall), list.slice(shown));
  const only = (n, i, list, f) => el('header', {}, el('h2', {}, icon(i), n), f ? el('button', { onclick: () => { form = f; shown = STEP; stay(); render(); scrollTo(0, 0); enter($('#list'), 28); } }, `${list.length.toLocaleString()}개 모두 보기`) : null);
  let out = [];
  if (!hit.length) {
    const none = bin === 'saved' && !query && platform === 'all';
    out = [el('div', { className: 'empty' }, el('p', {}, none ? '아직 저장한 영상이 없습니다. 영상 사진 위의 저장 버튼을 누르면 여기에 모입니다.' : '조건에 맞는 영상이 없습니다. 검색어나 사이트를 바꿔 보세요.'), none || !admin() ? null : el('button', { className: 'primary', onclick: openForm }, icon('plus'), '영상 추가'))];
  } else {
    // 쇼츠와 가로 영상은 섞지 않고 칸을 나눠 보여준다
    const tall = hit.filter(r => r.vertical), wide = hit.filter(r => !r.vertical && !r.account), acct = hit.filter(r => r.account), kinds = [tall, wide, acct].filter(x => x.length).length;
    if (kinds < 2) out.push(tall.length ? grid(tall, true) : wide.length ? grid(wide) : el('div', { className: 'grid ig' }, ...acct.map(card)));
    else {
      // 많은 쪽을 먼저 보여주고, 나머지 가로 영상은 맨 아래에서 계속 이어진다
      const rest = wide.slice(8), a = tall.length && el('section', {}, only('쇼츠', 'short', tall, tall.length > 6 && 'tall'), plainGrid(tall.slice(0, 6), true)), b = wide.length && el('section', {}, only('가로 영상', 'wide', wide, rest.length && 'wide'), plainGrid(wide.slice(0, 8)));
      out.push(...(tall.length >= wide.length ? [a, b] : [b, a]), acct.length && el('section', {}, el('header', {}, el('h2', {}, icon('instagram'), '인스타그램 계정'), acct.length > 3 ? el('button', { onclick: () => { platform = 'instagram'; shown = STEP; render(); scrollTo(0, 0); } }, `${acct.length}개 모두 보기`) : null), el('div', { className: 'grid ig' }, ...acct.slice(0, 3).map(card))),
        rest.length && el('section', {}, only('가로 영상 더 보기', 'wide', wide), grid(rest)));
    }
  }
  if (query) out.push(beyond(hit.length));
  $('#list').replaceChildren(...out.filter(Boolean));
}

function drawHome() {
  $('#list').className = ''; const live = refs.filter(r => !r.dead && !r.account), fresh = live.filter(isNew), seen = new Set();
  const row = (title, pic, more, act, cards, tall) => cards.length ? el('section', {}, el('header', {}, el('h2', {}, title), el('button', { onclick: act }, more)), el('div', { className: 'strip' + (tall ? ' tall' : ''), tabIndex: -1 }, ...cards)) : null;
  // 맨 위: 들어온 영상 수와 사진 세 장
  const mine = live.filter(r => r.by === 'curator'), once = l => l.filter(r => !seen.has(r.author) && seen.add(r.author)), faces = once(mine.filter(r => !r.vertical && r.thumb && ['ad', 'wedding', 'sketch', 'brand', 'film', 'mv'].includes(r.type))), mix = []; for (const r of faces) if (!mix.some(x => x.type === r.type) && mix.length < 3) mix.push(r); seen.clear();
  $('#hero').replaceChildren(el('div', {}, el('div', {}, el('p', {}, newTitle()), el('strong', {}, `${fresh.length.toLocaleString()}개`), el('button', { onclick: () => go('new') }, '모아 보기')), el('div', { className: 'fan', 'aria-hidden': 'true' }, ...mix.map(r => el('img', { src: r.thumb, alt: '' })))));
  const hot = ranks('day', '').filter(x => !x.r.vertical && !seen.has(x.ch) && seen.add(x.ch)).slice(0, 5).map((x, i) => { const n = card(x.r); n.querySelector('.shot').append(el('em', {}, String(i + 1))); n.querySelector('.what')?.remove(); n.querySelector('.a').textContent = `하루 ${big(x.day)}회`; return n; });
  const per = {}, best = mine.filter(r => !r.vertical).filter(r => (per[topicOf(r)] = (per[topicOf(r)] || 0) + 1) <= 1).slice(0, 5).map(card);
  const by = {}, short = live.filter(r => r.vertical).filter(r => (by[r.author] = (by[r.author] || 0) + 1) <= 1).slice(0, 6).map(card);
  $('#list').replaceChildren(...[row('요즘 뜨는 영상', 'trend', '순위 모두 보기', () => go('trend'), hot), row('담당자가 고른 영상', '', '모두 보기', () => go('picks'), best), row('새 쇼츠', '', '쇼츠 모두 보기', () => go('shorts'), short, true)].filter(Boolean));
  drawStatus();
}
// 요즘 뜨는 영상 순위표
const big = n => n >= 1e8 ? +(n / 1e8).toFixed(1) + '억' : n >= 1e6 ? Math.round(n / 1e4).toLocaleString() + '만' : n >= 1e4 ? +(n / 1e4).toFixed(1) + '만' : n.toLocaleString();
function ranks(by, topic, f = '') { const at = new Map(refs.filter(r => !r.dead && r.platform === 'youtube').map(r => [r.vid, r])), per = {}; return trend.list.map(x => ({ ...x, r: at.get(x.vid) })).filter(x => x.r && (!topic || inBin(x.r, topic)) && fits(x.r, f) && (by === 'day' ? x.day > 0 : x.x >= 1.2)).sort((a, b) => b[by] - a[by]).filter(x => (per[x.ch] = (per[x.ch] || 0) + 1) <= 3).slice(0, 50); }
function drawTrend() {
  const again = o => { rising = { ...rising, ...o }; render(); settle(); }, every = ranks(rising.by, rising.type), list = ranks(rising.by, rising.type, form), all = rising.by === 'day' && !rising.type && !form;
  $('#heading').replaceChildren(el('b', {}, '요즘 뜨는 영상')); $('#count').hidden = true;
  $('#platforms').replaceChildren(el('div', { className: 'seg', role: 'group', 'aria-label': '보는 방식' }, ...formBar(every.map(x => x.r), form, f => { form = f; stay(); render(); }))); $('#list').className = '';
  $('#side').replaceChildren(el('select', { 'aria-label': '줄 세우는 기준', onchange: e => again({ by: e.target.value }) }, ...[['day', '많이 보는 순'], ['x', '평소보다 잘된 순']].map(([k, n]) => el('option', { value: k, selected: rising.by === k }, n)))); 
  const have = Object.keys(TOPICS).filter(k => !['all', 'shorts', 'insta'].includes(k) && ranks(rising.by, k, form).length);
  $('#hash').hidden = false; $('#hash').replaceChildren(el('button', { className: 'chip', 'aria-pressed': !rising.type, onclick: () => again({ type: '' }) }, '모두'), ...have.map(k => el('button', { className: 'chip', 'aria-pressed': rising.type === k, onclick: () => again({ type: rising.type === k ? '' : k }) }, art(TOPICS[k][1]), TOPICS[k][0])));
  const move = x => !all || x.was == null ? null : !x.was ? el('small', { className: 'new' }, '신규') : x.was === x.no ? el('small', {}, '유지') : el('small', { className: x.was > x.no ? 'up' : 'down', 'aria-label': `${Math.abs(x.was - x.no)}계단 ${x.was > x.no ? '상승' : '하락'}` }, (x.was > x.no ? '▲' : '▼') + Math.abs(x.was - x.no));
  const row = (x, i) => { x.no = i + 1; const r = x.r, c = card(r), main = rising.by === 'day' ? ['하루 ' + big(x.day) + '회', '모두 ' + big(x.n) + '회'] : ['평소의 ' + (x.x >= 10 ? Math.round(x.x) : x.x) + '배', '모두 ' + big(x.n) + '회'];
    c.classList.add('rank'); if (i < 3) c.classList.add('top3'); c.querySelector('.open').append(el('span', { className: 'views' }, el('b', {}, main[0]), main[1])); c.prepend(el('span', { className: 'no' }, String(x.no), move(x))); return el('li', {}, c); };
  $('#list').replaceChildren(el('p', { className: 'note' }, (rising.by === 'day' ? '최근 30일에 올라온 영상을 하루에 늘어난 조회수로 줄 세웠습니다. ' : '같은 채널의 다른 영상보다 몇 배 많이 봤는지로 줄 세웠습니다. ') + `한 채널에 3개까지 나옵니다${trend.at ? ' (' + ago(trend.at) + ' 확인)' : ''}.`),
    list.length ? el('ol', { className: 'ranks' }, ...list.map(row)) : el('div', { className: 'empty' }, el('p', {}, trend.at ? '이 조건에 맞는 영상이 아직 없습니다. 다른 주제를 골라 보세요.' : '아직 순위가 없습니다. 다음 갱신이 끝나면 여기에 나옵니다.')));
}
function drawWho() { if (stat) $('#who').replaceChildren(...[stat.canLogin && el('a', { href: '/login' }, '관리자 로그인'), stat.canLogout && el('button', { onclick: async () => { try { await api('logout', 'POST', {}); location.reload(); } catch (e) { toast(e.message); } } }, '나가기')].filter(Boolean)); }
function drawStatus() {
  const cu = stat?.curator;
  if (stat) $('#status').replaceChildren(...[el('span', {}, `채널 ${stat.channels.length}개를 자동으로 확인합니다. ${stat.running ? '지금 갱신 중' : stat.lastRun ? '마지막 갱신 ' + ago(stat.lastRun) : '아직 갱신 전'}`), cu?.added && el('span', {}, `담당자가 ${ago(cu.at)} 영상 ${cu.added}개를 넣었습니다`), admin() && el('button', { onclick: openChans }, icon('channel'), '채널 관리')].filter(Boolean));
}

// 여기 없는 영상은 밖에서 찾아 온다
function beyond(n) {
  const q = $('#q').value.trim(), out = (name, href) => el('a', { className: 'plain', href, target: '_blank', rel: 'noopener' }, icon(name === '유튜브' ? 'youtube' : 'vimeo'), name + '에서 찾기');
  const can = admin() && (stat.collect.youtube || stat.collect.vimeo) && q.length > 1;
  const go = can && el('button', { className: 'primary', onclick: async () => {
    go.disabled = true; say(go, '찾는 중');
    try { const d = await api('find', 'POST', { q, type: '' }); stat = d.status; refs = await api('refs'); render(); const err = stat.collect.err; toast(d.added ? `새 영상 ${d.added}개를 넣었습니다` : err.youtube || err.vimeo || '새로 넣을 영상이 없습니다'); }
    catch (e) { toast(e.message); go.disabled = false; say(go, '찾아서 넣기'); }
  } }, icon('search'), '찾아서 넣기');
  return el('section', { className: 'beyond' }, el('h2', {}, n ? `'${q}' 더 찾기` : `'${q}' 밖에서 찾기`), el('p', {}, can ? '유튜브와 비메오에서 이 검색어로 찾은 영상을 레퍼런스룸에 넣습니다.' : '마음에 드는 영상은 주소를 복사해 영상 추가에 넣으면 됩니다.'),
    el('div', { className: 'row' }, go || null, out('유튜브', 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q)), out('비메오', 'https://vimeo.com/search?q=' + encodeURIComponent(q))));
}
// 유튜브와 비메오의 공식 통로 연결
function drawKeys() {
  const c = stat.collect, one = (p, name, unit, href, how) => {
    const inp = el('input', { type: 'password', autocomplete: 'off', placeholder: c[p] ? '새 키로 바꿀 때만 넣기' : `${name} ${unit}`, 'aria-label': `${name} ${unit}` }), err = el('p', { className: 'kerr', role: 'alert' }, c.err[p] || '');
    const send = async (key, b) => { b.disabled = true; err.textContent = ''; try { stat = await api('keys', 'POST', { platform: p, key }); drawKeys(); toast(key ? `${name} 연결했습니다. 영상을 모으기 시작합니다` : `${name} 연결을 끊었습니다`); if (key) setTimeout(sync, 20e3); } catch (e) { err.textContent = e.message; b.disabled = false; } };
    const ok = el('button', { type: 'submit', className: 'plain' }, '연결'), off = el('button', { type: 'button', className: 'plain', onclick: () => send('', off) }, '연결 끊기');
    return el('form', { className: 'key', noValidate: true, onsubmit: e => { e.preventDefault(); if (inp.value.trim()) send(inp.value.trim(), ok); else err.textContent = '키를 붙여 넣어 주세요.'; } }, el('b', {}, icon(p), name, el('span', { className: c[p] ? 'on' : '' }, c[p] ? '연결됨' : '연결 안 됨')), el('p', {}, how, ' ', el('a', { href, target: '_blank', rel: 'noopener' }, '발급 화면 열기')), el('div', { className: 'row' }, inp, ok, c[p] ? off : null), err);
  };
  $('#keys').replaceChildren(one('youtube', '유튜브', 'API 키', 'https://console.cloud.google.com/apis/library/youtube.googleapis.com', '구글 계정으로 YouTube Data API v3를 사용 설정하고 API 키를 만듭니다.'), one('vimeo', '비메오', '액세스 토큰', 'https://developer.vimeo.com/apps', '비메오 계정으로 앱을 만들고 Public 범위의 액세스 토큰을 만듭니다.'));
}
$('#cform').elements.type.append(...Object.entries(TYPES).map(([k, [n]]) => el('option', { value: k }, n)));
const artOf = t => t === 'reel' ? 'reel' : t === 'short' ? 'short' : TOPICS[t]?.[1] || 'sketch';
function drawChans() {
  $('#lastrun').textContent = stat.running ? '갱신 중입니다' : stat.lastRun ? `마지막 갱신 ${ago(stat.lastRun)}, 새 영상 ${stat.lastAdded}개${stat.failed ? `, 확인 못 한 채널 ${stat.failed}개` : ''}` : '아직 갱신하지 않았습니다';
  $('#clist').replaceChildren(...stat.channels.map(c => el('li', {}, art(artOf(c.type)), c.name, el('span', {}, TYPES[c.type][0]),
    el('button', { 'aria-label': `${c.name} 팔로우 취소`, onclick: async () => { try { stat = await api('channels/' + c.id, 'DELETE'); drawChans(); render(); toast('팔로우를 취소했습니다'); } catch (e) { toast(e.message); } } }, '팔로우 취소'))));
}
function openChans() { drawChans(); drawKeys(); $('#cerr').textContent = ''; open($('#chans')); }
$('#cclose').onclick = () => $('#chans').close();
async function runNow() {
  const b = $('#run'); b.disabled = true; say(b, '갱신 중');
  try { stat = await api('refresh', 'POST', {}); [refs, trend] = await Promise.all([api('refs'), api('trend')]); render(); drawChans(); toast(`새 영상 ${stat.lastAdded}개를 넣었습니다`); }
  catch (e) { toast(e.message); } finally { b.disabled = false; say(b, '지금 갱신'); }
}
$('#run').onclick = runNow;
$('#cform').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.elements, b = e.target.querySelector('.primary'); b.disabled = true; $('#cerr').textContent = '';
  try { stat = await api('channels', 'POST', { url: f.url.value.trim(), type: f.type.value, all: !f.strict.checked }); f.url.value = ''; drawChans(); await runNow(); }
  catch (x) { $('#cerr').textContent = x.message; } finally { b.disabled = false; }
});
// 열어 둔 화면도 스스로 최신 상태로 바뀐다
async function sync() {
  if (document.hidden || document.querySelector('dialog[open]')) return;
  try { const s = await api('status'), news = s.rev !== stat.rev, changed = JSON.stringify(s) !== JSON.stringify(stat); if (news) [refs, trend] = await Promise.all([api('refs'), api('trend')]); stat = s;
    if (news && scrollY < 400) render(); else if (changed) drawStatus(); if (s.running) setTimeout(sync, 15e3); } catch {}
}
setInterval(sync, 60e3); document.addEventListener('visibilitychange', sync);
// 주소에 주제, 보는 방식, 태그를 적어 두어 그대로 공유하고 뒤로 갈 수 있게 한다
const base = () => TOPICS[bin]?.[4] || '', address = () => bin === 'home' ? '' : [bin, form !== base() || pick ? form || 'all' : '', pick && encodeURIComponent(pick)].filter(Boolean).join('/');
let here = location.hash.slice(1); const spots = new Map(); history.scrollRestoration = 'manual';
const leaveMark = () => spots.set(here, { y: scrollY, shown });
function move(h) { leaveMark(); if (location.hash.slice(1) !== h) history.pushState(null, '', h ? '#' + h : location.pathname); here = h; }
function stay() { if (query || bin === 'conti') return; const h = address(); history.replaceState(null, '', h ? '#' + h : location.pathname); here = h; }
async function go(k, { f = TOPICS[k]?.[4] || '', p = '', back } = {}) { if (bin === 'conti' && !await conti.leave()) return;
  // 홈에서 주제로 들어가면 오른쪽에서, 홈으로 돌아오면 왼쪽에서 들어온다
  const dx = k === bin && !query ? 0 : k === 'home' ? -28 : 28; if (back) leaveMark(); bin = k; form = f; pick = p; platform = 'all'; query = $('#q').value = ''; allTags = false;
  if (back) here = location.hash.slice(1); else move(address()); const was = back && spots.get(here); shown = was ? was.shown : STEP; render(); scrollTo(0, was ? was.y : 0); if (dx) { enter($('#heading'), dx); enter($('#list'), dx); } }
// 예전 주소도 알맞은 주제로 연다
const OLD = { reel: ['event', 'tall'], sketch: ['event', 'wide'], short: ['shorts', ''] };
function readHash(h) {
  const [k, f, p] = h.split('/'); if (OLD[k]) return [OLD[k][0], { f: OLD[k][1] }];
  if (!TOPICS[k] && !['saved', 'trend', 'new', 'picks'].includes(k)) return ['home', {}];
  let tag = ''; try { tag = p ? decodeURIComponent(p) : ''; } catch {} return [k, { ...(f && { f: f === 'all' ? '' : ['tall', 'wide'].includes(f) ? f : '' }), p: tag }];
}

const embed = r => r.platform === 'youtube' ? `https://www.youtube.com/embed/${r.vid}?rel=0&playsinline=1` : r.platform === 'vimeo' ? `https://player.vimeo.com/video/${r.vid}${r.hash ? '?h=' + r.hash : ''}` : r.account ? `https://www.instagram.com/${r.vid}/embed/` : `https://www.instagram.com/p/${r.vid}/embed/`;
const conti = createConti({ $, el, icon, say, colors: Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v[1]])), api, toast, ago, embed, open, enter, isAdmin: admin, onLeave: hash => { query = $('#q').value = ''; move(hash); bin = 'conti'; render(); } });
function tagBox(r) {
  const box = el('div', { className: 'tbox' }), own = () => (r.tags || '').split(' ').filter(Boolean);
  const put = async l => { try { Object.assign(r, await api('refs/' + r.id, 'PATCH', { tags: l.join(' ') })); fresh(r); draw(); render(); return true; } catch (e) { toast(e.message); } };
  const draw = edit => {
    const inp = el('input', { placeholder: '새 태그', 'aria-label': '새 태그', maxLength: 20, autocomplete: 'off' });
    box.replaceChildren(el('div', { className: 'hrow' }, ...tagsOf(r).map(t => edit ? el('button', { className: 'ht', 'aria-label': `${t} 태그 떼기`, onclick: async () => { if (await put([...own().filter(x => x !== t && x !== '-' + t), '-' + t])) draw(true); } }, '#' + t, icon('close')) : hash(t)), admin() && !edit ? el('button', { className: 'link', onclick: () => { draw(true); box.querySelector('input').focus(); } }, '태그 고치기') : null),
      ...(edit ? [el('form', { className: 'row', onsubmit: async e => { e.preventDefault(); const t = inp.value.replace(/[#\s-]+/g, '').slice(0, 20); if (t && await put([...own().filter(x => x !== t && x !== '-' + t), t])) { draw(true); box.querySelector('input').focus(); } } }, inp, el('button', { className: 'plain', type: 'submit' }, '달기'), el('button', { className: 'plain', type: 'button', onclick: () => draw() }, '마침'))] : []));
  };
  draw(); return box;
}
// 어떤 영상인지 한 줄, 담당자가 왜 골랐는지 한 줄
function saidBox(r) {
  const box = el('div', { className: 'said2' }), draw = edit => {
    if (edit) { const a = el('textarea', { rows: 2, maxLength: 90, value: r.what || '' }), b = el('textarea', { rows: 2, maxLength: 90, value: r.why || '' });
      box.replaceChildren(el('form', { onsubmit: async e => { e.preventDefault(); try { Object.assign(r, await api('refs/' + r.id, 'PATCH', { what: a.value, why: b.value })); fresh(r); draw(); render(); toast('설명을 저장했습니다'); } catch (x) { toast(x.message); } } }, el('label', {}, '어떤 영상인지', a), el('label', {}, '고른 이유', b), el('div', { className: 'row' }, el('button', { className: 'plain', type: 'submit' }, icon('check'), '설명 저장'), el('button', { className: 'plain', type: 'button', onclick: () => draw() }, '취소')))); a.focus(); return; }
    box.replaceChildren(...[r.what && el('p', { className: 'sum' }, r.what), r.why && el('div', { className: 'pick' }, el('b', {}, icon('curator'), '담당자가 고른 이유'), el('p', {}, r.why)), admin() && el('button', { className: 'link', onclick: () => draw(true) }, r.what || r.why ? '설명 고치기' : '설명 쓰기')].filter(Boolean));
  };
  draw(); return box;
}
function view(r, shot) { openFrom($('#view'), shot, () => fillView(r)); }
function fillView(r) {
  const d = $('#view'); d.className = r.account ? 'acct' : r.vertical ? 'tall' : '';
  const note = el('textarea', { rows: 5, value: r.note, placeholder: '참고할 점: 조명, 컷 전환, 색감' });
  const save = el('button', { className: 'plain save-in', 'aria-pressed': saves.has(r.id), onclick: () => { toggle(r); say(save, saves.has(r.id) ? '저장됨' : '저장'); save.setAttribute('aria-pressed', saves.has(r.id)); if (saves.has(r.id)) pop(save.firstChild); } }, icon('marker'), saves.has(r.id) ? '저장됨' : '저장');
  let armed = false;
  const del = el('button', { className: 'plain', onclick: async () => {
    if (!armed) { armed = true; say(del, '정말 삭제'); return; }
    try { await api('refs/' + r.id, 'DELETE'); refs = refs.filter(x => x !== r); d.close(); render(); toast('삭제했습니다'); } catch (e) { toast(e.message); }
  } }, icon('trash'), '삭제');
  // 재생기가 뜰 때까지 검은 화면 대신 누른 그림을 보여준다
  const frame = conti.player(r), collect = el('div'), poster = !r.account && r.thumb ? el('img', { className: 'poster', alt: '', src: r.vertical && r.platform === 'youtube' ? `https://i.ytimg.com/vi/${r.vid}/oar2.jpg` : r.thumb }) : null;
  if (poster) { poster.addEventListener('error', () => poster.remove()); poster.addEventListener('load', () => { if (r.vertical && poster.naturalWidth <= 120) poster.remove(); }); const off = () => setTimeout(() => { poster.classList.add('off'); setTimeout(() => poster.remove(), 300); }, 350); frame.addEventListener('load', off, { once: true }); setTimeout(off, 5000); }
  d.replaceChildren(el('div', { className: 'v' },
    el('div', { className: 'player' }, el('div', { className: 'screen' }, frame, poster), r.platform === 'youtube' && !r.vertical ? el('div', { className: 'stills' }, ...[1, 2, 3].map(n => el('img', { src: `https://i.ytimg.com/vi/${r.vid}/hq${n}.jpg`, alt: '' }))) : null, r.vertical ? null : collect),
    el('div', { className: 'info' }, el('span', { className: 'tag' }, art(TOPICS[topicOf(r)][1]), name(r) + (r.vertical ? ' 쇼츠' : '')), el('h2', {}, r.title), r.author ? el('p', {}, r.author) : null, saidBox(r),
      el('a', { href: r.url, target: '_blank', rel: 'noopener' }, icon(r.platform), PLATFORMS[r.platform] + '에서 보기'), tagBox(r), r.vertical ? collect : null, admin() ? el('label', {}, '메모', note) : r.note ? el('p', { className: 'memo' }, r.note) : null,
      el('div', { className: 'row' }, !admin() ? null : el('button', { className: 'plain', onclick: async () => { try { Object.assign(r, await api('refs/' + r.id, 'PATCH', { note: note.value })); toast('메모를 저장했습니다'); } catch (e) { toast(e.message); } } }, icon('check'), '메모 저장'), save),
      el('div', { className: 'row foot' }, admin() ? del : null, el('button', { className: 'plain', onclick: () => d.close() }, icon('close'), '닫기')))));
  if (!r.account) queueMicrotask(() => collect.replaceWith(conti.collector(frame, r, () => d.close())));
}
$('#view').addEventListener('close', () => $('#view').replaceChildren());
for (const d of document.querySelectorAll('dialog')) d.addEventListener('mousedown', e => { if (e.target === d && d.id === 'view') d.close(); });

const F = $('#form form').elements; let seq = 0, timer;
$('#typepick').append(...Object.entries(TYPES).map(([k, [n]]) => el('label', {}, el('input', { type: 'radio', name: 'type', value: k }), el('span', {}, art(artOf(k)), n))));
function openForm() { $('#form form').reset(); $('#preview').replaceChildren(); $('#err').textContent = ''; seq++; { const t = { food: 'short', event: 'sketch', shorts: 'short' }[bin] || bin; if (TYPES[t]) F.type.value = t; } open($('#form')); F.url.focus({ preventScroll: true }); }
$('#add').onclick = openForm; $('#cancel').onclick = () => $('#form').close();
F.url.addEventListener('input', () => {
  clearTimeout(timer); const me = ++seq, url = F.url.value.trim(); $('#err').textContent = ''; $('#preview').replaceChildren(); if (!url) return;
  timer = setTimeout(async () => {
    try {
      const x = await api('lookup?url=' + encodeURIComponent(url)); if (me !== seq) return;
      if (x.title) F.title.value = x.title; if (x.author) F.author.value = x.author; if (x.vertical && !F.type.value) F.type.value = /스케치|recap/i.test(x.title) ? 'reel' : 'short';
      $('#preview').replaceChildren(...(x.account && x.found ? ['최신 게시물이 자동으로 보이는 계정으로 추가합니다.'] : x.found ? [el('img', { src: x.thumb, alt: '' }), '제목과 채널을 불러왔습니다.'] : [x.account ? '계정을 확인하지 못했습니다. 비공개이거나 없는 계정일 수 있습니다.' : x.platform === 'instagram' ? '인스타그램 게시물은 제목을 직접 적어 주세요.' : '영상 정보를 불러오지 못했습니다. 비공개이거나 퍼가기가 막힌 영상일 수 있습니다.']));
    } catch (e) { if (me === seq) $('#err').textContent = e.message; }
  }, 350);
});
$('#form form').addEventListener('submit', async e => {
  e.preventDefault(); $('#submit').disabled = true;
  try {
    const r = await api('refs', 'POST', { url: F.url.value.trim(), title: F.title.value, author: F.author.value, type: F.type.value, note: F.note.value });
    refs.unshift(r); $('#form').close(); go(topicOf(r), { f: '' }); toast('추가했습니다');
  } catch (x) { $('#err').textContent = x.message; } finally { $('#submit').disabled = false; }
});
// 검색하면 모든 영상에서 찾고, 지우면 보던 화면으로 돌아간다
let qt; $('#q').addEventListener('input', async e => { const v = e.target.value; if (bin === 'conti') { await go('home'); if (bin === 'conti') return; $('#q').value = v; $('#q').focus(); }
  const was = query; query = v.trim().toLowerCase(); shown = STEP; pick = ''; if (!was && query) { from = bin; form = ''; bin = 'all'; platform = 'all'; } else if (was && !query) { bin = from; form = base(); if (location.hash.startsWith('#tag/')) { stay(); } } clearTimeout(qt); qt = setTimeout(render, 140); });
$('.brand').addEventListener('click', e => { e.preventDefault(); go('home'); }); $('#back').onclick = () => go(query && from !== 'home' && from !== 'conti' ? from : 'home');
const tagHash = k => { if (!k.startsWith('tag/')) return false; try { $('#q').value = decodeURIComponent(k.slice(4)).split('+').filter(Boolean).map(t => '#' + t).join(' '); } catch { return false; } query = $('#q').value.toLowerCase(); bin = 'all'; form = pick = ''; return true; };
const h = location.hash.slice(1); if (!tagHash(h)) { const [k, o] = readHash(h); bin = k; form = o.f ?? base(); pick = o.p || ''; }
// 뒤로 가기나 주소로 화면이 바뀌면 보던 자리까지 되돌린다
addEventListener('hashchange', async () => { const k = location.hash.slice(1); if (k === here) return; if (/^conti(\/|$)/.test(k)) return conti.show(k.slice(6) || undefined); if (bin === 'conti' && !await conti.leave()) return; if (k.startsWith('tag/')) { leaveMark(); here = k; if (tagHash(k)) { render(); scrollTo(0, 0); } return; } const [b, o] = readHash(k); if (bin === 'conti') bin = 'home'; go(b, { ...o, back: true }); });
try { [refs, stat, trend] = await Promise.all([api('refs'), api('status'), api('trend')]); render(); if (/^conti(\/|$)/.test(h)) conti.show(h.slice(6) || undefined); if (stat.running) setTimeout(sync, 8000); } catch (e) { $('#list').textContent = e.message; }
