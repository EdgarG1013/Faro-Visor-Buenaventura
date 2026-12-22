import { useId } from 'react'
import { TRAZOS_ISOTIPO as T, VIEWBOX_ISOTIPO } from './trazosIsotipo'
import { cn } from '@/lib/utils'

/**
 * Isotipo del faro con los haces encendiéndose desde la linterna y latiendo,
 * para las pantallas de carga y de entrada o salida de sesión. Decorativo.
 */
export function FaroAnimado({ variante = 'negativo', className }: { variante?: 'color' | 'negativo'; className?: string }) {
  const id = useId()
  const cuerpo = variante === 'negativo' ? '#ffffff' : 'var(--color-marea)'
  return (
    <svg viewBox={VIEWBOX_ISOTIPO} className={cn('overflow-visible', className)} aria-hidden>
      <defs>
        <radialGradient id={`${id}-brillo`}>
          <stop offset="0%" stopColor="var(--color-haz)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--color-haz)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="faro-brillo" cx="396" cy="281" r="120" fill={`url(#${id}-brillo)`} />
      <path className="faro-haz faro-haz-izquierdo" d={T.rayoIzquierdo} fill="var(--color-haz)" fillRule="evenodd" />
      <path className="faro-haz faro-haz-derecho" d={T.rayoDerecho} fill="var(--color-haz)" fillRule="evenodd" />
      <rect x="334" y="248" width="124" height="66" fill="var(--color-haz)" />
      <path d={T.bandaRoja} fill="var(--color-senal)" />
      <g fill={cuerpo} fillRule="evenodd">
        <path d={T.cupulaLinterna} />
        <path d={T.balcon} />
        <path d={T.torreIzquierda} />
        <path d={T.torreDerecha} />
        <path d={T.olaOscura} />
      </g>
      <path d={T.olaClara} fill="var(--color-pacifico)" fillRule="evenodd" />
    </svg>
  )
}
