# Plan de migración: Desarrollo-Software-1 → Faro Visor Buenaventura

Este documento guía la reescritura de la antigua "Plataforma de Reporte y Atención de Quejas Ciudadanas"
(`../Desarrollo-Software-1`) como **Faro Visor Buenaventura**, con una estructura de carpetas similar a la de
Tempest-Tura.

**Decisiones tomadas**

| Tema | Decisión |
|------|----------|
| Backend | **Se mantiene Supabase** (Auth, Postgres, Storage, Edge Functions). Se conserva el esquema actual de la BD. |
| Lenguaje | **TypeScript** estricto. |
| Enrutamiento | **React Router** con rutas reales (`/`, `/iniciar-sesion`, `/panel/...`), no la máquina de estados del `App.tsx` viejo. |
| Estilos | **Tailwind CSS v4** con los tokens de marca en `src/styles/globals.css`. Sin CSS compilado versionado. |
| Gestor de paquetes | **pnpm**. |
| Idioma del código | Español para nombres de dominio (`reporteService`, `SeccionHero`), igual que Tempest-Tura. |

---

## 1. Diagnóstico del proyecto antiguo

**Stack:** React 18, Vite 6, Supabase JS, shadcn/ui (Radix), Tailwind, Leaflet, motion. Unas 38.000 líneas en `src/`.

### 1.1 Seguridad (resolver antes de cualquier otra cosa)

- [ ] **`src/utils/superadmin.ts` contiene en texto plano la contraseña del superadministrador** y está
      versionado en git; además termina dentro del bundle público de JavaScript. **Hay que cambiar esa contraseña
      en Supabase ya**, aunque el proyecto viejo deje de usarse. No se migra este archivo.
- [ ] **`.env` está versionado en git.** Hay que revisar qué contiene, rotar cualquier secreto que no sea la clave
      anónima y sacarlo del repositorio. En el proyecto nuevo `.env` ya está en `.gitignore` y existe `.env.example`.
- [ ] `src/supabase/info.tsx` escribe el `projectId` y la clave anónima en el código. La clave anónima es pública
      por diseño, pero solo es segura si **todas las tablas tienen RLS (Row Level Security)** bien configurado.
      Hay que revisar las políticas antes de producción. En el proyecto nuevo, las credenciales vienen de variables de entorno.
- [ ] `App.tsx` trata de forma especial a un usuario con id `'super-admin-id'` (no cierra su sesión en Supabase).
      Es un atajo inseguro: el rol debe salir siempre de la tabla `usuario`.

### 1.2 Estructura y deuda técnica

| Problema | Dónde | Qué hacer |
|----------|-------|-----------|
| No hay router: toda la navegación es un `useState<AppView>` con 15 vistas | `src/App.tsx` | Rutas de React Router + `ProtectedRoute` por rol |
| Capa de datos monolítica (1.855 líneas, 14 servicios en un archivo) | `src/supabase/database.tsx` | Un archivo por dominio en `src/api/` |
| 45 componentes UI duplicados con sufijo `-1` (copias idénticas) | `src/components/ui/*-1.tsx` | No se migran |
| Proyecto anidado sobrante | `src/src/`, `src/_conflicting_config/` | No se migra |
| Build versionado en git | `build/` | No se migra (`dist/` está en `.gitignore`) |
| CSS de 5.429 líneas (Tailwind compilado) + `globals.css` de 590 | `src/index.css`, `src/styles/` | Se reemplaza por Tailwind v4 + tokens |
| Componentes gigantes | `CitizenCaseDetail` (1.463), `UserDashboard` (1.077), `EntityResponsePanelNew` (908), `EntidadesGestionPanel` (876) | Dividir en página + componentes + hooks |
| Variantes "New" / "Updated" conviviendo | `EntityCaseDetail(New)`, `EntityResponsePanel(New)`, `UserDashboard(Updated)` | Migrar solo la que está en uso |
| Versiones `"*"` en dependencias, `@types/react` 19 con React 18 | `package.json` | Versiones fijadas en el proyecto nuevo |
| Muchos `console.log` con emojis en el flujo de auth | `App.tsx`, servicios | Quitar; errores con `toast` |

