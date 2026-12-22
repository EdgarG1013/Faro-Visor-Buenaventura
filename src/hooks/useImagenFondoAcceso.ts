import { useEffect, useState } from 'react'
import { supabaseConfigurado } from '@/api/config'

/**
 * Foto de fondo del panel de las páginas de acceso (tipo `login_background`
 * en `configuracion_imagenes`, la misma de la plataforma anterior). Solo se
 * devuelve cuando ya cargó, para mostrarla con un fundido sin parpadeos.
 */
export function useImagenFondoAcceso(): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!supabaseConfigurado) return
    let vigente = true
    import('@/api/contenidoService')
      .then(({ listarImagenes }) => listarImagenes('login_background'))
      .then((urls) => {
        const primera = urls[0]
        if (!primera || !vigente) return
        const imagen = new Image()
        imagen.onload = () => vigente && setUrl(primera)
        imagen.src = primera
      })
      .catch(() => {
        // Sin foto queda el azul de siempre
      })
    return () => {
      vigente = false
    }
  }, [])

  return url
}
