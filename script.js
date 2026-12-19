/* ============================================================
   Una carta para ti · Navidad 2026
   Animación ligada al scroll. Sin librerías.
   ============================================================ */
(() => {
  'use strict';

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = {
    inQuad: t => t * t,
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: t => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  // Momentos de la historia (0 → 1 mientras se baja por la página).
  const T = {
    heroOut: [0.008, 0.065],
    seal:    [0.048, 0.094],
    flap:    [0.068, 0.17],
    rise:    [0.17, 0.30],
    center:  [0.30, 0.405],
    read:    [0.405, 0.775],
    leave:   [0.788, 0.878],
    finale:  [0.865, 0.955],
  };

  const el = {
    stage: $('#stage'), pin: $('#pin'),
    hero: $('#hero'), hint: $('#hint'),
    landscape: $('#landscape'), warm: $('#warm'), stars: $('#stars'),
    envBack: $('#envBack'), envFront: $('#envFront'), envShadow: $('#envShadow'),
    flapLayer: $('#flapLayer'), sealLayer: $('#sealLayer'),
    flap: $('#flap'), seal: $('#seal'), sparks: $$('.spark'),
    letter: $('#letter'), letterView: $('#letterView'), letterInner: $('#letterInner'),
    reveals: $$('[data-reveal]', $('#letter')),
    finale: $('#finale'), tree: $('#tree'), fLines: $$('[data-f-line]'),
    fSub: $('[data-f-sub]'), fBtn: $('[data-f-btn]'), again: $('#again'),
    railFill: $('#railFill'), railStar: $('#railStar'),
    snow: $('#snow'),
  };

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  if (mqReduce.addEventListener) {
    mqReduce.addEventListener('change', e => { reduce = e.matches; });
  }

  // ---------- Estrellas ----------
  (function buildStars() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 74; i++) {
      const s = document.createElement('i');
      const big = i % 12 === 0;
      s.className = 'star' + (big ? ' star--big' : '');
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 58).toFixed(2) + '%';
      s.style.setProperty('--d', (2.4 + Math.random() * 3.2).toFixed(2) + 's');
      s.style.setProperty('--dl', (Math.random() * 4.5).toFixed(2) + 's');
      if (big) {
        s.textContent = '✦';
        s.style.fontSize = (10 + Math.random() * 8).toFixed(3) + 'px';
      } else {
        const size = (1.2 + Math.random() * 2.2).toFixed(3) + 'px';
        s.style.width = size;
        s.style.height = size;
      }
      frag.appendChild(s);
    }
    el.stars.appendChild(frag);
  })();

  // ---------- Nieve ----------
  const snow = (() => {
    const cv = el.snow;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, flakes = [];
    const rnd = (a, b) => a + Math.random() * (b - a);

    function build() {
      const count = clamp(Math.round(W / 13), 38, 110);
      flakes = [];
      for (let i = 0; i < count; i++) {
        const depth = Math.random();
        flakes.push({
          x: rnd(0, W), y: rnd(-H, H),
          r: 0.9 + depth * 2.7,
          vy: 16 + depth * 52,
          vx: rnd(-8, 8),
          swayAmp: rnd(8, 26),
          swaySpd: rnd(0.35, 0.95),
          ph: rnd(0, Math.PI * 2),
          a: 0.3 + depth * 0.5,
        });
      }
      flakes.sort((a, b) => a.r - b.r);
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function draw(now, dt) {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        if (!reduce) {
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(now * 0.001 * f.swaySpd + f.ph) * f.swayAmp) * dt;
          if (f.y > H + 10) { f.y = -10; f.x = rnd(0, W); }
          if (f.x < -12) f.x = W + 12;
          else if (f.x > W + 12) f.x = -12;
        }
        const x = f.x + (reduce ? 0 : Math.sin(now * 0.001 * f.swaySpd + f.ph) * f.swayAmp * 0.35);
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,250,240,' + f.a.toFixed(2) + ')';
        ctx.fill();
      }
    }

    return { resize, draw };
  })();

  // ---------- Medidas ----------
  const M = { tops: [] };
  function measure() {
    M.vw = window.innerWidth;
    M.vh = window.innerHeight;
    M.envW = el.envBack.offsetWidth;
    M.envH = el.envBack.offsetHeight;
    M.lw = el.letter.offsetWidth;
    M.lh = el.letter.offsetHeight;
    M.sIn = (M.envW * 0.72) / M.lw;
    M.yIn = 0.12 * M.envH + (M.lh * M.sIn) / 2;
    M.yRiseEnd = -(M.envH / 2 + 16 + (M.lh * M.sIn) / 2);
    M.viewH = el.letterView.clientHeight;
    M.maxScroll = Math.max(0, el.letterInner.scrollHeight - M.viewH + Math.round(0.035 * M.viewH));
    M.range = Math.max(1, el.stage.offsetHeight - el.pin.offsetHeight);
    M.tops = el.reveals.map(n => n.offsetTop);
    snow.resize();
  }

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; measure(); });
  });
  window.addEventListener('orientationchange', () => setTimeout(measure, 150));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => measure());
  }
  setTimeout(measure, 350);

  // ---------- Animación ----------
  function render(P, t) {
    const vh = M.vh;

    // 1) Portada
    const heroT = ease.outCubic(seg(P, T.heroOut[0], T.heroOut[1]));
    el.hero.style.opacity = (1 - heroT).toFixed(3);
    el.hero.style.transform = 'translate3d(0,' + (-46 * heroT).toFixed(1) + 'px,0)';
    el.hero.style.visibility = heroT >= 0.999 ? 'hidden' : 'visible';
    el.hint.style.opacity = (1 - seg(P, 0.006, 0.05)).toFixed(3);

    // 2) Fondo
    const f = seg(P, T.finale[0], T.finale[1]);
    const fe = ease.outCubic(f);
    el.warm.style.opacity = (0.92 * fe).toFixed(3);
    const sc = 1 + 0.055 * ease.inOutSine(clamp(P));
    el.landscape.style.transform =
      'translate3d(0,' + (-16 * P).toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';

    // 3) Sobre
    const open = ease.inOutCubic(seg(P, T.flap[0], T.flap[1]));
    el.flap.style.transform = 'rotateX(' + (168 * open).toFixed(2) + 'deg)';
    // Abierta del todo, la solapa pasa detrás de la carta.
    el.flapLayer.style.zIndex = open > 0.5 ? '3' : '7';
    // Once extracted, the paper must sit above every envelope surface.
    el.letter.style.zIndex = P >= T.center[0] ? '9' : '5';

    const sealT = seg(P, T.seal[0], T.seal[1]);
    const sealE = ease.inQuad(sealT);
    el.seal.style.transform =
      'translate(-50%,-50%) translate(' + (14 * sealE).toFixed(1) + 'px,' + (96 * sealE).toFixed(1) + 'px) ' +
      'rotate(' + (48 * sealE).toFixed(1) + 'deg) scale(' + (1 - 0.72 * sealE).toFixed(3) + ')';
    el.seal.style.opacity = (1 - seg(sealT, 0.55, 1)).toFixed(3);

    const sparkT = seg(P, T.seal[0] + 0.004, T.seal[0] + 0.052);
    const sparkE = ease.outCubic(sparkT);
    const sparkA = Math.sin(Math.PI * sparkT);
    el.sparks.forEach((sp, i) => {
      const ang = ((i * 360) / el.sparks.length + 14) * Math.PI / 180;
      const dist = M.envW * (0.15 + (i % 3) * 0.055) * sparkE;
      sp.style.opacity = (sparkA * 0.95).toFixed(3);
      sp.style.transform =
        'translate(-50%,-50%) translate(' + (Math.cos(ang) * dist).toFixed(1) + 'px,' +
        (Math.sin(ang) * dist - 12 * sparkE).toFixed(1) + 'px) rotate(' +
        (sparkE * 160 * (i % 2 ? 1 : -1)).toFixed(0) + 'deg) scale(' +
        (0.45 + sparkA * 0.75).toFixed(2) + ')';
    });

    const bob = reduce ? 0 : Math.sin(t * 0.0013) * 5;
    const ce = seg(P, T.center[0], T.center[0] + 0.062);
    const ceIn = ease.inQuad(ce);
    const envY = bob + ceIn * vh * 0.22;
    const envOp = 1 - ease.inOutSine(ce);
    const envHidden = envOp <= 0.001;
    const envTransform =
      'translate(-50%,-50%) translate3d(0,' + envY.toFixed(1) + 'px,0) rotate(' +
      (ceIn * 3).toFixed(2) + 'deg) scale(' + (1 - 0.06 * ceIn).toFixed(4) + ')';
    for (const node of [el.envBack, el.envFront, el.flapLayer, el.sealLayer]) {
      node.style.transform = envTransform;
      node.style.opacity = envOp.toFixed(3);
      node.style.visibility = envHidden ? 'hidden' : 'visible';
      // Hide the fully opened hinge before the paper starts crossing it.
      if (node === el.flapLayer) {
        const flapFade = 1 - ease.inOutSine(seg(P, T.flap[1], T.flap[1] + 0.025));
        node.style.opacity = (envOp * flapFade).toFixed(4);
        if (flapFade <= 0.001) node.style.visibility = 'hidden';
      }
    }

    el.envShadow.style.transform =
      'translate(-50%,-50%) translate3d(0,' + (envY + M.envH * 0.56).toFixed(1) + 'px,0) scale(' +
      (1 - 0.1 * ceIn).toFixed(3) + ')';
    el.envShadow.style.opacity = (0.55 * envOp).toFixed(3);

    // 4) Carta
    let ly = 0, ls = 1, lr = -0.7, lop = 1, lvis = 'visible', clip = 'none';
    if (P < T.center[0]) {
      // Sale del sobre. Se recorta por abajo a la altura del borde del sobre.
      const r = ease.inOutCubic(seg(P, T.rise[0], T.rise[1]));
      ly = lerp(M.yIn + bob, M.yRiseEnd, r);
      ls = M.sIn;
      lr = 0;
      const dBottom = envY + M.envH / 2 - 6 - ly;
      const local = M.lh / 2 + dBottom / ls;
      const inset = clamp(M.lh - local, 0, M.lh);
      if (inset > 0.5) clip = 'inset(0px 0px ' + inset.toFixed(1) + 'px 0px)';
    } else if (P < T.center[1]) {
      // La carta crece hasta el centro.
      const u = ease.inOutCubic(seg(P, T.center[0], T.center[1]));
      ly = lerp(M.yRiseEnd, 0, u);
      ls = lerp(M.sIn, 1, u);
      lr = -0.7 * u;
    } else if (P < T.leave[0]) {
      // Lectura: la carta se queda quieta.
      ly = reduce ? 0 : Math.sin(t * 0.0011) * 2 * ease.inOutSine(seg(P, T.center[1], T.center[1] + 0.035)) * (1 - ease.inOutSine(seg(P, T.leave[0] - 0.035, T.leave[0])));
    } else {
      // Se va volando.
      const lv = ease.inOutCubic(seg(P, T.leave[0], T.leave[1]));
      ly = -lv * (vh * 0.7 + M.lh * 0.5);
      ls = 1 - 0.22 * lv;
      lr = -0.7 - 9 * lv;
      lop = 1 - ease.inCubic(seg(P, T.leave[0] + 0.012, T.leave[1] - 0.004));
      if (lv >= 0.999) lvis = 'hidden';
    }
    el.letter.style.transform =
      'translate(-50%,-50%) translate3d(0,' + ly.toFixed(1) + 'px,0) scale(' + ls.toFixed(4) +
      ') rotate(' + lr.toFixed(2) + 'deg)';
    el.letter.style.opacity = lop.toFixed(3);
    el.letter.style.clipPath = clip;
    el.letter.style.visibility = lvis;

    // Lectura: el texto sube y cada párrafo aparece al entrar en la hoja.
    const q = seg(P, T.read[0], T.read[1]);
    const scrolled = M.maxScroll * q;
    el.letterInner.style.transform = 'translate3d(0,' + (-scrolled).toFixed(1) + 'px,0)';
    const V = M.viewH;
    for (let i = 0; i < el.reveals.length; i++) {
      const node = el.reveals[i];
      const y = M.tops[i] - scrolled;
      const posT = clamp((0.8 * V - y) / 88);
      const gateStart = i === 0 ? -0.09 : i * 0.035 - 0.04;
      const gateT = clamp((q - gateStart) / 0.12);
      const tt = ease.inOutSine(Math.min(posT, gateT));
      node.style.opacity = tt.toFixed(3);
      node.style.transform = 'translate3d(0,' + ((1 - tt) * 18).toFixed(1) + 'px,0)';
    }

    // 5) Final
    el.finale.style.opacity = fe.toFixed(3);
    el.finale.style.visibility = f <= 0.001 ? 'hidden' : 'visible';
    el.finale.style.transform = 'translate3d(0,' + ((1 - fe) * 34).toFixed(1) + 'px,0)';

    el.fLines.forEach((ln, i) => {
      const lt = ease.outBack(clamp((f - i * 0.12) / 0.5));
      const la = ease.outCubic(clamp((f - i * 0.12) / 0.38));
      ln.style.opacity = la.toFixed(3);
      ln.style.transform =
        'translate3d(0,' + ((1 - lt) * 48).toFixed(1) + 'px,0) scale(' + (0.9 + 0.1 * lt).toFixed(3) + ')';
    });
    const subT = ease.outCubic(seg(f, 0.42, 0.78));
    el.fSub.style.opacity = subT.toFixed(3);
    el.fSub.style.transform = 'translate3d(0,' + ((1 - subT) * 14).toFixed(1) + 'px,0)';
    const treeT = ease.outBack(seg(f, 0.22, 0.8));
    el.tree.style.opacity = seg(f, 0.2, 0.55).toFixed(3);
    el.tree.style.transform = 'scale(' + (0.82 + 0.18 * treeT).toFixed(3) + ')';
    const btnT = ease.outCubic(seg(f, 0.62, 0.95));
    el.fBtn.style.opacity = btnT.toFixed(3);
    el.fBtn.style.transform = 'translate3d(0,' + ((1 - btnT) * 14).toFixed(1) + 'px,0)';

    // 6) Barra de progreso
    el.railFill.style.height = (P * 100).toFixed(1) + '%';
    el.railStar.style.top = (P * 100).toFixed(1) + '%';
  }

  // ---------- Bucle ----------
  let P = 0, Ps = 0, last = performance.now(), started = false;

  function frame(now) {
    const dtMs = Math.min(60, Math.max(1, now - last));
    last = now;
    const rect = el.stage.getBoundingClientRect();
    P = clamp(-rect.top / M.range);
    if (!started) { Ps = P; started = true; }
    const k = reduce ? 1 : 1 - Math.exp(-dtMs / 115);
    Ps += (P - Ps) * k;
    if (Math.abs(P - Ps) < 0.00015) Ps = P;
    if (!document.hidden && rect.bottom > 0 && rect.top < M.vh) {
      render(Ps, now);
      snow.draw(now, dtMs / 1000);
    }
    requestAnimationFrame(frame);
  }

  el.again.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  measure();
  last = performance.now();
  requestAnimationFrame(frame);
})();
