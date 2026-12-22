import type { EstadoReporte } from '@/types/database'
import { cliente } from './supabase'
import { faltaMigracion } from './errores'
import { obtenerReporte } from './reporteService'
import { subirArchivo } from './adjuntoService'
import type { CasoAdmin, EntidadConUsuario } from './adminService'

const NO_ELIMINADO = 'eliminado.is.null,eliminado.eq.false'

/** Entidad vinculada a la cuenta (columna `entidad.id_usuario`). */
export async function obtenerMiEntidad(idUsuario: string): Promise<EntidadConUsuario | null> {
  const { data, error } = await cliente().from('entidad').select('*').eq('id_usuario', idUsuario).limit(1)
  if (error) throw error
  const entidad = data?.[0]
  return entidad ? ({ ...entidad, usuario: null } as EntidadConUsuario) : null
}

/** Casos asignados a la entidad, del más reciente al más antiguo. */
export async function listarCasosEntidad(idEntidad: number): Promise<CasoAdmin[]> {
  const { data, error } = await cliente()
    .from('reporte')
    .select('*, entidad:id_entidad_asignada(nombre_entidad), calificacion(*), usuario:id_usuario(nombre, apellido, correo, telefono, direccion)')
    .eq('id_entidad_asignada', idEntidad)
    .or(NO_ELIMINADO)
    .order('fecha_creacion', { ascending: false })
  if (error) throw error
  return (data ?? []) as CasoAdmin[]
}

export interface UltimaRespuesta {
  fecha: string
  /** La última palabra la tiene el ciudadano (p. ej. pidió reabrir el caso). */
  deCiudadano: boolean
}

/** Última respuesta de cada caso, para saber cuáles esperan a la entidad. */
export async function ultimasRespuestas(casos: { id_reporte: number; id_usuario: string | null }[]): Promise<Map<number, UltimaRespuesta>> {
  const mapa = new Map<number, UltimaRespuesta>()
  if (!casos.length) return mapa
  const ciudadano = new Map(casos.map((c) => [c.id_reporte, c.id_usuario]))
  const { data, error } = await cliente()
    .from('respuesta_entidad')
    .select('id_reporte, fecha_respuesta, id_usuario_responde')
    .in('id_reporte', [...ciudadano.keys()])
    .order('fecha_respuesta', { ascending: false })
  if (error) throw error
  for (const r of (data ?? []) as { id_reporte: number; fecha_respuesta: string; id_usuario_responde: string | null }[]) {
    if (!mapa.has(r.id_reporte)) mapa.set(r.id_reporte, { fecha: r.fecha_respuesta, deCiudadano: !!r.id_usuario_responde && r.id_usuario_responde === ciudadano.get(r.id_reporte) })
  }
  return mapa
}

/** Estados que puede poner la entidad (los mismos de la plataforma anterior). */
export const ESTADOS_ENTIDAD: EstadoReporte[] = ['en revisión', 'en proceso', 'cerrado']

export interface DatosRespuesta {
  mensaje: string
  nuevoEstado: EstadoReporte
  archivos: File[]
  /** Oficio institucional en PDF: va primero entre los archivos y se envía por correo como adjunto. */
  oficio?: File | null
}

/** Cómo le llegó el correo al ciudadano. */
export type ResultadoCorreo = 'oficio' | 'enlace' | 'mensaje' | 'sin-correo' | 'fallo'

/**
 * Respuesta de la entidad al ciudadano: guarda el mensaje y sus archivos
 * (`adjunto_respuesta`), cambia el estado si corresponde y, como la
 * plataforma anterior, avisa al ciudadano (notificación y correo).
 *
 * Con oficio: el PDF va primero y el correo lo envía la función
 * `enviar-oficio` con el PDF adjunto (verifica la sesión y busca el correo del
 * ciudadano en el servidor). Si la función no está desplegada, se envía el
 * correo de siempre con el enlace al PDF.
 */
