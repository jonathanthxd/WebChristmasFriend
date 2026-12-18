# Una carta para ti · Navidad 2026

Página única e informativa: una carta de Navidad animada que se abre, se lee y termina con un árbol iluminado. Todo ocurre al bajar con el scroll.

## Ver en local

Abre `index.html` en el navegador o sirve la carpeta:

```bash
npx serve .
```

## Personalizar

- **Texto de la carta:** en `index.html`, dentro de `<article class="letter">` (busca `Para ti,` y `Tu amigo`).
- **Fecha y año:** en `index.html` (`24 de diciembre de 2026`, `Navidad 2026`) y en el pie.
- **Ritmo de la animación:** en `script.js`, objeto `const T = { ... }` (valores de 0 a 1).
- **Colores:** variables al inicio de `styles.css` (`:root`).

## Deploy en Vercel

Importa el repositorio en Vercel. Es un sitio estático, sin build:

- Framework Preset: `Other`
- Build Command: vacío
- Output Directory: vacío (o `.`)

## Tecnologías

HTML, CSS y JavaScript sin dependencias ni proceso de build. El scroll controla la animación con `position: sticky` + `requestAnimationFrame`. La nieve se dibuja en `<canvas>`. Respeta `prefers-reduced-motion`.
