import { useEffect, useState } from 'react'
import { useImagenesHero } from '@/hooks/useImagenesHero'
import type { ImagenHero } from '@/constants/imagenesHero'
import { cn } from '@/lib/utils'

const INTERVALO_MS = 7000

/**
 * Fotos de Buenaventura detrás del hero, con fundido entre una y otra bajo una
 * capa azul noche que mantiene el contraste del texto.
 * No rota con movimiento reducido ni con el ahorro de datos activado, y solo
 * descarga la foto siguiente cuando se va a mostrar.
 */
export function FondoHero() {
  const imagenes = useImagenesHero()
  // Si cambia la lista (llegan las del superadmin), el carrusel arranca de nuevo
  return <Carrusel key={imagenes.map((i) => i.src).join('|')} imagenes={imagenes} />
}

function Carrusel({ imagenes }: { imagenes: ImagenHero[] }) {
  // `cargadas`: cuántas fotos se han descargado (la actual y la siguiente)
  const [{ actual, cargadas }, setEstado] = useState({ actual: 0, cargadas: 1 })

  useEffect(() => {
    if (imagenes.length < 2) return
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ahorroDatos = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (reducido || ahorroDatos) return

    // Precarga la siguiente un poco antes del cambio
    const precarga = window.setTimeout(
      () => setEstado((e) => ({ ...e, cargadas: Math.max(e.cargadas, 2) })),
      INTERVALO_MS / 2,
    )
    const rotacion = window.setInterval(() => {
      setEstado((e) => {
        const siguiente = (e.actual + 1) % imagenes.length
        return { actual: siguiente, cargadas: Math.min(imagenes.length, Math.max(e.cargadas, siguiente + 2)) }
      })
    }, INTERVALO_MS)
    return () => {
      window.clearTimeout(precarga)
      window.clearInterval(rotacion)
    }
  }, [imagenes])

  const credito = imagenes[actual]?.credito

  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden={!credito}>
      {imagenes.slice(0, cargadas).map((imagen, i) => (
        <img
          key={imagen.src}
          src={imagen.src}
          alt=""
          decoding="async"
          fetchPriority={i === 0 ? 'high' : 'low'}
          className={cn(
            'absolute inset-0 size-full scale-105 object-cover transition-opacity duration-[1600ms] ease-salida motion-reduce:transition-none',
            i === actual ? 'opacity-100' : 'opacity-0',
          )}
        />
      ))}
      {/* Capa azul noche: más densa a la izquierda, donde va el texto */}
      <div className="absolute inset-0 bg-linear-to-r from-hondo/95 via-hondo/88 to-hondo/80" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-hondo to-transparent" />

      {credito && (
        <p className="absolute right-4 bottom-3 z-10 text-[0.6875rem] text-white/70 sm:right-6">
          Foto:{' '}
          <a href={credito.urlArchivo} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
            {credito.autor}
          </a>
          ,{' '}
          <a href={credito.urlLicencia} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
            {credito.licencia}
          </a>
        </p>
      )}
    </div>
  )
}
