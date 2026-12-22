import { createClient } from '@supabase/supabase-js'
import type { CamposModificados, Entidad, EstadoReporte, ImagenConfig, Prioridad, Reporte, Testimonio, TipoImagenConfig, Usuario } from '@/types/database'
import { cliente } from './supabase'
import { obtenerReporte, type ReporteConDetalle } from './reporteService'
import { subirArchivo } from './adjuntoService'

/* ------------------------------------------------------------------ */
/* Casos                                                               */
/* ------------------------------------------------------------------ */

/** Caso para la administración: reporte con su autor y su entidad. */
export interface CasoAdmin extends ReporteConDetalle {
  usuario: Pick<Usuario, 'nombre' | 'apellido' | 'correo' | 'telefono'> | null
}

const NO_ELIMINADO = 'eliminado.is.null,eliminado.eq.false'

export async function listarCasos(): Promise<CasoAdmin[]> {
  const { data, error } = await cliente()
    .from('reporte')
    .select('*, entidad:id_entidad_asignada(nombre_entidad), calificacion(*), usuario:id_usuario(nombre, apellido, correo, telefono)')
    .or(NO_ELIMINADO)
    .order('fecha_creacion', { ascending: false })
  if (error) throw error
  return (data ?? []) as CasoAdmin[]
}

export async function obtenerCaso(id: number): Promise<CasoAdmin | null> {
  const { data, error } = await cliente()
    .from('reporte')
    .select('*, entidad:id_entidad_asignada(nombre_entidad), calificacion(*), usuario:id_usuario(nombre, apellido, correo, telefono)')
    .eq('id_reporte', id)
    .maybeSingle()
  if (error) throw error
  return data as CasoAdmin | null
}