**Sin importaciones (probablemente código muerto, confirmar antes de descartar):** `EntityResponsePanel`,
`AdminDashboardWrapper`, `UserDashboardUpdated`, `usuario/CaseDetail`, `StatsCards`, `InteractiveMap`,
`MapSelector`, `PWANotifications`, `VerifyPin`, `hooks/useUserRole`, `supabase/hooks.tsx`.

### 1.3 Lo que sí vale la pena conservar

- El **esquema de la BD** (`BD/Ds-19-11-2025.sql`, `supabase/migrations/`): `usuario`, `reporte`,
  `respuesta_entidad`, `entidad`, `tipo_entidad`, `adjunto`, `calificacion`, `notificaciones`,
  `auditoria_reporte`, `testimonios`, `configuracion_imagenes`, `ubicacion_reporte`, `historial_sesion`,
  `metrica_gestion`, `clasificacion_automatica`.
- Los **roles**: `ciudadano`, `entidad`, `admin`, `admin_super`.
- Los **estados del reporte**: `registrado → en revisión → en proceso → cerrado → cerrado y aprobado`
  (ya en `src/constants/reportes.ts`).
- Las **10 categorías** y la clasificación automática por palabras clave (`UserDashboard.tsx`, `autoClassifyCategory`).
- La **Edge Function** `send-email` con sus plantillas, y el *keepalive* de Supabase (script + GitHub Action + cron).
- La lógica de **Leaflet** (`utils/leafletLoader.ts`, `leafletConfig.ts`); conviene pasarla a `react-leaflet`.

---

## 2. Estructura objetivo

Calcada de Tempest-Tura, cambiando `api/axios.ts` por el cliente de Supabase:

```
Faro-Visor-Buenaventura/
├── docs/                      # Este plan y documentación del proyecto
├── public/                    # favicon, íconos PWA, manifest, robots
├── supabase/                  # (Fase 6) config.toml, migrations/, functions/send-email/
├── .github/workflows/         # (Fase 6) supabase-keepalive.yml
└── src/
    ├── api/                   # Acceso a datos: un servicio por dominio
    │   ├── supabase.ts        #   cliente único (✅ hecho)
    │   ├── authService.ts
    │   ├── usuarioService.ts
    │   ├── reporteService.ts
    │   ├── respuestaService.ts
    │   ├── entidadService.ts
    │   ├── adjuntoService.ts  #   + subida a Storage (antes supabase/storage.tsx)
    │   ├── notificacionService.ts
    │   ├── estadisticasService.ts
    │   ├── auditoriaService.ts
    │   └── contenidoService.ts  # testimonios + configuracion_imagenes
    ├── assets/                # logo, marca, imágenes
    ├── components/
    │   ├── ui/                # primitivas (botón, input, diálogo…) — solo las que se usen
    │   ├── comunes/           # BarraNavegacion, PiePagina, Logo, MapaReportes… (✅ parcial)
    │   ├── landing/           # secciones de la landing (✅ hecho)
    │   ├── autenticacion/     # formularios de login, registro, recuperación
    │   ├── ciudadano/         # layout, sidebar y piezas del panel ciudadano
    │   ├── entidad/           # layout y piezas del panel de entidad
    │   ├── admin/             # layout y piezas del panel admin / superadmin
    │   └── ProtectedRoute.tsx
    ├── constants/             # categorías, estados, prioridades (✅ hecho)
    ├── hooks/                 # useSeo (✅), useSesion, useNotificaciones, useEsMovil…
    ├── lib/                   # utilidades (cn ✅, fechas, clasificación automática)
    ├── pages/
    │   ├── Landing.tsx        # ✅
    │   ├── IniciarSesion.tsx, Registrarse.tsx, RecuperarContrasena.tsx, RestablecerContrasena.tsx
    │   ├── MapaReportes.tsx   # mapa público
    │   ├── PanelCiudadano/    # Inicio, NuevoReporte, MisReportes, DetalleReporte, Perfil
    │   ├── PanelEntidad/      # Inicio, Casos, DetalleCaso, Mapa, Estadisticas
    │   ├── PanelAdmin/        # Inicio, Verificacion, Casos, Entidades, Usuarios, Estadisticas,
    │   │                      #   Testimonios*, Imagenes*, Auditoria*   (* solo superadmin)
    │   └── PaginaNoEncontrada.tsx  # ✅
    ├── styles/globals.css     # tokens de marca (✅)
    ├── types/                 # database.ts generado con `supabase gen types typescript`
    ├── routes.tsx             # ✅ (con rutas temporales "en construcción")
    ├── App.tsx / main.tsx     # ✅
```

