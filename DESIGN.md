# Design

Sistema visual de Faro Visor Buenaventura, derivado de lo que ya está construido (landing, autenticación). Los tokens viven en `src/styles/globals.css`. Contexto estratégico en `PRODUCT.md`.

## Visual Theme

Noche en el puerto y una luz constante. El hero es azul profundo: detrás, fotos de Buenaventura que rotan con fundido bajo una capa azul noche (95% a la izquierda, 80% a la derecha); delante, el faro del logo desde la bahía barre el **mapa real de calles** de la ciudad (OpenStreetMap) y enciende reportes ubicados al azar sobre calles reales. El resto de la página es claro, ordenado y legible. Un solo momento memorable (el haz) y todo lo demás tranquilo.

- **Fotos del hero:** se leen de `configuracion_imagenes` (tipo `landing_hero`, activas, por `orden`), la misma tabla que gestiona el superadministrador. Sin datos se usan 4 fotos libres de Wikimedia Commons (`src/assets/hero/`) con su crédito visible abajo a la derecha, obligatorio por licencia. No rotan con movimiento reducido ni con ahorro de datos.
- **Tamaño del hero:** ocupa la pantalla completa bajo la barra (`min-h-[calc(100svh-4.5rem)]`) con el contenido centrado en vertical. El lienzo del mapa se agranda más allá de su columna (135-150% según el ancho) y la pantalla lo recorta por la derecha; los reportes solo caen en el 78% izquierdo del plano para que siempre queden a la vista.
- **Mapa:** `src/assets/mapa/buenaventura-calles.svg` y `puntosMapa.ts`, generados una vez desde OpenStreetMap (ODbL); la atribución "© colaboradores de OpenStreetMap" va siempre visible bajo el mapa.

- **Estrategia de color:** comprometida. El azul de marca cubre hero, "Por qué", entidades y pie de página; las secciones intermedias alternan blanco y niebla para dar ritmo.
- **Referencia de tono:** cercano y claro, como un vecino que conoce la ciudad. Nunca alarma (ver anti-referencias en PRODUCT.md).

## Color Palette

Colores tomados de `Recursos/Vector/*.svg`.

| Token | Hex | Rol |
|---|---|---|
| `marea` | `#013A6F` | Texto principal, botón primario, superficies de marca |
| `marea-800` | `#002B54` | Hover del botón primario |
| `hondo` | `#061B33` | Fondo nocturno del hero, panel de autenticación, tarjeta de entidades |
| `hondo-700` / `hondo-600` | `#0B2A4C` / `#123B66` | Tierra y manzanas del plano del hero |
| `pacifico` | `#03AEC0` | Solo decoración y sobre fondos azules (2,7:1 sobre blanco: **no** usar como texto en claro) |
| `pacifico-700` | `#027A88` | Texto, enlaces e íconos turquesa sobre fondos claros (5,1:1) |
| `pacifico-50` / `pacifico-900` | `#E6F6F8` / `#01535C` | Avisos de éxito |
| `haz` | `#FEBC37` | CTA sobre azul, acentos, estrellas, foco sobre azul (10,3:1 sobre hondo) |
| `haz-300` | `#FED47F` | Hover del CTA amarillo |
| `senal` | `#EE1F1F` | Franja del faro y borde de campos con error; uso mínimo |
| `senal-50` / `senal-700` / `senal-900` | `#FDECEC` / `#B3161A` / `#8A1114` | Avisos y mensajes de error |
| `niebla` | `#EEF4F8` | Fondo de secciones alternas y avisos neutros |
| `linea` | `#D5E2EA` | Bordes y divisores |
| `pizarra` | `#44576B` | Texto secundario (7,4:1 sobre blanco, 6,7:1 sobre niebla) |

Texto sobre azul: blanco al 80-85% para cuerpo, 70% como mínimo para notas pequeñas.

**Foco:** `--color-foco` es `marea` por defecto y cambia a `haz` dentro de `.bg-hondo` y `.bg-marea`, para mantener 3:1 frente a cualquier fondo.

