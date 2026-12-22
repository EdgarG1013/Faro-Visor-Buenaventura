// =====================================================================
// Faro Visor · Edge Function `enviar-oficio`
//
// Envía al ciudadano el oficio de respuesta de una entidad con el PDF
// adjunto. A diferencia de `send-email`, aquí el navegador NO elige el
// destinatario ni el archivo:
//  1. exige una sesión válida (JWT);
//  2. la respuesta debe ser de quien llama y el caso estar asignado a su
//     entidad (o ser administración);
//  3. el correo del ciudadano se busca en la base;
//  4. el PDF debe estar en la carpeta de quien llama en el bucket.
//
// Secretos (los mismos SMTP de send-email): SMTP_HOST, SMTP_PORT, SMTP_USER,
// SMTP_PASS, SMTP_FROM. Opcionales: URL_APLICACION (enlace del correo) y
// ORIGENES_PERMITIDOS (lista separada por comas; por defecto, cualquiera).
//
// Desplegar: supabase functions deploy enviar-oficio --project-ref <ref>
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import { createTransport } from 'npm:nodemailer@6.9.7'
import { encodeBase64 } from 'jsr:@std/encoding@1.0.10/base64'

const BUCKET = 'resportes-multimedia'
const permitidos = (Deno.env.get('ORIGENES_PERMITIDOS') ?? '*').split(',').map((o) => o.trim()).filter(Boolean)

