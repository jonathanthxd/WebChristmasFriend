/* ==========================================================================
   FX Particle Engine:
   - 3-Layer Parallax Bokeh Snowfall (reacts to scroll velocity)
   - Wax Seal Gold-Leaf Ember Burst Emitter
   - Reading Candlelight Dust Motes
   - Subtle Desktop Cursor Stardust
   - 3D Luminous Spiral Christmas Tree (explicit anchor slot, zero overlap)
   Exposes window.ChristmasApp.createParticlesFX(canvas)
   ========================================================================== */
window.ChristmasApp = window.ChristmasApp || {};

window.ChristmasApp.createParticlesFX = function createParticlesFX(canvas) {
  'use strict';

  const ctx = canvas.getContext('2d');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  let W = 1;
  let H = 1;
  let dpr = 1;
  let isMobile = false;

  // Pre-rendered soft glow sprites for ultra-smooth additive rendering
  function makeGlowSprite(inner, mid) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, inner);
    rg.addColorStop(0.28, mid);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  const sprites = {
    snow: makeGlowSprite('rgba(255,252,244,0.95)', 'rgba(220,235,255,0.28)'),
    gold: makeGlowSprite('rgba(255,244,200,1)', 'rgba(232,182,92,0.34)'),
    emerald: makeGlowSprite('rgba(165,240,204,0.9)', 'rgba(28,118,86,0.28)'),
    ruby: makeGlowSprite('rgba(255,180,185,0.95)', 'rgba(176,34,58,0.38)'),
    ice: makeGlowSprite('rgba(235,248,255,0.95)', 'rgba(140,200,235,0.32)')
  };

  // ---------- 1) 3-Layer Parallax Snowfall ----------
  let flakes = [];
  function buildSnow() {
    const count = isMobile ? 68 : 135;
    flakes = [];
    for (let i = 0; i < count; i++) {
      const layerPick = Math.random();
      const layer = layerPick < 0.56 ? 0 : layerPick < 0.86 ? 1 : 2;
      flakes.push({
        layer,
        x: rnd(0, W),
        y: rnd(-20, H),
        r: layer === 0 ? rnd(0.8, 1.5) : layer === 1 ? rnd(1.8, 3.0) : rnd(4.5, 9.5),
        vy: layer === 0 ? rnd(16, 28) : layer === 1 ? rnd(30, 48) : rnd(44, 68),
        vx: rnd(-7, 7),
        amp: layer === 0 ? rnd(6, 14) : layer === 1 ? rnd(14, 26) : rnd(20, 38),
        spd: rnd(0.32, 0.85),
        ph: rnd(0, Math.PI * 2),
        a: layer === 0 ? rnd(0.28, 0.52) : layer === 1 ? rnd(0.42, 0.68) : rnd(0.14, 0.28)
      });
    }
  }

  // ---------- 2) Reading Dust Motes ----------
  let motes = [];
  function buildMotes() {
    const count = isMobile ? 26 : 44;
    motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: rnd(0.08, 0.92),
        y: rnd(0.1, 0.9),
        r: rnd(1.5, 3.6),
        ph: rnd(0, Math.PI * 2),
        spd: rnd(0.22, 0.55),
        drift: rnd(0.008, 0.024)
      });
    }
  }

  // ---------- 3) Burst & Cursor Spark Pools ----------
  const bursts = [];
  const cursorSparks = [];
  let lastCursorTime = 0;

  function triggerSealBurst(x, y) {
    const count = isMobile ? 54 : 84;
    for (let i = 0; i < count; i++) {
      const ang = rnd(0, Math.PI * 2);
      const speed = rnd(70, 340) * (Math.random() < 0.25 ? 1.3 : 1);
      const isStar = Math.random() < 0.28;
      bursts.push({
        x: x + rnd(-10, 10),
        y: y + rnd(-10, 10),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - rnd(30, 110),
        life: 1,
        decay: rnd(0.48, 1.05),
        size: isStar ? rnd(4.5, 8.5) : rnd(2.2, 5.2),
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-4, 4),
        isStar,
        hue: Math.random() < 0.8 ? 'gold' : 'ruby'
      });
    }
  }

  function addCursorSpark(x, y, vx, vy) {
    const now = performance.now();
    if (now - lastCursorTime < 34 || cursorSparks.length > 52) return;
    lastCursorTime = now;
    cursorSparks.push({
      x: x + rnd(-4, 4),
      y: y + rnd(-4, 4),
      vx: vx * 0.14 + rnd(-12, 12),
      vy: vy * 0.14 + rnd(-18, 6),
      life: 1,
      decay: rnd(1.15, 1.85),
      size: rnd(2.5, 5.5)
    });
  }

  // ---------- 4) 3D Luminous Spiral Christmas Tree ----------
  let treeParticles = [];
  let treeOrnaments = [];
  let treeFireflies = [];

  function buildTree() {
    const totalMist = isMobile ? 420 : 760;
    const totalGarland = isMobile ? 310 : 560;
    const totalOrnaments = isMobile ? 30 : 48;
    const totalFlies = isMobile ? 95 : 165;
    const baseRingCount = isMobile ? 65 : 110;

    treeParticles = [];
    treeOrnaments = [];
    treeFireflies = [];

    // Helper for conical tiered evergreen bough shape
    function coneRadius(u) {
      // u = 0 (base) -> 1 (apex)
      const taper = Math.pow(1 - u, 0.88);
      const tier = 1 + 0.17 * Math.sin(u * Math.PI * 11.0);
      return taper * tier;
    }

    // A) Emerald-pine needle mist
    for (let i = 0; i < totalMist; i++) {
      const u = Math.pow(Math.random(), 0.78) * 0.96;
      const maxR = coneRadius(u);
      const r = maxR * (0.36 + 0.64 * Math.sqrt(Math.random()));
      const ang = rnd(0, Math.PI * 2);
      const droop = (r / Math.max(maxR, 0.05)) * 0.032;
      treeParticles.push({
        kind: 'pine',
        u,
        r,
        ang,
        yOff: droop,
        size: rnd(1.9, 4.2),
        tw: rnd(0, Math.PI * 2),
        twSpd: rnd(1.0, 2.8),
        a: rnd(0.28, 0.62)
      });
    }

    // B) Double-helix golden stardust garlands (sculpted & crisp)
    const turns = 6.8;
    for (let strand = 0; strand < 2; strand++) {
      const phase = strand * Math.PI;
      const perStrand = Math.floor(totalGarland / 2);
      for (let i = 0; i < perStrand; i++) {
        const u = i / (perStrand - 1);
        const maxR = coneRadius(u) * (strand === 0 ? 1.04 : 0.96);
        const ang = u * Math.PI * 2 * turns + phase + rnd(-0.025, 0.025);
        const scatter = rnd(-0.009, 0.009);
        treeParticles.push({
          kind: 'garland',
          strand,
          idx: i,
          u: clamp(u, 0, 0.985),
          r: Math.max(0.006, maxR + scatter),
          ang,
          yOff: rnd(-0.004, 0.004),
          size: strand === 0 ? rnd(2.3, 4.9) : rnd(1.8, 3.6),
          tw: rnd(0, Math.PI * 2),
          twSpd: rnd(1.6, 3.6),
          a: strand === 0 ? rnd(0.72, 1.0) : rnd(0.48, 0.84)
        });
      }
    }

    // C) Luminous base snow-ring stardust
    for (let i = 0; i < baseRingCount; i++) {
      const ang = (i / baseRingCount) * Math.PI * 2 + rnd(-0.04, 0.04);
      const r = rnd(0.76, 1.32);
      treeParticles.push({
        kind: 'base',
        u: 0,
        r,
        ang,
        yOff: rnd(-0.006, 0.012),
        size: rnd(1.6, 3.4),
        tw: rnd(0, Math.PI * 2),
        twSpd: rnd(0.9, 2.2),
        a: rnd(0.24, 0.54)
      });
    }

    // D) Jewel bokeh ornaments (ruby, champagne gold, ice pearl)
    const palette = ['ruby', 'gold', 'ice'];
    for (let i = 0; i < totalOrnaments; i++) {
      const u = 0.07 + Math.pow(Math.random(), 0.9) * 0.78;
      const r = coneRadius(u) * 1.02;
      const ang = i * 2.39996 + rnd(-0.22, 0.22); // golden angle distribution
      treeOrnaments.push({
        u,
        r,
        ang,
        color: palette[i % palette.length],
        size: rnd(4.2, 8.2),
        tw: rnd(0, Math.PI * 2),
        twSpd: rnd(1.2, 2.6)
      });
    }

    // E) Orbiting fairy-dust fireflies
    for (let i = 0; i < totalFlies; i++) {
      const u = rnd(0.02, 0.96);
      const r = coneRadius(u) + rnd(0.12, 0.58);
      treeFireflies.push({
        u,
        r,
        ang: rnd(0, Math.PI * 2),
        angSpd: rnd(-0.32, 0.32) || 0.14,
        bobAmp: rnd(0.015, 0.045),
        bobSpd: rnd(0.8, 2.2),
        ph: rnd(0, Math.PI * 2),
        size: rnd(1.6, 3.2),
        a: rnd(0.32, 0.78)
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, canvas.clientWidth || window.innerWidth);
    H = Math.max(1, canvas.clientHeight || window.innerHeight);
    isMobile = W < 640;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSnow();
    buildMotes();
    buildTree();
  }

  function drawFourPointStar(x, y, rOuter, rInner, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTree(timeSec, finaleProgress, anchorRect, mx, my, reduce) {
    if (finaleProgress <= 0.01 || !anchorRect || anchorRect.height < 40) return;

    const cx = anchorRect.left + anchorRect.width * 0.5 + mx * 14;
    const treeH = anchorRect.height * 0.84;
    const baseY = anchorRect.bottom - anchorRect.height * 0.06;
    const maxRadius = Math.min(anchorRect.width * 0.41, treeH * 0.43);

    const rotY = (reduce ? 0.35 : timeSec * 0.34) + mx * 0.55;
    const tiltX = 0.16 + my * 0.08;
    const focal = 640;

    // Soft warm radiance behind tree center
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const treeAura = ctx.createRadialGradient(cx, baseY - treeH * 0.44, 6, cx, baseY - treeH * 0.44, treeH * 0.72);
    const auraA = 0.24 * finaleProgress;
    treeAura.addColorStop(0, `rgba(245, 204, 128, ${auraA.toFixed(3)})`);
    treeAura.addColorStop(0.45, `rgba(182, 118, 62, ${(auraA * 0.45).toFixed(3)})`);
    treeAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = treeAura;
    ctx.fillRect(cx - treeH, baseY - treeH * 1.25, treeH * 2, treeH * 1.45);

    // Subtle glowing floor pool under the tree
    const floorGlow = ctx.createRadialGradient(cx, baseY, 4, cx, baseY, maxRadius * 1.55);
    floorGlow.addColorStop(0, `rgba(255, 224, 152, ${(0.28 * finaleProgress).toFixed(3)})`);
    floorGlow.addColorStop(0.55, `rgba(218, 154, 78, ${(0.1 * finaleProgress).toFixed(3)})`);
    floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(1, 0.26);
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.arc(0, 0, maxRadius * 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const projList = [];
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const revealFront = finaleProgress * 1.18;

    // Project mist, garlands, and base ring
    for (let i = 0; i < treeParticles.length; i++) {
      const p = treeParticles[i];
      const reveal = clamp((revealFront - p.u) / 0.22);
      if (reveal <= 0.005) continue;

      const rr = p.r * maxRadius * (0.85 + 0.15 * reveal);
      const x3 = Math.cos(p.ang) * rr;
      const z3 = Math.sin(p.ang) * rr;
      const y3 = (p.u - p.yOff) * treeH;

      const rx = x3 * cosR - z3 * sinR;
      const rz = x3 * sinR + z3 * cosR;
      const py3 = y3 - rz * tiltX;
      const depth = focal / (focal + rz + 140);
      const sx = cx + rx * depth;
      const sy = baseY - py3 * depth;

      const tw = 0.68 + 0.32 * Math.sin(timeSec * p.twSpd + p.tw);
      const alpha = p.a * reveal * tw * clamp((depth - 0.5) * 2.2, 0.25, 1);

      projList.push({
        z: rz,
        sx,
        sy,
        size: p.size * depth * (0.7 + 0.3 * reveal),
        alpha,
        sprite: p.kind === 'pine' ? sprites.emerald : sprites.gold
      });
    }

    // Project ornaments
    for (let i = 0; i < treeOrnaments.length; i++) {
      const o = treeOrnaments[i];
      const reveal = clamp((revealFront - o.u) / 0.18);
      if (reveal <= 0.005) continue;

      const rr = o.r * maxRadius;
      const x3 = Math.cos(o.ang) * rr;
      const z3 = Math.sin(o.ang) * rr;
      const y3 = o.u * treeH;

      const rx = x3 * cosR - z3 * sinR;
      const rz = x3 * sinR + z3 * cosR;
      const py3 = y3 - rz * tiltX;
      const depth = focal / (focal + rz + 140);
      const sx = cx + rx * depth;
      const sy = baseY - py3 * depth;
      const tw = 0.78 + 0.22 * Math.sin(timeSec * o.twSpd + o.tw);

      projList.push({
        z: rz,
        sx,
        sy,
        size: o.size * depth * reveal,
        alpha: 0.92 * reveal * tw * clamp((depth - 0.45) * 2.0, 0.3, 1),
        sprite: sprites[o.color],
        ornament: true
      });
    }

    // Project orbiting fireflies
    for (let i = 0; i < treeFireflies.length; i++) {
      const f = treeFireflies[i];
      const reveal = clamp((finaleProgress - 0.15) / 0.65);
      if (reveal <= 0.005) continue;

      const ang = f.ang + (reduce ? 0 : timeSec * f.angSpd);
      const rr = f.r * maxRadius;
      const x3 = Math.cos(ang) * rr;
      const z3 = Math.sin(ang) * rr;
      const y3 = (f.u + Math.sin(timeSec * f.bobSpd + f.ph) * f.bobAmp) * treeH;

      const rx = x3 * cosR - z3 * sinR;
      const rz = x3 * sinR + z3 * cosR;
      const py3 = y3 - rz * tiltX;
      const depth = focal / (focal + rz + 140);
      const tw = 0.45 + 0.55 * Math.sin(timeSec * 2.4 + f.ph);

      projList.push({
        z: rz,
        sx: cx + rx * depth,
        sy: baseY - py3 * depth,
        size: f.size * depth,
        alpha: f.a * reveal * tw,
        sprite: sprites.gold
      });
    }

    // Sort back-to-front
    projList.sort((a, b) => b.z - a.z);

    // Draw delicate luminous golden helix ribbon connecting strand-0 garland points
    const strand0 = [];
    for (let i = 0; i < treeParticles.length; i++) {
      const p = treeParticles[i];
      if (p.kind !== 'garland' || p.strand !== 0) continue;
      const reveal = clamp((revealFront - p.u) / 0.22);
      if (reveal <= 0.05) continue;
      const rr = p.r * maxRadius * (0.85 + 0.15 * reveal);
      const x3 = Math.cos(p.ang) * rr;
      const z3 = Math.sin(p.ang) * rr;
      const y3 = (p.u - p.yOff) * treeH;
      const rx = x3 * cosR - z3 * sinR;
      const rz = x3 * sinR + z3 * cosR;
      const py3 = y3 - rz * tiltX;
      const depth = focal / (focal + rz + 140);
      strand0.push({ sx: cx + rx * depth, sy: baseY - py3 * depth, z: rz, reveal });
    }
    if (strand0.length > 2) {
      ctx.lineCap = 'round';
      for (let i = 1; i < strand0.length; i++) {
        const a = strand0[i - 1];
        const b = strand0[i];
        const isFront = (a.z + b.z) * 0.5 < 0;
        const alpha = (isFront ? 0.34 : 0.10) * Math.min(a.reveal, b.reveal);
        ctx.strokeStyle = `rgba(255, 224, 148, ${alpha.toFixed(3)})`;
        ctx.lineWidth = isFront ? 1.8 : 0.9;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    for (let i = 0; i < projList.length; i++) {
      const pt = projList[i];
      const s = pt.size * (pt.ornament ? 2.6 : 2.3);
      ctx.globalAlpha = clamp(pt.alpha, 0, 1);
      ctx.drawImage(pt.sprite, pt.sx - s, pt.sy - s, s * 2, s * 2);
      if (pt.ornament) {
        ctx.fillStyle = 'rgba(255,252,240,0.92)';
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crowning 8-point North Star seated gracefully right at the radiant apex
    const starReveal = clamp((finaleProgress - 0.45) / 0.45);
    if (starReveal > 0.01) {
      const starX = cx;
      const starY = baseY - treeH * 0.975;
      const pulse = reduce ? 1 : 0.92 + 0.08 * Math.sin(timeSec * 2.2);
      const sGlow = (isMobile ? 54 : 74) * starReveal * pulse;

      ctx.globalAlpha = 0.95 * starReveal;
      ctx.drawImage(sprites.gold, starX - sGlow, starY - sGlow, sGlow * 2, sGlow * 2);

      // Subtle elongated cross flare
      drawFourPointStar(starX, starY, (isMobile ? 28 : 38) * starReveal * pulse, 2.2 * starReveal, 0, '#fff7dc', 0.96 * starReveal);
      drawFourPointStar(starX, starY, (isMobile ? 16 : 22) * starReveal * pulse, 1.8 * starReveal, Math.PI / 4, '#f7e3b2', 0.80 * starReveal);

      ctx.globalAlpha = starReveal;
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.arc(starX, starY, 3.6 * starReveal, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function draw(nowMs, dt, state) {
    const timeSec = nowMs * 0.001;
    const { scrollVel, readAlpha, finaleProgress, anchorRect, mx, my, reduce } = state;

    ctx.clearRect(0, 0, W, H);

    // 1) 3-Layer Parallax Snowfall (calmer while reading)
    const snowDim = 1 - readAlpha * 0.56;
    const wind = reduce ? 0 : clamp(scrollVel * 0.22, -160, 160);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!reduce) {
        f.y += f.vy * dt * (1 + Math.abs(scrollVel) * 0.0018);
        f.x += (f.vx + wind * (0.2 + f.layer * 0.45) + Math.sin(timeSec * f.spd + f.ph) * f.amp) * dt;
        if (f.y > H + 18) { f.y = -18; f.x = rnd(0, W); }
        if (f.x < -20) f.x = W + 20;
        else if (f.x > W + 20) f.x = -20;
      }

      // Fade bokeh flakes directly over the center reading pane so paper typography stays pristine
      const inCenter = readAlpha > 0.05 && f.x > W * 0.14 && f.x < W * 0.86 && f.y > H * 0.18 && f.y < H * 0.84;
      const alpha = f.a * snowDim * (inCenter ? (1 - readAlpha * 0.82) : 1);
      if (alpha < 0.02) continue;

      if (f.layer === 2) {
        ctx.globalAlpha = alpha;
        const s = f.r * 1.9;
        ctx.drawImage(sprites.snow, f.x - s, f.y - s, s * 2, s * 2);
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.layer === 1 ? '#f8f3e8' : '#dde8f8';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 2) Warm Reading Candlelight Dust Motes (framing outside margins around the letter)
    if (readAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const x = m.x * W + Math.sin(timeSec * m.spd + m.ph) * 24;
        const y = m.y * H + Math.cos(timeSec * m.spd * 0.7 + m.ph) * 16;
        // Skip motes directly over the center text region
        if (x > W * 0.18 && x < W * 0.82 && y > H * 0.18 && y < H * 0.84) continue;
        const tw = 0.45 + 0.55 * Math.sin(timeSec * 1.3 + m.ph);
        const s = m.r * 2.8;
        ctx.globalAlpha = readAlpha * tw * 0.36;
        ctx.drawImage(sprites.gold, x - s, y - s, s * 2, s * 2);
      }
      ctx.restore();
    }

    // 3) 3D Luminous Spiral Christmas Tree
    drawTree(timeSec, finaleProgress, anchorRect, mx, my, reduce);

    // 4) Wax Seal Gold-Leaf Ember Burst (accelerates decay if user jumps into reading)
    if (bursts.length > 0) {
      const burstFade = 1 - clamp(readAlpha * 1.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vx *= Math.pow(0.24, dt);
        b.vy = b.vy * Math.pow(0.28, dt) + 120 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vr * dt;
        b.life -= b.decay * dt * (readAlpha > 0.15 ? 4.5 : 1);
        if (b.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        const a = clamp(b.life, 0, 1) * burstFade;
        if (a < 0.01) continue;
        if (b.isStar) {
          drawFourPointStar(b.x, b.y, b.size * (0.6 + 0.4 * a), b.size * 0.22, b.rot, '#fff4cf', a);
        } else {
          const sp = b.hue === 'ruby' ? sprites.ruby : sprites.gold;
          const s = b.size * 2.3;
          ctx.globalAlpha = a * 0.92;
          ctx.drawImage(sp, b.x - s, b.y - s, s * 2, s * 2);
        }
      }
      ctx.restore();
    }

    // 5) Subtle Cursor Stardust
    if (cursorSparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = cursorSparks.length - 1; i >= 0; i--) {
        const c = cursorSparks[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.life -= c.decay * dt;
        if (c.life <= 0) {
          cursorSparks.splice(i, 1);
          continue;
        }
        const s = c.size * 2.1;
        ctx.globalAlpha = c.life * 0.65;
        ctx.drawImage(sprites.gold, c.x - s, c.y - s, s * 2, s * 2);
      }
      ctx.restore();
    }
  }

  resize();
  return { resize, draw, triggerSealBurst, addCursorSpark };
};
