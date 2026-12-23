import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

// Geometría del marco (unidades del viewBox). La pantalla tiene la proporción del video (600 × 1300).
const ANCHO = 340
const ALTO = 704
const BISEL = 14
const PANTALLA = { x: BISEL, y: BISEL, ancho: ANCHO - BISEL * 2, alto: ALTO - BISEL * 2 }
const pct = (v: number, total: number) => `${(v / total) * 100}%`

const movimientoReducido = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * El video de "¿Cómo funciona?" (hecho con HyperFrames en videos/como-funciona)
 * dentro de un marco SVG de celular. Se carga y reproduce solo cuando la
 * sección está en pantalla, en silencio y en bucle; tiene botón de pausa y, con
 * movimiento reducido, no arranca solo.
 */
export function CelularVideo() {
  const video = useRef<HTMLVideoElement>(null)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [pausadoAMano, setPausadoAMano] = useState(movimientoReducido)

  // Reproduce al entrar en pantalla y pausa al salir (ahorra batería y datos)
  useEffect(() => {
    const v = video.current
    if (!v || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting && !pausadoAMano) void v.play().catch(() => {})
        else v.pause()
      },
      { threshold: 0.35 },
    )
    observador.observe(v)
    return () => observador.disconnect()
  }, [pausadoAMano])

  const alternar = () => {
    const v = video.current
    if (!v) return
    if (v.paused) {
      setPausadoAMano(false)
      void v.play().catch(() => {})
    } else {
      setPausadoAMano(true)
      v.pause()
    }
  }

  return (
    <figure className="mx-auto w-full max-w-[19rem]">
      <div className="relative drop-shadow-[0_24px_40px_rgb(6_27_51/0.28)]" style={{ aspectRatio: `${ANCHO} / ${ALTO}` }}>
        <video
          ref={video}
          className="absolute bg-white object-cover"
          style={{ left: pct(PANTALLA.x, ANCHO), top: pct(PANTALLA.y, ALTO), width: pct(PANTALLA.ancho, ANCHO), height: pct(PANTALLA.alto, ALTO) }}
          src="/video/como-funciona.mp4"
          poster="/video/como-funciona.webp"
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setReproduciendo(true)}
          onPause={() => setReproduciendo(false)}
          aria-label="Recorrido por la app en un celular: reportar un problema, adjuntar fotos, marcar la ubicación, seguir el estado, recibir avisos y correos, conversar con la entidad, calificar el servicio y ver el historial."
        />
        {/* Marco: cuerpo con la pantalla recortada, isla, botones laterales y brillo del borde */}
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          <rect x={-3} y={150} width={4} height={34} rx={2} fill="#0b2a4a" />
          <rect x={-3} y={200} width={4} height={60} rx={2} fill="#0b2a4a" />
          <rect x={-3} y={272} width={4} height={60} rx={2} fill="#0b2a4a" />
          <rect x={ANCHO - 1} y={220} width={4} height={92} rx={2} fill="#0b2a4a" />
          <path
            fillRule="evenodd"
            fill="var(--color-hondo)"
            d={`M54 0H${ANCHO - 54}A54 54 0 0 1 ${ANCHO} 54V${ALTO - 54}A54 54 0 0 1 ${ANCHO - 54} ${ALTO}H54A54 54 0 0 1 0 ${ALTO - 54}V54A54 54 0 0 1 54 0Z
               M${PANTALLA.x + 40} ${PANTALLA.y}H${PANTALLA.x + PANTALLA.ancho - 40}A40 40 0 0 1 ${PANTALLA.x + PANTALLA.ancho} ${PANTALLA.y + 40}V${PANTALLA.y + PANTALLA.alto - 40}A40 40 0 0 1 ${PANTALLA.x + PANTALLA.ancho - 40} ${PANTALLA.y + PANTALLA.alto}H${PANTALLA.x + 40}A40 40 0 0 1 ${PANTALLA.x} ${PANTALLA.y + PANTALLA.alto - 40}V${PANTALLA.y + 40}A40 40 0 0 1 ${PANTALLA.x + 40} ${PANTALLA.y}Z`}
          />
          <rect x={1.5} y={1.5} width={ANCHO - 3} height={ALTO - 3} rx={52.5} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth={2} />
          <rect x={ANCHO / 2 - 46} y={PANTALLA.y + 10} width={92} height={26} rx={13} fill="#04101f" />
        </svg>
      </div>
      <figcaption className="mt-4 flex items-center justify-center gap-3 text-sm text-pizarra">
        <button
          type="button"
          onClick={alternar}
          aria-label={reproduciendo ? 'Pausar el video' : 'Reproducir el video'}
          className="grid size-10 place-items-center rounded-full border-2 border-marea/20 text-marea transition-colors hover:border-marea"
        >
          {reproduciendo ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
        Así se ve en tu celular
      </figcaption>
    </figure>
  )
}
