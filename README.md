# Una carta para ti · Navidad 2026

Experiencia web interactiva de Navidad guiada por scroll: cielo nórdico con aurora boreal en WebGL, paisaje alpino con paralaje, sobre de terciopelo burdeos en 3D con lazo de seda y sello de lacre, carta en papel de algodón y un árbol de Navidad luminoso en espiral 3D al final.

## Estructura

- `index.html` — Estructura semántica, sobre SVG en capas, carta y controles.
- `styles.css` — Sistema de diseño editorial (*Nordic Midnight & Candlelit Keepsake*), perspectiva 3D y adaptabilidad móvil.
- `js/sky-webgl.js` — Shader WebGL1 (aurora boreal FBM, estrellas, luna, montañas y luces de cabaña) con fallback automático a Canvas 2D.
- `js/particles-fx.js` — Nieve bokeh en 3 capas, explosión de chispas doradas del sello, polvo de vela, estela del cursor y árbol de Navidad 3D en partículas.
- `js/audio-synth.js` — Caja musical generativa con Web Audio API (silenciada por defecto).
- `js/main.js` — Coreografía continua ligada al scroll, paralaje de ratón y navegación por capítulos.

## Ver en local

```bash
python3 -m http.server 4173
```

O con Node:

```bash
npx serve .
```

## Personalizar

- **Texto de la carta y fecha:** en `index.html`, dentro de `<article class="letter">` y `<section class="finale">`.
- **Ritmo de la animación:** en `js/main.js`, objeto `const T = { ... }` (valores de `0` a `1`).
- **Paleta y tipografía:** variables `:root` al inicio de `styles.css`.

## Deploy en Vercel o GitHub Pages

Es un sitio estático sin paso de build ni dependencias externas de instalación:

- Framework Preset: `Other`
- Build Command: vacío
- Output Directory: `.`
