# Base de datos: limpieza y seguridad antes del relanzamiento

Análisis de la base de Supabase heredada de la plataforma anterior y migraciones para dejarla lista para Faro Visor. **Nada de esto se ha aplicado todavía en Supabase**: son archivos en `supabase/migrations/` que se aplican a mano, en el momento del redespliegue.

## Lo que se encontró (22 de diciembre de 2026)

Revisión hecha solo con lecturas, usando la clave pública (la misma que usa la app).

### Seguridad

| Hallazgo | Gravedad |
| :-- | :-- |
| Sin iniciar sesión se pueden leer las 29 cuentas de `usuario` (correo, teléfono, dirección), los 77 reportes, las 314 notificaciones y los 523 registros de `auditoria_reporte` | Alta |
| Nada en el esquema protege la columna `usuario.rol`: si la política de edición es tan abierta como la de lectura (el diagnóstico lo muestra), cualquier sesión podría hacerse superadministrador | Alta |
| La Edge Function `send-email` no comprueba quién la llama y acepta cualquier origen: con la clave pública se pueden enviar correos con el remitente de la plataforma a cualquier dirección | Alta (corregida en la nueva `send-email`, ver "Correos"; falta desplegarla) |
| La plataforma anterior sigue publicada (desarrollo-software-1.vercel.app) contra la misma base, con la contraseña del superadministrador en texto plano en su código | Alta |
| Las migraciones del repositorio anterior corresponden a una plantilla inicial (`profiles`, `reports`, `user_roles`…) que ya no existe: no había registro de las políticas reales | Media |

### Lo que quedó obsoleto

| Elemento | Situación | Qué se hace |
| :-- | :-- | :-- |
| `historial_sesion`, `metrica_gestion`, `clasificacion_automatica`, `ubicacion_reporte` | Vacías, nadie las usa | Se eliminan (solo si siguen vacías) |
| `keepalive_cron` | Vacía, pero la usa la GitHub Action del proyecto anterior cada 48 h para que Supabase no pause el proyecto | **No se toca** |
| `usuario.tipo_admin` | Repite `rol`; había una cuenta de entidad marcada como `super` | Se elimina (antes se pasa a `admin_super` cualquier `admin` con `super`) |
| `usuario.permisos_paneles` | La app nueva decide por rol | Se elimina |
| `adjunto.tipo` | Los 26 adjuntos están como `documento` aunque son fotos y videos | Se corrige por la extensión |
| Trigger de auditoría en `reporte` | Copiaba cada cambio que la app ya registra (por eso hay registros duplicados) | Se quita; los registros viejos se conservan y la app une los duplicados |
| `auditoria_reporte.ip_usuario` | La columna existía y nunca se llenó | La completa la base |
| `entidad.id_usuario` | Sin relación con `usuario` | Se agrega la relación |
| Índices | Faltaban en las columnas que usan los paneles | Se agregan |

## Las migraciones

| Archivo | Qué hace |
| :-- | :-- |
| `20261222120000_limpieza_esquema.sql` | Todo lo de la tabla anterior |
| `20261222120100_auditoria_y_accesos.sql` | Funciones de rol para las políticas; tabla `registro_acceso` y función `registrar_acceso()`; tabla `auditoria_cambios` con triggers en usuarios, entidades, tipos de entidad, testimonios e imágenes; IP y autor en `auditoria_reporte` |
| `20261222120200_seguridad_rls.sql` | Quita todas las políticas actuales de las tablas de la app y crea las nuevas por rol; triggers que protegen columnas; función `puntos_mapa()`; políticas del bucket `resportes-multimedia` |
| `20261224120000_validaciones_ciudadanas.sql` | Tablas `validacion_reporte` y `evidencia_validacion` (un ciudadano confirma el reporte de otro y suma fotos o videos de su carpeta; no el propio, ni cerrados, una vez por reporte); aviso automático al dueño; `puntos_mapa()` suma descripción y confirmaciones; `detalle_publico_reporte()` da la ficha de cualquier reporte sin datos del autor ni documentos |
| `20261223120000_firma_entidad.sql` | Tabla `firma_entidad` (responsable, cargo e imagen de la firma de los oficios): la ve y edita solo la propia entidad (y la administración la ve); queda en la auditoría |

