// =====================================================================
// Faro Visor · Contenido de cada correo (sobre correo.ts)
// =====================================================================
import { boton, cita, COLOR, enlaceAlterno, escapar, ficha, insignia, nota, parrafo, parrafos, plantillaCorreo, textoPlano } from './correo.ts'

export interface Correo {
  asunto: string
  html: string
}

interface Base {
  logo: string | null
  urlAplicacion: string | null
}

const caso = (id: number | string) => `CASO-${id}`
const enlaceCaso = (b: Base, id: number | string, pestana?: string) => (b.urlAplicacion ? `${b.urlAplicacion}/panel/reportes/${id}${pestana ? `?pestana=${pestana}` : ''}` : null)
const fecha = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' }).format(d)
}
const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t)

/* ---------------- Supabase Auth (con variables de plantilla de Supabase) ---------------- */

/** Confirmar el correo al registrarse. Variables: {{ .ConfirmationURL }}, {{ .Email }}, {{ .Data.nombre }}. */
export function correoConfirmarCuenta(b: Base): Correo {
  const asunto = 'Confirma tu correo en Faro Visor'
  return {
    asunto,
    html: plantillaCorreo({
      ...b,
      asunto,
      preencabezado: 'Un clic y empiezas a reportar los problemas de tu barrio.',
      etiqueta: 'Bienvenida',
      titulo: 'Confirma tu correo para empezar',
      motivo: 'Recibes este correo porque alguien creó una cuenta en Faro Visor con esta dirección.',
      cuerpo: [
        parrafo('Hola{{ if .Data.nombre }}, {{ .Data.nombre }}{{ end }}:'),
        parrafo('Gracias por unirte a Faro Visor Buenaventura. Confirma que <strong>{{ .Email }}</strong> es tu correo y podrás reportar los problemas de tu calle, seguir cada paso del caso y calificar la atención.'),
        boton('Confirmar mi correo', '{{ .ConfirmationURL }}'),
        enlaceAlterno('{{ .ConfirmationURL }}'),
        nota('<strong>El enlace vence en 1 hora.</strong> Si no creaste esta cuenta, ignora este correo: la cuenta no se activará.'),
      ].join(''),
    }),
  }
}

/** Restablecer la contraseña. Variables: {{ .ConfirmationURL }}, {{ .Email }}. */
export function correoRestablecer(b: Base): Correo {
  const asunto = 'Crea una contraseña nueva para Faro Visor'
  return {
    asunto,
    html: plantillaCorreo({
      ...b,
      asunto,
      preencabezado: 'Recibimos una solicitud para cambiar tu contraseña.',
      etiqueta: 'Seguridad de tu cuenta',
      titulo: 'Crea una contraseña nueva',
      motivo: 'Recibes este correo porque se pidió cambiar la contraseña de tu cuenta en Faro Visor.',
      cuerpo: [
        parrafo('Hola:'),
        parrafo('Recibimos una solicitud para cambiar la contraseña de la cuenta <strong>{{ .Email }}</strong>. Si fuiste tú, usa este botón para elegir una nueva:'),
        boton('Crear contraseña nueva', '{{ .ConfirmationURL }}'),
        enlaceAlterno('{{ .ConfirmationURL }}'),
        nota('<strong>El enlace vence en 1 hora y sirve una sola vez.</strong> Si no lo pediste, ignora este correo: tu contraseña sigue igual y nadie puede cambiarla sin este enlace.'),
      ].join(''),
    }),
  }
}

/* ---------------- Correos de la plataforma (send-email, enviar-oficio) ---------------- */

export function correoReporteRecibido(b: Base, d: { id: number; titulo: string | null; categoria: string | null; descripcion: string | null; fecha: string | null; direccion?: string | null }): Correo {
  const asunto = `Recibimos tu reporte ${caso(d.id)}`
  const enlace = enlaceCaso(b, d.id)
  return {
    asunto,
    html: plantillaCorreo({
      ...b,
      asunto,
      preencabezado: `"${recortar(d.titulo ?? 'Tu reporte', 60)}" ya está registrado. Te avisaremos de cada cambio.`,
      etiqueta: 'Reporte recibido',
      titulo: 'Tu reporte ya está registrado',
      motivo: 'Recibes este correo porque hiciste un reporte en Faro Visor.',
      cuerpo: [
        parrafo('Gracias por reportar. Así queda registrado tu caso:'),
        ficha([
          ['Caso', escapar(caso(d.id))],
          ['Título', escapar(d.titulo ?? 'Sin título')],
          ['Categoría', escapar(d.categoria ?? '')],
          ['Ubicación', escapar(d.direccion ?? '')],
          ['Fecha', escapar(fecha(d.fecha))],
        ]),
        d.descripcion ? cita(parrafos(recortar(d.descripcion, 600))) : '',
        `<p style="margin:0 0 10px;font-size:15px;font-weight:700;color:${COLOR.marea}">¿Qué sigue?</p>`,
        `<ol style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.7;color:${COLOR.texto}">
          <li>La administración revisa el reporte.</li>
          <li>Lo asigna a la entidad responsable.</li>
          <li>La entidad responde y tú calificas la atención.</li>
        </ol>`,
        parrafo('Te escribiremos con cada cambio de estado.'),
        enlace ? boton('Seguir mi reporte', enlace) : '',
      ].join(''),
    }),
  }
}

