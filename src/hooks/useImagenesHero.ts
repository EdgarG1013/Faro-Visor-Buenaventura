import { useEffect, useState } from 'react'
import { supabaseConfigurado } from '@/api/config'
import { IMAGENES_HERO_DEFECTO, type ImagenHero } from '@/constants/imagenesHero'

/**
 * Imágenes de fondo del hero. Si hay conexión y el superadministrador cargó
 * imágenes `landing_hero`, se usan esas; si no, las fotos libres por defecto.
 */
export function useImagenesHero(): ImagenHero[] {
  const [imagenes, setImagenes] = useState<ImagenHero[]>(IMAGENES_HERO_DEFECTO)

  useEffect(() => {
    if (!supabaseConfigurado) return
    let vigente = true
    // Carga diferida: Supabase solo se descarga si hay conexión configurada
    import('@/api/contenidoService')
      .then(({ listarImagenes }) => listarImagenes('landing_hero'))
      .then((urls) => {
        if (vigente && urls.length > 0) setImagenes(urls.map((src) => ({ src })))
      })
      .catch(() => {
        // Sin datos se quedan las fotos por defecto
      })
    return () => {
      vigente = false
    }
  }, [])

  return imagenes
}
