import type { Adjunto, Reporte } from '@/types/database'

/**
 * Evidencias del reporte: adjuntos más la foto principal antigua
 * (`foto_evidencia`) cuando no está entre los adjuntos.
 */
export function evidenciasDe(reporte: Pick<Reporte, 'id_reporte' | 'foto_evidencia' | 'fecha_creacion'>, adjuntos: Adjunto[]): Adjunto[] {
  const lista = [...adjuntos]
  if (reporte.foto_evidencia && !lista.some((a) => a.url_archivo === reporte.foto_evidencia)) {
    lista.unshift({ id_adjunto: -1, id_reporte: reporte.id_reporte, tipo: 'foto', url_archivo: reporte.foto_evidencia, fecha_subida: reporte.fecha_creacion })
  }
  return lista
}

/** Las evidencias públicas con la forma que espera la galería. */
export function comoAdjuntos(evidencias: { url: string; tipo: Adjunto['tipo'] }[], idReporte: number): Adjunto[] {
  return evidencias.map((e, i) => ({ id_adjunto: -(i + 1), id_reporte: idReporte, tipo: e.tipo, url_archivo: e.url, fecha_subida: '' }))
}