### 2.1 Rutas

| Ruta | Rol | Reemplaza a (vista vieja) |
|------|-----|---------------------------|
| `/` | público | `landing` |
| `/iniciar-sesion` | público | `login` |
| `/registrarse` | público | `register` |
| `/recuperar-contrasena` | público | `forgotPassword` |
| `/restablecer-contrasena` | público (enlace del correo) | `resetPassword`, `resetSuccess` |
| `/mapa` | público | nuevo |
| `/panel` | `ciudadano` | `welcomeUser`, `userDashboard` |
| `/panel/entidad` | `entidad` | `welcomeEntidad`, `entityDashboard` |
| `/panel/admin` | `admin`, `admin_super` | `welcomeAdmin`, `adminDashboard`, `welcomeSuperAdmin`, `superAdminDashboard` |

Las pantallas `Welcome*` y `GoodbyeScreen` (animaciones de varios segundos entre login y panel) se reemplazan
por un `toast` de bienvenida: hacen esperar al usuario sin aportar nada.

---

## 3. Mapa de archivos: de dónde a dónde

| Antiguo (`Desarrollo-Software-1/src/…`) | Nuevo (`src/…`) | Notas |
|---|---|---|
| `App.tsx` (auth + navegación) | `routes.tsx`, `components/ProtectedRoute.tsx`, `hooks/useSesion.ts` | La creación del perfil tras el primer login pasa a `authService` |
| `supabase/client.tsx`, `info.tsx` | `api/supabase.ts` | ✅ Credenciales por `.env` |
| `supabase/database.tsx` | `api/*Service.ts` | Separar por dominio; tipos a `types/database.ts` |
| `supabase/storage.tsx` | `api/adjuntoService.ts` | |
| `supabase/hooks.tsx` | — | Sin uso |
| `services/emailService.ts` | `api/notificacionService.ts` | Llama a la Edge Function `send-email` |
| `utils/superadmin.ts` | — | **No migrar.** Ver §1.1 |
| `utils/leafletLoader.ts`, `leafletConfig.ts` | `components/comunes/MapaReportes.tsx` + `react-leaflet` | |
| `hooks/use-mobile.tsx`, `use-toast.ts` | `hooks/useEsMovil.ts`, `sonner` | |
| `hooks/useServiceWorker.ts`, `useUpdateNotification.ts` | `hooks/` | Fase 6 (PWA) |
| `components/compartidos/LandingPage.tsx` | `pages/Landing.tsx` + `components/landing/*` | ✅ Rediseñada |
| `components/compartidos/NotificationBell.tsx`, `NotificationsPanel.tsx` | `components/comunes/CampanaNotificaciones.tsx` | |
| `components/compartidos/RichTextEditor.tsx` | `components/ui/EditorTexto.tsx` | Solo si las respuestas necesitan formato |
| `components/compartidos/TestimoniosPanel.tsx` | `pages/PanelAdmin/Testimonios.tsx` | |
| `components/compartidos/ImageSettingsPanel.tsx` | `pages/PanelAdmin/Imagenes.tsx` | Evaluar si sigue haciendo falta (la landing nueva no usa imágenes del CMS) |
| `components/autenticacion/Login.tsx` | `pages/IniciarSesion.tsx` + `components/autenticacion/FormularioLogin.tsx` | |
| `components/autenticacion/Register.tsx` | `pages/Registrarse.tsx` + `components/autenticacion/FormularioRegistro.tsx` | |
| `components/autenticacion/ForgotPassword.tsx` | `pages/RecuperarContrasena.tsx` | |
| `components/autenticacion/ResetPassword.tsx` + `PasswordResetSuccess.tsx` | `pages/RestablecerContrasena.tsx` | Unificar |
| `components/autenticacion/GoodbyeScreen.tsx`, `*/Welcome*.tsx` | — | Reemplazar por toasts |
| `components/usuario/UserDashboard.tsx` | `pages/PanelCiudadano/Inicio.tsx`, `NuevoReporte.tsx` | Extraer clasificación automática a `lib/clasificarReporte.ts` |
| `components/usuario/CaseList.tsx`, `CaseTracker.tsx` | `pages/PanelCiudadano/MisReportes.tsx`, `components/comunes/LineaEstados.tsx` | |
| `components/usuario/CitizenCaseDetail.tsx` | `pages/PanelCiudadano/DetalleReporte.tsx` + componentes | Dividir (1.463 líneas) |
| `components/usuario/UserProfileSettings.tsx` | `pages/PanelCiudadano/Perfil.tsx` | |
| `components/entidad/EntityDashboard.tsx` | `components/entidad/EntidadLayout.tsx` + `pages/PanelEntidad/Inicio.tsx` | |
| `components/entidad/EntityCaseManagement.tsx` | `pages/PanelEntidad/Casos.tsx` | |
| `components/entidad/EntityCaseDetail(New).tsx`, `EntityResponsePanelNew.tsx` | `pages/PanelEntidad/DetalleCaso.tsx` | Quedarse solo con la versión en uso |
| `components/entidad/EntityMapView.tsx` | `pages/PanelEntidad/Mapa.tsx` | Reusar `MapaReportes` |
| `components/entidad/EntityDashboardStats.tsx` | `pages/PanelEntidad/Estadisticas.tsx` | |
| `components/entidad/EntidadesGestionPanel.tsx` | `pages/PanelAdmin/Entidades.tsx` | Es un panel de admin, no de entidad |
| `components/administrador/AdminDashboard.tsx`, `AdminPanel.tsx` | `components/admin/AdminLayout.tsx` + `pages/PanelAdmin/Inicio.tsx` | |
| `components/administrador/AdminVerificador.tsx` | `pages/PanelAdmin/Verificacion.tsx` | |
| `components/administrador/AdminCaseList.tsx`, `AdminCaseDetail.tsx`, `AdminGestionPanel.tsx` | `pages/PanelAdmin/Casos.tsx`, `DetalleCaso.tsx` | |
| `components/administrador/AdminStatistics.tsx` | `pages/PanelAdmin/Estadisticas.tsx` | `recharts` |
| `components/superadministrador/SuperAdminDashboard.tsx` | `pages/PanelAdmin/*` con secciones condicionadas a `admin_super` | Un solo panel admin, no dos |
| `components/mapa/*` | `components/comunes/MapaReportes.tsx`, `SelectorUbicacion.tsx` | Unificar 5 componentes en 2 |
| `components/ui/*.tsx` (shadcn) | `components/ui/` | Traer **solo** las que se usen, sin las copias `-1` |
| `components/figma/ImageWithFallback.tsx` | `components/ui/ImagenConRespaldo.tsx` | Si se necesita |
| `supabase/` (raíz), `BD/`, `scripts/`, `.github/` | mismas rutas en la raíz del proyecto nuevo | Fase 6 |

