import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * Ilustración del hero: el faro barre con su haz un plano esquemático de la
 * ciudad y cada reporte se enciende cuando la luz pasa por encima.
 * Es la única animación automática de la landing; con `prefers-reduced-motion`
 * queda quieta y con todos los reportes visibles.
 */

const ANCHO = 640
const ALTO = 520
/** Posición de la linterna del faro dentro del SVG. */
const LAMPARA = { x: 96, y: 196 }
/** Recorrido del haz en grados (0 = este, positivo = hacia abajo). */
const ANGULO_MIN = -26
const ANGULO_MAX = 42
const APERTURA = 8
const PERIODO_MS = 9000

type Estado = 'registrado' | 'proceso' | 'resuelto'

interface Punto {
  x: number
  y: number
  estado: Estado
  problema?: string
  barrio?: string
}

const PUNTOS: Punto[] = [
  { x: 300, y: 120, estado: 'registrado', problema: 'Luminaria apagada', barrio: 'Lleras' },
  { x: 470, y: 178, estado: 'proceso', problema: 'Hueco en la vía', barrio: 'Bellavista' },
  { x: 380, y: 262, estado: 'registrado' },
  { x: 556, y: 300, estado: 'proceso', problema: 'Alcantarilla tapada', barrio: 'La Playita' },
  { x: 302, y: 362, estado: 'resuelto', problema: 'Basura recogida', barrio: 'El Firme' },
  { x: 520, y: 420, estado: 'registrado' },
  { x: 432, y: 92, estado: 'proceso' },
  { x: 236, y: 232, estado: 'resuelto' },
]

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

const anguloDe = (p: Punto) => (Math.atan2(p.y - LAMPARA.y, p.x - LAMPARA.x) * 180) / Math.PI

/** Manzanas de la ciudad, generadas de forma determinista para que no cambien entre renders. */
const MANZANAS = (() => {
  const lista: { x: number; y: number; w: number; h: number }[] = []
  let semilla = 7
  const azar = () => {
    semilla = (semilla * 9301 + 49297) % 233280
    return semilla / 233280
  }
  for (let fila = 0; fila < 8; fila++) {
    for (let col = 0; col < 7; col++) {
      if (azar() < 0.12) continue
      const x = 176 + col * 66 + (fila % 2) * 10
      const y = 34 + fila * 58
      lista.push({ x, y, w: 50 + azar() * 8, h: 42 + azar() * 6 })
    }
  }
  return lista
})()

const TIERRA =
  'M640 0 H196 C182 40 150 60 158 104 C166 150 196 168 186 214 C176 262 140 280 150 330 C160 380 210 392 214 440 C216 478 250 500 300 520 H640 Z'

