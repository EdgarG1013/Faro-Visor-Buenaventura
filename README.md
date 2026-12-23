<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/isotipo-negativo.svg">
  <img src="docs/marca/isotipo-color.svg" width="120" alt="Isotipo de Faro Visor: un faro sobre las olas">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/logotipo-negativo.svg">
  <img src="docs/marca/logotipo-color.svg" width="300" alt="Faro Visor Buenaventura">
</picture>

### Aplicación web

Reportes ciudadanos de Buenaventura: del problema en tu calle a la entidad que lo resuelve

<br>

[![Repositorio](https://img.shields.io/badge/Repositorio-GitHub-013A6F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/EdgarG1013/Faro-Visor-Buenaventura)
[![Plan de migración](https://img.shields.io/badge/Plan_de_migraci%C3%B3n-docs-03AEC0?style=for-the-badge&logo=readthedocs&logoColor=white)](docs/PLAN-MIGRACION.md)
[![Sistema de diseño](https://img.shields.io/badge/Sistema_de_dise%C3%B1o-DESIGN.md-FEBC37?style=for-the-badge&logo=figma&logoColor=061B33)](DESIGN.md)

![React](https://img.shields.io/badge/React-19-013A6F?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-013A6F?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-013A6F?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-013A6F?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%2B_Postgres-013A6F?style=flat-square&logo=supabase&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-013A6F?style=flat-square&logo=pnpm&logoColor=white)

</div>

---

## Descripción

**Faro Visor Buenaventura** es una plataforma ciudadana para reportar problemas urbanos de Buenaventura, Valle del Cauca: luminarias dañadas, vías en mal estado, basura no recogida, alcantarillado, servicios públicos y más. Cada reporte lleva foto y ubicación, llega a la entidad responsable y avanza por estados visibles (registrado, en revisión, en proceso, cerrado, cerrado y aprobado) hasta que la ciudadanía califica la atención recibida.

Es el cambio de marca y la reescritura de la antigua *Plataforma de Reporte y Atención de Quejas Ciudadanas*. Este repositorio contiene la **aplicación web**, construida con React, TypeScript y Vite sobre Supabase. Incluye:

- **Sitio público:** mapa público de reportes (sin datos de quién reporta), páginas de términos, privacidad y cookies, y landing con el faro iluminando el mapa real de Buenaventura, fotos de la ciudad gestionables por el superadministrador, tipos de reporte, proceso de seguimiento, testimonios y preguntas frecuentes.
- **Autenticación:** registro, inicio de sesión (también con Google) y recuperación de contraseña con Supabase Auth.
- **Panel ciudadano:** inicio, mis reportes, nuevo reporte con mapa y evidencias, detalle con seguimiento, calificación y reapertura, mapa de la ciudad, notificaciones en tiempo real y perfil. Barra lateral contraíble en pantallas medianas y grandes, y pestañas inferiores estilo Android en el celular.
- **Panel de administración:** inicio, gestión y detalle de casos (estado, prioridad, entidad y notas con aviso automático), mapa y estadísticas. El superadministrador suma usuarios (con la ficha de cada cuenta), entidades, administradores, testimonios, imágenes de la portada y auditoría de cambios y accesos con IP. En el celular, pestañas para lo principal y un cajón "Más" con todas las secciones.
- **Panel de la entidad responsable:** inicio con sus casos y lo que falta por responder, gestión de casos, mapa y estadísticas. Responde con un oficio institucional en PDF (membrete, datos del ciudadano llenados desde el caso y firma del responsable) que le llega al ciudadano por correo, o con un mensaje simple.

## Proyectos relacionados

| Proyecto | Contenido |
| :-- | :-- |
| **[Faro-Visor-Buenaventura](https://github.com/EdgarG1013/Faro-Visor-Buenaventura)** | Aplicación web en React · *este repositorio* |
| [Plataforma anterior](https://desarrollo-software-1.vercel.app) | Versión original que se está migrando (React 18 + Supabase) |
| [Buenaventura Reporta](https://buenaventura-reporta.tech) | Proyecto hermano de reportes ciudadanos para Buenaventura |

## Estado de la migración

El trabajo avanza por fases; el detalle, el diagnóstico del proyecto anterior y el mapa archivo por archivo están en [`docs/PLAN-MIGRACION.md`](docs/PLAN-MIGRACION.md).

| Fase | Alcance | Estado |
| :-: | :-- | :-: |
| 0 | Base del proyecto, identidad visual y landing | ✅ |
| 1 | Datos y sesión: servicios por dominio, tipos de Supabase, rutas protegidas por rol | 🟡 |
| 2 | Autenticación completa (registro, Google, recuperación y contraseña nueva) | ✅ |
| 3 | Panel ciudadano (pendiente de prueba con datos reales) | 🟡 |
| 4 | Panel de entidad (pendiente de prueba con una cuenta real) | 🟡 |
| 5 | Panel de administración y superadministración (pendiente de prueba con cuentas reales) | 🟡 |
| 6 | Infraestructura: Edge Functions, correos, PWA | ⏳ |

## Integrantes

| Integrante | Código |
| :-- | :-: |
| Edgar Stiven García Aragón | 2366309 |
| Farid Sebastián España Rodríguez | 2366299 |
| Johnny Stanley Ortiz Mondragón | 2366403 |

---

## Marca

<div align="center">
  <img src="docs/marca/variantes.webp" width="720" alt="Variantes del logo de Faro Visor: color, negativo, blanco y azul">
</div>

<br>

El logo viene en cuatro variantes (color, negativo, blanco y azul) y tres formatos (completo, isotipo y logotipo). Los vectores originales están en `Recursos/Vector`; los que usa la aplicación, en [`src/assets/marca`](src/assets/marca).

| Token | Color | Uso |
| :-- | :-: | :-- |
| `marea` | `#013A6F` | El faro y la primera ola: texto principal y botón primario |
| `pacifico` | `#03AEC0` | La segunda ola: acentos sobre fondos azules |
| `haz` | `#FEBC37` | Los haces de luz: llamados a la acción y foco sobre azul |
| `senal` | `#EE1F1F` | La franja de la linterna: solo acentos mínimos y errores |
| `hondo` | `#061B33` | Fondo nocturno del hero y del panel de acceso |
| `niebla` | `#EEF4F8` | Fondo de secciones alternas |

**Tipografía:** Red Hat Display para títulos y Red Hat Text para el texto. El sistema completo (escala tipográfica, componentes, movimiento y reglas de contraste WCAG 2.2 AA) está en [`DESIGN.md`](DESIGN.md), y el contexto de producto en [`PRODUCT.md`](PRODUCT.md).

## Tecnologías

| Tecnología | Uso |
| :-- | :-- |
| React 19 + TypeScript 6 | Interfaz y tipado estático |
| Vite 8 | Servidor de desarrollo y compilación |
| React Router 8 | Enrutamiento con carga diferida de páginas |
| Tailwind CSS 4 | Estilos y tokens de marca |
| Supabase JS | Autenticación, base de datos Postgres y Storage |
| Leaflet + React Leaflet | Mapas del panel (teselas de OpenStreetMap) |
| Sonner | Avisos emergentes del panel |
| lucide-react | Íconos |
| OpenStreetMap | Datos del mapa de calles de Buenaventura |

## Ejecución local

### Requisitos

- Node.js 20.19 o superior (o 22.12+)
- pnpm 10 o superior
- Un proyecto de Supabase con el esquema de la plataforma (opcional: sin él, el sitio público funciona en modo sin conexión)

### Instalación

```bash
git clone https://github.com/EdgarG1013/Faro-Visor-Buenaventura.git
cd Faro-Visor-Buenaventura

pnpm install
cp .env.example .env
pnpm dev
```

La aplicación queda en `http://localhost:3000`. Completa el archivo `.env` con estas variables:

| Variable | Uso |
| :-- | :-- |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase, por ejemplo `https://tu-proyecto.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Clave anónima (pública) del proyecto; la seguridad depende de las políticas RLS |
| `VITE_CORREO_CONTACTO` | Correo para solicitudes de datos personales (aparece en las páginas legales) |

Sin estas variables, la landing usa fotos y testimonios de ejemplo (marcados como tales) y los formularios de acceso muestran un aviso de configuración.

### Despliegue (Vercel)

`vercel.json` envía todas las rutas a `index.html` (la app maneja sus rutas; sin esto, los enlaces de los correos y el regreso de Google dan 404) y cachea los archivos de `assets/`. En Vercel hacen falta las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_CORREO_CONTACTO`.

**Keepalive:** la Action `.github/workflows/supabase-keepalive.yml` evita que Supabase pause el proyecto gratuito (cada 48 horas). Necesita los secretos del repositorio `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions); se puede probar a mano desde la pestaña Actions con *Run workflow*.

En Supabase → Authentication → URL Configuration:

- **Site URL:** `https://faro-visor-buenaventura.vercel.app`
- **Redirect URLs:** `https://faro-visor-buenaventura.vercel.app/**` y `http://localhost:3000/**` (si una dirección no está en la lista, Supabase devuelve al Site URL; por eso desde localhost terminaba en producción).

### Comandos

| Comando | Descripción |
| :-- | :-- |
| `pnpm dev` | Inicia el servidor de desarrollo |
| `pnpm build` | Verifica tipos y compila para producción |
| `pnpm typecheck` | Solo verificación de tipos |
| `pnpm lint` | Revisa el código con ESLint |
| `pnpm preview` | Sirve la compilación de producción |

### Estructura

```
src/
├── api/          acceso a Supabase: cliente y un servicio por dominio
├── assets/       marca, fotos del hero y mapa de calles
├── components/   ui/, comunes/, landing/, autenticacion/ y una carpeta por panel
├── constants/    categorías, estados de reporte y contenido de ejemplo
├── hooks/        useSeo, useTestimonios, useImagenesHero…
├── lib/          utilidades y validaciones
├── pages/        una página por ruta
├── styles/       tokens de marca y escala tipográfica (globals.css)
└── routes.tsx    rutas con carga diferida
videos/
└── como-funciona/  video de la sección "¿Cómo funciona?" (HyperFrames; el MP4 publicado está en public/video)
supabase/
├── migrations/   limpieza del esquema, auditoría y políticas RLS (sin aplicar aún)
├── pruebas/      pruebas de las políticas en un PostgreSQL local
└── diagnostico.sql  consultas de solo lectura para revisar la base
```

Antes del relanzamiento hay que aplicar las migraciones: ver [`docs/BASE-DE-DATOS.md`](docs/BASE-DE-DATOS.md).

## Créditos

- **Mapa:** calles de Buenaventura © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- **Fotos por defecto del hero** (Wikimedia Commons): faro del malecón por ShaunM ([CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/)); atardecer en la bahía por Iijjccoo ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)); Puente de los Nayeros por Diaz.darly y vista de la bahía por Ngo Toure ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). En producción se reemplazan por las imágenes que cargue el superadministrador.

---

<div align="center">
<sub>Faro Visor Buenaventura © 2026 · Hecho en y para Buenaventura, Valle del Cauca</sub>
</div>
