// 1) 누르기 전에는 외부 영상을 불러오지 않는다.
const url = d => d.yt ? `https://www.youtube-nocookie.com/embed/${d.yt}?autoplay=1&playsinline=1&rel=0${d.start ? `&start=${d.start}` : ''}${d.end ? `&end=${d.end}` : ''}`
  : `https://player.vimeo.com/video/${d.vimeo}?autoplay=1&dnt=1`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function player(d) {
  const box = document.createElement('div'); box.className = 'box';
  let m;
  if (d.src) { m = document.createElement('video'); m.src = d.src; m.controls = m.autoplay = m.playsInline = true; }
  else { m = document.createElement('iframe'); m.src = url(d); m.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; m.allowFullscreen = true; m.referrerPolicy = 'strict-origin-when-cross-origin'; }
  m.title = d.name; box.append(m); return box;
}
const dialog = document.querySelector('dialog');
const screenArea = dialog?.querySelector('.screen');
function openWork(trigger) {
  const article = trigger.closest('article');
  const strip = trigger.closest('.process');
  const screen = screenArea;
  dialog.querySelector('#film').textContent = article?.querySelector('h2').textContent
    || document.querySelector('main h1').textContent;
  if (article) screen.replaceChildren(article.querySelector('template').content.cloneNode(true));
  else {
    screen.innerHTML = '<div class="media"></div><div class="switch"><span aria-live="polite"></span><button class="zoom">확대 ↗</button></div>';
    screen.append(strip.querySelector('.frames').cloneNode(true));
    const current = document.querySelector('#player iframe, #player video');
    if (current?.tagName === 'VIDEO') current.pause();
    else if (current) {
      document.querySelector('#player').replaceChildren(poster.cloneNode(true));
      document.querySelectorAll('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===0));
    }
  }
  trigger.focus({preventScroll:true});
  dialog.showModal();
  dialog.scrollTop = 0;
  if (trigger.matches('.movie')) showVideo(screen.querySelector('.playback'));
  else showFrame(screen.querySelectorAll('[data-full]')[strip ? [...strip.querySelectorAll('button')].indexOf(trigger) : 0]);
}
const poster = document.querySelector('#player .pl');
function markActive(b) {
  dialog.classList.remove('enlarged');
  screenArea.querySelectorAll('.playback,[data-full]').forEach(el=>el.setAttribute('aria-pressed', el===b));
  const zoom = screenArea.querySelector('.zoom');
  zoom.hidden = !b.dataset.full;
  zoom.textContent = '확대 ↗';
}
function showFrame(b) {
  markActive(b);
  const img = new Image();
  img.src = b.dataset.full;
  img.alt = b.textContent;
  screenArea.querySelector('.media').replaceChildren(img);
  screenArea.querySelector('.switch span').textContent = b.dataset.caption;
}
function showVideo(b) {
  markActive(b);
  screenArea.querySelector('.media').replaceChildren(player(b.dataset));
  screenArea.querySelector('.switch span').textContent = '';
}
document.addEventListener('click', e => {
  const pick = e.target.closest('.paper, .process [data-full], .movie');
  if (pick && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    return openWork(pick);
  }
  const frame = e.target.closest('dialog [data-full]');
  if (frame) return showFrame(frame);
  const video = e.target.closest('.playback');
  if (video) return showVideo(video);
  if (e.target.closest('.zoom,.media>img')) {
    const big = dialog.classList.toggle('enlarged');
    screenArea.querySelector('.zoom').textContent = big ? '축소 ↙' : '확대 ↗';
    dialog.scrollTop = 0;
    screenArea.querySelector('.media').scrollTo(0,0);
    return;
  }
  const p = e.target.closest('a[data-name]');
  if (p && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    const box = player(p.dataset);
    if (p.matches('.reel')) {
      dialog.querySelector('#film').textContent = '방지우 쇼릴';
      screenArea.replaceChildren(box);
      p.focus({preventScroll:true});
      dialog.showModal();
    } else { p.replaceWith(box); box.firstChild.focus({preventScroll:true}); }
  }
  const t = e.target.closest('.tabs button');
  if (t) {
    for (const b of t.parentNode.children) b.setAttribute('aria-pressed', b === t);
    document.getElementById('player').replaceChildren(player(t.dataset));
  }
});
// 2) 넘겨 보는 그림: 커서나 손가락의 가로 위치가 프레임 번호가 된다.
const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const pad = n => String(n).padStart(2, '0');
function flip(el) {
  const n = +el.dataset.n, layers = [...el.querySelectorAll('img[data-set]')], num = el.querySelector('.num');
  let sets, cur = +el.dataset.at || 1, busy = false, touched = false;
  const show = i => {
    cur = Math.max(1, Math.min(n, i));
    layers.forEach((im, k) => { const s = sets?.[k][cur - 1]; if (s) im.src = s.src; });
    if (num) num.textContent = `${pad(cur)} / ${n}`;
    el.setAttribute('aria-valuenow', cur);
  };
  const ready = async () => { sets ??= await Promise.all(layers.map(im => Promise.all(Array.from({ length: n }, (_, i) => load(im.dataset.set + pad(i + 1) + '.webp'))))); };
  const run = async () => {           // 화면에 들어오면 한 번만 넘긴다
    if (busy || calm) return; busy = true; await ready();
    const to = +el.dataset.at || 1;
    for (let i = 1; i <= n && !touched; i++) { show(i); await new Promise(r => setTimeout(r, +el.dataset.ms || 125)); }
    if (!touched) show(to);
  };
  el.addEventListener('pointermove', async e => {
    if (e.target.closest('a')) return;
    touched = true; await ready();
    const b = el.getBoundingClientRect(); show(1 + Math.floor((e.clientX - b.left) / b.width * n));
  });
  el.addEventListener('keydown', async e => {
    const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!s) return;
    e.preventDefault(); touched = true; await ready(); show(cur + s);
  });
  new IntersectionObserver((es, o) => es.forEach(x => { if (x.isIntersecting) { o.disconnect(); ready().then(run); } }), { threshold: .45 }).observe(el);
}
document.querySelectorAll('[data-flip]').forEach(flip);