export async function contarUsuarios(): Promise<number> {
  const { count, error } = await cliente().from('usuario').select('id', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

export interface CambiosCaso {
  estado: EstadoReporte
  prioridad: Prioridad
  id_entidad_asignada: number | null
  nota_admin: string | null
}

const TEXTO_ESTADO: Record<string, string> = {
  registrado: 'Registrado',
  'en revisión': 'En revisión',
  'en proceso': 'En proceso',
  cerrado: 'Cerrado',
  'cerrado y aprobado': 'Cerrado y aprobado',
}
const TEXTO_PRIORIDAD: Record<string, string> = { alta: 'Alta', media: 'Media', baja: 'Baja' }

async function usuarioDeEntidad(idEntidad: number | null): Promise<string | null> {
  if (!idEntidad) return null
  const { data } = await cliente().from('entidad').select('id_usuario').eq('id_entidad', idEntidad).maybeSingle()
  return (data?.id_usuario as string | null) ?? null
}

async function correoDe(idUsuario: string | null): Promise<string | null> {
  if (!idUsuario) return null
  const { data } = await cliente().from('usuario').select('correo').eq('id', idUsuario).maybeSingle()
  return (data?.correo as string | null) ?? null
}

/** Correo de actualización mediante la Edge Function `send-email` (no bloquea si falla). */
function enviarCorreo(destino: string | null, datos: Record<string, unknown>) {
  if (!destino) return
  void cliente()
    .functions.invoke('send-email', { body: { type: 'report_update', emailTarget: destino, payload: datos } })
    .catch(() => {})
}

/**
 * Guarda los cambios de la administración sobre un caso y, como la
 * plataforma anterior, avisa al ciudadano y a la entidad (notificación y
 * correo) y deja el registro en auditoría con los campos modificados.
 */
export async function actualizarCaso(idReporte: number, idAdmin: string, cambios: CambiosCaso) {
  const original = await obtenerReporte(idReporte)
  if (!original) throw new Error('El reporte ya no existe.')

  const datos: Partial<Reporte> = { ...cambios, ultima_modificacion: new Date().toISOString() }
  if (cambios.estado !== original.estado && (cambios.estado === 'cerrado' || cambios.estado === 'cerrado y aprobado')) {
    datos.fecha_cierre = new Date().toISOString()
  }
  const { error } = await cliente().from('reporte').update(datos).eq('id_reporte', idReporte)
  if (error) throw error

  const campos: CamposModificados = {}
  for (const clave of Object.keys(cambios) as (keyof CambiosCaso)[]) {
    const anterior = (original as unknown as Record<string, unknown>)[clave] ?? null
    if ((anterior ?? null) !== (cambios[clave] ?? null)) campos[clave] = { anterior, nuevo: cambios[clave] ?? null }
  }
  if (!Object.keys(campos).length) return

  try {
    await cliente().from('auditoria_reporte').insert({ id_reporte: idReporte, id_usuario: idAdmin, accion: 'editar', campos_modificados: campos })
  } catch {
    // La auditoría es complementaria
  }

  // Avisos (mismos textos de la plataforma anterior)
  const titulo = original.titulo ?? `#${idReporte}`
  const ciudadano = original.id_usuario
  const avisos: Record<string, unknown>[] = []
  const aviso = (id_usuario: string | null, tipo: string, t: string, mensaje: string) =>
    id_usuario && avisos.push({ id_usuario, id_reporte: idReporte, tipo, titulo: t, mensaje, leida: false })
  const correoCiudadano = await correoDe(ciudadano)

  if (campos.estado) {
    aviso(ciudadano, 'cambio_estado', 'Cambio de estado en tu reporte', `El estado de tu caso "${titulo}" cambió de "${TEXTO_ESTADO[original.estado]}" a "${TEXTO_ESTADO[cambios.estado]}"`)
    enviarCorreo(correoCiudadano, { reportId: idReporte, reportTitle: titulo, updateType: 'status_change', newValue: TEXTO_ESTADO[cambios.estado], oldValue: TEXTO_ESTADO[original.estado] })
  }
  if (campos.id_entidad_asignada) {
    let nombreEntidad = ''
    if (cambios.id_entidad_asignada) {
      const { data } = await cliente().from('entidad').select('nombre_entidad').eq('id_entidad', cambios.id_entidad_asignada).maybeSingle()
      nombreEntidad = (data?.nombre_entidad as string) ?? ''
    }
    aviso(
      ciudadano,
      'asignacion',
      'Asignación de tu reporte',
      cambios.id_entidad_asignada ? `Tu caso "${titulo}" ha sido asignado a ${nombreEntidad || 'una entidad'}` : `La asignación de tu caso "${titulo}" ha sido removida`,
    )
    aviso(await usuarioDeEntidad(cambios.id_entidad_asignada), 'asignacion', 'Nuevo caso asignado', `Se te ha asignado el caso #${idReporte}: "${titulo}"`)
    enviarCorreo(correoCiudadano, { reportId: idReporte, reportTitle: titulo, updateType: 'assignment', newValue: nombreEntidad || 'Sin asignar' })
  }
  if (campos.prioridad) {
    aviso(ciudadano, 'cambio_estado', 'Cambio de prioridad en tu reporte', `La prioridad de tu caso "${titulo}" cambió de "${TEXTO_PRIORIDAD[original.prioridad ?? 'media']}" a "${TEXTO_PRIORIDAD[cambios.prioridad]}"`)
  }
  if (campos.nota_admin && cambios.nota_admin) {
    aviso(ciudadano, 'nueva_respuesta', 'Nueva nota administrativa en tu reporte', `El administrador agregó una nota a tu caso "${titulo}": ${cambios.nota_admin}`)
    aviso(await usuarioDeEntidad(cambios.id_entidad_asignada), 'nueva_respuesta', 'Nota administrativa en caso asignado', `El administrador agregó una nota al caso #${idReporte}: ${cambios.nota_admin}`)
    enviarCorreo(correoCiudadano, { reportId: idReporte, reportTitle: titulo, updateType: 'admin_note', newValue: cambios.nota_admin, adminNote: cambios.nota_admin })
  }
  if (avisos.length) {
    try {
      await cliente().from('notificaciones').insert(avisos)
    } catch {
      // Los avisos son complementarios
    }
  }
}

/* ------------------------------------------------------------------ */
/* Entidades                                                           */
/* ------------------------------------------------------------------ */

export interface EntidadConUsuario extends Entidad {
  usuario: Pick<Usuario, 'nombre' | 'apellido' | 'correo'> | null
}

export async function listarEntidades(): Promise<EntidadConUsuario[]> {
  const { data, error } = await cliente().from('entidad').select('*, usuario:id_usuario(nombre, apellido, correo)').order('nombre_entidad', { ascending: true })
  if (!error) return (data ?? []) as EntidadConUsuario[]
  const simple = await cliente().from('entidad').select('*').order('nombre_entidad', { ascending: true })
  if (simple.error) throw simple.error
  return (simple.data ?? []).map((e) => ({ ...e, usuario: null })) as EntidadConUsuario[]
}

export async function listarTiposEntidad(): Promise<string[]> {
  const { data } = await cliente().from('tipo_entidad').select('nombre_tipo').eq('activo', true).order('nombre_tipo')
  return (data ?? []).map((t: { nombre_tipo: string }) => t.nombre_tipo)
}

export interface DatosEntidad {
  nombre_entidad: string
  tipo_entidad: string
  correo_contacto: string
  telefono_contacto: string
  direccion_oficina: string
  estado: 'activo' | 'inactivo'
  categorias_asignadas: string[]
  /** Correo del usuario que gestionará la entidad (vacío = sin usuario). */
  correoUsuario: string
}

/**
 * Resuelve el usuario por correo y, si existe y aún no es de entidad, le
 * asigna ese rol (igual que la plataforma anterior). Devuelve su id o null.
 */
async function resolverUsuarioEntidad(correo: string): Promise<{ id: string | null; aviso?: string }> {
  const limpio = correo.trim().toLowerCase()
  if (!limpio) return { id: null }
  const { data } = await cliente().from('usuario').select('id, rol').ilike('correo', limpio).maybeSingle()
  if (!data) return { id: null, aviso: `No existe una cuenta con ${limpio}. La entidad quedó sin usuario asignado.` }
  if (data.rol !== 'entidad') {
    if (data.rol === 'admin' || data.rol === 'admin_super') return { id: null, aviso: 'Ese correo pertenece a un administrador; no se puede asignar a una entidad.' }
    await cliente().from('usuario').update({ rol: 'entidad' }).eq('id', data.id)
  }
  return { id: data.id as string }
}

export async function guardarEntidad(datos: DatosEntidad, idEntidad?: number): Promise<{ aviso?: string }> {
  const usuario = await resolverUsuarioEntidad(datos.correoUsuario)
  const fila = {
    nombre_entidad: datos.nombre_entidad.trim(),
    tipo_entidad: datos.tipo_entidad,
    correo_contacto: datos.correo_contacto.trim(),
    telefono_contacto: datos.telefono_contacto.trim() || null,
    direccion_oficina: datos.direccion_oficina.trim() || null,
    estado: datos.estado,
    categorias_asignadas: datos.categorias_asignadas,
    id_usuario: usuario.id,
  }
  const consulta = idEntidad ? cliente().from('entidad').update(fila).eq('id_entidad', idEntidad) : cliente().from('entidad').insert(fila)
  const { error } = await consulta
  if (error) throw error
  return { aviso: usuario.aviso }
}

export async function cambiarEstadoEntidad(idEntidad: number, estado: 'activo' | 'inactivo') {
  const { error } = await cliente().from('entidad').update({ estado }).eq('id_entidad', idEntidad)
  if (error) throw error
}

export async function eliminarEntidad(idEntidad: number) {
  const { error } = await cliente().from('entidad').delete().eq('id_entidad', idEntidad)
  if (error) throw error
}

/* ------------------------------------------------------------------ */
/* Administradores                                                     */
/* ------------------------------------------------------------------ */

const PANELES_ADMIN = ['dashboard', 'reportes', 'usuarios', 'estadisticas', 'mapa', 'imagenes', 'testimonios', 'entidades']

export async function listarAdministradores(): Promise<Usuario[]> {
  const { data, error } = await cliente().from('usuario').select('*').in('rol', ['admin', 'admin_super']).order('fecha_registro', { ascending: false })
  if (error) throw error
  return (data ?? []) as Usuario[]
}

export interface DatosAdmin {
  nombre: string
  apellido: string
  correo: string
  contrasena: string
  esSuper: boolean
}

/**
 * Crea la cuenta del administrador. Usa un cliente de Supabase aparte y sin
 * sesión persistente: si se usara el cliente principal, `signUp` podría
 * reemplazar la sesión del superadministrador por la del usuario nuevo.
 */
export async function crearAdministrador(datos: DatosAdmin) {
  const aparte = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'faro-visor-alta-admin' },
  })
  const { data, error } = await aparte.auth.signUp({
    email: datos.correo.trim().toLowerCase(),
    password: datos.contrasena,
    options: { data: { nombre: datos.nombre.trim(), apellido: datos.apellido.trim() } },
  })
  if (error) throw error
  if (!data.user) throw new Error('No se pudo crear la cuenta.')
  const { error: errorPerfil } = await cliente()
    .from('usuario')
    .insert({
      id: data.user.id,
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim() || null,
      correo: datos.correo.trim().toLowerCase(),
      rol: datos.esSuper ? 'admin_super' : 'admin',
      tipo_admin: datos.esSuper ? 'super' : 'normal',
      permisos_paneles: datos.esSuper ? [...PANELES_ADMIN, 'administradores'] : PANELES_ADMIN,
      estado_cuenta: 'activo',
      direccion: 'Buenaventura, Valle del Cauca, Colombia',
      verificado_email: false,
    })
  if (errorPerfil) throw errorPerfil
}

