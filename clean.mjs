// 콘티 내용을 다듬는 규칙. 맥 서버와 폰 앱이 함께 쓴다.
export const RATIOS = ['16:9', '9:16', '1:1', '2.39:1'], IMG = /^[0-9a-f]{24}\.jpg$/;
export const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
export const str = (v, n) => String(v ?? '').trim().slice(0, n);
const tenth = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10 : null; };

export function cleanRef(r) {
  if (!r || typeof r !== 'object' || !['youtube', 'vimeo', 'instagram'].includes(r.platform) || !is(/^[\w.-]{1,64}$/, r.vid)) return null;
  const start = r.start == null ? null : tenth(r.start, 0, 86400), end = r.end == null ? null : tenth(r.end, 0, 86400);
  return { platform: r.platform, vid: r.vid, ...(is(/^[\w-]{1,40}$/, r.hash) && { hash: r.hash }), vertical: !!r.vertical, title: str(r.title, 200), author: str(r.author, 100),
    ...(is(/^https:\/\/i\.(ytimg|vimeocdn)\.com\//, r.thumb) && { thumb: str(r.thumb, 300) }), start, end: end != null && end > (start ?? 0) ? end : null };
}
const is = (re, v) => typeof v === 'string' && re.test(v);
export const cleanCut = c => ({ id: is(/^[\w-]{1,24}$/, c?.id) ? c.id : hex(6), img: is(IMG, c?.img) ? c.img : null, desc: str(c?.desc, 1000), line: str(c?.line, 1000),
  shot: str(c?.shot, 40), move: str(c?.move, 40), secs: tenth(c?.secs, 0.5, 600) ?? 3, ref: cleanRef(c?.ref) });
// 사람이 단 해시태그. 앞에 -가 붙은 것은 저절로 달린 태그를 뗀 것이다
export const cleanTags = v => [...new Set(str(v, 400).normalize('NFC').split(/\s+/).filter(t => /^-?[\p{L}\p{N}][\p{L}\p{N}·&.]{0,19}$/u.test(t)))].slice(0, 20).join(' ');
