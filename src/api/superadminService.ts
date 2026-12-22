import type { CamposModificados, EstadoReporte, RegistroAuditoria, Rol, Usuario } from '@/types/database'
import { cambiosDe, prepararHistorial } from '@/lib/historial'
import { cliente } from './supabase'
import { faltaMigracion } from './errores'

/* ------------------------------------------------------------------ */
/* Usuarios                                                            */
/* ------------------------------------------------------------------ */

export async function listarUsuarios(): Promise<Usuario[]> {
  const { data, error } = await cliente().from('usuario').select('*').order('fecha_registro', { ascending: false, nullsFirst: false })
  if (error) throw error
  return (data ?? []) as Usuario[]
}

export interface AccesoUsuario {
  id_acceso: number
  evento: 'inicio_sesion' | 'cierre_sesion'
  ip: string | null
  agente: string | null
  fecha: string
  ultima_actividad: string
}

export interface DetalleUsuario {
  reportes: { id_reporte: number; titulo: string | null; estado: EstadoReporte; categoria: string | null; fecha_creacion: string; eliminado: boolean | null }[]
  calificaciones: { total: number; promedio: number | null }
  respuestas: number
  cambios: number
  entidad: { id_entidad: number; nombre_entidad: string | null } | null
  /** null: la base aún no tiene el registro de accesos (migración pendiente). */
  accesos: AccesoUsuario[] | null
}

/** Todo lo que se muestra en la ventana de un usuario, en paralelo. */
export async function obtenerDetalleUsuario(id: string): Promise<DetalleUsuario> {
  const c = cliente()
  const [reportes, calificaciones, respuestas, cambios, entidad, accesos] = await Promise.all([
    c.from('reporte').select('id_reporte, titulo, estado, categoria, fecha_creacion, eliminado').eq('id_usuario', id).order('fecha_creacion', { ascending: false }),
    c.from('calificacion').select('puntuacion').eq('id_usuario', id),
    c.from('respuesta_entidad').select('id_respuesta', { count: 'exact', head: true }).eq('id_usuario_responde', id),
    c.from('auditoria_reporte').select('id_auditoria', { count: 'exact', head: true }).eq('id_usuario', id),
    c.from('entidad').select('id_entidad, nombre_entidad').eq('id_usuario', id).limit(1),
    c.from('registro_acceso').select('id_acceso, evento, ip, agente, fecha, ultima_actividad').eq('id_usuario', id).order('fecha', { ascending: false }).limit(5),
  ])
  if (reportes.error) throw reportes.error
  const puntos = ((calificaciones.data ?? []) as { puntuacion: number | null }[]).map((x) => x.puntuacion).filter((p): p is number => p !== null)
  return {
    reportes: (reportes.data ?? []) as DetalleUsuario['reportes'],
    calificaciones: { total: puntos.length, promedio: puntos.length ? Math.round((puntos.reduce((a, b) => a + b, 0) / puntos.length) * 10) / 10 : null },
    respuestas: respuestas.count ?? 0,
    cambios: cambios.count ?? 0,
    entidad: (entidad.data?.[0] as DetalleUsuario['entidad']) ?? null,
    accesos: accesos.error ? (faltaMigracion(accesos.error) ? null : []) : ((accesos.data ?? []) as AccesoUsuario[]),
  }
}

/* ------------------------------------------------------------------ */
/* Auditoría                                                           */
/* ------------------------------------------------------------------ */

export type SeccionAuditoria = 'reporte' | 'usuario' | 'entidad' | 'tipo_entidad' | 'testimonios' | 'configuracion_imagenes'

export interface Persona {
  id: string
  nombre: string
  rol: Rol | null
  foto_perfil: string | null
}

/** Un cambio, venga de `auditoria_reporte` o de `auditoria_cambios`. */
export interface EventoAuditoria {
  clave: string
  seccion: SeccionAuditoria
  accion: 'crear' | 'editar' | 'eliminar'
  fecha: string
  idUsuario: string | null
  ip: string | null
  /** Identificador de la fila afectada (número de caso, id de la entidad…). */
  idRegistro: string | null
  cambios: CamposModificados
  razon: string | null
}

export interface DatosAuditoria {
  eventos: EventoAuditoria[]
  personas: Map<string, Persona>
  /** Nombres de las filas afectadas (entidades, usuarios) para describir el cambio. */
  nombres: Map<string, string>
  /** Nombre de cada entidad por id (para "Entidad asignada"). */
  entidades: Record<number, string>
  /** false: falta la migración de auditoría de cambios (solo hay reportes). */
  conCambiosGenerales: boolean
}

const LIMITE = 400

async function personas(ids: string[]): Promise<Map<string, Persona>> {
  const mapa = new Map<string, Persona>()
  if (!ids.length) return mapa
  const { data } = await cliente().from('usuario').select('id, nombre, apellido, rol, foto_perfil').in('id', ids)
  for (const p of (data ?? []) as { id: string; nombre: string | null; apellido: string | null; rol: Rol | null; foto_perfil: string | null }[]) {
    mapa.set(p.id, { id: p.id, nombre: [p.nombre, p.apellido].filter(Boolean).join(' ') || 'Sin nombre', rol: p.rol, foto_perfil: p.foto_perfil })
  }
  return mapa
}

