// Genera las plantillas de Supabase Auth con el diseño de Faro Visor.
// Uso: node --experimental-strip-types supabase/correos/generar.ts
// Luego copia cada archivo en Supabase → Authentication → Email Templates.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { correoConfirmarCuenta, correoRestablecer } from '../functions/_compartido/plantillas.ts'

const carpeta = dirname(fileURLToPath(import.meta.url))
// {{ .SiteURL }} es la URL del sitio configurada en Supabase (Authentication → URL Configuration)
const base = { logo: '{{ .SiteURL }}/correo/logo-faro-visor.png', urlAplicacion: '{{ .SiteURL }}' }

for (const [archivo, correo] of [
  ['confirmar-cuenta.html', correoConfirmarCuenta(base)],
  ['restablecer-contrasena.html', correoRestablecer(base)],
] as const) {
  writeFileSync(join(carpeta, archivo), correo.html, 'utf8')
  console.log(`${archivo} · asunto: ${correo.asunto}`)
}
