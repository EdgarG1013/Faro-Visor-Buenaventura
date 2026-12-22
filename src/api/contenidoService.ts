import { cliente } from './supabase'

/** Fila de la tabla `testimonios` (moderada por el superadministrador). */
export interface Testimonio {
  id: string
  nombre_ciudadano: string
  cargo_ocupacion: string | null
  contenido_testimonio: string
  puntuacion: number | null
}

/** Testimonios aprobados (`activo = true`) en el orden definido por la administración. */
export async function listarTestimonios(limite = 30): Promise<Testimonio[]> {
  const { data, error } = await cliente()
    .from('testimonios')
    .select('id, nombre_ciudadano, cargo_ocupacion, contenido_testimonio, puntuacion')
    .eq('activo', true)
    .order('orden', { ascending: true })
    .limit(limite)
  if (error) throw error
  return data ?? []
}

/** Tipos de imagen que el superadministrador gestiona en `configuracion_imagenes`. */
export type TipoImagen = 'login_background' | 'landing_hero' | 'landing_services' | 'landing_reports' | 'landing_community'

/**
 * URLs activas de un tipo de imagen, en el orden que definió el superadministrador.
 * Es la misma tabla que usaba el panel de la plataforma anterior.
 */
export async function listarImagenes(tipo: TipoImagen): Promise<string[]> {
  const { data, error } = await cliente()
    .from('configuracion_imagenes')
    .select('url_imagen')
    .eq('tipo', tipo)
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw error
  return (data ?? []).map((fila: { url_imagen: string }) => fila.url_imagen)
}
