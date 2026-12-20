/* ==========================================================================
   WebGL1 Nordic Night Sky, Volumetric Aurora Borealis & Alpine Horizon
   Exposes window.ChristmasApp.createSky(canvas)
   Includes graceful Canvas 2D fallback if WebGL is unavailable.
   ========================================================================== */
window.ChristmasApp = window.ChristmasApp || {};

window.ChristmasApp.createSky = function createSky(canvas) {
  'use strict';

  const VERT_SRC = [
    'attribute vec2 a_pos;',
    'void main() {',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  const FRAG_SRC = [
    'precision highp float;',
    'uniform vec2 u_res;',
    'uniform float u_time;',
    'uniform float u_progress;',
    'uniform float u_warmth;',
    'uniform vec2 u_mouse;',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(234.34, 435.345));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(',
    '    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
    '    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),',
    '    u.y',
    '  );',
    '}',
    '',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);',
    '  for (int i = 0; i < 4; i++) {',
    '    v += a * noise(p);',
    '    p = rot * p * 2.03 + vec2(1.7, 9.2);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',
    '',
    'float stars(vec2 uv, float scale, float density, float t) {',
    '  vec2 gv = fract(uv * scale) - 0.5;',
    '  vec2 id = floor(uv * scale);',
    '  float n = hash21(id);',
    '  if (n < density) return 0.0;',
    '  vec2 offs = vec2(fract(n * 31.7) - 0.5, fract(n * 17.3) - 0.5) * 0.68;',
    '  float d = length(gv - offs);',
    '  float tw = 0.62 + 0.38 * sin(t * (1.2 + fract(n * 53.1) * 2.8) + n * 62.8);',
    '  float sz = mix(0.018, 0.052, fract(n * 127.1));',
    '  float core = smoothstep(sz, 0.0, d);',
    '  float flare = smoothstep(0.18, 0.0, d) * 0.22;',
    '  return (core + flare) * tw;',
    '}',
    '',
    'float ridge(float x, float seed, float freq, float amp, float base) {',
    '  float n = fbm(vec2(x * freq + seed, seed * 0.37));',
    '  float detail = noise(vec2(x * freq * 3.1 + seed * 1.9, seed)) * 0.22;',
    '  return base + (n * 0.78 + detail) * amp;',
    '}',
    '',
    'float pineSil(float x, float seed, float density) {',
    '  float cell = floor(x * density + seed);',
    '  float f = fract(x * density + seed) - 0.5;',
    '  float h = hash21(vec2(cell, seed));',
    '  float cluster = smoothstep(0.28, 0.72, noise(vec2(x * 3.8 + seed, seed * 0.5)));',
    '  if (h < 0.34 || cluster < 0.22) return 0.0;',
    '  float shift = (fract(h * 19.3) - 0.5) * 0.28;',
    '  float treeH = mix(0.010, 0.036, h * h) * (0.65 + 0.55 * cluster);',
    '  float w = mix(0.16, 0.34, fract(h * 13.7));',
    '  float d = abs(f - shift) / w;',
    '  float tri = max(0.0, 1.0 - d);',
    '  float bough = 0.88 + 0.12 * sin(tri * 14.0 + h * 12.0);',
    '  return pow(tri, 1.25) * treeH * bough;',
    '}',
    '',
    'void main() {',
    '  vec2 uv = gl_FragCoord.xy / u_res;',
    '  float aspect = u_res.x / max(u_res.y, 1.0);',
    '  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);',
    '  float t = u_time;',
    '  float w = clamp(u_warmth, 0.0, 1.0);',
    '  float prog = clamp(u_progress, 0.0, 1.0);',
    '  vec2 m = u_mouse;',
    '',
    '  // 1) Base Nordic midnight gradient warming into velvety candlelit espresso/amber at finale',
    '  vec3 nightTop = vec3(0.010, 0.026, 0.062);',
    '  vec3 nightMid = vec3(0.024, 0.072, 0.132);',
    '  vec3 nightHor = vec3(0.052, 0.148, 0.228);',
    '',
    '  vec3 warmTop  = vec3(0.016, 0.012, 0.020);',
    '  vec3 warmMid  = vec3(0.052, 0.028, 0.028);',
    '  vec3 warmHor  = vec3(0.195, 0.095, 0.050);',
    '',
    '  vec3 topC = mix(nightTop, warmTop, w * 0.86);',
    '  vec3 midC = mix(nightMid, warmMid, w * 0.82);',
    '  vec3 horC = mix(nightHor, warmHor, w * 0.88);',
    '',
    '  vec3 col = mix(horC, midC, smoothstep(0.14, 0.58, uv.y));',
    '  col = mix(col, topC, smoothstep(0.50, 0.98, uv.y));',
    '',
    '  // Subtle celestial hearth glow rising behind finale horizon',
    '  float hearthDist = length(vec2((uv.x - 0.5) * 1.25, (uv.y - 0.22) * 1.65));',
    '  float hearthGlow = exp(-hearthDist * 2.7) * w;',
    '  col += vec3(0.92, 0.58, 0.26) * hearthGlow * 0.34;',
    '',
    '  // 2) Crisp multi-layer twinkling starfield (upper sky)',
    '  float skyMask = smoothstep(0.24, 0.46, uv.y);',
    '  vec2 starUv = (uv - vec2(0.5)) * vec2(aspect, 1.0) + m * vec2(-0.009, -0.006) + vec2(0.0, prog * 0.015);',
    '  float s1 = stars(starUv + 3.1, 18.0, 0.84, t);',
    '  float s2 = stars(starUv + 11.7, 36.0, 0.88, t * 0.85) * 0.72;',
    '  float s3 = stars(starUv + 24.3, 68.0, 0.91, t * 0.7) * 0.46;',
    '  vec3 starCol = mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.88, 0.68), hash21(floor(starUv * 18.0)));',
    '  col += starCol * (s1 + s2 + s3) * skyMask * (1.0 - w * 0.14);',
    '',
    '  // 3) Volumetric 4-octave FBM Aurora Borealis curtains',
    '  vec2 aUv = vec2(p.x * 1.05 - m.x * 0.04, uv.y - 0.48 - m.y * 0.02);',
    '  float curtainWave = sin(aUv.x * 2.4 + t * 0.14 + fbm(vec2(aUv.x * 1.2, t * 0.08)) * 2.6);',
    '  float band1 = exp(-pow((aUv.y - 0.14 - curtainWave * 0.065) * 6.5, 2.0));',
    '  float band2 = exp(-pow((aUv.y - 0.23 + curtainWave * 0.045) * 7.8, 2.0));',
    '  float rays1 = fbm(vec2(aUv.x * 4.2 + t * 0.09, aUv.y * 1.5 - t * 0.05));',
    '  float rays2 = fbm(vec2(aUv.x * 6.5 - t * 0.07, aUv.y * 2.2 + 4.3));',
    '  float verticalStreak = smoothstep(0.28, 0.92, rays1 * 0.7 + rays2 * 0.5);',
    '  float auroraFade = smoothstep(0.28, 0.54, uv.y) * smoothstep(0.99, 0.68, uv.y);',
    '  vec3 aurTeal = mix(vec3(0.14, 0.60, 0.52), vec3(0.55, 0.40, 0.20), w * 0.5);',
    '  vec3 aurGold = vec3(0.92, 0.76, 0.44);',
    '  vec3 aurora = (aurTeal * band1 * verticalStreak * 0.56 + mix(aurTeal, aurGold, 0.62) * band2 * rays2 * 0.34);',
    '  col += aurora * auroraFade * (0.95 - w * 0.42);',
    '',
    '  // 4) Luminous Nordic Full Moon with glowing silvery halo',
    '  vec2 moonPos = vec2(mix(0.32, 0.38, smoothstep(0.9, 1.8, aspect)) * aspect, 0.29) + m * vec2(-0.015, -0.01);',
    '  moonPos.y -= prog * 0.045;',
    '  float md = length(p - moonPos);',
    '  float moonHalo = exp(-md * 4.8) * 0.34 + exp(-md * 14.0) * 0.48 + exp(-md * 32.0) * 0.55;',
    '  col += mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.92, 0.76), 0.58) * moonHalo * (1.0 - w * 0.42);',
    '  float moonR = 0.043;',
    '  float moonDisk = smoothstep(moonR + 0.0022, moonR - 0.0012, md);',
    '  if (moonDisk > 0.0) {',
    '    vec2 mp = (p - moonPos) / moonR;',
    '    float z = sqrt(max(0.0, 1.0 - dot(mp, mp)));',
    '    vec3 nrm = normalize(vec3(mp, z));',
    '    vec3 lightDir = normalize(vec3(-0.35, 0.38, 0.85));',
    '    float diff = clamp(dot(nrm, lightDir), 0.35, 1.0);',
    '    float mTex = fbm(mp * 3.8 + 2.3);',
    '    vec3 mCol = mix(vec3(0.88, 0.85, 0.76), vec3(1.0, 0.99, 0.94), mTex) * (0.76 + 0.65 * diff);',
    '    col = mix(col, mCol, moonDisk * (1.0 - w * 0.48));',
    '  }',
    '',
    '  // Drifting translucent winter clouds',
    '  float cloudMask = smoothstep(0.26, 0.45, uv.y) * smoothstep(0.92, 0.55, uv.y);',
    '  float cNoise = fbm(vec2(p.x * 1.15 + t * 0.014, uv.y * 5.5));',
    '  float clouds = smoothstep(0.54, 0.86, cNoise) * cloudMask;',
    '  col = mix(col, mix(vec3(0.14, 0.24, 0.34), vec3(0.45, 0.30, 0.18), w * 0.6), clouds * 0.18);',
    '',
    '  // 5) Three parallax snow-dusted alpine mountain ridges + atmospheric mist',
    '  float x1 = p.x + m.x * 0.016 + prog * 0.04;',
    '  float x2 = p.x + m.x * 0.032 - prog * 0.06;',
    '  float x3 = p.x + m.x * 0.052 + prog * 0.08;',
    '',
    '  float r1 = ridge(x1, 4.2, 1.35, 0.23, 0.23 - prog * 0.03);',
    '  float r2 = ridge(x2, 13.7, 1.85, 0.19, 0.155 - prog * 0.038);',
    '  float r3 = ridge(x3, 27.3, 2.35, 0.125, 0.075 - prog * 0.028);',
    '  float trees2 = pineSil(x2, 7.1, 24.0) * 0.65;',
    '  float trees3 = pineSil(x3, 19.4, 34.0);',
    '',
    '  // Distant ridge 1 (cool misty slate)',
    '  if (uv.y < r1) {',
    '    float snowCap1 = smoothstep(r1 - 0.05, r1 - 0.004, uv.y);',
    '    vec3 m1 = mix(vec3(0.032, 0.074, 0.128), vec3(0.13, 0.085, 0.068), w * 0.65);',
    '    vec3 s1c = mix(vec3(0.24, 0.35, 0.48), vec3(0.42, 0.29, 0.20), w * 0.62);',
    '    col = mix(m1, s1c, snowCap1 * 0.45);',
    '  }',
    '',
    '  // Valley mist between ridge 1 and ridge 2',
    '  float mist1 = exp(-pow((uv.y - (r2 + 0.04)) * 12.0, 2.0));',
    '  col += mix(vec3(0.09, 0.19, 0.28), vec3(0.42, 0.24, 0.12), w * 0.72) * mist1 * 0.28;',
    '',
    '  // Mid ridge 2 with pine treeline',
    '  float r2Full = r2 + trees2 * 0.45;',
    '  if (uv.y < r2Full) {',
    '    float rim2 = smoothstep(r2Full - 0.026, r2Full, uv.y);',
    '    vec3 m2 = mix(vec3(0.018, 0.044, 0.082), vec3(0.078, 0.046, 0.038), w * 0.68);',
    '    vec3 rim2C = mix(vec3(0.20, 0.31, 0.42), vec3(0.56, 0.36, 0.20), w * 0.7);',
    '    col = mix(m2, rim2C, rim2 * 0.34);',
    '  }',
    '',
    '  // Tiny warm flickering golden alpine cabin lights in the valley',
    '  for (int i = 0; i < 9; i++) {',
    '    float fi = float(i);',
    '    float lx = (hash21(vec2(fi * 3.1, 8.2)) - 0.5) * 1.45 - m.x * 0.035;',
    '    float baseR = ridge(lx + m.x * 0.032 - prog * 0.06, 13.7, 1.85, 0.19, 0.155 - prog * 0.038);',
    '    float ly = baseR - 0.012 - hash21(vec2(fi, 2.9)) * 0.045;',
    '    float ld = length((vec2(p.x, uv.y) - vec2(lx, ly)) * vec2(1.0, 1.35));',
    '    float flick = 0.72 + 0.28 * sin(t * (2.0 + fi * 0.7) + fi * 4.1);',
    '    float vis = step(r3 + 0.008, ly);',
    '    col += vec3(1.0, 0.76, 0.38) * (exp(-ld * 190.0) * 1.2 + exp(-ld * 46.0) * 0.16) * flick * vis;',
    '  }',
    '',
    '  // Near ridge 3 foreground silhouette + snow rim',
    '  float r3Full = r3 + trees3 * 0.72;',
    '  if (uv.y < r3Full) {',
    '    float rim3 = smoothstep(r3Full - 0.016, r3Full, uv.y);',
    '    vec3 m3 = mix(vec3(0.010, 0.022, 0.046), vec3(0.035, 0.020, 0.018), w * 0.65);',
    '    vec3 snowRim3 = mix(vec3(0.18, 0.28, 0.38), vec3(0.62, 0.42, 0.24), w * 0.72);',
    '    col = mix(m3, snowRim3, rim3 * 0.32);',
    '  }',
    '',
    '  // Soft foreground snow mist near bottom edge',
    '  float botMist = smoothstep(0.09, 0.0, uv.y);',
    '  col = mix(col, mix(vec3(0.014, 0.032, 0.058), vec3(0.09, 0.045, 0.028), w * 0.72), botMist * 0.45);',
    '',
    '  // Subtle filmic tone curve',
    '  col = col / (col + vec3(0.92));',
    '  col = pow(max(col, vec3(0.0)), vec3(0.92));',
    '',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[sky-webgl] shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initWebGL() {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    }) || canvas.getContext('experimental-webgl');
    if (!gl) return null;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[sky-webgl] link error:', gl.getProgramInfoLog(prog));
      return null;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(prog, 'u_res'),
      time: gl.getUniformLocation(prog, 'u_time'),
      progress: gl.getUniformLocation(prog, 'u_progress'),
      warmth: gl.getUniformLocation(prog, 'u_warmth'),
      mouse: gl.getUniformLocation(prog, 'u_mouse')
    };

    let width = 1;
    let height = 1;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = canvas.clientWidth || window.innerWidth;
      const ch = canvas.clientHeight || window.innerHeight;
      width = Math.max(1, Math.round(cw * dpr));
      height = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    }

    function render(timeSec, progress, warmth, mx, my) {
      gl.uniform2f(loc.res, width, height);
      gl.uniform1f(loc.time, timeSec);
      gl.uniform1f(loc.progress, progress);
      gl.uniform1f(loc.warmth, warmth);
      gl.uniform2f(loc.mouse, mx, my);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    resize();
    return { mode: 'webgl', resize, render };
  }

  function initFallback2D() {
    const ctx = canvas.getContext('2d');
    let W = 1, H = 1;
    const starSeeds = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 0.6 + Math.random() * 1.4,
      p: Math.random() * Math.PI * 2,
      s: 0.8 + Math.random() * 2
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, canvas.clientWidth || window.innerWidth);
      H = Math.max(1, canvas.clientHeight || window.innerHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function render(timeSec, progress, warmth, mx) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#030812');
      grad.addColorStop(0.55, warmth > 0.35 ? '#1b1110' : '#081a2c');
      grad.addColorStop(1, warmth > 0.35 ? '#3e2112' : '#102b40');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Soft aurora ribbons
      const ag = ctx.createRadialGradient(W * 0.5 + mx * 40, H * 0.3, 10, W * 0.5, H * 0.3, W * 0.55);
      ag.addColorStop(0, `rgba(60, 148, 128, ${(0.2 * (1 - warmth * 0.4)).toFixed(3)})`);
      ag.addColorStop(0.5, `rgba(218, 178, 108, ${(0.1 + warmth * 0.14).toFixed(3)})`);
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, W, H);

      // Hearth glow
      if (warmth > 0.01) {
        const hg = ctx.createRadialGradient(W * 0.5, H * 0.72, 10, W * 0.5, H * 0.72, H * 0.65);
        hg.addColorStop(0, `rgba(225, 148, 78, ${(warmth * 0.34).toFixed(3)})`);
        hg.addColorStop(1, 'transparent');
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, W, H);
      }

      // Stars
      for (const s of starSeeds) {
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * s.s + s.p));
        ctx.fillStyle = `rgba(255, 244, 218, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * W - mx * 12, s.y * H + progress * 14, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Simple layered hills
      ctx.fillStyle = '#071422';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H * 0.78);
      ctx.quadraticCurveTo(W * 0.28, H * 0.66, W * 0.56, H * 0.76);
      ctx.quadraticCurveTo(W * 0.82, H * 0.84, W, H * 0.72);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#040a14';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H * 0.88);
      ctx.quadraticCurveTo(W * 0.42, H * 0.82, W, H * 0.9);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }

    resize();
    return { mode: '2d-fallback', resize, render };
  }

  return initWebGL() || initFallback2D();
};