if (dialog) {
  const dismiss = () => {
    dialog.querySelector('.screen').replaceChildren();
    dialog.classList.remove('enlarged');
    dialog.close();
  };
  dialog.querySelector('button').onclick = dismiss;
  dialog.oncancel = e => { e.preventDefault(); dismiss(); };
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const {left,right,top,bottom} = dialog.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dismiss();
  };
  dialog.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || dialog.classList.contains('enlarged')) return;
    const frames = [...dialog.querySelectorAll('[data-full]')];
    const index = frames.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    if (index < 0) return;
    e.preventDefault();
    const next = frames[(index + (e.key==='ArrowRight' ? 1 : -1) + frames.length) % frames.length];
    showFrame(next);
    next.focus({preventScroll:true});
  };
  const filters = [...document.querySelectorAll('[data-filter]')];
  function filter(key) {
    for (const b of filters) b.setAttribute('aria-pressed', b.dataset.filter === key);
    for (const a of document.querySelectorAll('[data-tags]')) {
      const paper = a.querySelector('.paper');
      a.hidden = key !== 'all' && !a.dataset.tags.split(' ').includes(key);
      if (paper) {
        paper.hidden = key !== 'board';
        a.querySelector('a').hidden = !paper.hidden;
      }
    }
  }
  for (const b of filters) b.onclick = () => {
    filter(b.dataset.filter);
    const u = new URL(location.href);
    if (b.dataset.filter==='all') u.searchParams.delete('filter');
    else u.searchParams.set('filter', b.dataset.filter);
    history.replaceState(null,'',u);
  };
  const requested = new URLSearchParams(location.search).get('filter');
  filter(filters.some(b=>b.dataset.filter===requested) ? requested : 'all');
}