export async function cambiarTipoAdmin(id: string, esSuper: boolean) {
  const { error } = await cliente()
    .from('usuario')
    .update({
      rol: esSuper ? 'admin_super' : 'admin',
      tipo_admin: esSuper ? 'super' : 'normal',
      permisos_paneles: esSuper ? [...PANELES_ADMIN, 'administradores'] : PANELES_ADMIN,
    })
    .eq('id', id)
  if (error) throw error
}

export async function cambiarEstadoCuenta(id: string, estado: 'activo' | 'inactivo') {
  const { error } = await cliente().from('usuario').update({ estado_cuenta: estado }).eq('id', id)
  if (error) throw error
}

/* ------------------------------------------------------------------ */
/* Testimonios                                                         */
/* ------------------------------------------------------------------ */

export async function listarTodosTestimonios(): Promise<Testimonio[]> {
  const { data, error } = await cliente().from('testimonios').select('*').order('fecha_creacion', { ascending: false })
  if (error) throw error
  return (data ?? []) as Testimonio[]
}

export async function publicarTestimonio(id: string, publicar: boolean) {
  const { error } = await cliente().from('testimonios').update({ activo: publicar }).eq('id', id)
  if (error) throw error
}

export async function eliminarTestimonio(id: string) {
  const { error } = await cliente().from('testimonios').delete().eq('id', id)
  if (error) throw error
}

