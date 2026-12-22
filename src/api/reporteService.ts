import type { Calificacion, CamposModificados, EstadoReporte, RegistroAuditoria, Reporte, RespuestaEntidad } from '@/types/database'
import { cliente } from './supabase'
import { faltaMigracion } from './errores'
import { adjuntarArchivos } from './adjuntoService'

/** Reporte con la entidad asignada y su calificación (si ya la tiene). */
export interface ReporteConDetalle extends Reporte {
  entidad: { nombre_entidad: string | null } | null
  calificacion: Calificacion[]
}

const NO_ELIMINADO = 'eliminado.is.null,eliminado.eq.false'
const CAMPOS_DETALLE = '*, entidad:id_entidad_asignada(nombre_entidad), calificacion(*)'

/** Registra la acción en auditoría sin interrumpir el flujo si falla. */
async function auditar(
  idReporte: number,
  idUsuario: string,
  accion: RegistroAuditoria['accion'],
  extra: { razon?: string; campos?: CamposModificados } = {},
) {
  try {
    await cliente()
      .from('auditoria_reporte')
      .insert({ id_reporte: idReporte, id_usuario: idUsuario, accion, razon: extra.razon || null, campos_modificados: extra.campos ?? null })
  } catch {
    // La auditoría es complementaria
  }
}

/** Campos que cambiaron entre el reporte original y los datos nuevos (formato de la plataforma anterior). */
function diferencias(original: Partial<Reporte>, nuevos: Partial<Reporte>): CamposModificados {
  const cambios: CamposModificados = {}
  for (const [campo, nuevo] of Object.entries(nuevos)) {
    if (campo === 'ultima_modificacion') continue
    const anterior = original[campo as keyof Reporte] ?? null
    if ((anterior ?? null) !== (nuevo ?? null)) cambios[campo] = { anterior, nuevo: nuevo ?? null }
  }
  return cambios
}

export async function listarMisReportes(idUsuario: string): Promise<ReporteConDetalle[]> {
  const { data, error } = await cliente()
    .from('reporte')
    .select(CAMPOS_DETALLE)
    .eq('id_usuario', idUsuario)
    .or(NO_ELIMINADO)
    .order('fecha_creacion', { ascending: false })
  if (error) throw error
  return (data ?? []) as ReporteConDetalle[]
}

export async function obtenerReporte(idReporte: number): Promise<ReporteConDetalle | null> {
  const { data, error } = await cliente()
    .from('reporte')
    .select(CAMPOS_DETALLE)
    .eq('id_reporte', idReporte)
    .or(NO_ELIMINADO)
    .maybeSingle()
  if (error) throw error
  return data as ReporteConDetalle | null
}

/** Punto del mapa público: solo los datos necesarios, sin información del autor. */
export type PuntoMapa = Pick<Reporte, 'id_reporte' | 'id_usuario' | 'id_entidad_asignada' | 'titulo' | 'categoria' | 'estado' | 'ubicacion_lat' | 'ubicacion_lng' | 'fecha_creacion'> & {
  /** Hasta 280 caracteres (función puntos_mapa, migración 5). */
  descripcion?: string | null
  /** Confirmaciones de otros ciudadanos. */
  validaciones?: number
}

/**
 * Puntos de toda la ciudad. Con las políticas RLS nuevas el ciudadano solo
 * puede leer sus reportes, así que el mapa usa la función `puntos_mapa()`
 * (sin datos del autor). Si la base aún no la tiene, se usa la consulta directa.
 */
export async function listarPuntosMapa(idUsuario?: string): Promise<PuntoMapa[]> {
  const rpc = await cliente().rpc('puntos_mapa')
  if (!rpc.error) {
    return ((rpc.data ?? []) as (Omit<PuntoMapa, 'id_usuario'> & { propio: boolean })[]).map(({ propio, ...p }) => ({ ...p, validaciones: Number(p.validaciones ?? 0), id_usuario: propio ? (idUsuario ?? null) : null }))
  }
  if (!faltaMigracion(rpc.error)) throw rpc.error
  const { data, error } = await cliente()
    .from('reporte')
    .select('id_reporte, id_usuario, id_entidad_asignada, titulo, descripcion, categoria, estado, ubicacion_lat, ubicacion_lng, fecha_creacion')
    .or(NO_ELIMINADO)
    .not('ubicacion_lat', 'is', null)
    .not('ubicacion_lng', 'is', null)
    .order('fecha_creacion', { ascending: false })
    .limit(1000)
  if (error) throw error
  return (data ?? []) as PuntoMapa[]
}

