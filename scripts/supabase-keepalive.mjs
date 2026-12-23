// Faro Visor · Keepalive de Supabase
//
// El plan gratuito de Supabase pausa el proyecto tras 7 días sin actividad.
// Este script (lo ejecuta la GitHub Action cada 48 horas) hace una operación
// completa sobre la tabla public.keepalive_cron: crear, leer, actualizar y
// borrar un registro, igual que el script de la plataforma anterior. La
// tabla y su política se mantienen tal cual (ver docs/BASE-DE-DATOS.md).
//
// Uso local: node --env-file=.env scripts/supabase-keepalive.mjs

const URL = process.env.VITE_SUPABASE_URL
const CLAVE = process.env.VITE_SUPABASE_ANON_KEY

if (!URL || !CLAVE) {
  console.error('Faltan las variables VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const cabeceras = { apikey: CLAVE, Authorization: `Bearer ${CLAVE}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const tabla = `${URL}/rest/v1/keepalive_cron`

async function pedir(paso, url, opciones) {
  const respuesta = await fetch(url, { headers: cabeceras, ...opciones })
  if (!respuesta.ok) throw new Error(`${paso}: ${respuesta.status} ${await respuesta.text()}`)
  const texto = await respuesta.text()
  return texto ? JSON.parse(texto) : null
}

try {
  console.log('1/4 Crear registro…')
  const [creado] = await pedir('Crear', tabla, { method: 'POST', body: JSON.stringify({ action_type: 'cron_ping' }) })
  const filtro = `${tabla}?id=eq.${creado.id}`

  console.log('2/4 Leerlo…')
  await pedir('Leer', filtro, { method: 'GET' })

  console.log('3/4 Actualizarlo…')
  await pedir('Actualizar', filtro, { method: 'PATCH', body: JSON.stringify({ action_type: 'cron_ping_updated' }) })

  console.log('4/4 Borrarlo…')
  await pedir('Borrar', filtro, { method: 'DELETE' })

  // Restos de ejecuciones interrumpidas
  await fetch(`${tabla}?action_type=in.(cron_ping,cron_ping_updated)`, { method: 'DELETE', headers: cabeceras })

  console.log('Keepalive completo: Supabase registró actividad.')
} catch (error) {
  console.error('El keepalive falló:', error.message)
  process.exit(1)
}