### Quién puede qué (resumen de las políticas)

| Tabla | Sin sesión | Ciudadano | Entidad | Administrador | Superadministrador |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `usuario` | — | Su perfil (sin cambiar rol ni estado) y los nombres del personal | Además, los ciudadanos de sus casos | Todos (lectura) | Todo |
| `reporte` | — (mapa con `puntos_mapa()`) | Los suyos: crear, editar mientras está registrado o en revisión, eliminar si está registrado, reabrir si está cerrado | Los asignados: estado (en revisión, en proceso, cerrado) y cierre | Todos | Todos |
| Adjuntos, respuestas, calificaciones, historial | — | De sus casos | De sus casos | Todos | Todos |
| `notificaciones` | — | Las suyas; avisar a la entidad de su caso | Las suyas; avisar al dueño de sus casos | Avisar a cualquiera | Avisar a cualquiera |
| `testimonios`, `configuracion_imagenes` | Publicados / activas | Enviar testimonio (queda por revisar) | — | — | Gestionar |
| `entidad`, `tipo_entidad` | — | Lectura | Lectura | Lectura | Gestionar |
| `registro_acceso`, `auditoria_cambios` | — | — | — | — | Lectura |
| Archivos del bucket | Lectura | Subir y borrar en su carpeta | Igual | Igual | Además, borrar cualquiera |

Una cuenta desactivada (`estado_cuenta = 'inactivo'`) pierde los permisos de su rol aunque tenga la sesión abierta.

### Registro de accesos e IP

La IP la toma la base de las cabeceras de la petición (`cf-connecting-ip`, que pone Cloudflare delante de Supabase), nunca del navegador. La app llama a `registrar_acceso()` al abrir la sesión y al cerrarla; la misma sesión durante 30 minutos solo actualiza su actividad. El registro empieza a llenarse cuando se aplica la migración: los accesos anteriores no tienen IP. Supabase también guarda IPs en `auth.audit_log_entries`; el diagnóstico muestra si tu proyecto lo tiene activo.

## Cómo aplicarlas

1. **Respaldo.** En Supabase: Database → Backups, o `pg_dump` del proyecto.
2. **Diagnóstico.** Corre `supabase/diagnostico.sql` en el editor SQL y guarda el resultado. Si en el punto 3 aparece una política del almacenamiento amplia (por ejemplo `using (true)`) que no menciona el bucket, anótala: hay que quitarla a mano.
3. **Aplica las tres migraciones en orden**, cada una completa, en el editor SQL (o `supabase db push` con la CLI vinculada al proyecto). Los avisos (`NOTICE`) dicen qué tablas y triggers se quitaron.
4. **Despliega la nueva aplicación en el mismo momento.** La plataforma anterior deja de funcionar bien con el esquema nuevo (usa las columnas eliminadas y lee tablas que ahora están protegidas): bájala o redirígela a la nueva.
5. **Prueba con una cuenta de cada rol**: ciudadano (crear y ver su reporte, mapa), entidad (responder un caso), administrador (asignar un caso) y superadministrador (Usuarios, Auditoría, crear un administrador).

Las migraciones se pueden volver a aplicar sin error si alguna se corre dos veces.

## Cómo se probaron

`supabase/pruebas/` levanta un PostgreSQL local desechable que imita Supabase (roles `anon` y `authenticated`, `auth.uid()`, Storage), carga una copia del esquema actual con políticas abiertas como las de hoy y el trigger duplicado, aplica las migraciones y corre 74 comprobaciones por rol: lo que la app necesita poder hacer y lo que no debe poder hacerse (leer datos ajenos, cambiarse el rol, cerrar un caso propio, responder casos no asignados, subir archivos a carpetas ajenas…). También comprueba que `keepalive_cron` sigue funcionando sin sesión y que una tabla obsoleta con datos no se borra.