## Typography

Dos versiones de la misma familia (Google Fonts):

- **Red Hat Display** (600-900) para títulos: geométrica, de proporciones normales y terminaciones amables; en peso 800 se parece a las letras "FARO VISOR" del logo. Reemplazó a Archivo ancho, que se veía aplastado.
- **Red Hat Text** (400-700) para texto corrido, botones y formularios: la versión de la familia dibujada para leer en tamaños pequeños.

Todos los tamaños de título viven en clases de `globals.css`; para cambiar la escala se edita ahí, no en cada componente.

| Clase | Uso | Tamaño |
|---|---|---|
| `titular` | Titular del hero, "404" | `clamp(2.375rem, 5.6vw, 4rem)`, 800, interletrado -0,015em |
| `titular-panel` | Titular del panel de marca (login/registro) | `clamp(2rem, 3vw, 2.75rem)`, 800 |
| `subtitular` | Títulos de sección (h2) | `clamp(1.75rem, 3vw, 2.375rem)`, 800, interletrado -0,01em |
| `titulo-formulario` | Títulos de formularios y páginas pequeñas | `clamp(1.625rem, 2.6vw, 2rem)`, 800 |
| `texto-intro` | Párrafo bajo un título de sección | 1,0625rem, interlineado 1,65 |
| cuerpo | Texto general | 1rem (16 px), interlineado 1,6 |
| h3 | Subtítulos | 1-1,125rem, 700 |
| notas | Aclaraciones | 0,875rem |

Sin mayúsculas sostenidas ni rótulos sobre cada sección: el único rótulo es el del hero ("Sistema de seguimiento ciudadano de Buenaventura").

## Components

- **Botones** (`components/ui/boton.ts`): pastilla redondeada, 600, `px-6 py-3`. Variantes: `haz` (CTA sobre azul), `marea` (primario sobre claro), `contorno-claro` (secundario sobre azul), `contorno` (secundario sobre claro). Etiquetas con verbo + objeto.
- **Logo** (`components/comunes/Logo.tsx`): `color` sobre claro, `negativo` sobre azul (textos blancos, haces y olas en color). Siempre enlaza al inicio.
- **Faro** (`components/comunes/Faro.tsx`): isotipo en capas (rayos, faro, olas) generado desde los vectores; variantes `color`, `negativo`, `blanco`. Se usa animado en el hero y como marca de agua muy tenue (6-8%) en "Por qué" y en el panel de autenticación, siempre lejos del texto.
- **Campos de formulario** (`components/autenticacion/Campos.tsx`): etiqueta visible arriba, alto 48 px, radio 12 px, error en texto debajo enlazado con `aria-describedby`, borde rojo con `aria-invalid`. Contraseña con botón mostrar/ocultar.
- **Avisos** (`Piezas.tsx`): fondo tinte + ícono + texto; `role="alert"` para errores, `role="status"` para confirmaciones.
- **Línea de estados** (`SeccionSeguimiento`): los cinco estados reales del reporte; hecho = círculo marea con check, actual = círculo haz con anillo, pendiente = contorno.
- **Radios:** 12-16 px en tarjetas y paneles; pastilla completa en botones y chips; el marco del celular es la única excepción (imita un dispositivo).
- **Sombras:** casi no se usan; la separación se logra con fondo (blanco/niebla/azul) o borde `linea`, nunca borde + sombra difusa juntos.

## Layout

- Contenedor `max-w-7xl` con margen lateral de 16 px en móvil y 24 px desde `sm`.
- Secciones con `py-20` (móvil) y `py-28` (escritorio); el ritmo de fondos es: hondo, blanco, niebla, marea, blanco, niebla, blanco, marea (pie).
- Composiciones en dos columnas asimétricas en escritorio (texto + imagen de producto, texto + datos) y una sola columna en móvil.
- Texto corrido limitado a ~62-65 caracteres por línea.