export interface DatosReporte {
  titulo: string
  descripcion: string
  categoria: string
  direccion: string
  lat: number | null
  lng: number | null
}

/** Crea el reporte, sube sus evidencias y avisa por correo al ciudadano. */
export async function crearReporte(idUsuario: string, datos: DatosReporte, archivos: File[]) {
  const { data, error } = await cliente()
    .from('reporte')
    .insert({
      id_usuario: idUsuario,
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      categoria: datos.categoria,
      direccion: datos.direccion,
      ubicacion_lat: datos.lat,
      ubicacion_lng: datos.lng,
      estado: 'registrado' satisfies EstadoReporte,
      prioridad: 'media',
    })
    .select()
    .single()
  if (error) throw error
  const reporte = data as Reporte

  let fallidos = 0
  if (archivos.length) {
    const resultado = await adjuntarArchivos(reporte.id_reporte, archivos, idUsuario)
    fallidos = resultado.fallidos
    // La primera foto queda como evidencia principal, como en la plataforma anterior
    const foto = resultado.subidos.find((a) => a.tipo === 'foto')
    if (foto) await cliente().from('reporte').update({ foto_evidencia: foto.url }).eq('id_reporte', reporte.id_reporte)
  }

  await auditar(reporte.id_reporte, idUsuario, 'crear')
  void avisarPorCorreo(reporte)
  return { reporte, archivosFallidos: fallidos }
}

/** Correo de confirmación mediante la Edge Function `send-email` (no bloquea si falla). */
async function avisarPorCorreo(reporte: Reporte) {
  try {
    const { data } = await cliente().from('usuario').select('correo').eq('id', reporte.id_usuario).single()
    if (!data?.correo) return
    await cliente().functions.invoke('send-email', {
      body: {
        type: 'new_report',
        emailTarget: data.correo,
        payload: {
          id: reporte.id_reporte,
          titulo: reporte.titulo,
          descripcion: reporte.descripcion,
          categoria: reporte.categoria,
          fecha: reporte.fecha_creacion,
          evidencias: [],
        },
      },
    })
  } catch {
    // El correo es complementario
  }
}

export async function actualizarReporte(idReporte: number, idUsuario: string, datos: DatosReporte, archivosNuevos: File[]) {
  const original = await obtenerReporte(idReporte)
  const cambios: Partial<Reporte> = {
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    categoria: datos.categoria,
    direccion: datos.direccion,
    ubicacion_lat: datos.lat,
    ubicacion_lng: datos.lng,
  }
  const { error } = await cliente()
    .from('reporte')
    .update({ ...cambios, ultima_modificacion: new Date().toISOString() })
    .eq('id_reporte', idReporte)
  if (error) throw error
  const resultado = archivosNuevos.length ? await adjuntarArchivos(idReporte, archivosNuevos, idUsuario) : { subidos: [], fallidos: 0 }
  const campos = original ? diferencias(original, cambios) : {}
  if (resultado.subidos.length) campos.evidencias = { anterior: null, nuevo: `${resultado.subidos.length} archivo(s) agregado(s)` }
  if (Object.keys(campos).length) await auditar(idReporte, idUsuario, 'editar', { campos })
  return { archivosFallidos: resultado.fallidos }
}

/** Eliminación lógica: el reporte se marca como eliminado y queda en auditoría. */
export async function eliminarReporte(idReporte: number, idUsuario: string, razon: string) {
  const { error } = await cliente()
    .from('reporte')
    .update({ eliminado: true, fecha_eliminacion: new Date().toISOString() })
    .eq('id_reporte', idReporte)
  if (error) throw error
  await auditar(idReporte, idUsuario, 'eliminar', { razon })
}

/** Respuestas del caso con su autor; si el join no está permitido, sin autor. */
export async function listarRespuestas(idReporte: number): Promise<RespuestaEntidad[]> {
  const consulta = (campos: string) =>
    cliente().from('respuesta_entidad').select(campos).eq('id_reporte', idReporte).order('fecha_respuesta', { ascending: true })
  // Con autor y adjuntos adicionales; si algún join no está permitido, se intenta con menos
  for (const campos of ['*, usuario:id_usuario_responde(nombre, apellido, rol), adjunto_respuesta(url_archivo, tipo)', '*, usuario:id_usuario_responde(nombre, apellido, rol)']) {
    const r = await consulta(campos)
    if (!r.error) return (r.data ?? []) as unknown as RespuestaEntidad[]
  }
  const simple = await consulta('*')
  if (simple.error) throw simple.error
  return (simple.data ?? []) as unknown as RespuestaEntidad[]
}