// 첫 화면 쇼릴: 글과 그림이 다 뜬 뒤 소리 없이 튼다. 아래 이름은 편집표의 시각을 따라 바뀐다.
const show = document.querySelector('.show');
if (show) {
  const { at, film } = JSON.parse(document.querySelector('#cuts').textContent), $ = s => document.querySelector(s);
  const now = $('.now'), seek = $('.seek'), range = seek.querySelector('input'), sound = $('[data-r=sound]'), hold = $('[data-r=hold]'), full = $('[data-r=full]');
  let v, held = calm || !!navigator.connection?.saveData, seen = true, key = '', tick;
  const name = t => {
    let i = at.length - 1; while (i > 0 && at[i][1] > t + .02) i--;
    if (at[i][0] === key) return; key = at[i][0];
    const [a, b, h] = film[key]; now.querySelector('b').textContent = a; now.querySelector('span').textContent = b;
    h ? now.setAttribute('href', h) : now.removeAttribute('href');
  };
  const paint = () => { seek.style.setProperty('--p', v.currentTime / range.max * 100 + '%'); if (document.activeElement !== range || !v.paused) range.value = v.currentTime; name(v.currentTime); };
  const loop = () => { paint(); if (!v.paused) tick = requestAnimationFrame(loop); };
  const label = () => { show.dataset.held = held ? 1 : 0; hold.textContent = held ? '재생' : '멈추기'; sound.textContent = v && !v.muted ? '소리 끄기' : '소리 켜기'; };
  const make = () => {
    if (v) return v; v = document.createElement('video'); v.muted = v.playsInline = v.loop = true; v.preload = 'auto'; v.title = '방지우 쇼릴';
    v.src = `reel/reel_${matchMedia('(max-width:600px)').matches ? 'm' : 'w'}.mp4`;
    v.onplaying = () => { v.classList.add('on'); cancelAnimationFrame(tick); loop(); }; v.onseeked = paint; v.onvolumechange = label;
    v.onfullscreenchange = () => { v.controls = document.fullscreenElement === v; if (!v.controls) { held = v.paused; label(); } };
    show.append(v); return v;
  };
  const run = () => { label(); if (held || !seen) return v?.pause(); make().play().catch(e => { if (e.name === 'NotAllowedError') { held = true; label(); } }); };
  const toggle = () => { if (v && document.fullscreenElement === v) return; held = !held; run(); };
  hold.onclick = show.onclick = toggle;
  sound.onclick = () => { make().muted = !v.muted; if (!v.muted) held = false; run(); };
  full.onclick = e => { if (e.metaKey || e.ctrlKey || !(show.requestFullscreen || HTMLVideoElement.prototype.webkitEnterFullscreen)) return; e.preventDefault(); make().muted = false; held = false; run(); v.requestFullscreen ? v.requestFullscreen().catch(() => {}) : v.webkitEnterFullscreen(); };
  range.oninput = () => { const t = +range.value; make(); v.readyState ? v.currentTime = t : v.addEventListener('loadedmetadata', () => v.currentTime = t, { once: true }); v.classList.add('on'); name(t); seek.style.setProperty('--p', t / range.max * 100 + '%'); };
  // 소리를 켠 뒤에는 화면 밖으로 내려가도 음악이 이어진다
  const begin = () => new IntersectionObserver(es => { const s = es.at(-1).isIntersecting; if (v && !v.muted) return; seen = s; run(); }, { threshold: .2 }).observe(show);
  label(); if (document.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true });
  // 작품 칸에 커서를 올리면 그 작품이 그 자리에서 움직인다
  if (!calm && matchMedia('(hover:hover)').matches) for (const a of document.querySelectorAll('[data-clip]')) {
    a.onpointerenter = () => { const c = document.createElement('video'); c.muted = c.loop = c.playsInline = true; c.src = `cuts/${a.dataset.clip}_${a.closest('.wide') ? 'w' : 'm'}.mp4`; c.style.opacity = 0; c.onplaying = () => c.style.opacity = 1; a.querySelector('.still').append(c); c.play().catch(() => {}); };
    a.onpointerleave = () => a.querySelector('video')?.remove();
  }
}
// 상세로 넘어갈 때 누른 화면이 그대로 커져 다음 쪽의 재생 창이 된다
addEventListener('click', e => {
  const a = e.target.closest('[data-clip],.nx'); if (!a) return;
  document.querySelectorAll('#player,.still,.nx img').forEach(x => x.style.viewTransitionName = 'none');
  a.querySelector('.still,img').style.viewTransitionName = 'stage';
});
/*shade*/
// 면광원 그림자: 조명 면의 여러 점에서 카드가 빛을 가리는 정도를 더한다. boxes = [중심x, 중심y, 반너비, 반높이, 높이(0~1)]
function softShade(cv, fade) {
  const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }); if (!gl) return null;
  const fs = `precision highp float; uniform vec2 R, L; uniform vec4 B[4]; uniform float E[4], U, F;
float box(vec2 p, vec4 b, float r){ vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y); float s = 0., c = 0., j = hash(p) * 6.283;
  for (int k = 0; k < 4; k++) { if (E[k] < .01) continue; float o = 0.;
    for (int i = 0; i < 28; i++) { float a = float(i) * 2.39996 + j * .12, r = sqrt((float(i) + .5) / 28.); vec2 l = L + vec2(cos(a), sin(a)) * r * U * .62; vec2 d = (B[k].xy - l) * .15 * E[k]; o += smoothstep(U * .022, -U * .022, box(p - d, B[k], U * .045)); }
    s = 1. - (1. - s) * (1. - o / 28. * (.22 + .34 * E[k])); c = max(c, smoothstep(U * .03, 0., box(p - vec2(0., U * .006), B[k], U * .045)) * .16 * E[k]); }
  float g = smoothstep(.1, 1.5, length((p - L - vec2(0., U * .35)) / U)); vec3 col = mix(vec3(.985, .982, .976), vec3(.858, .856, .855), g);
  col = mix(col, col * vec3(.50, .485, .49), clamp(s + c, 0., 1.)); if (F > 0.) col = mix(vec3(1.), col, smoothstep(0., F, p.x));
  gl_FragColor = vec4(col + (hash(p + 3.) - .5) / 160., 1.); }`;
  const pr = gl.createProgram(); [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, fs]].forEach(([k, s]) => { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); });
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n);
  return (w, h, unit, light, boxes) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.uniform2f(u('R'), w, h); gl.uniform2f(u('L'), light[0], light[1]); gl.uniform1f(u('U'), unit); gl.uniform1f(u('F'), fade || 0);
    const b = [], e = []; for (let i = 0; i < 4; i++) { const x = boxes[i] || [0, 0, 1, 1, 0]; b.push(...x.slice(0, 4)); e.push(x[4]); } gl.uniform4fv(u('B'), b); gl.uniform1fv(u('E'), e); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}
