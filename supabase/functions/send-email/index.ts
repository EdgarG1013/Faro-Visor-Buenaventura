// =====================================================================
// Faro Visor · Edge Function `send-email` (reemplaza a la de la plataforma
// anterior, con el mismo formato de llamada: { type, emailTarget, payload })
//
// Correos con el diseño de Faro Visor y, a diferencia de la versión anterior,
// sin confiar en el navegador:
//  · exige una sesión válida;
//  · el destinatario debe ser el que corresponde al caso (se comprueba en la
//    base) y los datos del reporte se leen de la base;
//  · new_report: solo el dueño del reporte, a su propio correo;
//  · entity_response: la entidad asignada (o la administración), al dueño;
//  · report_update: la administración, al dueño.
//
// Secretos: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM.
// Opcionales: URL_APLICACION (enlaces y logo), ORIGENES_PERMITIDOS.
// Desplegar: supabase functions deploy send-email --project-ref <ref>
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import { baseCorreo, cabeceras, remitente, responder, transporte } from '../_compartido/servidor.ts'
import { correoActualizacion, correoReporteRecibido, correoRespuestaEntidad, type Correo, type TipoActualizacion } from '../_compartido/plantillas.ts'

type Tipo = 'new_report' | 'entity_response' | 'report_update'
interface Solicitud {
  type?: Tipo
  emailTarget?: string
  payload?: Record<string, unknown>
}

const mismoCorreo = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()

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

    const { type, emailTarget, payload = {} } = (await req.json().catch(() => ({}))) as Solicitud
    const idReporte = Number(payload.id ?? payload.reportId)
    if (!type || !emailTarget || !Number.isInteger(idReporte)) return responder(400, { error: 'Faltan datos: type, emailTarget o el número del reporte' }, origen)

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const [{ data: reporte }, { data: perfil }] = await Promise.all([
      admin.from('reporte').select('id_reporte, id_usuario, id_entidad_asignada, titulo, descripcion, categoria, direccion, fecha_creacion').eq('id_reporte', idReporte).maybeSingle(),
      admin.from('usuario').select('rol, estado_cuenta').eq('id', usuario.id).maybeSingle(),
    ])
    if (!reporte || !perfil || perfil.estado_cuenta === 'inactivo') return responder(403, { error: 'Sin permiso' }, origen)
    const { data: dueno } = reporte.id_usuario ? await admin.from('usuario').select('correo').eq('id', reporte.id_usuario).maybeSingle() : { data: null }
    const esAdministracion = perfil.rol === 'admin' || perfil.rol === 'admin_super'
    const base = baseCorreo()
    let correo: Correo

    switch (type) {
      case 'new_report': {
        // El ciudadano solo se escribe a sí mismo sobre su propio reporte
        if (reporte.id_usuario !== usuario.id || !mismoCorreo(emailTarget, usuario.email)) return responder(403, { error: 'Destinatario no permitido' }, origen)
        correo = correoReporteRecibido(base, { id: reporte.id_reporte, titulo: reporte.titulo, categoria: reporte.categoria, descripcion: reporte.descripcion, fecha: reporte.fecha_creacion, direccion: reporte.direccion })
        break
      }
      case 'entity_response': {
        const { data: entidad } = reporte.id_entidad_asignada
          ? await admin.from('entidad').select('nombre_entidad, id_usuario').eq('id_entidad', reporte.id_entidad_asignada).maybeSingle()
          : { data: null }
        const esLaEntidad = perfil.rol === 'entidad' && entidad?.id_usuario === usuario.id
        if (!esAdministracion && !esLaEntidad) return responder(403, { error: 'El caso no está asignado a tu entidad' }, origen)
        if (!mismoCorreo(emailTarget, dueno?.correo)) return responder(403, { error: 'Destinatario no permitido' }, origen)
        const adjuntos = Array.isArray(payload.attachments) ? (payload.attachments as unknown[]).filter((u): u is string => typeof u === 'string' && /^https:\/\//.test(u)).slice(0, 10) : []
        correo = correoRespuestaEntidad(base, {
          id: reporte.id_reporte,
          titulo: reporte.titulo,
          entidad: entidad?.nombre_entidad ?? 'La entidad responsable',
          mensaje: typeof payload.message === 'string' ? payload.message.slice(0, 20000) : '',
          adjuntos,
        })
        break
      }
      case 'report_update': {
        if (!esAdministracion) return responder(403, { error: 'Solo la administración envía actualizaciones' }, origen)
        if (!mismoCorreo(emailTarget, dueno?.correo)) return responder(403, { error: 'Destinatario no permitido' }, origen)
        const texto = (v: unknown) => (typeof v === 'string' ? v.slice(0, 2000) : null)
        const tipos: TipoActualizacion[] = ['status_change', 'assignment', 'admin_note']
        correo = correoActualizacion(base, {
          id: reporte.id_reporte,
          titulo: reporte.titulo,
          tipo: tipos.includes(payload.updateType as TipoActualizacion) ? (payload.updateType as TipoActualizacion) : 'status_change',
          anterior: texto(payload.oldValue),
          nuevo: texto(payload.newValue),
          nota: texto(payload.adminNote),
        })
        break
      }
      default:
        return responder(400, { error: `Tipo de correo no soportado: ${String(type)}` }, origen)
    }

    const info = await transporte().sendMail({ from: remitente(), to: emailTarget, subject: correo.asunto, html: correo.html })
    return responder(200, { success: true, messageId: info.messageId }, origen)
  } catch (error) {
    console.error('send-email:', error)
    return responder(500, { success: false, error: 'No se pudo enviar el correo' }, origen)
  }
})
