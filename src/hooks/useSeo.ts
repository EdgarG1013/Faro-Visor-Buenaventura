import { useEffect } from 'react'

const NOMBRE = 'Faro Visor Buenaventura'

interface OpcionesSeo {
  /** Título de la página; se combina con el nombre de la plataforma. */
  titulo?: string
  descripcion?: string
}

/** Actualiza el título y la descripción del documento para cada página. */
export function useSeo({ titulo, descripcion }: OpcionesSeo = {}) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | ${NOMBRE}` : NOMBRE
    if (descripcion) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', descripcion)
    }
  }, [titulo, descripcion])
}