```bash
bash supabase/pruebas/probar.sh
```

Resultado al 22 de diciembre de 2026: 74 de 74, aplicando las migraciones una y dos veces.

## Oficios de respuesta: función `enviar-oficio`

Las entidades pueden responder con un oficio institucional en PDF (membrete con el logo de Faro Visor y el de la entidad, datos del ciudadano llenados desde el caso y firma del responsable). El PDF se genera en el navegador, se guarda en el caso (el ciudadano lo ve con el visor de la app) y se envía por correo como adjunto con la Edge Function `supabase/functions/enviar-oficio`.

A diferencia de `send-email`, esta función no confía en el navegador: exige sesión, comprueba que la respuesta es de quien llama y que el caso está asignado a su entidad, busca el correo del ciudadano en la base y solo adjunta un PDF de la carpeta de quien llama. El correo sale con *responder a* el correo de contacto de la entidad.

Para activarla:

1. Aplica `20261223120000_firma_entidad.sql` (para guardar la firma).
2. Despliega la función: `supabase functions deploy enviar-oficio --project-ref <ref>` (usa los mismos secretos SMTP de `send-email`).
3. Opcional: `supabase secrets set URL_APLICACION=https://<dominio> ORIGENES_PERMITIDOS=https://<dominio>` para el botón "Ver el caso" del correo y para aceptar llamadas solo desde la app.

Mientras la función no esté desplegada, la respuesta y el PDF se guardan igual y el correo sale con `send-email`, con el enlace al PDF en vez del adjunto.

## Correos

Todos los correos comparten el diseño de Faro Visor (`supabase/functions/_compartido/correo.ts`): encabezado azul noche con el logo, línea amarilla, título en Red Hat Display, botón azul y pie con el lema. El logo es un PNG público de la app (`public/correo/logo-faro-visor.png`), porque los clientes de correo no muestran SVG.

| Correo | Dónde se envía |
| :-- | :-- |
| Confirmar la cuenta y restablecer la contraseña | Supabase Auth (plantillas en `supabase/correos/`) |
| Reporte recibido, respuesta de la entidad, cambio de estado, entidad asignada y nota de la administración | Edge Function `send-email` |
| Oficio de respuesta con el PDF adjunto | Edge Function `enviar-oficio` |

La nueva `send-email` reemplaza a la de la plataforma anterior con el mismo formato de llamada, pero exige sesión, comprueba en la base que el destinatario sea el dueño del caso y que quien envía tenga permiso (el ciudadano sobre su reporte, la entidad asignada, la administración) y toma los datos del reporte de la base. Así se cierra el hueco por el que cualquiera podía enviar correos con el remitente de la plataforma.

Para activarlos:

1. Despliega la app (el logo queda en `https://<dominio>/correo/logo-faro-visor.png`).
2. En Supabase → Authentication → URL Configuration, el **Site URL** debe ser el dominio de la app (las plantillas usan `{{ .SiteURL }}` para el logo y los enlaces).
3. En Authentication → Email Templates:
   - **Confirm signup**: asunto *Confirma tu correo en Faro Visor*; pega `supabase/correos/confirmar-cuenta.html`.
   - **Reset password**: asunto *Crea una contraseña nueva para Faro Visor*; pega `supabase/correos/restablecer-contrasena.html`.
4. `supabase secrets set URL_APLICACION=https://<dominio>` y despliega las funciones: `supabase functions deploy send-email` y `supabase functions deploy enviar-oficio`.

Para cambiar los textos de las plantillas de Supabase, edita `supabase/functions/_compartido/plantillas.ts` y vuelve a generarlas con `node --experimental-strip-types supabase/correos/generar.ts`.

## Pendiente

- **Página para crear la contraseña nueva** (`/restablecer-contrasena`): el correo de restablecer ya lleva ahí, pero la página sigue en construcción.
- **Plataforma anterior:** retirarla del aire y cambiar la contraseña del superadministrador que tenía en el código.
