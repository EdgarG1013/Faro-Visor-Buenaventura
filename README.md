# Faro Visor Buenaventura

Plataforma ciudadana para reportar problemas urbanos de Buenaventura (luminarias, vías, basuras, alcantarillado…)
y seguir su atención hasta que se resuelvan. Es la reescritura de la antigua plataforma de quejas ciudadanas
(`../Desarrollo-Software-1`); el avance está en [`docs/PLAN-MIGRACION.md`](docs/PLAN-MIGRACION.md).

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Supabase · pnpm

## Empezar

```bash
pnpm install
cp .env.example .env   # completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
pnpm dev               # http://localhost:3000
```

| Script | Qué hace |
|--------|----------|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Verifica tipos y genera `dist/` |
| `pnpm typecheck` | Solo verificación de tipos |
| `pnpm lint` | ESLint |
| `pnpm preview` | Sirve el build de producción |

## Estructura

```
src/
├── api/          acceso a Supabase, un servicio por dominio
├── assets/       logo y recursos gráficos
├── components/   ui/, comunes/, landing/ y una carpeta por panel
├── constants/    categorías y estados de reporte
├── hooks/
├── lib/          utilidades
├── pages/        una página por ruta
├── styles/       tokens de marca (globals.css)
└── routes.tsx
```

## Identidad visual

Los colores salen del logo y viven como tokens de Tailwind en `src/styles/globals.css`:
`marea` #013A6F, `pacifico` #03AEC0, `haz` #FEBC37, `senal` #EE1F1F, `hondo` #061B33, `niebla` #EEF4F8.
El detalle completo del sistema visual está en [`DESIGN.md`](DESIGN.md) y el contexto de producto en [`PRODUCT.md`](PRODUCT.md).
Tipografía: Red Hat Display para títulos y Red Hat Text para el texto; los tamaños de título están centralizados en las clases `titular`, `subtitular` y `titulo-formulario`.