---

## 4. Fases

### Fase 0: Base y landing ✅

- [x] Plantilla convertida a TypeScript; Tailwind v4, React Router, Supabase JS, lucide-react
- [x] Estructura de carpetas, alias `@/` → `src/`
- [x] Identidad visual a partir del logo (tokens en `styles/globals.css`, tipografía Archivo)
- [x] Favicon, íconos PWA y `manifest.json` generados desde el logo
- [x] Landing: hero con faro animado, categorías, seguimiento por estados, entidades, preguntas frecuentes
- [x] Rutas con páginas temporales "en construcción" y página 404
- [x] Rediseño de la landing con el mismo contenido de la versión anterior (hero, cómo funciona, tipos de reporte, por qué existe, proceso, testimonios) más entidades y preguntas frecuentes
- [x] Logos vectoriales (color, negativo, blanco) e isotipo en capas (`components/comunes/Faro.tsx`)
- [x] Pie de página con las columnas de Tempest-Tura (Plataforma, Legal, Síguenos, Emergencias) y logo en negativo
- [x] Iniciar sesión, registro y recuperar contraseña (diseño de referencia: Anilez) conectados a Supabase Auth
- [x] `PRODUCT.md` y `DESIGN.md`; auditoría de diseño aplicada (foco accesible, carga diferida de rutas y de Supabase)

