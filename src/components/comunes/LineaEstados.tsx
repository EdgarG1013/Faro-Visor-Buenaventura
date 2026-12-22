import { Check } from 'lucide-react'
import type { EstadoReporte } from '@/types/database'
import { ESTADOS } from '@/constants/reportes'
import { cn } from '@/lib/utils'

interface LineaEstadosProps {
  estadoActual: EstadoReporte
  /** Muestra la explicación de cada estado debajo de su nombre. */
  conDetalle?: boolean
  className?: string
}

/** Los cinco estados del reporte en orden, marcando los completados y el actual. */
export function LineaEstados({ estadoActual, conDetalle = true, className }: LineaEstadosProps) {
  const indiceActual = Math.max(0, ESTADOS.findIndex((e) => e.valor === estadoActual))
  return (
    <ol className={className}>
      {ESTADOS.map((estado, i) => {
        const hecho = i < indiceActual || (i === indiceActual && i === ESTADOS.length - 1)
        const actual = i === indiceActual && !hecho
        const ultimo = i === ESTADOS.length - 1
        return (
          <li key={estado.valor} className={cn('relative flex gap-4', !ultimo && (conDetalle ? 'pb-6' : 'pb-4'))} aria-current={actual ? 'step' : undefined}>
            {!ultimo && (
              <span aria-hidden className={cn('absolute top-9 bottom-1 left-[1.0625rem] w-0.5', i < indiceActual ? 'bg-marea' : 'bg-linea')} />
            )}
            <span
              className={cn(
                'relative grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold',
                hecho && 'bg-marea text-white',
                actual && 'bg-haz text-hondo ring-4 ring-haz/30',
                !hecho && !actual && 'border-2 border-linea bg-white text-pizarra',
              )}
            >
              {hecho ? <Check className="size-4" strokeWidth={3} aria-label="Completado" /> : i + 1}
            </span>
            <div className="pt-1.5">
              <p className={cn('font-bold', !hecho && !actual && 'text-pizarra')}>
                {estado.nombre}
                {actual && <span className="ml-2 rounded-full bg-haz/25 px-2 py-0.5 text-xs font-semibold text-hondo">Va aquí</span>}
              </p>
              {conDetalle && <p className="mt-0.5 text-sm text-pizarra">{estado.detalle}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
