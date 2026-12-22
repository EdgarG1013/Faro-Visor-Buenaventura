import type { CasoAdmin } from '@/api/adminService'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { numeroCaso } from '@/lib/formato'
import type { DatosOficio, FirmaOficio } from './tipos'

const fechaLarga = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

const escapar = (texto: string) => texto.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/**
 * Oficio con los campos principales ya llenos a partir del caso, del
 * ciudadano y de la entidad. Todo queda editable en la hoja.
 */
export function oficioInicial(opciones: {
  caso: CasoAdmin
  entidad: { nombre: string; logo: string | null }
  firma: FirmaOficio
  ciudad: string
  /** Cuántas respuestas tiene ya el caso (para el número de radicado). */
  respuestasPrevias: number
}): DatosOficio {
  const { caso: c, entidad, firma, ciudad, respuestasPrevias } = opciones
  const hoy = new Date()
  const ciudadano = [c.usuario?.nombre, c.usuario?.apellido].filter(Boolean).join(' ') || 'Ciudadano(a)'
  const categoria = categoriaPorValor(c.categoria).nombre
  const registrado = fechaLarga.format(new Date(c.fecha_creacion))
  return {
    lugarFecha: `${ciudad}, ${fechaLarga.format(hoy)}`,
    radicado: `FV-${c.id_reporte}-${String(respuestasPrevias + 1).padStart(2, '0')}-${hoy.getFullYear()}`,
    destinatario: {
      tratamiento: 'Señor(a)',
      nombre: ciudadano,
      correo: c.usuario?.correo ?? '',
      direccion: c.usuario?.direccion ?? 'Buenaventura, Valle del Cauca',
    },
    asunto: `Respuesta al reporte ${numeroCaso(c.id_reporte)}: ${c.titulo || 'reporte ciudadano'}`,
    referencia: `Reporte de ${categoria.toLowerCase()} registrado el ${registrado} en Faro Visor${c.direccion ? `, ubicado en ${c.direccion}` : ''}.`,
    saludo: 'Cordial saludo,',
    cuerpoHtml: `<p>En atención a su reporte <strong>${escapar(numeroCaso(c.id_reporte))}</strong>, registrado el ${escapar(registrado)} a través de la plataforma Faro Visor, ${escapar(entidad.nombre)} le informa lo siguiente:</p><p></p>`,
    despedida: 'Atentamente,',
    firma,
    entidad,
    caso: c.id_reporte,
  }
}

/** true si el cuerpo tiene texto además de la plantilla inicial. */
export function cuerpoConTexto(html: string): boolean {
  const texto = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
  return texto.replace(/En atención a su reporte[\s\S]*?le informa lo siguiente:/, '').trim().length > 0
}