/** Últimos cambios de toda la plataforma (reportes y, con la migración, lo demás). */
export async function listarCambios(desde: Date | null): Promise<DatosAuditoria> {
  const c = cliente()
  let consultaReportes = c.from('auditoria_reporte').select('*').order('fecha_accion', { ascending: false }).limit(LIMITE)
  let consultaGenerales = c.from('auditoria_cambios').select('*').order('fecha', { ascending: false }).limit(LIMITE)
  if (desde) {
    consultaReportes = consultaReportes.gte('fecha_accion', desde.toISOString())
    consultaGenerales = consultaGenerales.gte('fecha', desde.toISOString())
  }
  const [reportes, generales] = await Promise.all([consultaReportes, consultaGenerales])
  if (reportes.error) throw reportes.error
  if (generales.error && !faltaMigracion(generales.error)) throw generales.error

  // Los registros duplicados (aplicación + trigger antiguo) se unen por caso
  const porCaso = new Map<number, RegistroAuditoria[]>()
  for (const r of (reportes.data ?? []) as RegistroAuditoria[]) porCaso.set(r.id_reporte, [...(porCaso.get(r.id_reporte) ?? []), r])
  const eventos: EventoAuditoria[] = [...porCaso.values()].flatMap((registros) =>
    prepararHistorial(registros).map((r) => ({
      clave: `r${r.id_auditoria}`,
      seccion: 'reporte' as const,
      accion: r.accion === 'cambio_estado' ? 'editar' : r.accion,
      fecha: r.fecha_accion,
      idUsuario: r.id_usuario,
      ip: r.ip_usuario ?? null,
      idRegistro: String(r.id_reporte),
      cambios: r.cambios,
      razon: r.razon ?? null,
    })),
  )

  type Fila = { id_cambio: number; tabla: SeccionAuditoria; id_registro: string | null; accion: EventoAuditoria['accion']; id_usuario: string | null; ip: string | null; cambios: Record<string, unknown> | null; fecha: string }
  for (const f of (generales.error ? [] : (generales.data ?? [])) as Fila[]) {
    // Al crear o eliminar se guarda la fila completa; se muestra como "vacío → valor"
    const cambios: CamposModificados =
      f.accion === 'editar'
        ? cambiosDe({ campos_modificados: f.cambios } as unknown as RegistroAuditoria)
        : Object.fromEntries(
            Object.entries(f.cambios ?? {})
              .filter(([campo, v]) => v !== null && v !== '' && !/^(id|fecha_|id_tipo|id_entidad|orden)/.test(campo))
              .map(([campo, v]) => [campo, f.accion === 'crear' ? { anterior: null, nuevo: v } : { anterior: v, nuevo: null }]),
          )
    eventos.push({ clave: `c${f.id_cambio}`, seccion: f.tabla, accion: f.accion, fecha: f.fecha, idUsuario: f.id_usuario, ip: f.ip, idRegistro: f.id_registro, cambios, razon: null })
  }
  eventos.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

  const idsUsuario = eventos.flatMap((e) => [e.idUsuario, e.seccion === 'usuario' ? e.idRegistro : null]).filter((x): x is string => !!x)
  const mapaPersonas = await personas([...new Set(idsUsuario)])
  const nombres = new Map<string, string>()
  for (const [id, p] of mapaPersonas) nombres.set(`usuario:${id}`, p.nombre)
  // Las entidades son pocas: se traen todas para nombrar asignaciones y cambios
  const entidades: Record<number, string> = {}
  const { data: filasEntidad } = await c.from('entidad').select('id_entidad, nombre_entidad')
  for (const e of (filasEntidad ?? []) as { id_entidad: number; nombre_entidad: string | null }[]) {
    entidades[e.id_entidad] = e.nombre_entidad ?? `Entidad #${e.id_entidad}`
    nombres.set(`entidad:${e.id_entidad}`, entidades[e.id_entidad])
  }
  return { eventos, personas: mapaPersonas, nombres, entidades, conCambiosGenerales: !generales.error }
}

export interface Acceso extends AccesoUsuario {
  id_usuario: string | null
}

/** Inicios y cierres de sesión; null si falta la migración del registro de accesos. */
export async function listarAccesos(desde: Date | null): Promise<{ accesos: Acceso[]; personas: Map<string, Persona> } | null> {
  let consulta = cliente().from('registro_acceso').select('*').order('fecha', { ascending: false }).limit(LIMITE)
  if (desde) consulta = consulta.gte('fecha', desde.toISOString())
  const { data, error } = await consulta
  if (error) {
    if (faltaMigracion(error)) return null
    throw error
  }
  const accesos = (data ?? []) as Acceso[]
  return { accesos, personas: await personas([...new Set(accesos.map((a) => a.id_usuario).filter((x): x is string => !!x))]) }
}