### Fase 1: Datos y sesión

- [ ] Resolver los puntos de seguridad de §1.1
- [x] Tipos de las tablas en `types/database.ts` (escritos a mano desde el esquema; reemplazables por `supabase gen types typescript`)
- [x] Servicios por dominio usados por el panel ciudadano: `usuarioService`, `reporteService`, `adjuntoService`, `notificacionService`, `contenidoService`
- [x] Sesión global (`contexts/ProveedorSesion.tsx` + `hooks/useSesion.ts`): perfil creado como ciudadano en el primer ingreso
- [x] `RutaProtegida` por rol, con redirección al panel de cada rol y regreso a la página pedida después de iniciar sesión
- [x] Políticas RLS reales por rol (migraciones 1 a 5, probadas en `supabase/pruebas`)
  - **Hallazgo (2026-12-21):** sin iniciar sesión se pueden leer `reporte`, `auditoria_reporte` (que guarda filas completas en `valores_anteriores`/`valores_nuevos`) y `usuario` (datos personales, incluido el correo). Hay que restringir `usuario` y `auditoria_reporte` a su dueño y a la administración, y decidir qué columnas de `reporte` son públicas para el mapa.
  - Casi todos los adjuntos antiguos tienen `tipo = 'documento'` aunque sean fotos o videos (error de la plataforma anterior). El panel decide el tipo por la extensión; opcionalmente se puede corregir la columna con un `update` por extensión.
  - La auditoría tiene dos formatos (aplicación `{campo: {anterior, nuevo}}` y trigger `{campo: true}` + filas completas) y casi cada cambio queda duplicado; el panel los normaliza y une (`lib/historial.ts`).

### Fase 2: Autenticación

- [x] Pantallas de iniciar sesión (correo y Google), registro y recuperar contraseña
- [x] Restablecer contraseña (página de destino del enlace del correo)
- [x] Creación del perfil en `usuario` en el primer ingreso (antes estaba en `App.tsx`)

### Fase 3: Panel ciudadano

- [x] Layout: barra lateral contraíble (md+) y, en el celular, barra superior y pestañas inferiores estilo Android con botón central "Reportar"
- [x] Inicio: resumen por estado, reportes por calificar, recientes y últimos avisos
- [x] Mis reportes: filtros por estado y búsqueda
- [x] Nuevo reporte: categoría detectada automáticamente con entidad sugerida, ubicación en mapa (OpenStreetMap + "usar mi ubicación"), hasta 10 evidencias / 50 MB
- [x] Detalle: seguimiento por estados, respuestas, evidencias, ubicación, historial; editar (registrado o en revisión), eliminar (registrado), calificar o reabrir al cierre
- [x] Mapa de reportes (míos o toda la ciudad, filtro por estado), notificaciones (tiempo real) y perfil
- [ ] Probar con una cuenta de ciudadano real contra la base (crear, editar, eliminar, calificar, reabrir)
- **Cambio de comportamiento:** al calificar con comentario, el testimonio se crea con `activo = false` (pendiente de moderación) en lugar de publicarse de inmediato.

### Fase 4: Panel de entidad

