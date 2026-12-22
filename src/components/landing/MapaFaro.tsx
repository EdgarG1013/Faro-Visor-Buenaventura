import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { CapasFaro } from '@/components/comunes/Faro'
import { LINTERNA_ISOTIPO } from '@/components/comunes/trazosIsotipo'
import planoCalles from '@/assets/mapa/buenaventura-calles.svg'
import { PLANO, PUNTOS_EN_CALLES } from './puntosMapa'

/**
 * Ilustración del hero: el faro del logo, en la bahía, barre con su haz el
 * plano real de calles de Buenaventura (OpenStreetMap) y cada reporte se
 * enciende cuando la luz pasa por encima. Los reportes se ubican al azar
 * sobre calles reales en cada visita.
 * Es la única animación automática de la landing; con `prefers-reduced-motion`
 * queda quieta y con todos los reportes visibles.
 */

const { ancho: ANCHO, alto: ALTO } = PLANO
/** Linterna del faro: en la bahía, al oeste de la isla de Cascajal. */
const LAMPARA = { x: 150, y: 128 }
/** Recorrido del haz en grados (0 = este, positivo = hacia abajo). */
const ANGULO_MIN = -12
const ANGULO_MAX = 30
const APERTURA = 6
const PERIODO_MS = 9000
/** Escala del isotipo dentro del plano; se ubica para que su linterna coincida con LAMPARA. */
const ESCALA_FARO = 0.25
const CANTIDAD_PUNTOS = 9
const CANTIDAD_ETIQUETAS = 3
/** Fracción del ancho del plano donde pueden caer reportes: el borde derecho puede quedar recortado. */
const LIMITE_VISIBLE = 0.78

type Estado = 'registrado' | 'proceso' | 'resuelto'

interface Punto {
  x: number
  y: number
  angulo: number
  estado: Estado
  problema?: string
}

const COLOR: Record<Estado, string> = {
  registrado: 'var(--color-haz)',
  proceso: 'var(--color-pacifico)',
  resuelto: '#ffffff',
}

const ETIQUETA_ESTADO: Record<Estado, string> = {
  registrado: 'Registrado',
  proceso: 'En proceso',
  resuelto: 'Resuelto',
}

const PROBLEMAS = ['Luminaria apagada', 'Hueco en la vía', 'Alcantarilla tapada', 'Basura acumulada', 'Fuga de agua', 'Andén roto']

const anguloDesdeLampara = (x: number, y: number) => (Math.atan2(y - LAMPARA.y, x - LAMPARA.x) * 180) / Math.PI

