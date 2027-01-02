// 영상 주소를 해석하고 제목·채널을 가져온다. 정해진 호스트에만 요청한다.
export function parseUrl(raw) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  const seg = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host === 'youtube.com') {
    const short = seg[0] === 'shorts';
    const id = host === 'youtu.be' ? seg[0] : ['shorts', 'embed', 'live', 'v'].includes(seg[0]) ? seg[1] : u.searchParams.get('v');
    if (!/^[\w-]{11}$/.test(id || '')) return null;
    return { platform: 'youtube', vid: id, vertical: short, url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}` };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const i = seg.findIndex(s => /^\d+$/.test(s));
    if (i < 0) return null;
    const hash = /^[0-9a-f]{6,}$/.test(seg[i + 1] || '') ? seg[i + 1] : u.searchParams.get('h');
    const h = /^[0-9a-f]+$/.test(hash || '') ? hash : '';
    return { platform: 'vimeo', vid: seg[i], hash: h, vertical: false, url: `https://vimeo.com/${seg[i]}${h ? '/' + h : ''}` };
  }
  if (host === 'instagram.com') {
    const i = seg.findIndex(s => ['p', 'reel', 'reels', 'tv'].includes(s));
    const user = (seg[0] || '').toLowerCase();
    if (i < 0 && /^[a-z0-9._]{1,30}$/.test(user) && !['explore', 'accounts', 'stories', 'direct', 'popular', 'about', 'legal'].includes(user))
      return { platform: 'instagram', account: true, vid: user, vertical: false, url: `https://www.instagram.com/${user}/` };
    const code = i < 0 ? '' : seg[i + 1];
    if (!/^[\w-]{5,}$/.test(code || '')) return null;
    const kind = seg[i] === 'p' ? 'p' : 'reel';
    return { platform: 'instagram', vid: code, vertical: true, url: `https://www.instagram.com/${kind}/${code}/` };
  }
  return null;
}
export async function lookup(raw) {
  const v = parseUrl(raw);
  if (!v) return null;
  const info = { ...v, title: '', author: '', thumb: '', found: false };
  if (v.account) { // 계정은 최신 게시물을 그대로 보여주므로 이름만 확인한다
    info.title = '@' + v.vid;
    try {
      const r = await fetch(v.url + 'embed/', { headers: { 'accept-language': 'ko' }, signal: AbortSignal.timeout(8000) });
      const name = (await r.text()).match(/full_name\\?":\\?"(.*?)\\?"/)?.[1];
      if (name) { info.found = true; info.author = JSON.parse('"' + name.replace(/\\+u/g, '\\u').replace(/\\+\//g, '/') + '"').normalize('NFC'); }
    } catch {}
    return info;
  }
  if (v.platform === 'instagram') return info; // 게시물은 로그인 없이 제목을 제공하지 않는다
  const api = v.platform === 'youtube' ? 'https://www.youtube.com/oembed?format=json&url=' : 'https://vimeo.com/api/oembed.json?url=';
  try {
    const r = await fetch(api + encodeURIComponent(v.url), { signal: AbortSignal.timeout(8000) });
    info.status = r.status;
    if (r.ok) {
      const d = await r.json();
      Object.assign(info, { title: d.title || '', author: d.author_name || '', found: true });
      if (v.platform === 'vimeo') { info.thumb = d.thumbnail_url || ''; info.vertical = d.height > d.width; }
    }
  } catch {}
  if (v.platform === 'youtube') info.thumb = `https://i.ytimg.com/vi/${v.vid}/hqdefault.jpg`;
  return info;
}
