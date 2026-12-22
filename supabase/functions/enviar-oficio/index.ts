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
// SMTP_PASS, SMTP_FROM. Opcionales: URL_APLICACION (enlaces y logo del correo) y
// ORIGENES_PERMITIDOS (lista separada por comas; por defecto, cualquiera).
//
// Desplegar: supabase functions deploy enviar-oficio --project-ref <ref>
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import { encodeBase64 } from 'jsr:@std/encoding@1.0.10/base64'
import { baseCorreo, cabeceras, remitente, responder, transporte } from '../_compartido/servidor.ts'
import { correoOficio } from '../_compartido/plantillas.ts'

const BUCKET = 'resportes-multimedia'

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
    const correo = correoOficio(baseCorreo(), {
      id: reporte.id_reporte,
      titulo: reporte.titulo,
      entidad: nombreEntidad,
      ciudadano: [ciudadano.nombre, ciudadano.apellido].filter(Boolean).join(' ') || 'ciudadano(a)',
      mensaje: respuesta.mensaje ?? '',
    })
    const info = await transporte().sendMail({
      from: remitente(),
      to: ciudadano.correo,
      replyTo: entidad?.correo_contacto ?? undefined,
      subject: correo.asunto,
      html: correo.html,
      attachments: [{ filename: `Oficio-CASO-${reporte.id_reporte}.pdf`, content: encodeBase64(new Uint8Array(await archivo.arrayBuffer())), encoding: 'base64', contentType: 'application/pdf' }],
    })
    return responder(200, { enviado: true, id: info.messageId }, origen)
  } catch (error) {
    console.error('enviar-oficio:', error)
    return responder(500, { error: 'No se pudo enviar el correo' }, origen)
  }
})