/*end*/
// 크루 선택 슬라이더: 이름 위 줄이 차면 다음으로 넘어간다. 화면 밖이거나 손을 올리면 쉬고, 직접 고르면 멈춘다.
document.querySelectorAll('.pick').forEach(el => {
  const cards = [...el.querySelectorAll('.pk')], tabs = [...el.querySelectorAll('.names4 button')], stage = el.querySelector('.stage3'), n = cards.length; let cur = 0, x0 = null, moved = false;
  const cv = el.querySelector('canvas'), draw = softShade(cv), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let lx = .3, tx = .3, end = 0, raf = 0;
  const paint = () => { raf = 0; if (!draw) return; const o = el.getBoundingClientRect(), W = cards[0].offsetWidth; if (!o.width) return; lx += (tx - lx) * .12;
    draw(Math.round(o.width), Math.round(o.height), cards[0].offsetHeight, [o.width * lx, -o.height * .12], cards.map(c => { const r = c.getBoundingClientRect(), k = r.width / W; return [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, r.width / 2, r.height / 2, Math.max(0, Math.min(1, (k - .74) / .26)) * getComputedStyle(c).opacity]; }));
    if (performance.now() < end || Math.abs(tx - lx) > .002) raf = requestAnimationFrame(paint); };
  const light = ms => { end = performance.now() + ms; raf ||= requestAnimationFrame(paint); };
  new ResizeObserver(() => light(0)).observe(el); if (!calm) el.addEventListener('pointermove', e => { const o = el.getBoundingClientRect(); tx = .2 + .6 * (e.clientX - o.left) / o.width; light(0); });
  const go = i => { cur = (i + n) % n; cards.forEach((c, j) => { const p = (j - cur + n) % n; c.dataset.p = p; p ? c.setAttribute('aria-hidden', 'true') : c.removeAttribute('aria-hidden'); }); tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === cur)); light(900); };
  const play = el.querySelector('.ckp'), auto = on => { el.classList.toggle('roll', on); play.setAttribute('aria-label', on ? '넘김 멈추기' : '저절로 넘기기'); }; auto(!calm);
  play.addEventListener('click', () => auto(!el.classList.contains('roll')));
  el.addEventListener('animationend', e => { if (e.animationName === 'fill' && el.classList.contains('roll')) go(cur + 1); });
  new IntersectionObserver(([e]) => el.classList.toggle('rest', !e.isIntersecting), { threshold: .5 }).observe(el);
  tabs.forEach((b, j) => b.addEventListener('click', () => { auto(false); go(j); }));
  el.querySelectorAll('.ar').forEach(b => b.addEventListener('click', () => { auto(false); go(cur + +b.dataset.d); }));
  cards.forEach((c, j) => c.addEventListener('click', () => { if (!moved && j !== cur) { auto(false); go(j); } }));
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); auto(false); go(cur + d); if (e.target.closest('.names4')) tabs[cur].focus(); } });
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
  window.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { moved = true; auto(false); go(cur + (d < 0 ? 1 : -1)); } });
  window.addEventListener('pointercancel', () => { x0 = null; });
});