function cabeceras(origen: string | null): Record<string, string> {
  const permitido = permitidos.includes('*') ? '*' : origen && permitidos.includes(origen) ? origen : permitidos[0] ?? ''
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

const responder = (estado: number, cuerpo: unknown, origen: string | null) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cabeceras(origen), 'Content-Type': 'application/json' } })

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Texto plano del mensaje (viene del editor en HTML) para el cuerpo del correo. */
function textoPlano(html: string): string {
  return html
    .replace(/<\/(p|li|div)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function plantilla(d: { ciudadano: string; entidad: string; caso: number; titulo: string; mensaje: string; enlace: string | null }) {
  const parrafos = escapar(d.mensaje.length > 1200 ? `${d.mensaje.slice(0, 1200)}…` : d.mensaje)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px">${p.replace(/\n/g, '<br>')}</p>`)
    .join('')
  return `<!doctype html><html lang="es"><body style="margin:0;background:#EEF4F8;font-family:Arial,Helvetica,sans-serif;color:#1F2A37">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF4F8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#013A6F;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold">Faro Visor <span style="color:#FEBC37">Buenaventura</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 12px;font-size:16px">Hola, ${escapar(d.ciudadano)}:</p>
<p style="margin:0 0 16px"><strong>${escapar(d.entidad)}</strong> respondió a tu reporte <strong>“${escapar(d.titulo)}”</strong> (CASO-${d.caso}) con un oficio. Lo encuentras completo en el <strong>PDF adjunto</strong>.</p>
<div style="border-left:3px solid #03AEC0;padding:4px 0 4px 14px;margin:0 0 20px;color:#334155">${parrafos}</div>
${d.enlace ? `<p style="margin:0 0 20px"><a href="${escapar(d.enlace)}" style="display:inline-block;background:#013A6F;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Ver el caso en Faro Visor</a></p>` : ''}
<p style="margin:0;color:#5B6B7C;font-size:13px">Si respondes a este correo, tu mensaje le llega a ${escapar(d.entidad)}.</p>
</td></tr>
<tr><td style="padding:16px 28px;background:#F7FAFC;color:#5B6B7C;font-size:12px">Recibes este correo porque reportaste un problema en Faro Visor Buenaventura.</td></tr>
</table></td></tr></table></body></html>`
}

Deno.serve(async (req) => {
  const origen = req.headers.get('origin')
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabeceras(origen) })
  if (req.method !== 'POST') return responder(405, { error: 'Método no permitido' }, origen)

  try {
    const autorizacion = req.headers.get('Authorization')
    if (!autorizacion) return responder(401, { error: 'Falta la sesión' }, origen)

    const url = Deno.env.get('SUPABASE_URL')!
    const deUsuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: autorizacion } } })
    const { data: sesion, error: errorSesion } = await deUsuario.auth.getUser()
    if (errorSesion || !sesion.user) return responder(401, { error: 'Sesión no válida' }, origen)
    const usuario = sesion.user

    const { idRespuesta } = (await req.json().catch(() => ({}))) as { idRespuesta?: number }
    if (!Number.isInteger(idRespuesta)) return responder(400, { error: 'Falta idRespuesta' }, origen)

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const { data: respuesta } = await admin
      .from('respuesta_entidad')
      .select('id_respuesta, id_reporte, id_usuario_responde, mensaje, adjunto')
      .eq('id_respuesta', idRespuesta)
      .maybeSingle()
    if (!respuesta || respuesta.id_usuario_responde !== usuario.id) return responder(403, { error: 'La respuesta no es tuya' }, origen)

    const [{ data: reporte }, { data: perfil }] = await Promise.all([
      admin.from('reporte').select('id_reporte, titulo, id_usuario, id_entidad_asignada').eq('id_reporte', respuesta.id_reporte).maybeSingle(),
      admin.from('usuario').select('rol, estado_cuenta').eq('id', usuario.id).maybeSingle(),
    ])
    if (!reporte || !perfil || perfil.estado_cuenta === 'inactivo') return responder(403, { error: 'Sin permiso' }, origen)

    const { data: entidad } = reporte.id_entidad_asignada
      ? await admin.from('entidad').select('nombre_entidad, correo_contacto, id_usuario, estado').eq('id_entidad', reporte.id_entidad_asignada).maybeSingle()
      : { data: null }
    const esAdministracion = perfil.rol === 'admin' || perfil.rol === 'admin_super'
    const esLaEntidad = perfil.rol === 'entidad' && entidad?.id_usuario === usuario.id && entidad?.estado !== 'inactivo'
    if (!esAdministracion && !esLaEntidad) return responder(403, { error: 'El caso no está asignado a tu entidad' }, origen)

    // El PDF tiene que estar en la carpeta de quien llama
    const marcador = `/object/public/${BUCKET}/`
    const ruta = respuesta.adjunto?.includes(marcador) ? decodeURIComponent(respuesta.adjunto.split(marcador)[1].split('?')[0]) : null
    if (!ruta || !ruta.toLowerCase().endsWith('.pdf') || !ruta.startsWith(`${usuario.id}/`)) return responder(422, { error: 'La respuesta no tiene un oficio en PDF' }, origen)
    const { data: archivo, error: errorArchivo } = await admin.storage.from(BUCKET).download(ruta)
    if (errorArchivo || !archivo) return responder(422, { error: 'No se pudo leer el PDF' }, origen)
    if (archivo.size > 10 * 1024 * 1024) return responder(422, { error: 'El PDF supera 10 MB' }, origen)

    const { data: ciudadano } = reporte.id_usuario ? await admin.from('usuario').select('correo, nombre, apellido').eq('id', reporte.id_usuario).maybeSingle() : { data: null }
    if (!ciudadano?.correo) return responder(422, { error: 'El ciudadano no tiene correo' }, origen)

    const nombreEntidad = entidad?.nombre_entidad ?? 'La entidad responsable'
    const aplicacion = Deno.env.get('URL_APLICACION')?.replace(/\/$/, '') ?? null
    const transporte = createTransport({
      host: Deno.env.get('SMTP_HOST'),
      port: parseInt(Deno.env.get('SMTP_PORT') ?? '587'),
      auth: { user: Deno.env.get('SMTP_USER'), pass: Deno.env.get('SMTP_PASS') },
    })
    const info = await transporte.sendMail({
      from: Deno.env.get('SMTP_FROM') ?? Deno.env.get('SMTP_USER'),
      to: ciudadano.correo,
      replyTo: entidad?.correo_contacto ?? undefined,
      subject: `${nombreEntidad}: respuesta a tu reporte CASO-${reporte.id_reporte}`,
      html: plantilla({
        ciudadano: [ciudadano.nombre, ciudadano.apellido].filter(Boolean).join(' ') || 'ciudadano(a)',
        entidad: nombreEntidad,
        caso: reporte.id_reporte,
        titulo: reporte.titulo ?? 'tu reporte',
        mensaje: textoPlano(respuesta.mensaje ?? ''),
        enlace: aplicacion ? `${aplicacion}/panel/reportes/${reporte.id_reporte}?pestana=respuestas` : null,
      }),
      attachments: [{ filename: `Oficio-CASO-${reporte.id_reporte}.pdf`, content: encodeBase64(new Uint8Array(await archivo.arrayBuffer())), encoding: 'base64', contentType: 'application/pdf' }],
    })
    return responder(200, { enviado: true, id: info.messageId }, origen)
  } catch (error) {
    console.error('enviar-oficio:', error)
    return responder(500, { error: 'No se pudo enviar el correo' }, origen)
  }
})
