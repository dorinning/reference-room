// 레퍼런스룸 아이콘. 24칸 격자에 선 하나와 옅은 면 하나로 그린다. f가 붙은 도형이 면이다
const V = '<rect x="6" y="2.5" width="12" height="19" rx="2"/>', H = '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/>';
const A = {
  // 유형: 세로 틀은 숏폼, 깃발은 행사
  reel: V + '<path class="f" d="M10 7l5.5 2.3L10 11.8z"/><path d="M10 17.5V7l5.5 2.3L10 11.8"/>',
  short: V + '<path class="f" d="M10 8.7v6.6l5-3.3z"/><path d="M10 8.7v6.6l5-3.3z"/>',
  sketch: H + '<path class="f" d="M9.5 8l6 2.2-6 2.5z"/><path d="M9.5 16.5V8l6 2.2-6 2.5"/>',
  fashion: '<path class="f" d="M12 9.5l-8.6 6.2c-1 .8-.5 2.3.8 2.3h15.6c1.3 0 1.8-1.5.8-2.3z"/><path d="M9.7 6.2A2.3 2.3 0 1 1 12 8.5v1l-8.6 6.2c-1 .8-.5 2.3.8 2.3h15.6c1.3 0 1.8-1.5.8-2.3L12 9.5"/>',
  film: '<path class="f" d="M6 21.5c.3-4 2.6-5.8 6-5.8s5.7 1.8 6 5.8z"/><rect x="3.5" y="2.5" width="17" height="19" rx="2"/><path d="M6 21.5c.3-4 2.6-5.8 6-5.8s5.7 1.8 6 5.8M8.2 14.2V9.3a3.8 3.8 0 0 1 7.6 0v4.9"/><path d="M8.6 9.6c2.4 0 4-.8 4.8-2.3.5 1.3 1.2 2 2.2 2.3 0 2.8-1.4 4.7-3.5 4.7s-3.5-1.9-3.5-4.7z"/>',
  brand: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.4" r="1.9"/><circle cx="8" cy="14.3" r="1.9"/><circle cx="16" cy="14.3" r="1.9"/><path d="M12 21h9"/>',
  ad: '<path class="f" d="M8 9l9-4.5v15L8 15z"/><path d="M8 9l9-4.5v15L8 15H5.2A2.2 2.2 0 0 1 3 12.8v-1.6A2.2 2.2 0 0 1 5.2 9zM8 9v6M8.5 15l1 5h2.8l-.8-3.5M20.5 10v4"/>',
  product: '<path class="f" d="M5.5 14h13v5.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z"/><rect x="5.5" y="9" width="13" height="12.5" rx="2"/><path d="M5.5 14h13M10 9V6.5h4V9M9 2.5h6v4H9z"/>',
  show: '<rect class="f" x="3" y="7" width="18" height="12.5" rx="2.5"/><path d="M5.5 7h13A2.5 2.5 0 0 1 21 9.5V17a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17V9.5A2.5 2.5 0 0 1 5.5 7zM8 3l4 4 4-4M8.5 11v1M15.5 11v1M8.5 14.3c1.8 2.3 5.2 2.3 7 0"/>',
  interview: '<rect class="f" x="9" y="2.5" width="6" height="11.5" rx="3"/><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
  wedding: '<path class="f" d="M5.7 5.3L7 3.2h3.2l1.3 2.1-2.9 3.2z"/><path d="M5.7 5.3L7 3.2h3.2l1.3 2.1-2.9 3.2z"/><circle cx="8.6" cy="14.8" r="6"/><path d="M13.3 9.6a6 6 0 1 1-.6 10.3"/>',
  mv: '<circle class="f" cx="6.5" cy="17.8" r="3"/><circle class="f" cx="17" cy="15.8" r="3"/><circle cx="6.5" cy="17.8" r="3"/><circle cx="17" cy="15.8" r="3"/><path d="M9.5 17.8V6L20 3.7v12.1M9.5 10.2L20 7.9"/>',
  motion: '<path class="f" d="M5 15.7L8.3 19 5 22.3 1.7 19zM19 1.7L22.3 5 19 8.3 15.7 5z"/><path d="M5 15.7L8.3 19 5 22.3 1.7 19zM19 1.7L22.3 5 19 8.3 15.7 5zM8.3 19C16 19 8 5 15.7 5"/>',
  space: '<rect class="f" x="8" y="8.5" width="8" height="7"/><rect x="2.5" y="4" width="19" height="16" rx="1.5"/><rect x="8" y="8.5" width="8" height="7"/><path d="M3 4.5l5 4M21 4.5l-5 4M3 19.5l5-4M21 19.5l-5-4"/>',
  travel: '<path class="f" d="M2.5 19.5L9 8.5l4.5 7.5 2.3-3.5 5.7 7z"/><path d="M2.5 19.5L9 8.5l4.5 7.5 2.3-3.5 5.7 7z"/><circle cx="17" cy="6.5" r="2.3"/>',
  stage: '<path class="f" d="M4 4v14.5C8 17 10 11.5 10 4zM20 4v14.5C16 17 14 11.5 14 4z"/><path d="M2.5 4h19M4 4v14.5C8 17 10 11.5 10 4M20 4v14.5C16 17 14 11.5 14 4M7 21h10"/>',
  craft: '<path class="f" d="M12 8l3.46 2v4L12 16l-3.46-2v-4z"/><circle cx="12" cy="12" r="9"/>' + 'IRIS',
  effect: '<path class="f" d="M9.5 8.5h5v9.5h-5z"/><rect x="2.5" y="8.5" width="12" height="9.5" rx="1.5"/><rect x="9.5" y="8.5" width="12" height="9.5" rx="1.5"/><path d="M9.5 18l5-9.5M18.5 1.8l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
  all: '<rect class="f" x="13" y="4.5" width="8.5" height="6.5" rx="1.2"/><rect x="2.5" y="4.5" width="8" height="6.5" rx="1.2"/><rect x="13" y="4.5" width="8.5" height="6.5" rx="1.2"/><rect x="2.5" y="13.5" width="8" height="6.5" rx="1.2"/><rect x="13" y="13.5" width="8.5" height="6.5" rx="1.2"/>',
  home: '<path class="f" d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.500H15v-6H9v6H5.500A1.500 1.500 0 0 1 4 19.500z"/><path d="M4 11l8-7 8 7v8.500a1.500 1.500 0 0 1-1.500 1.500H15v-6H9v6H5.500A1.500 1.500 0 0 1 4 19.500z"/>', wide: H + '<path class="f" d="M10 8.700v6.600l5-3.300z"/><path d="M10 8.700v6.600l5-3.300z"/>',
  // 편집: 저장은 마커, 구간은 인과 아웃
  curator: '<path class="f" d="M4 9h16v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z"/><path d="M4 9h16v10.5A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5zM4 9l-.6-3.2 15.7-3 .6 3.2zM8.3 4.9l2 2.9M13.3 3.9l2 2.9M8.5 15l2.5 2.5 4.5-4.5"/>',
  trend: '<path class="f" d="M2.5 20v-6h5v-4.5h5V5h5v15z"/><path d="M2.5 20.5v-6h5v-5h5v-4.5h5v15.5zM7.5 14.5v6M12.5 9.5v11M21.5 3v17.5"/>',
  marker: '<path class="f" d="M7.5 3.5h9A1.5 1.5 0 0 1 18 5v15.500l-6-4.300-6 4.300V5a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M7.5 3.5h9A1.5 1.5 0 0 1 18 5v15.500l-6-4.300-6 4.300V5a1.500 1.500 0 0 1 1.500-1.500z"/>',
  in: '<path d="M15.5 4H14a2.5 2.5 0 0 0-2.5 2.5v3A2.5 2.5 0 0 1 9 12a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 0 14 20h1.5"/>',
  out: '<path d="M8.5 4H10a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 0 15 12a2.5 2.5 0 0 0-2.5 2.5v3A2.5 2.5 0 0 1 10 20H8.5"/>',
  conti: '<rect class="f" x="3" y="4" width="9" height="6.5" rx="1.2"/><rect x="3" y="4" width="9" height="6.5" rx="1.2"/><rect x="3" y="13.5" width="9" height="6.5" rx="1.2"/><path d="M15 5.5h6M15 9h4M15 15h6M15 18.5h4"/>',
  play: '<path class="f" d="M7 4.5v15l12-7.5z"/><path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M8.5 5v14M15.5 5v14"/>', prev: '<path class="f" d="M18 5v14L8 12z"/><path d="M18 5v14L8 12zM5.5 5v14"/>', next: '<path class="f" d="M6 5v14l10-7z"/><path d="M6 5v14l10-7zM18.5 5v14"/>',
  photo: H + '<circle cx="8" cy="9.5" r="1.6"/><path class="f" d="M3 17.5l5.5-4.5 3.5 3 4-4.5 5.5 5v2H3z"/><path d="M3 17.5l5.5-4.5 3.5 3 4-4.5 5.5 5"/>',
  pen: '<path class="f" d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5"/>',
  search: '<circle class="f" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M4.5 12.5l5 5 10-11"/>',
  trash: '<path class="f" d="M6 7h12l-1 13.5H7z"/><path d="M6 7l1 13.5h10L18 7M3.5 7h17M9 7V3.5h6V7"/>', copy: '<rect class="f" x="8.5" y="8.5" width="12" height="12" rx="1.5"/><rect x="8.5" y="8.5" width="12" height="12" rx="1.5"/><path d="M5.5 15.5H5A1.5 1.5 0 0 1 3.5 14V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5v.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', back: '<path d="M20 12H4M10 6l-6 6 6 6"/>', undo: '<path d="M8 4L4 8l4 4M4 8h10.5a5.5 5.5 0 0 1 0 11H8"/>', link: '<path d="M13 4.5h6.5V11M19.5 4.5L11 13M9 6H5.5A1.5 1.5 0 0 0 4 7.5v11A1.5 1.5 0 0 0 5.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  pdf: '<path class="f" d="M5 3h9l5 5v13H5z"/><path d="M14 3H5v18h14V8zM14 3v5h5M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5"/>', refresh: '<path d="M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 0 0 5.5 7.5M4.5 14a8 8 0 0 0 14 2.5"/>', channel: '<circle class="f" cx="12" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><path d="M7.7 16.3a6 6 0 0 1 0-8.6M16.3 7.7a6 6 0 0 1 0 8.6M4.8 19.2a10 10 0 0 1 0-14.4M19.2 4.8a10 10 0 0 1 0 14.4"/>', exit: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', template: '<path class="f" d="M3.5 9h17v10.5h-17z"/><path d="M3.5 9h17v10.5h-17zM3.5 9L3 5.7l16.7-2.6.6 3.3zM8 5l2.2 3M13 4.2l2.2 3"/>',
  // 플랫폼
  youtube: '<rect class="f" x="2.5" y="5" width="19" height="14" rx="4"/><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10.2 9v6l5-3z"/>', vimeo: '<path d="M3.5 8.5C6 6 8 5.5 9 8.5c1 3.2 1.5 8 3.3 8 2 0 4.7-4.5 5.2-7 .4-2-1-2.5-3-1.5 1-3.5 6.2-5 6.5-.8.3 4.3-5.5 12.3-9.7 12.3C7.5 19.5 7.5 10.5 5.8 10.5c-.5 0-1 .3-1.5.6z"/>', instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle class="f" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>'
};
// 조리개 날 여섯 장
A.craft = A.craft.replace('IRIS', '<path d="' + [0, 1, 2, 3, 4, 5].map(k => { const p = (r, d) => { const a = (d - 90) * Math.PI / 180; return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; }; return `M${p(4, k * 60)}L${p(9, k * 60 + 93.6)}`; }).join('') + '"/>');
const made = {};
export function icon(name) {
  if (!made[name]) { const t = document.createElement('template'); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${A[name]}</svg>`; made[name] = t.content.firstChild; }
  return made[name].cloneNode(true);
}
export const names = Object.keys(A);

// 주제 그림. 로고에서 가져온 네 색으로 칠하고 모서리를 모두 둥글린다
const ART = (() => {
const B='#4B5FF5',P='#F46E9F',Y='#FFBC42',G='#1FB890',N='#252A41',L='#DCE1FF',W='#fff';
const r=(x,y,w,h,q,f,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w/2,h/2,q*1.75)}" fill="${f}" ${e}/>`, c=(x,y,q,f,e='')=>`<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${e}/>`, p=(d,f,e='',k=3)=>`<path d="${d}" fill="${f}" stroke="${f}" stroke-width="${k}" stroke-linejoin="round" ${e}/>`, s=(d,k,w=3)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star=(x,y,q,f)=>p(`M${x} ${y-q}L${x+q*.28} ${y-q*.28}L${x+q} ${y}L${x+q*.28} ${y+q*.28}L${x} ${y+q}L${x-q*.28} ${y+q*.28}L${x-q} ${y}L${x-q*.28} ${y-q*.28}Z`,f);
const I={
 reel:r(12,3,24,42,6,N)+r(15,7,18,34,3,G)+s('M20 13v20',W,2.6)+p('M21 14l8 3.5L21 21z',Y),
 fashion:p('M17 5l2.5 5.5a5 5 0 0 0 9 0L31 5l5 3-4 11 7 21c-9 4-21 4-30 0l7-21-4-11z',P)+r(15.6,18,16.8,3.6,1.8,N),
 short:r(12,3,24,42,6,N)+r(15,7,18,34,3,B)+p('M20.5 17.5v13L30.5 24z',W),
 food:s('M29 4L22 20M37 6L27 20',N,2.6)+p('M9 21c0-6 5-9 10-8 3-3 9-3 11 0 5-1 9 3 9 8z',Y)+p('M4 21h40c0 11-7 19-15 20v2H19v-2C11 40 4 32 4 21z',P)+r(4,20,40,4,2,'#D94F83'),
 sketch:c(14,12,6.5,G)+c(26,11,7.5,G)+c(14,12,2,W)+c(26,11,2.4,W)+p('M32 25l12-7v20l-12-7z',Y)+r(4,18,30,22,6,B)+r(9,23,9,5,2.5,W),
 wedding:c(17,29,11,'none',`stroke="${Y}" stroke-width="5"`)+c(31,29,11,'none',`stroke="${P}" stroke-width="5"`)+p('M11.5 8.5l3-3.5h5l3 3.5-5.5 7z',B)+p('M12.500 8.800h9L17 14.500z','#7F8EFF','',1.5),
 film:r(8,4,32,40,5,P)+r(12,8,24,25,2.5,'#FFE4EE')+c(24,17,5,N)+p('M14.5 33c0-6 4-9 9.5-9s9.5 3 9.5 9z',N)+r(16,37,16,3,1.5,W),
 brand:p('M15 27l-4 17 13-6 13 6-4-17z',Y)+c(24,19,16,B)+p('M24 12l2.200 4.500 5 .700-3.600 3.500.850 5L24 23.300l-4.450 2.400.850-5-3.600-3.500 5-.700z',W),
 ad:p('M12 30h8l3 12h-7z',N)+p('M20 14L38 5v34L20 30z',Y)+p('M20 14v16h-9a7 7 0 0 1-7-7v-2a7 7 0 0 1 7-7z',B)+s('M43 17v10',P,3.6),
 product:r(17,3,14,8,2.5,N)+r(20,10,8,6,0,Y)+r(9,15,30,29,7,G)+r(15,23,18,13,3,W)+s('M19 28h10M19 32h6',G,2.2),
 mv:s('M18 35V13l21-5v23',B,6)+s('M18 19l21-5',B,6)+c(12,36,7,P)+c(34,31,7,P),
 interview:s('M10 21a14 14 0 0 0 28 0M24 35v8M16 43.5h16',N,3.6)+r(15,3,18,27,9,P)+r(15,14,18,4,0,W),
 motion:s('M11 37C30 37 18 11 37 11',N,3.4)+r(4,30,14,14,4,Y)+c(37,11,8,P)+c(24,24,4,B),
 effect:s('M8 42L28 20',N,5.4)+s('M25 23.5l3-3.5',W,5.4)+star(33,14,11,Y)+star(14,14,6,P)+star(38,34,6,B),
 craft:r(14,6,15,9,3,Y)+r(4,12,40,30,7,N)+c(24,27,11,L)+c(24,27,7.5,B)+c(21.5,24.5,2.2,W)+r(35,17,5,4,2,P),
 stage:r(4,38,40,6,3,N)+c(24,30,9,Y)+p('M6 6h14c0 12-4 22-14 27z',P,'',4)+p('M42 6H28c0 12 4 22 14 27z',P,'',4)+r(3,3,42,6,3,'#D94F83'),
 space:r(7,16,18,28,3,Y)+r(21,4,20,40,3,B)+[[25.5,10],[33,10],[25.5,18],[33,18],[25.5,26],[33,26]].map(a=>r(a[0],a[1],4,4.5,1,W)).join('')+r(28,35,6,9,1,N)+r(11,22,5,5,1,W)+r(11,31,5,5,1,W),
 travel:c(34,12,7,Y)+p('M3 41l13-24c1-2 3-2 4 0l13 24z',G)+p('M21 41l10-17c1-1.5 3-1.5 4 0l10 17z','#138F70')+p('M14.500 22l2.200-4c.6-1.200 2-1.200 2.600 0l2.200 4c-2.300 1.800-4.700 1.800-7 0z',W,'',2),
 show:s('M16 4l8 8 8-8',N,3.2)+r(4,11,40,30,7,N)+r(8,15,32,22,4,Y)+c(18,23,2.3,N)+c(30,23,2.3,N)+s('M18 29c3 3.4 9 3.4 12 0',N,2.6),
 all:r(5,5,17,17,5,B)+r(26,5,17,17,5,P)+r(5,26,17,17,5,Y)+r(26,26,17,17,5,G)
};
 I.insta = r(5,5,38,38,8,P)+c(24,24,9.5,W)+c(24,24,5.500,Y)+c(35,13,2.600,W);
 return I;
})();
const drawn = {};
export function art(name) {
  if (!drawn[name]) { const t = document.createElement('template'); t.innerHTML = `<svg class="art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${ART[name]}</svg>`; drawn[name] = t.content.firstChild; }
  return drawn[name].cloneNode(true);
}
