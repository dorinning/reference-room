// 움직임: 누르면 눌리고, 창은 아래에서 올라오고, 누른 영상은 그 자리에서 커지며 열린다.
// 휴대폰이나 컴퓨터에서 움직임을 줄여 두었으면 움직이지 않고 바로 바뀐다.
const less = matchMedia('(prefers-reduced-motion:reduce)'), phone = matchMedia('(max-width:760px)');
const still = () => less.matches || document.hidden;
// 용수철: 조금 지나쳤다가 제자리로 돌아온다. bounce가 1에 가까울수록 덜 튄다
const spring = bounce => { const w = 9 / bounce, d = w * Math.sqrt(1 - bounce * bounce), n = 36; return `linear(${Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return i === n ? 1 : +(1 - Math.exp(-bounce * w * t) * (Math.cos(d * t) + bounce * w / d * Math.sin(d * t))).toFixed(4); }).join(',')})`; };
const ok = CSS.supports('transition-timing-function', 'linear(0,1)');
const BOUNCE = ok ? spring(.52) : 'cubic-bezier(.3,1.5,.5,1)', GLIDE = 'cubic-bezier(.22,.9,.24,1)', OUT = 'cubic-bezier(.4,0,.9,.6)';
document.documentElement.style.setProperty('--bounce', BOUNCE); document.documentElement.style.setProperty('--glide', GLIDE);

// 누르는 느낌. 짧게 톡 눌러도 보이도록 조금은 눌린 채로 둔다
let held, at; const HOLD = 'button,a.plain,.brand,#typepick label';
const release = () => { const n = held; if (!n) return; held = null; setTimeout(() => n.classList.remove('press'), Math.max(0, 90 - (performance.now() - at))); };
addEventListener('pointerdown', e => { release(); const n = !e.button && e.target.closest?.(HOLD); if (!n || n.disabled) return; held = n; at = performance.now(); n.classList.add('press'); }, { capture: true, passive: true });
for (const k of ['pointerup', 'pointercancel', 'dragstart', 'blur']) addEventListener(k, release, { capture: true, passive: true });

