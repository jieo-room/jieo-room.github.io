// 쇼릴 위 모서리를 다니는 말랑이. <내가 비추는 곳에> 컷신의 3D 모델을 초당 12장으로 찍은 그림을 넘긴다.
const D = {"p_walk":{"w":149,"h":180,"ox":100.3,"oy":177.2,"at":[[0,0],[149,0],[298,0],[447,0],[596,0],[745,0],[0,180],[149,180]]},"p_idle":{"w":144,"h":173,"ox":71.9,"oy":171.6,"at":[[298,180],[442,180],[586,180],[730,180],[874,180],[0,360],[144,360],[288,360]]},"p_fly":{"w":161,"h":146,"ox":81.0,"oy":144.8,"at":[[432,360],[593,360],[754,360],[0,533],[161,533],[322,533],[483,533],[644,533],[805,533],[0,679],[161,679],[322,679]]},"p_wave":{"w":143,"h":173,"ox":71.4,"oy":171.6,"at":[[483,679],[626,679],[769,679],[0,852],[143,852]]}};
const show = document.querySelector('.show'), box = document.querySelector('.walk');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 600;
if (show && box) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), im = new Image(), half = small ? .5 : 1;
  let W = 0, H = 0, s = 0, on = false, last = 0, ready = false;
  const DOWN = -200, HOP = [0, 14, 24, 28, 24, 14, 0], rnd = (a, b) => a + Math.random() * (b - a), wait = function* (n) { while (n-- > 0) yield; };
  // 길이는 모두 그림판 기준(말랑이 키 약 170). up은 발이 뜬 높이이고 음수면 쇼릴 뒤로 숨는다
  const P = { x: 0, dir: 1, act: 'idle', f: 0, up: DOWN, hop: 0 };
  const set = act => { if (P.act !== act) { P.act = act; P.f = 0; } }, jump = () => { if (!P.hop) P.hop = 1; }, stand = () => { set('idle'); P.up = Math.max(0, P.up); };
  const draw = () => {
    const t = D['p_' + P.act], n = t.at.length, [x, y] = t.at[(Math.floor(P.f) % n + n) % n]; g.clearRect(0, 0, cv.width, H); g.save(); g.translate(P.x * s, H - (P.up + HOP[P.hop]) * s);
    if (P.dir < 0 && /walk|fly/.test(P.act)) g.scale(-1, 1); g.drawImage(im, x * half, y * half, t.w * half, t.h * half, -t.ox * s, -t.oy * s, t.w * s, t.h * s); g.restore();
  };
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2), css = small ? 62 : 84, tall = Math.round(css * 1.22), old = W; s = css * r / 200; H = tall * r; W = box.clientWidth * r / s; cv.width = box.clientWidth * r; cv.height = H; cv.style.height = tall + 'px'; cv.style.width = '100%'; if (old) P.x *= W / old; if (ready) draw(); };
  const lim = x => Math.max(110, Math.min(W - 110, x)), away = () => { const r = rnd(.3, .6) * Math.min(W, 1800) * (Math.random() < .5 ? -1 : 1); return lim(P.x + r < 110 || P.x + r > W - 110 ? P.x - r : P.x + r); };
  const go = (to, v, act, pace) => { const d = to - P.x; if (Math.abs(d) < 1) return false; P.dir = Math.sign(d); set(act); P.x += P.dir * Math.min(v, Math.abs(d)); P.f += pace; return true; };
  const fly = (to, high) => { const d = Math.abs(to - P.x), m = go(to, Math.min(28, 7 + d * .25), 'fly', 1); P.up += ((d < 100 ? 0 : high) - P.up) * .35; if (!m) { P.up = 0; stand(); } return m; };
  function* arrive() { const to = lim(W * rnd(.55, .75)); P.x = to > W / 2 ? -160 : W + 160; P.up = 44; while (fly(to, 44)) yield; jump(); yield* wait(10); set('wave'); yield* wait(26); stand(); }
  function* hide() {                                    // 뒤로 숨었다가 다른 곳에서 고개만 내밀고 올라온다
    for (const u of [8, -40, -120, DOWN]) { P.up = u; yield; } yield* wait(14); P.x = rnd(110, Math.max(111, W - 110)); set('idle');
    for (const u of [-160, -110, -88, -84]) { P.up = u; yield; } yield* wait(16); for (const u of [-50, -10, 12, 6, 0]) { P.up = u; yield; }
  }
  function* life() {
    yield* arrive();
    while (true) for (const act of ['walk', 'fly', 'walk', 'wave', 'hide', 'walk', 'hop']) {
      yield* wait(rnd(14, 28)); stand(); const to = away();
      if (act === 'walk') { while (go(to, 11, 'walk', 1)) yield; stand(); }
      if (act === 'fly') { const end = lim(P.x < W / 2 ? W * .85 : W * .15); jump(); yield* wait(4); while (fly(end, 48)) yield; jump(); }
      if (act === 'wave') { set('wave'); yield* wait(30); stand(); }
      if (act === 'hop') for (let i = 0; i < 2; i++) { jump(); yield* wait(9); }
      if (act === 'hide') yield* hide();
    }
  }
  const story = life();
  const frame = () => {
    if (P.hop) P.hop = (P.hop + 1) % HOP.length; if (P.act === 'idle') P.f += .5; else if (P.act === 'wave') P.f += .8;
    const v = show.querySelector('video');
    if (v && !v.muted && !v.paused && P.up === 0) {      // 소리를 켜면 음악 박자(분당 135)에 맞춰 춤춘다
      const b = v.currentTime * 135 / 60, p = b % 1, n = Math.floor(b);
      if (n % 8 < 4) set(n % 2 ? 'wave' : 'idle'); else { P.dir = n % 2 ? 1 : -1; set('walk'); P.f = Math.floor((b % 2) * 4); }
      P.hop = [0, 1, 2, 3, 2, 1][Math.floor(p * 6)];
    } else story.next();
    draw();
  };
  const loop = t => { if (!on) return; if (show.dataset.held !== '1' && t - last > 80) { last = t; frame(); } requestAnimationFrame(loop); };
  const start = () => {
    ready = true; size(); box.append(cv); new ResizeObserver(size).observe(box);
    if (calm) { P.x = lim(W * .65); P.up = 0; draw(); return; }
    new IntersectionObserver(e => { const was = on; on = e.at(-1).isIntersecting; if (on && !was) requestAnimationFrame(loop); }).observe(box);
    addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom + 4) return; if (Math.abs(P.x - (e.clientX - r.left) / r.width * W) < 60 && P.up > -1) jump(); }, { passive: true });
  };
  im.onload = () => im.decode().then(start, start); const load = () => { im.src = small ? 'walkers_m.webp' : 'walkers.webp'; }; document.readyState === 'complete' ? load() : addEventListener('load', load);
}
