import { useEffect, useState } from 'react'
import type { Testimonio } from '@/api/contenidoService'
import { supabaseConfigurado } from '@/api/config'
import { TESTIMONIOS_EJEMPLO } from '@/constants/testimoniosEjemplo'

interface EstadoTestimonios {
  testimonios: Testimonio[]
  /** true cuando se muestran los de ejemplo porque no hay datos reales. */
  sonEjemplo: boolean
  cargando: boolean
}

/** Lee los testimonios aprobados; sin conexión devuelve los de ejemplo, marcados como tales. */
export function useTestimonios(): EstadoTestimonios {
  const [estado, setEstado] = useState<EstadoTestimonios>(() =>
    supabaseConfigurado
      ? { testimonios: [], sonEjemplo: false, cargando: true }
      : { testimonios: TESTIMONIOS_EJEMPLO, sonEjemplo: true, cargando: false },
  )

  useEffect(() => {
    if (!supabaseConfigurado) return
    let vigente = true
    // Carga diferida: Supabase solo se descarga si hay conexión configurada
    import('@/api/contenidoService')
      .then(({ listarTestimonios }) => listarTestimonios())
      .then((testimonios) => vigente && setEstado({ testimonios, sonEjemplo: false, cargando: false }))
      .catch(() => vigente && setEstado({ testimonios: [], sonEjemplo: false, cargando: false }))
    return () => {
      vigente = false
    }
  }, [])

  return estado
}
