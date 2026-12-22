/**
 * Tipos de las tablas de Supabase que usa la aplicación, escritos a partir del
 * esquema actual (BD/Ds-19-11-2025.sql del proyecto anterior).
 * Cuando haya acceso al CLI se pueden reemplazar por los generados con
 * `supabase gen types typescript`.
 */

export type Rol = 'ciudadano' | 'entidad' | 'admin' | 'admin_super'

export type EstadoReporte = 'registrado' | 'en revisión' | 'en proceso' | 'cerrado' | 'cerrado y aprobado'

export type Prioridad = 'baja' | 'media' | 'alta'

export interface Usuario {
  id: string
  nombre: string | null
  apellido: string | null
  rol: Rol
  correo: string | null
  telefono: string | null
  direccion: string | null
  foto_perfil: string | null
  estado_cuenta: 'activo' | 'inactivo' | null
  fecha_registro: string | null
  fecha_ultimo_acceso: string | null
  verificado_email: boolean | null
  /** Solo administradores: 'super' o 'normal' (la plataforma decide por `rol`). */
  tipo_admin?: 'super' | 'normal' | null
  permisos_paneles?: string[] | null
}

export interface Entidad {
  id_entidad: number
  nombre_entidad: string | null
  tipo_entidad: string
  correo_contacto: string | null
  telefono_contacto: string | null
  direccion_oficina: string | null
  estado: 'activo' | 'inactivo' | null
  /** Usuario (uuid) que gestiona la entidad. */
  id_usuario: string | null
  /** Ids de categoría (`CATEGORIAS[].id`) que recibe la entidad. */
  categorias_asignadas: string[] | null
}

export interface Testimonio {
  id: string
  nombre_ciudadano: string
  cargo_ocupacion: string | null
  foto_url: string | null
  contenido_testimonio: string
  puntuacion: number | null
  caso_id: string | null
  fecha_creacion: string
  activo: boolean
  orden: number | null
}

export type TipoImagenConfig = 'login_background' | 'landing_hero' | 'landing_services' | 'landing_reports' | 'landing_community'

export interface ImagenConfig {
  id: string
  tipo: TipoImagenConfig
  url_imagen: string
  orden: number | null
  activo: boolean
  fecha_creacion: string
}

export interface Calificacion {
  id_calificacion: number
  id_reporte: number
  id_usuario: string
  puntuacion: number
  comentario: string | null
  fecha_calificacion: string
}

export interface Reporte {
  id_reporte: number
  id_usuario: string | null
  id_entidad_asignada: number | null
  titulo: string | null
  descripcion: string | null
  categoria: string | null
  fecha_creacion: string
  estado: EstadoReporte
  prioridad: Prioridad | null
  ubicacion_lat: number | null
  ubicacion_lng: number | null
  direccion: string | null
  foto_evidencia: string | null
  fecha_cierre: string | null
  observaciones_cierre: string | null
  eliminado: boolean | null
  ultima_modificacion: string | null
  /** Nota visible para el ciudadano y la entidad (puede no existir en todas las bases). */
  nota_admin?: string | null
}

export type TipoAdjunto = 'foto' | 'video' | 'documento'

export interface Adjunto {
  id_adjunto: number
  id_reporte: number
  tipo: TipoAdjunto
  url_archivo: string
  fecha_subida: string
}

export interface RespuestaEntidad {
  id_respuesta: number
  id_reporte: number
  id_usuario_responde: string | null
  mensaje: string
  fecha_respuesta: string
  adjunto: string | null
  /** Autor de la respuesta (join con `usuario`). */
  usuario?: { nombre: string | null; apellido: string | null; rol: Rol | null } | null
  /** Archivos adicionales de la respuesta (tabla `adjunto_respuesta`). */
  adjunto_respuesta?: { url_archivo: string; tipo: string | null }[] | null
}

export type TipoNotificacion = 'cambio_estado' | 'nueva_respuesta' | 'asignacion' | 'mensaje_sistema'

export interface Notificacion {
  id_notificacion: number
  id_usuario: string
  id_reporte: number | null
  tipo: TipoNotificacion
  titulo: string
  mensaje: string
  leida: boolean
  fecha_creacion: string
  fecha_leida: string | null
}

/** Cambio de un campo: valor anterior y nuevo, como lo guarda la auditoría. */
export type CamposModificados = Record<string, { anterior: unknown; nuevo: unknown }>

export interface RegistroAuditoria {
  id_auditoria: number
  id_reporte: number
  id_usuario: string
  accion: 'crear' | 'editar' | 'eliminar' | 'cambio_estado'
  /**
   * Cambios por campo. La aplicación guarda `{campo: {anterior, nuevo}}`; el
   * trigger de la base guarda `{campo: true}` y las filas completas en
   * `valores_anteriores` / `valores_nuevos`.
   */
  campos_modificados: CamposModificados | Record<string, unknown> | null
  valores_anteriores?: Record<string, unknown> | null
  valores_nuevos?: Record<string, unknown> | null
  razon: string | null
  fecha_accion: string
  /** Quién hizo la acción (join con `usuario`); sin él se muestra "Sistema". */
  usuario?: { nombre: string | null; apellido: string | null } | null
}