## Panel ciudadano (registro de producto)

El panel es interfaz de aplicación: familiar, sobrio y consistente; la marca aparece en el logo, el botón de reportar y una sola tarjeta destacada en Inicio.

- **Estructura:** fondo `fondo-app` (#F5F8FA) con superficies blancas de borde `linea` y radio 12 px. Barra lateral blanca de 16 rem que se contrae a 4,75 rem (solo íconos, con `title` y `aria-label`); la preferencia se guarda en `localStorage` y en tabletas arranca contraída.
- **Celular:** barra superior de 56 px (isotipo o flecha atrás, título, campana con contador) y pestañas inferiores de 64 px más el área segura: indicador en píldora detrás del ícono activo (patrón Material 3) y botón central "Reportar" elevado en `haz`. Los formularios (nuevo y editar) ocultan las pestañas.
- **Tipografía:** Red Hat Text en tamaños fijos (0,75 a 1,5 rem); títulos de página en Red Hat Display 700 a 1,5 rem, sin `clamp`.
- **Estados del reporte** (`constants/estados.ts`), con los colores de la plataforma anterior por pedido expreso:
  - Grupos (listas, filtros, resumen de Inicio, ventanas del mapa): **Pendientes** (registrado + en revisión) ámbar `amber-100/800`, **En progreso** (en proceso) azul `blue-100/800`, **Resueltos** (cerrado + cerrado y aprobado) verde `green-100/800`.
  - Estado exacto (detalle): insignia sólida; registrado `blue-600` + blanco, en revisión `yellow-400` + `yellow-950`, en proceso `orange-500` + `orange-950`, cerrado `emerald-500` + `emerald-950`, cerrado y aprobado `green-700` + blanco. Mismos tonos que antes, con el texto ajustado para contraste AA.
  - Prioridad: alta `red-100/800`, media `yellow-100/800`, baja `green-100/800`.
- **Componentes:** esqueletos al cargar, estados vacíos que explican qué hacer, errores con "Reintentar", confirmaciones dentro de la página (eliminar, calificar, reabrir) en lugar de ventanas modales, avisos emergentes (Sonner) para resultados de acciones.
- **Mapas:** Leaflet con teselas de OpenStreetMap. Marcadores coloreados por **categoría**, como antes: luminarias `#FBBF24`, vías `#F97316`, alcantarillado `#3B82F6`, basura `#22C55E`, servicios públicos `#EF4444`, otros `#6B7280`. La página Mapa ocupa todo el alto disponible, con controles flotantes, leyenda por categoría y botón de pantalla completa (simulada donde el navegador no la permite). El selector de ubicación usa un pin `haz` con borde `marea`.
- **Visor de evidencias** (`components/visor/`): `<dialog>` nativo a pantalla completa en `hondo` opaco, con fotos (zoom con doble toque o botón), videos (`playsInline`) y PDF (pdf.js, páginas dibujadas al acercarse a la vista, zoom 50-300% y "ajustar al ancho"). Flechas, teclado y deslizar para pasar de un archivo a otro (en PDF las flechas van en la barra superior). El tipo se decide por la extensión del archivo (`lib/medios.ts`). pdf.js solo se descarga al abrir un PDF.
- **Detalle del reporte:** misma organización que la plataforma anterior, como página: encabezado con estado, prioridad y número de caso; pestañas Detalles / Respuestas / Historial (pestaña en la URL, `?pestana=`); en Detalles, filas con ícono a la izquierda y evidencia multimedia (videos reproducibles).

## Panel de administración

Mismo layout que el ciudadano (`components/panel/`), configurado por rol (`components/admin/navegacion.ts`).

- **Navegación:** barra lateral con grupos (principal, "Superadministración" y "Cuenta"); contraída, los grupos se separan con una línea. En el celular, cuatro pestañas (Inicio, Casos, Mapa, Estadísticas) más "Más", que abre un cajón lateral (`<dialog>`, entra desde la izquierda en 200 ms, sin animación con movimiento reducido) con todas las secciones, el perfil y cerrar sesión. "Más" queda activo cuando la sección actual no tiene pestaña.
- **Casos:** tabla densa en escritorio (≥ lg) y tarjetas en el celular; filtros en una fila sobre la lista, guardados en la URL.
- **Formularios largos** (entidad, administrador) son páginas propias sin pestañas inferiores, no ventanas modales; las confirmaciones destructivas van dentro de la tarjeta.
- **Formatos y exportación** (`components/estadisticas/`): cada gráfica tiene un selector de íconos (barra de partes, barras, columnas, torta, línea) y el formato elegido se recuerda en el navegador. Por defecto van barras y la barra segmentada, que se leen con más precisión; la torta es opcional. En la torta de categorías solo las cuatro principales tienen color propio (luminarias `#eda100`, vías `#e34948`, basura `#1baf7a`, alcantarillado `#2a78d6`, validados para daltonismo con separación de 2 px y leyenda con cantidad y porcentaje); el resto se une en "Otras categorías" (`#a3a8b0`). "Exportar" ofrece resumen y lista de casos en CSV para Excel (`;`, BOM, sin datos personales) e imprimir o guardar PDF (la navegación se oculta al imprimir).
- **Gráficas** (`components/estadisticas/Graficas.tsx`, guía de visualización): fichas de dato; barra segmentada de 28 px para el estado (ámbar, azul y verde de los grupos, validados para daltonismo, con cantidad dentro y leyenda); columnas y barras horizontales de una sola tinta (marea o `pacifico-700`), ≤ 24 px con el extremo redondeado de 4 px y el valor en la punta; un solo filtro de periodo para todas; vista en tabla en cada gráfica.
- **Landing con sesión iniciada:** el par "Iniciar sesión / Crear cuenta" se reemplaza por un botón en píldora marea con avatar, nombre y "Entrar al panel" (`BotonSesion`); mientras se verifica la sesión se reserva su espacio.

## Páginas de acceso

Inicio de sesión, registro y recuperación comparten `LayoutAutenticacion`: a la izquierda (≥ lg) el panel de marca, a la derecha el formulario. El panel lleva la foto `login_background` de `configuracion_imagenes` (cambiable en Imágenes del sitio → Fondo de acceso) al 35 % en escala de grises, bajo un degradado `hondo/95 → hondo/88 → marea/80` que asegura el contraste del texto blanco; entra con un fundido de 600 ms cuando ya cargó. Sin foto, el panel es `hondo` liso.

## Mapa: ventana del punto y ficha del reporte

- **Ventana del punto** (250–300 px): categoría con su color, insignia de estado, título, descripción en tres líneas, "N vecinos lo confirman" y un botón marea a todo el ancho ("Ver detalles" en el panel ciudadano; "Ver caso" en administración y entidad). El mapa se desplaza para que no quede bajo los filtros.
- **Ficha del reporte** (`FichaReportePublico`, en `Ventana`): categoría, estado y número, título y, si es propio, el acceso a su detalle. Pestaña **Detalles** (fechas, entidad, ubicación, descripción, evidencias del reporte y de la comunidad, línea de estados) y pestaña **Validar** (conteo, formulario "¿También viste este problema?" con comentario y hasta 3 fotos o videos, o el estado de la confirmación propia; debajo, las confirmaciones anónimas). Nunca muestra quién hizo el reporte.
- **Confirmaciones de la comunidad** también aparecen en el detalle del caso (dueño, administración y entidad) cuando hay al menos una.

## Video de "¿Cómo funciona?"

El celular de la sección muestra un video de 30 s, en silencio y en bucle (`CelularVideo`): las 8 funcionalidades en el mismo orden de la lista, con pantallas reales de la app y datos ficticios, toques visibles, resaltes amarillos (`haz`) y un rótulo `hondo` con el número ("3/8 · Ubicación precisa"). El marco es un SVG (cuerpo `hondo` con la pantalla recortada, isla y botones laterales). Se reproduce solo con la sección en pantalla, tiene botón de pausa y, con movimiento reducido, no arranca solo. La fuente editable está en `videos/como-funciona` (HyperFrames: `STORYBOARD.md` y `compositions/escenario.html`); para regenerarlo: `npm run render` en esa carpeta y copiar el MP4 a `public/video/`.

## Transiciones de sesión

Al iniciar sesión (con correo o Google; no al recargar con la sesión abierta) y al cerrarla aparece una pantalla breve `hondo` con el faro al centro (`FaroAnimado`): los haces se encienden desde la linterna en 650 ms y luego laten, la linterna brilla, y debajo va el saludo en Red Hat Display ("Hola, Ana" / "Hasta pronto, Ana"), una línea de contexto y una barra `haz` de progreso. Entrada: 1,6 s; salida: mínimo 1,3 s y termina en la portada. Entra con un fundido de 200 ms y sale con uno de 300 ms. Con movimiento reducido no hay animación y dura 0,6–0,7 s. El cargador "Verificando tu sesión…" usa el mismo faro en color sobre `niebla`.

## Ventanas emergentes

`components/panel/Ventana.tsx` (`<dialog>` nativo): se reservan para consultar algo sin perder la lista de fondo (la ficha de un usuario). En el celular sube desde abajo ocupando el ancho (máx. 92 % del alto); en pantallas grandes va centrada (máx. 42 rem). Atrapa el foco, se cierra con Escape, la X o tocando fuera, y se refleja en la URL (`?usuario=…`) para que "atrás" la cierre. Las confirmaciones destructivas van dentro de la ventana, no en otra encima.

## Panel de entidad

Mismo layout (`components/entidad/navegacion.ts`): Inicio, Casos, Respuestas y Mapa en la barra lateral y en las pestañas del celular; notificaciones y perfil en "Más".

- **Responder es la acción principal del detalle:** el formulario va primero en la columna lateral; en el celular, un botón "Responder al ciudadano" bajo el título lleva a él. Desde "Por responder" el campo de mensaje se abre con el foco puesto (`?responder=1`).
- **"Por responder"** se marca con texto (`Sin respuesta de tu entidad`, `El ciudadano escribió y espera respuesta`), nunca solo con color.
- **La nota de la administración** va en un recuadro `haz-50` al inicio de los detalles.
- **Responder** (`/panel/entidad/respuestas/:id`) sigue el orden del panel anterior: información del ciudadano (tres recuadros `niebla`), descripción con etiquetas, evidencias, respuestas anteriores, la respuesta y el estado. Las acciones (Vista previa, Enviar) van en una barra fija abajo.
- **Oficio institucional:** se edita sobre una hoja blanca (máx. 52 rem, sombra suave) apoyada en un fondo `niebla`, con la misma estructura del PDF: membrete (logo de Faro Visor y foto de perfil de la entidad), raya `marea` de 2 px, lugar y fecha a la derecha, radicado en mono, destinatario, asunto y referencia en negrita, cuerpo con editor (negrita, cursiva, subrayado, listas, enlaces), despedida y firma. Los campos de la hoja no tienen borde hasta pasar el cursor o enfocarlos. El PDF (A4, Red Hat Text 10,5 pt, márgenes de 64 pt) repite esa estructura con pie de caso y página.
- **Firma:** ventana con nombre, cargo e imagen dibujada (lienzo con renglón) o subida; se puede guardar para los próximos oficios.

## Motion

- Un solo movimiento automático: el haz del faro barre el plano (9 s, coseno) y cada reporte brilla al pasar la luz y se apaga despacio. Se pausa fuera de pantalla y queda quieto con `prefers-reduced-motion`.
- Microinteracciones solo como respuesta: cambio de color en hover (150 ms), giro del "+" en preguntas frecuentes, giro del indicador de carga (desactivado con movimiento reducido).