- [x] Mismas secciones que el panel anterior (Dashboard → Inicio, Gestión de casos, Mapa, Respuestas) sobre el layout común; en el celular, esas cuatro en pestañas y notificaciones y perfil en "Más"
- [x] Inicio: casos asignados, por responder, en atención y resueltos; estado, casos por categoría y categorías que atiende la entidad
- [x] Gestión de casos con búsqueda (también por ciudadano) y filtros en la URL; columna de respuesta
- [x] Respuestas: por responder (sin respuesta o el ciudadano escribió último), respondidos y todos
- [x] Detalle con formulario de respuesta (mensaje, estado en revisión, en proceso o cerrado, archivos en `adjunto_respuesta`), nota de la administración, datos del ciudadano; avisa por notificación y correo (`entity_response`) y registra el cambio de estado en la auditoría
- [x] Cuenta sin entidad vinculada o entidad desactivada: aviso en lugar del panel
- [x] Respuestas con la interfaz del panel anterior (lista con filtro y "Responder"; vista completa por secciones) y oficio institucional en PDF: editor, campos llenados desde el caso, firma dibujada o subida, vista previa y envío por correo con el PDF adjunto (`enviar-oficio`)
- [ ] Probar con una cuenta real de entidad (y desplegar `enviar-oficio`)
- **Decisiones:** solo se muestran los casos asignados (`id_entidad_asignada`). El panel anterior también filtraba por `categorias_asignadas`, pero comparaba ids (`vias_mal_estado`) con nombres (`Vías en Mal Estado`) y nunca coincidía. Los mensajes con formato HTML de la plataforma anterior se muestran saneados (`lib/html.ts`); los nuevos son texto plano.

### Fase 5: Panel de administración

- [x] Layout compartido con el ciudadano (`components/panel/LayoutPanel`): barra lateral contraíble con grupos; en el celular, pestañas Inicio, Casos, Mapa y Estadísticas, más el cajón "Más" con todas las secciones
- [x] Inicio: usuarios, reportes de hoy, resueltos, pendientes, distribución por estado, casos por revisar y actividad reciente
- [x] Gestión de casos: búsqueda y filtros por estado, prioridad, categoría y entidad (en la URL); tabla en escritorio y tarjetas en el celular
- [x] Detalle del caso: estado, prioridad, entidad (sugiere las que atienden la categoría) y nota, con avisos y correos al ciudadano y a la entidad como antes, y auditoría por campo; datos del ciudadano; respuestas e historial
- [x] Mapa con ventana ampliada y ficha pública de cualquier reporte; validaciones ciudadanas con evidencias (migración 5)
- [x] Mapa (toda la ciudad) y estadísticas con periodo (6 meses, 12 meses, todo), formato elegible por gráfica (barras, columnas, torta, línea), casos por entidad y exportación (CSV para Excel o PDF). La entidad tiene la misma página con sus casos
- [x] Solo superadmin: entidades (crear, editar, activar, eliminar; usuario asignado por correo), administradores (crear con cliente aparte para no cerrar la sesión, cambiar tipo, activar o desactivar), testimonios (publicar, ocultar, eliminar) e imágenes del hero (subir o enlazar, ordenar, quitar)
- [x] Secciones por rol, como la plataforma anterior (`permisos_paneles` y `tipo_admin` se eliminan en la migración)
- [x] Solo superadmin: Usuarios (lista con filtros y ficha emergente: datos, reportes, calificaciones, respuestas, cambios y últimos accesos; activar o desactivar la cuenta) y Auditoría (cambios de reportes, usuarios, entidades, testimonios e imágenes, con autor e IP; inicios y cierres de sesión con IP y dispositivo)
- [x] Aplicar las migraciones de `supabase/migrations` (limpieza, auditoría y RLS reales) junto con el redespliegue: ver `docs/BASE-DE-DATOS.md`
- [ ] Probar con cuentas reales de administrador y superadministrador
- **Decisiones:** el "Verificador" de la plataforma anterior (diagnóstico de la base) no se migró; los administradores no se borran (solo se desactivan) porque borrar la fila de `usuario` dejaba la cuenta de acceso huérfana.

### Fase 6: Infraestructura

- [x] `supabase/` en este repositorio (migraciones, pruebas, `send-email` segura, `enviar-oficio`) y correos con la marca nueva
- [x] `vercel.json` con *rewrites* para React Router
- [x] Keepalive (`scripts/supabase-keepalive.mjs` + `.github/workflows/supabase-keepalive.yml`, cada 48 h; necesita los secretos del repositorio)
- [ ] PWA (service worker), `sitemap.xml`, imagen Open Graph (los demás metadatos ya están)
- [x] Mapa público (`/mapa`) y páginas de términos, privacidad (Ley 1581 de 2012) y cookies; correo de contacto en `VITE_CORREO_CONTACTO`

### Fase 7: Cierre

- [ ] Prueba de punta a punta con cada rol
- [x] Archivar el repositorio viejo y retirarlo de Vercel
