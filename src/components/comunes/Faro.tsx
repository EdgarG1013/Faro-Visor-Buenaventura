import { TRAZOS_ISOTIPO as T, VIEWBOX_ISOTIPO } from './trazosIsotipo'

type Variante = 'color' | 'negativo' | 'blanco'

const COLORES: Record<Variante, { cuerpo: string; olaClara: string; rayos: string; banda: string }> = {
  color: { cuerpo: 'var(--color-marea)', olaClara: 'var(--color-pacifico)', rayos: 'var(--color-haz)', banda: 'var(--color-senal)' },
  negativo: { cuerpo: '#ffffff', olaClara: 'var(--color-pacifico)', rayos: 'var(--color-haz)', banda: 'var(--color-senal)' },
  blanco: { cuerpo: '#ffffff', olaClara: '#ffffff', rayos: '#ffffff', banda: '#ffffff' },
}

interface CapasFaroProps {
  variante?: Variante
  /** Los haces fijos del logo; se ocultan cuando se anima un haz propio. */
  rayos?: boolean
  /** Ilumina las ventanas de la linterna. */
  linternaEncendida?: boolean
}

/** Capas del isotipo para usar dentro de otro `<svg>` (coordenadas del isotipo). */
export function CapasFaro({ variante = 'color', rayos = true, linternaEncendida = false }: CapasFaroProps) {
  const c = COLORES[variante]
  return (
    <g>
      {rayos && (
        <g fill={c.rayos}>
          <path d={T.rayoIzquierdo} fillRule="evenodd" />
          <path d={T.rayoDerecho} fillRule="evenodd" />
        </g>
      )}
      {linternaEncendida && <rect x="334" y="248" width="124" height="66" fill="var(--color-haz)" />}
      <path d={T.bandaRoja} fill={c.banda} />
      <g fill={c.cuerpo} fillRule="evenodd">
        <path d={T.cupulaLinterna} />
        <path d={T.balcon} />
        <path d={T.torreIzquierda} />
        <path d={T.torreDerecha} />
        <path d={T.olaOscura} />
      </g>
      <path d={T.olaClara} fill={c.olaClara} fillRule="evenodd" />
    </g>
  )
}

interface FaroProps extends CapasFaroProps {
  className?: string
}

/** Isotipo del faro como SVG independiente y decorativo. */
export function Faro({ className, ...capas }: FaroProps) {
  return (
    <svg viewBox={VIEWBOX_ISOTIPO} className={className} aria-hidden>
      <CapasFaro {...capas} />
    </svg>
  )
}