function barajar<T>(lista: readonly T[]): T[] {
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

/** Elige puntos al azar sobre calles reales, dentro del alcance del haz y separados entre sí. */
function elegirPuntos(): Punto[] {
  const alcanzables = PUNTOS_EN_CALLES.filter(([x, y]) => {
    const a = anguloDesdeLampara(x, y)
    return (
      a > ANGULO_MIN + 3 &&
      a < ANGULO_MAX - 3 &&
      x < ANCHO * LIMITE_VISIBLE &&
      Math.hypot(x - LAMPARA.x, y - LAMPARA.y) > 90
    )
  })
  const elegidos: (readonly [number, number])[] = []
  for (const punto of barajar(alcanzables)) {
    if (elegidos.every(([ex, ey]) => Math.hypot(punto[0] - ex, punto[1] - ey) > 44)) elegidos.push(punto)
    if (elegidos.length === CANTIDAD_PUNTOS) break
  }
  const estados: Estado[] = ['registrado', 'registrado', 'proceso', 'proceso', 'resuelto']
  const problemas = barajar(PROBLEMAS)
  // Las etiquetas (≈ 120 × 34 unidades del plano) van en puntos lejanos entre sí para que no se tapen
  const conEtiqueta = new Set<(typeof elegidos)[number]>()
  for (const punto of [...elegidos].sort((a, b) => a[0] - b[0])) {
    const libre = [...conEtiqueta].every(([x, y]) => Math.abs(punto[0] - x) > 130 || Math.abs(punto[1] - y) > 40)
    if (libre) conEtiqueta.add(punto)
    if (conEtiqueta.size === CANTIDAD_ETIQUETAS) break
  }
  let p = 0
  return elegidos.map((punto) => ({
    x: punto[0],
    y: punto[1],
    angulo: anguloDesdeLampara(punto[0], punto[1]),
    estado: estados[Math.floor(Math.random() * estados.length)],
    problema: conEtiqueta.has(punto) ? problemas[p++ % problemas.length] : undefined,
  }))
}

interface MapaFaroProps {
  className?: string
  /** Clases del lienzo del mapa; permite agrandarlo más allá de su columna (se recorta por la derecha). */
  claseLienzo?: string
}

export function MapaFaro({ className, claseLienzo }: MapaFaroProps) {
  const [puntos] = useState(elegirPuntos)
  const haz = useRef<SVGGElement>(null)
  const brillos = useRef<(SVGCircleElement | null)[]>([])
  const etiquetas = useRef<(HTMLDivElement | null)[]>([])
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const encendido = puntos.map(() => 0)
    const visible = puntos.map(() => false)

    const pintar = (angulo: number, dt: number) => {
      haz.current?.setAttribute('transform', `rotate(${angulo})`)
      puntos.forEach((punto, i) => {
        const cercania = Math.max(0, 1 - Math.abs(angulo - punto.angulo) / APERTURA)
        // Lo iluminado se apaga despacio: el reporte queda a la vista un momento.
        encendido[i] = Math.max(cercania, encendido[i] - dt * 0.00035)
        brillos.current[i]?.setAttribute('opacity', String(encendido[i]))
        const etiqueta = etiquetas.current[i]
        if (!etiqueta) return
        if (!visible[i] && encendido[i] > 0.6) visible[i] = true
        if (visible[i] && encendido[i] < 0.25) visible[i] = false
        etiqueta.dataset.visible = String(visible[i])
      })
    }

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducido.matches) {
      haz.current?.setAttribute('transform', `rotate(${(ANGULO_MIN + ANGULO_MAX) / 2})`)
      brillos.current.forEach((b) => b?.setAttribute('opacity', '0.8'))
      etiquetas.current.forEach((e) => e && (e.dataset.visible = 'true'))
      return
    }

    let marco = 0
    let anterior = performance.now()
    let enPantalla = true
    const centro = (ANGULO_MIN + ANGULO_MAX) / 2
    const amplitud = (ANGULO_MAX - ANGULO_MIN) / 2

    const paso = (ahora: number) => {
      const dt = Math.min(ahora - anterior, 100)
      anterior = ahora
      pintar(centro - amplitud * Math.cos((2 * Math.PI * ahora) / PERIODO_MS), dt)
      if (enPantalla) marco = requestAnimationFrame(paso)
    }

    const observador = new IntersectionObserver(([entrada]) => {
      enPantalla = entrada.isIntersecting
      if (enPantalla) {
        anterior = performance.now()
        marco = requestAnimationFrame(paso)
      } else {
        cancelAnimationFrame(marco)
      }
    })
    if (contenedor.current) observador.observe(contenedor.current)

    return () => {
      cancelAnimationFrame(marco)
      observador.disconnect()
    }
  }, [puntos])

  const ladoHaz = Math.tan((APERTURA * Math.PI) / 180) * 760

  return (
    <figure className={cn('relative', className)}>
      <div
        ref={contenedor}
        className={cn('relative', claseLienzo)}
        style={{ aspectRatio: `${ANCHO} / ${ALTO}` }}
        role="img"
        aria-label="Ilustración: el faro, desde la bahía, ilumina el mapa real de calles de Buenaventura y deja ver reportes ciudadanos."
      >
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          style={{
            // Desvanece los bordes del plano para que se funda con el fondo
            maskImage:
              'linear-gradient(to right, #000 75%, transparent 99%), linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)',
            maskComposite: 'intersect',
          }}
          aria-hidden
        >
          <defs>
            <linearGradient id="haz-luz" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--color-haz)" stopOpacity="0.8" />
              <stop offset="0.55" stopColor="var(--color-haz)" stopOpacity="0.2" />
              <stop offset="1" stopColor="var(--color-haz)" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="brillo-punto">
              <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Calles reales de Buenaventura */}
          <image href={planoCalles} width={ANCHO} height={ALTO} />

          {/* Haz de luz */}
          <g transform={`translate(${LAMPARA.x} ${LAMPARA.y})`} style={{ mixBlendMode: 'screen' }}>
            <g ref={haz} transform={`rotate(${ANGULO_MIN})`}>
              <polygon points={`0,-3 760,${-ladoHaz} 760,${ladoHaz} 0,3`} fill="url(#haz-luz)" />
            </g>
          </g>

          {/* Reportes */}
          {puntos.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <circle
                ref={(el) => {
                  brillos.current[i] = el
                }}
                r="16"
                fill="url(#brillo-punto)"
                opacity="0"
              />
              <circle r="5" fill={COLOR[p.estado]} stroke="var(--color-hondo)" strokeWidth="2" />
            </g>
          ))}

          {/* Faro: el isotipo real, sin sus haces fijos; el haz animado sale de su linterna */}
          <g
            transform={`translate(${LAMPARA.x - LINTERNA_ISOTIPO.x * ESCALA_FARO} ${LAMPARA.y - LINTERNA_ISOTIPO.y * ESCALA_FARO}) scale(${ESCALA_FARO})`}
          >
            <CapasFaro variante="negativo" rayos={false} linternaEncendida />
          </g>
        </svg>

        {/* Etiquetas en HTML para que el texto se lea nítido a cualquier tamaño */}
        {puntos.map((p, i) =>
          p.problema ? (
            <div
              key={i}
              ref={(el) => {
                etiquetas.current[i] = el
              }}
              data-visible="false"
              className={cn(
                'pointer-events-none absolute -translate-y-1/2 rounded-lg bg-white px-3 py-1.5 text-hondo shadow-lg shadow-hondo/40',
                'opacity-0 transition-opacity duration-500 data-[visible=true]:opacity-100',
                p.x > ANCHO * 0.6 ? '-translate-x-[calc(100%+14px)]' : 'translate-x-3.5',
              )}
              style={{ left: `${(p.x / ANCHO) * 100}%`, top: `${(p.y / ALTO) * 100}%` }}
            >
              <p className="text-[clamp(0.6875rem,1.4vw,0.8125rem)] leading-tight font-bold whitespace-nowrap">{p.problema}</p>
              <p className="text-[clamp(0.625rem,1.2vw,0.6875rem)] leading-tight whitespace-nowrap text-pacifico-700">
                {ETIQUETA_ESTADO[p.estado]}
              </p>
            </div>
          ) : null,
        )}
      </div>

      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-white/80">
        <span className="flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(COLOR) as Estado[]).map((estado) => (
            <span key={estado} className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: COLOR[estado] }} aria-hidden />
              {ETIQUETA_ESTADO[estado]}
            </span>
          ))}
        </span>
        <span className="text-xs text-white/70">
          Mapa de Buenaventura ©{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-white"
          >
            colaboradores de OpenStreetMap
          </a>
        </span>
      </figcaption>
    </figure>
  )
}
