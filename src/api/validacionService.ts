import type { EstadoReporte, Prioridad } from '@/types/database'
import { cliente } from './supabase'
import { faltaMigracion } from './errores'
import { subirArchivo } from './adjuntoService'

export interface EvidenciaPublica {
  url: string
  tipo: 'foto' | 'video' | 'documento'
}

export interface ConfirmacionComunidad {
  fecha: string
  comentario: string | null
  propia: boolean
  evidencias: EvidenciaPublica[]
}

/** Ficha pública de un reporte (función detalle_publico_reporte): sin datos de quien lo hizo. */
export interface DetallePublico {
  id_reporte: number
  titulo: string | null
  descripcion: string | null
  categoria: string | null
  estado: EstadoReporte
  prioridad: Prioridad | null
  direccion: string | null
  ubicacion_lat: number | null
  ubicacion_lng: number | null
  fecha_creacion: string
  entidad: string | null
  propio: boolean
  foto_evidencia: string | null
  evidencias: EvidenciaPublica[]
  validaciones: number
  mi_validacion: { id_validacion: number; fecha: string; comentario: string | null } | null
  puede_validar: boolean
  comunidad: ConfirmacionComunidad[]
}

export async function obtenerDetallePublico(idReporte: number): Promise<DetallePublico | null> {
  const { data, error } = await cliente().rpc('detalle_publico_reporte', { p_id_reporte: idReporte })
  if (error) {
    if (faltaMigracion(error)) throw new Error('Para ver los detalles de otros reportes hay que aplicar la migración 5 de la base (validaciones ciudadanas).')
    throw error
  }
  return (data as DetallePublico | null) ?? null
}

export const MAXIMO_EVIDENCIAS_VALIDACION = 3

/**
 * Confirma el reporte de otra persona y suma fotos o videos propios. La base
 * comprueba que sea un ciudadano, que el reporte no sea suyo ni esté cerrado y
 * que no lo haya confirmado antes; al dueño le llega un aviso.
 */
export async function validarReporte(idReporte: number, idUsuario: string, comentario: string, archivos: File[]): Promise<{ archivosFallidos: number }> {
  const { data, error } = await cliente()
    .from('validacion_reporte')
    .insert({ id_reporte: idReporte, id_usuario: idUsuario, comentario: comentario.trim() || null })
    .select('id_validacion')
    .single()
  if (error) {
    if (error.code === '23505') throw new Error('Ya habías confirmado este reporte.')
    if (error.code === '42501') throw new Error('Este reporte ya no recibe confirmaciones (está cerrado o es tuyo).')
    throw error
  }
  const subidos = (await Promise.allSettled(archivos.slice(0, MAXIMO_EVIDENCIAS_VALIDACION).map((a) => subirArchivo(a, idUsuario)))).flatMap((r) =>
    r.status === 'fulfilled' && (r.value.tipo === 'foto' || r.value.tipo === 'video') ? [r.value] : [],
  )
  if (subidos.length) {
    const { error: errorEvidencias } = await cliente()
      .from('evidencia_validacion')
      .insert(subidos.map((s) => ({ id_validacion: data.id_validacion, url_archivo: s.url, tipo: s.tipo })))
    if (errorEvidencias) return { archivosFallidos: archivos.length }
  }
  return { archivosFallidos: Math.min(archivos.length, MAXIMO_EVIDENCIAS_VALIDACION) - subidos.length }
}

export async function retirarValidacion(idValidacion: number) {
  const { error } = await cliente().from('validacion_reporte').delete().eq('id_validacion', idValidacion)
  if (error) throw error
}