export function MapaFaro({ className }: { className?: string }) {
  const haz = useRef<SVGGElement>(null)
  const brillos = useRef<(SVGCircleElement | null)[]>([])
  const etiquetas = useRef<(HTMLDivElement | null)[]>([])
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const angulos = PUNTOS.map(anguloDe)
    const encendido = PUNTOS.map(() => 0)
    const visible = PUNTOS.map(() => false)

    const pintar = (angulo: number, dt: number) => {
      haz.current?.setAttribute('transform', `rotate(${angulo})`)
      PUNTOS.forEach((_, i) => {
        const cercania = Math.max(0, 1 - Math.abs(angulo - angulos[i]) / APERTURA)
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
  }, [])

  return (
    <figure className={cn('relative', className)}>
      <div
        ref={contenedor}
        className="relative"
        style={{ aspectRatio: `${ANCHO} / ${ALTO}` }}
        role="img"
        aria-label="Ilustración: un faro ilumina el plano de Buenaventura y deja ver reportes ciudadanos en distintos barrios."
      >
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="absolute inset-0 h-full w-full"
          style={{
            // Desvanece los bordes del plano para que se funda con el fondo
            maskImage:
              'linear-gradient(to right, #000 70%, transparent 99%), linear-gradient(to bottom, transparent 1%, #000 18%, #000 82%, transparent 99%)',
            maskComposite: 'intersect',
          }}
          aria-hidden
        >
          <defs>
            <linearGradient id="haz-luz" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--color-haz)" stopOpacity="0.85" />
              <stop offset="0.55" stopColor="var(--color-haz)" stopOpacity="0.22" />
              <stop offset="1" stopColor="var(--color-haz)" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="brillo-punto">
              <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <clipPath id="recorte-tierra">
              <path d={TIERRA} />
            </clipPath>
          </defs>

          {/* Mar */}
          <g stroke="var(--color-pacifico)" strokeOpacity="0.28" strokeWidth="2" fill="none">
            <path d="M0 400 C 30 390, 60 410, 90 400 S 150 390, 170 404" />
            <path d="M0 430 C 40 420, 80 444, 120 432 S 190 420, 220 440" />
            <path d="M0 462 C 50 452, 100 476, 150 462 S 230 452, 262 470" />
            <path d="M10 96 C 40 88, 70 104, 100 96 S 140 86, 156 94" />
          </g>

          {/* Tierra y manzanas */}
          <path d={TIERRA} fill="#0b2a4c" />
          <g clipPath="url(#recorte-tierra)" fill="#123b66" fillOpacity="0.75">
            {MANZANAS.map((m, i) => (
              <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} rx="5" />
            ))}
          </g>

          {/* Haz de luz */}
          <g transform={`translate(${LAMPARA.x} ${LAMPARA.y})`} style={{ mixBlendMode: 'screen' }}>
            <g ref={haz} transform={`rotate(${ANGULO_MIN})`}>
              <polygon
                points={`0,-4 720,${-Math.tan((APERTURA * Math.PI) / 180) * 720} 720,${Math.tan((APERTURA * Math.PI) / 180) * 720} 0,4`}
                fill="url(#haz-luz)"
              />
            </g>
          </g>

          {/* Reportes */}
          {PUNTOS.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <circle
                ref={(el) => {
                  brillos.current[i] = el
                }}
                r="22"
                fill="url(#brillo-punto)"
                opacity="0"
              />
              <circle r="7" fill={COLOR[p.estado]} stroke="var(--color-hondo)" strokeWidth="2.5" />
            </g>
          ))}

          {/* Faro */}
          <g>
            <path d="M40 360 C 60 330, 130 326, 150 356 L 150 380 H 36 Z" fill="#0b2a4c" />
            <polygon points="82,218 110,218 120,344 72,344" fill="#f4f8fb" />
            <polygon points="84,236 108,236 109,250 83,250" fill="var(--color-marea)" opacity="0.35" />
            <rect x="78" y="206" width="36" height="12" fill="var(--color-senal)" />
            <rect x="74" y="202" width="44" height="5" rx="2" fill="#f4f8fb" />
            <rect x="82" y="184" width="28" height="18" fill="var(--color-haz)" />
            <path d="M80 184 C 80 166, 112 166, 112 184 Z" fill="#f4f8fb" />
            <circle cx="96" cy="164" r="3.5" fill="#f4f8fb" />
          </g>
        </svg>

        {/* Etiquetas en HTML para que el texto se lea nítido a cualquier tamaño */}
        {PUNTOS.map((p, i) =>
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
                p.x > 440 ? '-translate-x-[calc(100%+16px)]' : 'translate-x-4',
              )}
              style={{ left: `${(p.x / ANCHO) * 100}%`, top: `${(p.y / ALTO) * 100}%` }}
            >
              <p className="whitespace-nowrap text-[clamp(0.7rem,1.6vw,0.875rem)] font-bold leading-tight">
                {p.problema}
              </p>
              <p className="whitespace-nowrap text-[clamp(0.625rem,1.3vw,0.75rem)] leading-tight text-pizarra">
                {p.barrio} <span className="text-pacifico-700">({ETIQUETA_ESTADO[p.estado].toLowerCase()})</span>
              </p>
            </div>
          ) : null,
        )}
      </div>

      <figcaption className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
        {(Object.keys(COLOR) as Estado[]).map((estado) => (
          <span key={estado} className="inline-flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: COLOR[estado] }} aria-hidden />
            {ETIQUETA_ESTADO[estado]}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
