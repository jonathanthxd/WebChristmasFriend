/* ==========================================================================
   Una carta para ti · Navidad 2026
   Master Scroll Choreography Loop & Interactive Controller
   ========================================================================== */
(() => {
  'use strict';

  const App = window.ChristmasApp || {};
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));

  const ease = {
    inQuad: t => t * t,
    outQuad: t => 1 - (1 - t) * (1 - t),
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    inOutQuart: t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
    outQuart: t => 1 - Math.pow(1 - t, 4),
    outBack: t => {
      const c1 = 1.65;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  // Scroll timeline acts (0 -> 1)
  const T = {
    heroOut: [0.005, 0.110],
    ribbon:  [0.060, 0.145],
    seal:    [0.095, 0.165],
    flap:    [0.135, 0.245],
    rise:    [0.225, 0.345],
    unfold:  [0.325, 0.425],
    read:    [0.420, 0.780],
    leave:   [0.790, 0.875],
    finale:  [0.845, 0.975]
  };

  const CHAPTERS = [
    { max: 0.12, idx: '01', name: 'Nochebuena', dot: 0 },
    { max: 0.41, idx: '02', name: 'La apertura', dot: 1 },
    { max: 0.83, idx: '03', name: 'Unas palabras', dot: 2 },
    { max: 1.01, idx: '04', name: 'Feliz Navidad', dot: 3 }
  ];

  const el = {
    stage: $('#stage'),
    pin: $('#pin'),
    skyCanvas: $('#skyCanvas'),
    fxCanvas: $('#fxCanvas'),
    envShadow: $('#envShadow'),
    envBack: $('#envBack'),
    envFront: $('#envFront'),
    flapLayer: $('#flapLayer'),
    flap: $('#flap'),
    ribbonLayer: $('#ribbonLayer'),
    ribbonLeft: $('#ribbonLeft'),
    ribbonRight: $('#ribbonRight'),
    ribbonBow: $('#ribbonBow'),
    sealLayer: $('#sealLayer'),
    seal: $('#seal'),
    sealAura: $('#sealAura'),
    letter: $('#letter'),
    letterView: $('#letterView'),
    letterInner: $('#letterInner'),
    creaseTop: $('#creaseTop'),
    creaseBottom: $('#creaseBottom'),
    letterSheen: $('#letterSheen'),
    reveals: $$('[data-reveal]', $('#letter')),
    inkWords: $$('.ink-red, .ink-green', $('#letter')),
    heartPath: $('.heart-path', $('#letter')),
    hero: $('#hero'),
    hint: $('#hint'),
    openLetter: $('#openLetter'),
    finale: $('#finale'),
    fEyebrow: $('#fEyebrow'),
    fLines: $$('[data-f-line]'),
    fSub: $('#fSub'),
    fActions: $('.finale__actions'),
    treeAnchor: $('#treeAnchor'),
    again: $('#again'),
    chapterIndex: $('#chapterIndex'),
    chapterName: $('#chapterName'),
    audioToggle: $('#audioToggle'),
    audioLabel: $('#audioLabel'),
    railFill: $('#railFill'),
    railStar: $('#railStar'),
    railDots: $$('.rail__dot')
  };

  // Engines
  const sky = App.createSky ? App.createSky(el.skyCanvas) : null;
  const fx = App.createParticlesFX ? App.createParticlesFX(el.fxCanvas) : null;
  const audio = App.createAudioSynth ? App.createAudioSynth() : null;

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  if (mqReduce.addEventListener) {
    mqReduce.addEventListener('change', e => { reduce = e.matches; });
  }

  // Smooth mouse parallax tracking
  let targetMx = 0, targetMy = 0, mx = 0, my = 0;
  let prevClientX = null, prevClientY = null;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  if (finePointer) {
    window.addEventListener('pointermove', e => {
      targetMx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      if (fx && !reduce && prevClientX !== null) {
        fx.addCursorSpark(e.clientX, e.clientY, e.clientX - prevClientX, e.clientY - prevClientY);
      }
      prevClientX = e.clientX;
      prevClientY = e.clientY;
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      targetMx = 0;
      targetMy = 0;
      prevClientX = null;
      prevClientY = null;
    });
  }

  // ---------- Measurement ----------
  const M = {
    vw: 1, vh: 1, envW: 460, envH: 304, lw: 620, lh: 520,
    sIn: 0.72, yIn: 40, yRiseEnd: -200, viewH: 480, maxScroll: 0,
    range: 1, tops: [], inkTops: [], anchorRect: null
  };

  function measure() {
    M.vw = window.innerWidth;
    M.vh = window.innerHeight;
    M.envW = el.envBack.offsetWidth || 460;
    M.envH = el.envBack.offsetHeight || 304;
    M.lw = el.letter.offsetWidth || 620;
    M.lh = el.letter.offsetHeight || 520;

    // Fit letter neatly inside envelope width when tucked
    M.sIn = (M.envW * 0.78) / M.lw;
    M.yIn = 0.08 * M.envH + (M.lh * M.sIn) * 0.42;
    M.yRiseEnd = -(M.envH * 0.5 + 14 + (M.lh * M.sIn) * 0.34);

    M.viewH = el.letterView.clientHeight || 400;
    M.maxScroll = Math.max(0, el.letterInner.scrollHeight - M.viewH + 14);
    M.range = Math.max(1, el.stage.offsetHeight - el.pin.offsetHeight);

    M.tops = el.reveals.map(n => n.offsetTop);
    M.inkTops = el.inkWords.map(n => {
      let y = 0;
      let cur = n;
      while (cur && cur !== el.letterInner) {
        y += cur.offsetTop;
        cur = cur.offsetParent;
      }
      return y;
    });

    if (sky) sky.resize();
    if (fx) fx.resize();
    if (el.treeAnchor) {
      M.anchorRect = el.treeAnchor.getBoundingClientRect();
    }
  }

  let resizeRaf = 0;
  function scheduleMeasure() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; measure(); });
  }
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('orientationchange', () => setTimeout(measure, 160));
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(el.pin);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }

  // ---------- Cancellable Eased Auto-Scroll ----------
  let autoRaf = 0;
  function cancelAutoScroll() {
    if (autoRaf) {
      cancelAnimationFrame(autoRaf);
      autoRaf = 0;
    }
  }

  function smoothScrollToProgress(targetP, durationMs = 1800) {
    cancelAutoScroll();
    const stageTop = window.scrollY + el.stage.getBoundingClientRect().top;
    const destY = stageTop + clamp(targetP) * M.range;
    if (reduce) {
      window.scrollTo({ top: destY, behavior: 'auto' });
      return;
    }
    const startY = window.scrollY;
    const dist = destY - startY;
    if (Math.abs(dist) < 2) return;
    const t0 = performance.now();

    function step(now) {
      const t = clamp((now - t0) / durationMs);
      const e = ease.inOutCubic(t);
      window.scrollTo(0, startY + dist * e);
      if (t < 1) {
        autoRaf = requestAnimationFrame(step);
      } else {
        autoRaf = 0;
      }
    }
    autoRaf = requestAnimationFrame(step);
  }

  window.addEventListener('wheel', cancelAutoScroll, { passive: true });
  window.addEventListener('touchstart', cancelAutoScroll, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)) {
      cancelAutoScroll();
    }
  });

  // UI buttons
  el.openLetter.addEventListener('click', () => {
    smoothScrollToProgress(0.435, 2600);
  });

  el.again.addEventListener('click', () => {
    smoothScrollToProgress(0, 2200);
  });

  el.railDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const target = parseFloat(dot.getAttribute('data-target') || '0');
      smoothScrollToProgress(target, 1500);
    });
  });

  el.audioToggle.addEventListener('click', () => {
    if (!audio) return;
    const active = audio.toggle();
    el.audioToggle.classList.toggle('is-playing', active);
    el.audioToggle.setAttribute('aria-pressed', active ? 'true' : 'false');
    el.audioToggle.setAttribute('aria-label', active ? 'Silenciar caja musical' : 'Activar música de caja musical');
    if (el.audioLabel) el.audioLabel.textContent = active ? 'Sonando' : 'Sonido';
  });

  // ---------- Main Render ----------
  let lastSealArmed = true;
  let activeChapterIdx = -1;

  function updateHUD(P) {
    let ch = CHAPTERS[CHAPTERS.length - 1];
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (P < CHAPTERS[i].max) { ch = CHAPTERS[i]; break; }
    }
    if (ch.dot !== activeChapterIdx) {
      activeChapterIdx = ch.dot;
      el.chapterIndex.textContent = ch.idx;
      el.chapterName.textContent = ch.name;
      el.railDots.forEach((d, i) => d.classList.toggle('is-active', i === ch.dot));
    }
    const pct = (clamp(P) * 100).toFixed(2) + '%';
    el.railFill.style.height = pct;
    el.railStar.style.top = pct;
  }

  function render(P, nowMs, dt, scrollVel) {
    const timeSec = nowMs * 0.001;
    const vh = M.vh;

    // 1) Hero & hint
    const heroT = ease.outCubic(seg(P, T.heroOut[0], T.heroOut[1]));
    el.hero.style.opacity = (1 - heroT).toFixed(3);
    el.hero.style.transform = `translate3d(0, ${(-44 * heroT).toFixed(1)}px, 0) scale(${(1 - 0.03 * heroT).toFixed(4)})`;
    el.hero.style.visibility = heroT >= 0.998 ? 'hidden' : 'visible';

    const hintT = ease.outQuad(seg(P, 0.005, 0.068));
    el.hint.style.opacity = (1 - hintT).toFixed(3);
    el.hint.style.transform = `translateX(-50%) translate3d(0, ${(18 * hintT).toFixed(1)}px, 0)`;
    el.hint.style.visibility = hintT >= 0.998 ? 'hidden' : 'visible';
    el.openLetter.tabIndex = hintT >= 0.8 ? -1 : 0;

    // 2) WebGL Atmospheric Sky
    const warmth = ease.inOutSine(seg(P, 0.80, 0.94));
    if (sky) {
      sky.render(timeSec, P, warmth, mx, my);
    }

    // 3) Envelope Idle Float + Exit Glide (during unfold)
    const bob = reduce ? 0 : Math.sin(timeSec * 1.15) * 4.5;
    const rotIdleX = reduce ? 0 : (-my * 5.5);
    const rotIdleY = reduce ? 0 : (mx * 7.5);

    const envExit = seg(P, T.unfold[0], T.unfold[0] + 0.088);
    const envExitE = ease.inCubic(envExit);
    const envY = bob + envExitE * vh * 0.34;
    const envRotX = rotIdleX * (1 - envExitE) - envExitE * 26;
    const envRotY = rotIdleY * (1 - envExitE);
    const envScale = 1 - 0.1 * envExitE;
    const envOp = 1 - ease.inOutSine(envExit);
    const envHidden = envOp <= 0.002;

    const envTransform =
      `translate(-50%, -50%) translate3d(0, ${envY.toFixed(1)}px, 0) ` +
      `rotateX(${envRotX.toFixed(2)}deg) rotateY(${envRotY.toFixed(2)}deg) ` +
      `scale(${envScale.toFixed(4)})`;

    // Ribbon unties smoothly within envelope width and fades gracefully
    const ribT = seg(P, T.ribbon[0], T.ribbon[1]);
    const ribE = ease.inOutCubic(ribT);
    const ribOp = 1 - ease.outQuad(seg(ribT, 0.12, 0.72));
    el.ribbonLeft.style.transform = `translate3d(${(-36 * ribE).toFixed(1)}%, 0, 0) scaleX(${(1 - 0.55 * ribE).toFixed(3)})`;
    el.ribbonLeft.style.opacity = ribOp.toFixed(3);
    el.ribbonRight.style.transform = `translate3d(${(36 * ribE).toFixed(1)}%, 0, 0) scaleX(${(1 - 0.55 * ribE).toFixed(3)})`;
    el.ribbonRight.style.opacity = ribOp.toFixed(3);
    el.ribbonBow.style.transform = `translate(-50%, -39%) translate3d(0, ${(-20 * ribE).toFixed(1)}px, ${(24 * ribE).toFixed(1)}px) scale(${(1 + 0.12 * ribE).toFixed(3)})`;
    el.ribbonBow.style.opacity = (1 - ease.outQuad(seg(ribT, 0.18, 0.78))).toFixed(3);

    // Wax Seal warms, lifts in 3D, pops gold-leaf embers, and releases
    const sealT = seg(P, T.seal[0], T.seal[1]);
    const sealWarm = Math.sin(Math.PI * clamp(sealT / 0.55));
    const sealPop = ease.inCubic(seg(sealT, 0.18, 1));
    el.sealAura.style.opacity = (sealWarm * 0.92).toFixed(3);
    el.sealAura.style.transform = `scale(${(0.75 + 0.55 * sealWarm).toFixed(3)})`;
    el.seal.style.transform =
      `translate(-50%, -50%) translate3d(${(18 * sealPop).toFixed(1)}px, ${(52 * sealPop - 18 * sealWarm).toFixed(1)}px, ${(75 * sealPop).toFixed(1)}px) ` +
      `rotate(${(46 * sealPop).toFixed(1)}deg) scale(${(1 + 0.06 * sealWarm - 0.55 * sealPop).toFixed(3)})`;
    el.seal.style.opacity = (1 - ease.inQuad(seg(sealT, 0.42, 1))).toFixed(3);

    // Trigger gold ember burst once when crossing P = 0.125 downward
    if (P >= 0.125 && lastSealArmed) {
      lastSealArmed = false;
      if (fx && !reduce) {
        const sr = el.seal.getBoundingClientRect();
        fx.triggerSealBurst(sr.left + sr.width * 0.5, sr.top + sr.height * 0.5);
      }
    } else if (P < 0.08) {
      lastSealArmed = true;
    }

    // 3D Flap hinges open 0° -> 176° and ducks behind letter at 95°
    const flapOpen = ease.inOutCubic(seg(P, T.flap[0], T.flap[1]));
    const flapDeg = 176 * flapOpen;
    el.flap.style.transform = `rotateX(${flapDeg.toFixed(2)}deg)`;
    el.flapLayer.style.zIndex = flapOpen > 0.54 ? '2' : '8';

    // Apply shared transform & opacity to envelope layers
    for (const node of [el.envBack, el.envFront, el.flapLayer, el.ribbonLayer, el.sealLayer]) {
      node.style.transform = envTransform;
      node.style.visibility = envHidden ? 'hidden' : 'visible';
      if (node === el.flapLayer) {
        // Softly dissolve open flap behind the letter once it rises well above the hinge
        const hingeFade = 1 - ease.inOutSine(seg(P, T.rise[0] + 0.055, T.unfold[0] + 0.02));
        node.style.opacity = (envOp * hingeFade).toFixed(3);
      } else {
        node.style.opacity = envOp.toFixed(3);
      }
    }

    el.envShadow.style.transform =
      `translate(-50%, -50%) translate3d(0, ${(envY + M.envH * 0.54).toFixed(1)}px, 0) scale(${(envScale * 0.94).toFixed(3)})`;
    el.envShadow.style.opacity = (0.72 * envOp).toFixed(3);
    el.envShadow.style.visibility = envHidden ? 'hidden' : 'visible';

    // 4) Cotton-Rag Letter choreography
    // Keep strictly inside envelope back/pocket until clear, then lift above all envelope layers
    el.letter.style.zIndex = P >= 0.335 ? '10' : '4';

    let ly = 0;
    let ls = M.sIn;
    let lrZ = 0;
    let lrX = 0;
    let lrY = 0;
    let lop = 0;
    let clip = 'none';
    let lvis = 'visible';
    let creaseOp = 0;
    let sheenOp = 0;
    let sheenX = -100;

    if (P < T.flap[0] + 0.02) {
      lvis = 'hidden';
      lop = 0;
    } else if (P < T.unfold[0]) {
      // Rising out of pocket with dynamic bottom clip-path so it never peeks below envelope bottom
      const r = ease.inOutCubic(seg(P, T.rise[0], T.rise[1]));
      ly = lerp(M.yIn + bob, M.yRiseEnd, r);
      ls = M.sIn;
      lrZ = -0.5 * r;
      lrX = rotIdleX * 0.35;
      lrY = rotIdleY * 0.35;
      lop = clamp(seg(P, T.flap[0] + 0.02, T.rise[0] + 0.03));
      creaseOp = 0.92;

      // Clip bottom edge precisely at inner floor of envelope pocket
      const pocketFloorY = envY + M.envH * 0.48 - 4;
      const dBottom = pocketFloorY - ly;
      const localVisibleFromCenter = dBottom / ls;
      const localMaxBottom = M.lh * 0.5 + localVisibleFromCenter;
      const bottomInset = clamp(M.lh - localMaxBottom, 0, M.lh);
      if (bottomInset > 0.5) {
        clip = `inset(0px 0px ${bottomInset.toFixed(1)}px 0px)`;
      }
    } else if (P < T.unfold[1]) {
      // Sweeping forward to center, unfolding from folded creases with a subtle gold sheen sweep
      const u = ease.inOutQuart(seg(P, T.unfold[0], T.unfold[1]));
      ly = lerp(M.yRiseEnd, 0, u);
      ls = lerp(M.sIn, 1, u);
      lrZ = lerp(-0.5, -0.35, u);
      lrX = lerp(10, 0, u) + (reduce ? 0 : -my * 2.2);
      lrY = reduce ? 0 : mx * 3.0;
      lop = 1;
      creaseOp = lerp(0.92, 0.06, ease.outCubic(u));
      sheenOp = Math.sin(Math.PI * u) * 0.55;
      sheenX = lerp(-95, 115, u);
    } else if (P < T.leave[0]) {
      // Reading state: serene floating poise with subtle mouse tilt
      const floatAmt = ease.inOutSine(seg(P, T.unfold[1], T.unfold[1] + 0.04)) *
                       (1 - ease.inOutSine(seg(P, T.leave[0] - 0.04, T.leave[0])));
      ly = reduce ? 0 : Math.sin(timeSec * 0.95) * 2.5 * floatAmt;
      ls = 1;
      lrZ = -0.35;
      lrX = reduce ? 0 : -my * 2.0 * floatAmt;
      lrY = reduce ? 0 : mx * 2.6 * floatAmt;
      lop = 1;
      creaseOp = 0.05;
    } else {
      // Departing upward like a floating lantern
      const lv = ease.inOutCubic(seg(P, T.leave[0], T.leave[1]));
      ly = -lv * (vh * 0.65 + M.lh * 0.45);
      ls = 1 - 0.16 * lv;
      lrZ = -0.35 - 5.5 * lv;
      lrX = 14 * lv;
      lop = 1 - ease.inCubic(seg(P, T.leave[0] + 0.015, T.leave[1] - 0.004));
      creaseOp = 0.05;
      if (lv >= 0.998) lvis = 'hidden';
    }

    el.letter.style.transform =
      `translate(-50%, -50%) translate3d(0, ${ly.toFixed(1)}px, 0) ` +
      `rotateX(${lrX.toFixed(2)}deg) rotateY(${lrY.toFixed(2)}deg) rotateZ(${lrZ.toFixed(2)}deg) ` +
      `scale(${ls.toFixed(4)})`;
    el.letter.style.opacity = lop.toFixed(3);
    el.letter.style.clipPath = clip;
    el.letter.style.visibility = lvis;

    el.creaseTop.style.opacity = creaseOp.toFixed(3);
    el.creaseBottom.style.opacity = creaseOp.toFixed(3);
    el.letterSheen.style.opacity = sheenOp.toFixed(3);
    el.letterSheen.style.transform = `translate3d(${sheenX.toFixed(1)}%, 0, 0)`;

    // 5) Reading text scroll, calligraphic reveals, ink underlines & live SVG heart draw
    const q = seg(P, T.read[0], T.read[1] - 0.045);
    const scrolled = M.maxScroll * q;
    el.letterInner.style.transform = `translate3d(0, ${(-scrolled).toFixed(1)}px, 0)`;

    const V = M.viewH;
    for (let i = 0; i < el.reveals.length; i++) {
      const node = el.reveals[i];
      const y = M.tops[i] - scrolled;
      const posT = clamp((0.88 * V - y) / 86);
      const gateStart = i === 0 ? -0.14 : i * 0.028 - 0.08;
      const gateT = clamp((q - gateStart) / 0.11);
      const tt = ease.outCubic(Math.min(posT, gateT));
      node.style.opacity = tt.toFixed(3);
      node.style.transform = `translate3d(0, ${((1 - tt) * 14).toFixed(1)}px, 0)`;
      if (!reduce) {
        const blur = (1 - tt) * 2.6;
        node.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : 'none';
      }
    }

    // Calligraphic underline sweep on .ink-red / .ink-green words
    for (let i = 0; i < el.inkWords.length; i++) {
      const y = M.inkTops[i] - scrolled;
      const u = ease.outQuart(clamp((0.76 * V - y) / 100));
      el.inkWords[i].style.setProperty('--u', u.toFixed(3));
    }

    // Draw SVG heart beside "Tu amigo"
    if (el.heartPath) {
      const heartT = ease.inOutCubic(seg(q, 0.56, 0.80));
      el.heartPath.style.strokeDasharray = '1';
      el.heartPath.style.strokeDashoffset = (1 - heartT).toFixed(3);
      el.heartPath.style.fillOpacity = ease.outCubic(seg(heartT, 0.40, 1)).toFixed(3);
    }

    // 6) Finale typography & explicit layout anchor for the 3D particle Christmas tree
    const f = seg(P, T.finale[0], T.finale[1]);
    const fe = ease.outCubic(f);
    el.finale.style.opacity = fe.toFixed(3);
    el.finale.style.visibility = f <= 0.002 ? 'hidden' : 'visible';

    const ebT = ease.outCubic(seg(f, 0.04, 0.36));
    el.fEyebrow.style.opacity = ebT.toFixed(3);
    el.fEyebrow.style.transform = `translate3d(0, ${((1 - ebT) * 12).toFixed(1)}px, 0)`;

    el.fLines.forEach((ln, i) => {
      const lt = ease.outCubic(seg(f, 0.08 + i * 0.12, 0.56 + i * 0.10));
      ln.style.opacity = lt.toFixed(3);
      ln.style.transform = `translate3d(0, ${((1 - lt) * 26).toFixed(1)}px, 0)`;
      ln.style.letterSpacing = `${lerp(0.06, -0.02, lt).toFixed(4)}em`;
    });

    const subT = ease.outCubic(seg(f, 0.38, 0.72));
    el.fSub.style.opacity = subT.toFixed(3);
    el.fSub.style.transform = `translate3d(0, ${((1 - subT) * 14).toFixed(1)}px, 0)`;

    const actT = ease.outCubic(seg(f, 0.62, 0.96));
    el.fActions.style.opacity = actT.toFixed(3);
    el.fActions.style.transform = `translate3d(0, ${((1 - actT) * 16).toFixed(1)}px, 0)`;

    // Re-measure anchor rect gently during finale visibility
    if (f > 0.002 && el.treeAnchor) {
      M.anchorRect = el.treeAnchor.getBoundingClientRect();
    }

    // 7) FX Canvas (snowfall, bursts, reading dust motes, 3D spiral Christmas tree)
    const readAlpha = ease.inOutSine(seg(P, T.unfold[1] - 0.03, T.unfold[1] + 0.05)) *
                      (1 - ease.inOutSine(seg(P, T.leave[0], T.leave[1])));
    const treeProg = ease.inOutSine(seg(f, 0.0, 0.94));
    if (fx) {
      fx.draw(nowMs, dt, {
        scrollVel,
        readAlpha,
        finaleProgress: treeProg,
        anchorRect: M.anchorRect,
        mx,
        my,
        reduce
      });
    }

    updateHUD(P);
  }

  // ---------- Master Loop ----------
  let P = 0;
  let Ps = 0;
  let prevPs = 0;
  let last = performance.now();
  let started = false;

  function frame(now) {
    const dtMs = Math.min(60, Math.max(1, now - last));
    const dt = dtMs * 0.001;
    last = now;

    const rect = el.stage.getBoundingClientRect();
    P = clamp(-rect.top / M.range);
    if (!started) {
      Ps = P;
      prevPs = P;
      started = true;
    }

    const k = reduce ? 1 : 1 - Math.exp(-dtMs / 105);
    Ps += (P - Ps) * k;
    if (Math.abs(P - Ps) < 0.00012) Ps = P;

    const scrollVel = (Ps - prevPs) / dt * 160;
    prevPs = Ps;

    const mk = reduce ? 1 : 1 - Math.exp(-dtMs / 140);
    mx += (targetMx - mx) * mk;
    my += (targetMy - my) * mk;

    if (!document.hidden && rect.bottom > -200 && rect.top < M.vh + 200) {
      render(Ps, now, dt, scrollVel);
    }

    requestAnimationFrame(frame);
  }

  measure();
  last = performance.now();
  requestAnimationFrame(frame);
})();