export function correoRespuestaEntidad(b: Base, d: { id: number; titulo: string | null; entidad: string; mensaje: string; adjuntos: string[] }): Correo {
  const asunto = `${d.entidad} respondió a tu reporte ${caso(d.id)}`
  const enlace = enlaceCaso(b, d.id, 'respuestas')
  const texto = textoPlano(d.mensaje)
  return {
    asunto,
    html: plantillaCorreo({
      ...b,
      asunto,
      preencabezado: recortar(texto || 'Tienes una respuesta nueva sobre tu reporte.', 90),
      etiqueta: 'Nueva respuesta',
      titulo: `${d.entidad} respondió a tu reporte`,
      motivo: 'Recibes este correo porque hiciste un reporte en Faro Visor.',
      cuerpo: [
        parrafo(`Sobre tu reporte <strong>“${escapar(d.titulo ?? 'tu reporte')}”</strong> (${escapar(caso(d.id))}):`),
        texto ? cita(parrafos(recortar(texto, 1500)), d.entidad) : '',
        d.adjuntos.length
          ? parrafo(`La respuesta trae ${d.adjuntos.length === 1 ? 'un archivo' : `${d.adjuntos.length} archivos`}: ${d.adjuntos.map((u, i) => `<a href="${escapar(u)}" style="color:${COLOR.marea};font-weight:700">archivo ${i + 1}</a>`).join(', ')}.`)
          : '',
        enlace ? boton('Ver la respuesta', enlace) : '',
        parrafo(`<span style="font-size:14px;color:${COLOR.suave}">Si la solución no te convence, desde el caso puedes pedir que se revise de nuevo.</span>`),
      ].join(''),
    }),
  }
}

export type TipoActualizacion = 'status_change' | 'assignment' | 'admin_note'

export function correoActualizacion(b: Base, d: { id: number; titulo: string | null; tipo: TipoActualizacion; anterior?: string | null; nuevo?: string | null; nota?: string | null }): Correo {
  const enlace = enlaceCaso(b, d.id)
  const titulo = escapar(d.titulo ?? 'tu reporte')
  const variantes: Record<TipoActualizacion, { asunto: string; etiqueta: string; encabezado: string; cuerpo: string }> = {
    status_change: {
      asunto: `Tu reporte ${caso(d.id)} cambió de estado`,
      etiqueta: 'Cambio de estado',
      encabezado: 'Tu reporte avanzó',
      cuerpo:
        parrafo(`El estado de <strong>“${titulo}”</strong> cambió:`) +
        `<p style="margin:0 0 24px">${d.anterior ? `${insignia(d.anterior)} <span style="color:${COLOR.suave};padding:0 6px">→</span> ` : ''}${insignia(d.nuevo ?? 'Actualizado', COLOR.marea, '#ffffff')}</p>`,
    },
    assignment: {
      asunto: `Tu reporte ${caso(d.id)} ya tiene entidad responsable`,
      etiqueta: 'Entidad asignada',
      encabezado: 'Tu reporte ya tiene quién lo atienda',
      cuerpo: parrafo(`Asignamos <strong>“${titulo}”</strong> a <strong>${escapar(d.nuevo ?? 'la entidad responsable')}</strong>, que se encargará de atenderlo y responderte.`),
    },
    admin_note: {
      asunto: `Novedades sobre tu reporte ${caso(d.id)}`,
      etiqueta: 'Nota de la administración',
      encabezado: 'Hay una nota sobre tu reporte',
      cuerpo: parrafo(`La administración dejó una nota sobre <strong>“${titulo}”</strong>:`) + cita(parrafos(d.nota ?? d.nuevo ?? ''), 'Administración de Faro Visor'),
    },
  }
  const v = variantes[d.tipo] ?? variantes.status_change
  return {
    asunto: v.asunto,
    html: plantillaCorreo({
      ...b,
      asunto: v.asunto,
      preencabezado: `${v.etiqueta}: ${recortar(d.titulo ?? 'tu reporte', 70)}`,
      etiqueta: v.etiqueta,
      titulo: v.encabezado,
      motivo: 'Recibes este correo porque hiciste un reporte en Faro Visor.',
      cuerpo: v.cuerpo + (enlace ? boton('Ver mi reporte', enlace) : ''),
    }),
  }
}

export function correoOficio(b: Base, d: { id: number; titulo: string | null; entidad: string; ciudadano: string; mensaje: string }): Correo {
  const asunto = `${d.entidad}: respuesta oficial a tu reporte ${caso(d.id)}`
  const enlace = enlaceCaso(b, d.id, 'respuestas')
  const texto = textoPlano(d.mensaje)
  return {
    asunto,
    html: plantillaCorreo({
      ...b,
      asunto,
      preencabezado: `${d.entidad} te envió un oficio en PDF sobre tu reporte.`,
      etiqueta: 'Oficio de respuesta',
      titulo: `${d.entidad} te envió un oficio`,
      motivo: `Recibes este correo porque hiciste un reporte en Faro Visor. Si respondes, tu mensaje le llega a ${d.entidad}.`,
      cuerpo: [
        parrafo(`Hola, ${escapar(d.ciudadano)}:`),
        parrafo(`<strong>${escapar(d.entidad)}</strong> respondió a tu reporte <strong>“${escapar(d.titulo ?? 'tu reporte')}”</strong> (${escapar(caso(d.id))}) con un oficio. Lo encuentras completo en el <strong>PDF adjunto</strong>.`),
        texto ? cita(parrafos(recortar(texto, 1200))) : '',
        enlace ? boton('Ver el caso en Faro Visor', enlace) : '',
      ].join(''),
    }),
  }
}