/** Historial completo de auditoría, del más reciente al más antiguo, con quién hizo cada acción. */
export async function listarHistorial(idReporte: number): Promise<RegistroAuditoria[]> {
  const { data, error } = await cliente()
    .from('auditoria_reporte')
    .select('*')
    .eq('id_reporte', idReporte)
    .order('fecha_accion', { ascending: false })
  if (error) throw error
  const registros = (data ?? []) as RegistroAuditoria[]

  // La auditoría no tiene relación directa con `usuario`: los nombres se buscan aparte
  const ids = [...new Set(registros.map((r) => r.id_usuario).filter(Boolean))]
  if (ids.length) {
    const { data: personas } = await cliente().from('usuario').select('id, nombre, apellido').in('id', ids)
    const porId = new Map((personas ?? []).map((p: { id: string; nombre: string | null; apellido: string | null }) => [p.id, p]))
    registros.forEach((r) => {
      const p = porId.get(r.id_usuario)
      r.usuario = p ? { nombre: p.nombre, apellido: p.apellido } : null
    })
  }
  return registros
}

/**
 * Calificación del ciudadano al cierre. Si deja comentario, se guarda también
 * como testimonio **pendiente de aprobación** (activo = false) para que el
 * superadministrador lo modere antes de publicarlo en la landing.
 */
export async function calificarReporte(
  reporte: Reporte,
  idUsuario: string,
  autor: { nombre: string; foto: string | null },
  puntuacion: number,
  comentario: string,
) {
  const { error } = await cliente()
    .from('calificacion')
    .insert({ id_reporte: reporte.id_reporte, id_usuario: idUsuario, puntuacion, comentario: comentario || null })
  if (error) throw error
  if (comentario.trim()) {
    try {
      await cliente().from('testimonios').insert({
        nombre_ciudadano: autor.nombre,
        cargo_ocupacion: 'Ciudadano',
        foto_url: autor.foto,
        contenido_testimonio: comentario.trim(),
        puntuacion,
        caso_id: `CASE-${reporte.id_reporte}`,
        activo: false,
      })
    } catch {
      // El testimonio es complementario
    }
  }
}

/** Reabre un caso cerrado: vuelve a revisión y deja la justificación en las respuestas. */
export async function reabrirReporte(idReporte: number, idUsuario: string, justificacion: string, evidencia: File | null) {
  let adjunto: string | null = null
  if (evidencia) {
    const { subirArchivo } = await import('./adjuntoService')
    adjunto = (await subirArchivo(evidencia, idUsuario)).url
  }
  const original = await obtenerReporte(idReporte)
  const nuevoEstado: EstadoReporte = 'en revisión'
  const { error } = await cliente().from('reporte').update({ estado: nuevoEstado, fecha_cierre: null }).eq('id_reporte', idReporte)
  if (error) throw error
  const { error: errorRespuesta } = await cliente()
    .from('respuesta_entidad')
    .insert({ id_reporte: idReporte, id_usuario_responde: idUsuario, mensaje: `Solicitud de reapertura: ${justificacion}`, adjunto })
  if (errorRespuesta) throw errorRespuesta

  if (original) {
    await auditar(idReporte, idUsuario, 'editar', { campos: diferencias(original, { estado: nuevoEstado, fecha_cierre: null }), razon: justificacion })
    await notificarReapertura(original)
  }
}

/** Avisos de la reapertura, como en la plataforma anterior: al ciudadano y a la entidad asignada. */
async function notificarReapertura(reporte: Reporte) {
  try {
    const avisos: Record<string, unknown>[] = [
      {
        id_usuario: reporte.id_usuario,
        id_reporte: reporte.id_reporte,
        tipo: 'cambio_estado',
        titulo: 'Cambio de estado en tu reporte',
        mensaje: `Tu caso "${reporte.titulo}" volvió a "En revisión" por tu solicitud de reapertura.`,
        leida: false,
      },
    ]
    if (reporte.id_entidad_asignada) {
      const { data } = await cliente().from('entidad').select('id_usuario').eq('id_entidad', reporte.id_entidad_asignada).maybeSingle()
      if (data?.id_usuario) {
        avisos.push({
          id_usuario: data.id_usuario,
          id_reporte: reporte.id_reporte,
          tipo: 'cambio_estado',
          titulo: 'Solicitud de revisión (reapertura)',
          mensaje: `El ciudadano solicitó revisar de nuevo el caso #${reporte.id_reporte}: ${reporte.titulo}`,
          leida: false,
        })
      }
    }
    await cliente().from('notificaciones').insert(avisos)
  } catch {
    // Los avisos son complementarios
  }
}