export async function responderCaso(
  idReporte: number,
  idUsuarioEntidad: string,
  nombreEntidad: string,
  datos: DatosRespuesta,
): Promise<{ archivosFallidos: number; correo: ResultadoCorreo }> {
  const original = await obtenerReporte(idReporte)
  if (!original) throw new Error('El caso ya no existe.')

  // El oficio se sube antes de guardar la respuesta: sin PDF no hay oficio
  const oficio = datos.oficio ? await subirArchivo(datos.oficio, idUsuarioEntidad) : null

  const { data: respuesta, error } = await cliente()
    .from('respuesta_entidad')
    .insert({ id_reporte: idReporte, id_usuario_responde: idUsuarioEntidad, mensaje: datos.mensaje, adjunto: oficio?.url ?? null })
    .select('id_respuesta')
    .single()
  if (error) throw error

  const otros = (await Promise.allSettled(datos.archivos.map((a) => subirArchivo(a, idUsuarioEntidad)))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const subidos = oficio ? [oficio, ...otros] : otros
  if (subidos.length) {
    if (!oficio) await cliente().from('respuesta_entidad').update({ adjunto: subidos[0].url }).eq('id_respuesta', respuesta.id_respuesta)
    await cliente()
      .from('adjunto_respuesta')
      .insert(subidos.map((s) => ({ id_respuesta: respuesta.id_respuesta, url_archivo: s.url, tipo: s.tipo })))
      .then(() => undefined, () => undefined)
  }

  const cambiaEstado = datos.nuevoEstado !== original.estado
  if (cambiaEstado) {
    const cambios: Record<string, unknown> = { estado: datos.nuevoEstado, ultima_modificacion: new Date().toISOString() }
    if (datos.nuevoEstado === 'cerrado') cambios.fecha_cierre = new Date().toISOString()
    const { error: errorEstado } = await cliente().from('reporte').update(cambios).eq('id_reporte', idReporte)
    if (errorEstado) throw errorEstado
    try {
      await cliente()
        .from('auditoria_reporte')
        .insert({ id_reporte: idReporte, id_usuario: idUsuarioEntidad, accion: 'editar', campos_modificados: { estado: { anterior: original.estado, nuevo: datos.nuevoEstado } } })
    } catch {
      // La auditoría es complementaria
    }
  }

  let correo: ResultadoCorreo = 'sin-correo'
  // Avisos al ciudadano (mismos textos de la plataforma anterior)
  if (original.id_usuario) {
    const avisos: Record<string, unknown>[] = [
      {
        id_usuario: original.id_usuario,
        id_reporte: idReporte,
        tipo: 'nueva_respuesta',
        titulo: oficio ? 'Nuevo oficio de respuesta' : 'Nueva respuesta a tu reporte',
        mensaje: oficio ? `${nombreEntidad} te envió un oficio de respuesta sobre "${original.titulo}". También te llegó al correo.` : `${nombreEntidad} respondió a tu reporte: "${original.titulo}"`,
        leida: false,
      },
    ]
    if (cambiaEstado) {
      const texto = { 'en revisión': 'En revisión', 'en proceso': 'En proceso', cerrado: 'Cerrado' } as Record<string, string>
      avisos.unshift({
        id_usuario: original.id_usuario,
        id_reporte: idReporte,
        tipo: 'cambio_estado',
        titulo: 'Cambio de estado en tu reporte',
        mensaje: `El estado de tu caso "${original.titulo}" cambió a "${texto[datos.nuevoEstado] ?? datos.nuevoEstado}"`,
        leida: false,
      })
    }
    await cliente().from('notificaciones').insert(avisos).then(() => undefined, () => undefined)

    if (oficio) {
      const envio = await cliente().functions.invoke('enviar-oficio', { body: { idRespuesta: respuesta.id_respuesta } }).catch((e: unknown) => ({ error: e }))
      correo = envio.error ? 'fallo' : 'oficio'
    }
    if (correo !== 'oficio') {
      // Correo de siempre (con el enlace al PDF si hay oficio)
      const { data: ciudadano } = await cliente().from('usuario').select('correo').eq('id', original.id_usuario).maybeSingle()
      if (ciudadano?.correo) {
        const envio = await cliente()
          .functions.invoke('send-email', {
            body: {
              type: 'entity_response',
              emailTarget: ciudadano.correo,
              payload: { reportId: idReporte, reportTitle: original.titulo, entityName: nombreEntidad, message: datos.mensaje, attachments: subidos.map((s) => s.url) },
            },
          })
          .catch((e: unknown) => ({ error: e }))
        correo = envio.error ? 'fallo' : oficio ? 'enlace' : 'mensaje'
      }
    }
  }
  return { archivosFallidos: datos.archivos.length - otros.length, correo }
}

/* ------------------------------------------------------------------ */
/* Firma institucional (tabla firma_entidad, migración 4)              */
/* ------------------------------------------------------------------ */

export interface FirmaEntidad {
  firmante_nombre: string | null
  firmante_cargo: string | null
  firma_url: string | null
  ciudad: string
}

/** Firma guardada de la entidad; null si no hay (o si falta la migración). */
export async function obtenerFirma(idEntidad: number): Promise<FirmaEntidad | null> {
  const { data, error } = await cliente().from('firma_entidad').select('firmante_nombre, firmante_cargo, firma_url, ciudad').eq('id_entidad', idEntidad).maybeSingle()
  if (error) {
    if (faltaMigracion(error)) return null
    throw error
  }
  return data as FirmaEntidad | null
}

/** Guarda responsable, cargo e imagen de la firma para los próximos oficios. */
export async function guardarFirma(idEntidad: number, idUsuario: string, firma: { nombre: string; cargo: string; imagen: Blob | null; urlActual: string | null }) {
  let url = firma.urlActual
  if (firma.imagen) {
    const archivo = new File([firma.imagen], 'firma.png', { type: 'image/png' })
    url = (await subirArchivo(archivo, idUsuario)).url
  }
  const { error } = await cliente()
    .from('firma_entidad')
    .upsert({ id_entidad: idEntidad, firmante_nombre: firma.nombre || null, firmante_cargo: firma.cargo || null, firma_url: url, actualizado: new Date().toISOString() })
  if (error) {
    if (faltaMigracion(error)) throw new Error('Para guardar la firma hay que aplicar la migración 4 de la base (firma_entidad). Por ahora se usará solo en este oficio.')
    throw error
  }
  return url
}


/** Caso de la bandeja de la entidad, con su última respuesta. */
export interface CasoEntidad extends CasoAdmin {
  ultima?: UltimaRespuesta
  /** Sin respuesta de la entidad (y abierto), o el ciudadano escribió después. */
  esperaRespuesta: boolean
}

export async function listarBandeja(idEntidad: number): Promise<CasoEntidad[]> {
  const casos = await listarCasosEntidad(idEntidad)
  let ultimas = new Map<number, UltimaRespuesta>()
  try {
    ultimas = await ultimasRespuestas(casos)
  } catch {
    // Sin respuestas no se puede saber qué falta; la lista se muestra igual
  }
  return casos.map((c) => {
    const ultima = ultimas.get(c.id_reporte)
    const cerrado = c.estado === 'cerrado' || c.estado === 'cerrado y aprobado'
    return { ...c, ultima, esperaRespuesta: ultima ? ultima.deCiudadano && c.estado !== 'cerrado y aprobado' : !cerrado }
  })
}