// 화면이나 목록이 바뀔 때 새 내용이 들어온다. dx는 들어오는 쪽
export function enter(n, dx = 0, dy = 0) { if (n && !still()) n.animate([{ opacity: 0, transform: `translate(${dx}px,${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: GLIDE }); }
export function pop(n) { if (n && !still()) n.animate([{ scale: .7 }, { scale: 1 }], { duration: 560, easing: ok ? spring(.36) : BOUNCE }); }
// 숫자가 올라가며 바뀐다
const last = new WeakMap(); let rolling;
export function roll(n, to, key) {
  // 멀리 있는 숫자에서 시작하면 잠깐 틀린 개수로 보이므로 가까이에서 시작한다
  const room = Math.max(8, to * .2), from = Math.round(Math.min(to + room, Math.max(to - room, last.get(key) ?? 0))); last.set(key, to); n.textContent = to.toLocaleString(); cancelAnimationFrame(rolling); if (from === to || still()) return;
  let t0; const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / 520); n.textContent = Math.round(from + (to - from) * (1 - (1 - p) ** 4)).toLocaleString(); if (p < 1) rolling = requestAnimationFrame(step); }; rolling = requestAnimationFrame(step);
}
// 고른 단추의 바탕이 앞에 골랐던 자리에서 미끄러져 온다
const picked = box => box.querySelector('[aria-pressed=true]:not(.only)');
// 화면 전체가 밀려도 틀리지 않게 묶음 안에서의 자리를 잰다
const place = (box, n) => { const a = box.getBoundingClientRect(), b = n.getBoundingClientRect(); return { x: b.left - a.left + box.scrollLeft, y: b.top - a.top }; };
export function spot(box) { const n = picked(box); return n && box.offsetWidth ? { ...place(box, n), w: n.offsetWidth, all: names(box) } : null; }
const names = box => [...box.querySelectorAll('button:not(.only)')].map(b => b.dataset.n || b.textContent).join();
export function glide(box, was) {
  const n = picked(box); box.querySelectorAll('.pill').forEach(p => p.parentNode !== n && p.remove()); if (!n) return;
  let p = n.querySelector('.pill'); if (p) return; p = document.createElement('i'); p.className = 'pill'; n.prepend(p);
  if (!was || still() || was.all !== names(box)) return; const now = place(box, n), dx = was.x - now.x, dy = was.y - now.y; if (Math.abs(dx) + Math.abs(dy) < 2) return;
  p.animate([{ left: dx + 'px', top: dy + 'px', width: was.w + 'px' }, { left: 0, top: 0, width: n.offsetWidth + 'px' }], { duration: 420, easing: GLIDE });
}

// 창. d.close()를 부르는 곳은 그대로 두고, 닫히는 움직임이 끝난 뒤 진짜로 닫는다
const shut = HTMLDialogElement.prototype.close, known = new WeakSet();
const shade = (d, a, b, ms) => { try { d.animate([{ opacity: a }, { opacity: b }], { duration: ms, fill: b ? 'none' : 'forwards', pseudoElement: '::backdrop' }); } catch {} };
export function open(d, quiet) {
  d.finish?.();
  if (!known.has(d)) { known.add(d); d.close = v => leave(d, v); d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); d.close(); } }); }
  grip(d); d.showModal(); if (quiet || still()) return;
  d.animate(phone.matches ? [{ translate: '0 100%' }, { translate: '0 0' }] : [{ opacity: 0, translate: '0 28px', scale: .97 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: phone.matches ? 440 : 320, easing: GLIDE }); shade(d, 0, 1, 260);
}
function leave(d, v, from = 0) {
  if (!d.open || d.finish) return; const run = [];
  let timer; const end = () => { if (!d.finish) return; d.finish = null; clearTimeout(timer); d.style.translate = ''; shut.call(d, v); for (const a of d.getAnimations({ subtree: false })) a.cancel(); };
  if (still()) { d.finish = end; return end(); }
  d.finish = end; const s = d.shot; d.shot = null;
  if (s && !from && inView(s) && hero(d)) { const t = document.startViewTransition(() => { if (d.finish) end(); mark(d, false); if (s.isConnected) s.style.viewTransitionName = 'hero'; }); t.finished.catch(() => {}).finally(() => { s.style.viewTransitionName = ''; mark(d, false); }); return; }
  const ms = phone.matches ? 240 : 170; timer = setTimeout(end, ms + 150);
  d.animate(phone.matches ? [{ translate: `0 ${from}px` }, { translate: '0 100%' }] : [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 16px' }], { duration: ms, easing: from ? 'ease-out' : OUT, fill: 'forwards' }).onfinish = end; shade(d, 1, 0, ms);
}
// 누른 그림이 재생기 자리까지 커지며 옮겨 간다
const inView = n => { const r = n.getBoundingClientRect(); return n.isConnected && r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40; };
const mark = (d, on) => { d.style.viewTransitionName = on ? 'sheet' : ''; const h = d.querySelector('.screen'); if (h) h.style.viewTransitionName = on ? 'hero' : ''; };
function hero(d) { if (!document.startViewTransition || !d.querySelector('.screen')) return false; mark(d, true); return true; }
export function openFrom(d, shot, fill) {
  d.finish?.(); d.shot = null; if (!shot || !document.startViewTransition || still() || !inView(shot)) { fill(); return open(d); }
  shot.style.viewTransitionName = 'hero';
  const t = document.startViewTransition(() => { shot.style.viewTransitionName = ''; fill(); open(d, true); d.shot = shot; mark(d, true); });
  t.finished.catch(() => {}).finally(() => { shot.style.viewTransitionName = ''; if (!d.finish) mark(d, false); });
}
// 폰에서는 창 위쪽 손잡이를 끌어내려 닫는다
function grip(d) {
  if (d.querySelector(':scope>.grip')) return; const g = document.createElement('div'); g.className = 'grip'; d.prepend(g); let y, t, dy = 0, v = 0, ly;
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); y = ly = e.clientY; t = e.timeStamp; dy = v = 0; });
  g.addEventListener('pointermove', e => { if (y == null) return; dy = Math.max(0, e.clientY - y); v = (e.clientY - ly) / Math.max(1, e.timeStamp - t); ly = e.clientY; t = e.timeStamp; d.style.translate = `0 ${dy}px`; });
  const up = e => { if (y == null) return; y = null; if (e.type === 'pointerup' && (dy > 120 || dy > 24 && v > .5)) return leave(d, undefined, dy); d.style.translate = ''; if (dy && !still()) d.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 380, easing: GLIDE }); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
// 알림은 열린 창 위에도 보인다
let tt; export function toast(m) {
  const n = document.querySelector('#toast'); n.textContent = m; clearTimeout(tt);
  if (n.showPopover) { n.popover = 'manual'; if (n.matches(':popover-open')) n.hidePopover(); n.showPopover(); }
  n.classList.add('on'); if (!still()) n.animate([{ opacity: 0, translate: '-50% 28px', scale: .92 }, { opacity: 1, translate: '-50% 0', scale: 1 }], { duration: 480, easing: BOUNCE });
  tt = setTimeout(() => { const off = () => { n.classList.remove('on'); if (n.matches(':popover-open')) n.hidePopover(); }; if (still()) return off(); const a = n.animate([{ opacity: 1, translate: '-50% 0' }, { opacity: 0, translate: '-50% 16px' }], { duration: 180, easing: OUT }); a.onfinish = off; tt = setTimeout(off, 400); }, 2400);
}