/* ------------------------------------------------------------------ */
/* Imágenes del sitio                                                  */
/* ------------------------------------------------------------------ */

export async function listarImagenesConfig(tipo: TipoImagenConfig): Promise<ImagenConfig[]> {
  const { data, error } = await cliente()
    .from('configuracion_imagenes')
    .select('*')
    .eq('tipo', tipo)
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw error
  return (data ?? []) as ImagenConfig[]
}

/** Agrega una imagen subiendo el archivo a Storage o desde una URL. */
export async function agregarImagenConfig(tipo: TipoImagenConfig, origen: { archivo: File; idUsuario: string } | { url: string }, orden: number) {
  const url = 'url' in origen ? origen.url.trim() : (await subirArchivo(origen.archivo, origen.idUsuario)).url
  const { error } = await cliente().from('configuracion_imagenes').insert({ tipo, url_imagen: url, orden, activo: true })
  if (error) throw error
}

/** Quita la imagen del sitio (queda inactiva, como en la plataforma anterior). */
export async function quitarImagenConfig(id: string) {
  const { error } = await cliente().from('configuracion_imagenes').update({ activo: false }).eq('id', id)
  if (error) throw error
}

export async function reordenarImagenes(ids: string[]) {
  await Promise.all(ids.map((id, orden) => cliente().from('configuracion_imagenes').update({ orden }).eq('id', id)))
}
