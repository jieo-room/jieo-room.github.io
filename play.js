// 유니티 게임 창. 용량이 커서 '게임 시작'을 누르기 전에는 내려받지 않는다.
const box = document.querySelector('.play');
if (box) {
  const cover = box.querySelector('.cover'), start = box.querySelector('[data-a=start]'), bar = box.querySelector('progress'), note = box.querySelector('.state');
  const tools = box.querySelector('.tools'), full = tools.querySelector('[data-a=full]'), dir = 'game/';
  let game, canvas;
  const script = src => new Promise((ok, no) => { if (window.createUnityInstance) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function open() {
    start.disabled = true; box.dataset.on = 'load'; note.textContent = '불러오는 중';
    canvas = document.createElement('canvas'); canvas.id = 'unity-canvas'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '내가 비추는 곳에 게임'); box.prepend(canvas);
    try {
      await script(dir + 'Web.loader.js');
      game = await createUnityInstance(canvas, { dataUrl: dir + 'Web.data.unityweb', frameworkUrl: dir + 'Web.framework.js.unityweb', codeUrl: dir + 'Web.wasm.unityweb', streamingAssetsUrl: dir + 'StreamingAssets', companyName: 'Studio', productName: 'PajamaDay', productVersion: '1.0', autoSyncPersistentDataPath: true, devicePixelRatio: Math.min(devicePixelRatio, 1.5), showBanner: (m, t) => console[t === 'error' ? 'error' : 'log'](m) }, p => { bar.value = p; note.textContent = p < .9 ? `불러오는 중 ${Math.round(p * 100)}%` : '여는 중'; });
      box.game = game; box.dataset.on = 'play'; canvas.focus({ preventScroll: true });
    } catch (e) { console.error(e); canvas.remove(); start.disabled = false; box.dataset.on = 'fail'; note.textContent = '게임을 열지 못했습니다. 아래 게임 플레이 시연 영상으로 볼 수 있습니다.'; }
  }
  async function close() {
    if (document.fullscreenElement) await document.exitFullscreen();
    tools.querySelector('[data-a=stop]').disabled = true;
    await game.Quit(); game = box.game = null; canvas.remove(); start.disabled = false; bar.value = 0; note.textContent = ''; box.dataset.on = ''; tools.querySelector('[data-a=stop]').disabled = false; start.focus({ preventScroll: true });
  }
  start.onclick = open;
  tools.onclick = e => { const a = e.target.dataset.a; if (a === 'stop') close(); if (a === 'full') { document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen(); canvas.focus({ preventScroll: true }); } };
  document.addEventListener('fullscreenchange', () => full.textContent = document.fullscreenElement ? '작게 보기' : '크게 보기');
}
