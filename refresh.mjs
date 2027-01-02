// 팔로우한 유튜브 채널의 새 영상을 가져오고, 볼 수 없게 된 영상을 숨긴다.
import { lookup, parseUrl } from './lookup.mjs';
const HOUR = 3600e3;
export const EVERY = 6 * HOUR;
const get = (u) => fetch(u, { headers: { 'accept-language': 'ko' }, signal: AbortSignal.timeout(15000) });
const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const plain = s => s.toLowerCase().replace(/#\S+/g, '').replace(/[^\p{L}\p{N}]/gu, '');

export const cleanTitle = t => t.replace(/\s+/g, ' ').replace(/(\s*#\S+)+$/, '').replace(/[\s|｜]+$/, '').trim() || t.trim();
// 레퍼런스가 아닌 영상(음원, 티저, 강의, 안내)을 거른다
const SKIP = /official audio|playlist|full album|teaser|티저|v-?log|브이로그|behind the scenes|비하인드|메이킹|set interview|실시간 스트림|비용|총정리|방법|이란\?|とは|ウェビナー|webinar|how to|세일|돌잔치|visualizer|라이브 클립|리액션|가이드|한 번에|체험단|lyric video/i;
const RULES = [
  ['wedding', /웨딩|본식|wedding/i],
  ['film', /portrait ?(film|movie|video)|video ?portrait|스냅 ?(영상|필름)|감성 ?필름|프로필 ?(영상|필름)|ポートレート ?ムービー/i],
  ['mv', /\bMV\b|M\/V|official (music )?video|뮤직비디오/i],
  ['travel', /여행|테마기행|걸어서 ?세계속으로|트레킹|travel (film|documentary)/i],
  ['sketch', /스케치|event (video|film)|행사 ?영상|after ?movie|애프터 ?무비/i],
  ['motion', /모션 ?(인포)?그래픽|인포그래픽|motion graphic|explainer|animation/i],
  ['product', /제품 ?(소개|홍보)? ?영상|product (film|video)/i],
  ['brand', /브랜드 ?필름|brand film|홍보 ?영상|회사 소개|브랜드 다큐/i],
  ['interview', /인터뷰|interview|다큐/i],
  ['ad', /광고|TVC|commercial|캠페인|campaign/i],
  ['space', /hotel|resort|호텔|리조트|건축|공간소개|architecture/i],
];
// 공연 채널은 무대 영상만 받는다
const STAGE = /뮤지컬|광화문연가|오케스트라|교향|협주곡|관현악|국악|음악회|연주회|오페라|발레|가곡|창극|판소리|마당놀이|무용|한국춤|가무극|dance|musical|orchest|symphon|sinfoni|concert|overture|oratorio|opera|ballet|act I|bach|beethoven|mozart|mahler|puccini|verdi|tchaikovsky|brahms/i;
const STAGE_SKIP = /이벤트|인터뷰|interview|라인업|line-?up|뉴스레터|예매|미리보기|웹툰|퇴임|결산|스케치|메이킹|live in cinemas|\.zip|챌린지|시즌 오픈|포럼|발표회|플레이리스트|코멘트|general manager/i;
// 숏폼 스케치 채널은 행사·현장 스케치인 세로 영상만 받는다
const REEL = /스케치|하이라이트|현장|팝업|recap|highlight|after ?movie|sketch|event (video|film)/i;
const REEL_SKIP = /코미디|문의|꿀팁|잘 뽑는|촬영법|브이로그|비하인드|촬영 ?현장|\bbts\b|튜토리얼|tutorial/i;
// 유형 안에서 따로 골라 볼 수 있는 표시. 화면의 버튼과 이름이 같아야 한다
const FOCUS = { wedding: ['프리미엄'], film: ['스냅', '필름카메라'], show: ['토크쇼', '음식', '브랜드'], short: ['음식', '브랜드'], sketch: ['뮤직페스티벌', '대기업'], reel: ['뮤직페스티벌', '대기업'] };
export const markFor = (type, mark) => FOCUS[type]?.includes(mark) ? mark : '';
export const guess = t => RULES.find(([, re]) => re.test(t))?.[0] || (STAGE.test(t) ? 'stage' : null);
export function classify(title, isShort, channel) {
  if (channel.type === 'fashion' && channel.all) return isShort && !/how to|tutorial|\bfix\b|품절|할인/i.test(title) ? 'fashion' : null;
  // 촬영·조명 채널은 제목에 '광고'나 '하는 법'이 들어가도 촬영 자료로 받는다
  if (channel.type === 'craft' && channel.all) return !isShort && !/webinar|웨비나|live ?stream|podcast|giveaway|\bsale\b|\bgear i\b/i.test(title) ? 'craft' : null;
  // 예능 채널은 예고와 짧은 조각을 빼고 본편만 받는다
  if (channel.type === 'show') return !isShort && !/예고|티저|선공개|미공개|미방분|teaser|trailer|preview|\bpromo\b|공지|라이브 다시보기|#shorts/i.test(title) ? 'show' : null;
  if (SKIP.test(channel.type === 'film' ? title.replace(/cinematic vlog/i, '') : title) || /스케치 ?코미디/.test(title)) return null;
  if (channel.type === 'reel') return isShort && !REEL_SKIP.test(title) && (channel.all || REEL.test(title)) ? 'reel' : null;
  if (channel.type === 'stage') return !isShort && STAGE.test(title) && !STAGE_SKIP.test(title) ? 'stage' : null;
  const hit = RULES.find(([, re]) => re.test(title))?.[0];
  // 제목을 따져 보는 채널에서는 세로 영상과 공간 영상을 채널 유형과 맞을 때만 받는다
  if (!channel.all && hit !== channel.type && (isShort || hit === 'space' || hit === 'travel')) return null;
  if (isShort) return hit === 'mv' ? null : hit === 'film' || (!hit && channel.type === 'film' && channel.all) ? 'film' : hit === 'sketch' ? 'reel' : hit || channel.all ? 'short' : null; // 세로 MV는 본편과 겹친다
  return hit || (channel.all && channel.type !== 'short' ? channel.type : null); // 가로 영상은 숏폼에 넣지 않는다
}
export async function resolveChannel(raw) {
  let u; try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch { return null; }
  if (!/^(www\.|m\.)?(youtube\.com|youtu\.be)$/.test(u.hostname)) return null;
  let page = u.pathname.match(/^\/(@[^/]+|channel\/UC[\w-]{22}|c\/[^/]+|user\/[^/]+)/)?.[1];
  const v = parseUrl(raw);
  if (!page && v) { // 영상 주소를 넣어도 그 채널을 찾아준다
    const r = await get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(v.url));
    if (r.ok) page = new URL((await r.json()).author_url).pathname.slice(1);
  }
  if (!page) return null;
  const html = await (await get('https://www.youtube.com/' + page)).text();
  const id = html.match(/channel_id=(UC[\w-]{22})/)?.[1] || html.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
  if (!id) return null;
  return { id, name: decode(html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || decodeURIComponent(page)) };
}
async function each(list, n, fn) { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

export async function pull(channels, refs, blocked) {
  const fresh = [], seen = []; let failed = 0;
  // 한꺼번에 몰리면 유튜브가 거절하므로 세 줄로 나눠 조금씩 쉬어 가며 묻는다
  await each(channels, 3, async ch => {
    await new Promise(r => setTimeout(r, 250));
    try {
      const r = await get('https://www.youtube.com/feeds/videos.xml?channel_id=' + ch.id);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const entries = [...(await r.text()).matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([e]) => ({
        vid: e.match(/<yt:videoId>([\w-]{11})/)?.[1], title: decode(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ''),
        at: e.match(/<published>(.*?)</)?.[1], short: e.includes('/shorts/'), n: Number(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? NaN) })).filter(e => e.vid && e.at);
      seen.push(...entries.map(e => ({ vid: e.vid, ch: ch.id, short: e.short, at: Date.parse(e.at), n: e.n })));
      const newest = entries.map(e => Date.parse(e.at)).sort((a, b) => b - a)[0];
      let left = ch.since ? ch.max || 5 : 4; // 한 채널이 목록을 덮지 않게 한 번에 넣는 수를 제한
      for (const e of entries) {
        if (!left) break;
        const id = 'youtube-' + e.vid, type = classify(e.title, e.short, ch);
        if (!type || (ch.since && Date.parse(e.at) <= ch.since) || blocked.includes(id)) continue;
        const dup = x => x.id === id || (x.author && x.channel === ch.id && plain(x.title) === plain(e.title));
        if (refs.some(dup) || fresh.some(dup)) continue;
        const x = await lookup(`https://www.youtube.com/${e.short ? 'shorts/' : 'watch?v='}${e.vid}`);
        if (!x?.found) continue;
        const { found, status, ...v } = x;
        fresh.push({ id, type, ...v, title: cleanTitle(e.title), note: '', auto: true, ...(markFor(type, ch.mark) && { tags: ch.mark }), channel: ch.id, publishedAt: new Date(e.at).toISOString(), addedAt: new Date().toISOString() });
        left--;
      }
      if (newest) ch.since = Math.max(ch.since || 0, newest);
    } catch (e) { failed++; console.error('채널 확인 실패:', ch.name, e.message); }
  });
  return { fresh: fresh.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt)), failed, seen };
}
export async function checkDead(refs, most = 400) {
  // 많아져도 부담되지 않게 오래전에 본 것부터 하루 400개씩 확인한다
  await each(refs.filter(r => r.platform !== 'instagram').sort((a, b) => (a.ck || 0) - (b.ck || 0)).slice(0, most), 6, async r => {
    const x = await lookup(r.url);
    if (x.found) { r.dead = false; r.ck = Date.now(); } else if ([401, 403, 404].includes(x.status)) { r.dead = true; r.ck = Date.now(); } // 일시적인 연결 오류는 무시
  });
}
