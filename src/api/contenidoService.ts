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
export async function listarTestimonios(limite = 5): Promise<Testimonio[]> {
  const { data, error } = await cliente()
    .from('testimonios')
    .select('id, nombre_ciudadano, cargo_ocupacion, contenido_testimonio, puntuacion')
    .eq('activo', true)
    .order('orden', { ascending: true })
    .limit(limite)
  if (error) throw error
  return data ?? []
}
