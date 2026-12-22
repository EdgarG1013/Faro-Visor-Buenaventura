import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Pestana {
  id: string
  etiqueta: string
  icono?: LucideIcon
  conteo?: number
}

interface PestanasProps {
  pestanas: Pestana[]
  activa: string
  alCambiar: (id: string) => void
  etiqueta: string
  children: ReactNode
}

/** Pestañas accesibles (patrón WAI-ARIA): flechas, Inicio y Fin mueven la selección. */
export function Pestanas({ pestanas, activa, alCambiar, etiqueta, children }: PestanasProps) {
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  const alTeclear = (e: KeyboardEvent, i: number) => {
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pestanas.length - 1 }[e.key]
    if (destino === undefined) return
    e.preventDefault()
    const j = (destino + pestanas.length) % pestanas.length
    alCambiar(pestanas[j].id)
    botones.current[j]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label={etiqueta} className="flex border-b border-linea">
        {pestanas.map(({ id: pid, etiqueta: texto, icono: Icono, conteo }, i) => {
          const seleccionada = pid === activa
          return (
            <button
              key={pid}
              ref={(el) => {
                botones.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-${pid}`}
              aria-selected={seleccionada}
              aria-controls={`${id}-${pid}-panel`}
              tabIndex={seleccionada ? 0 : -1}
              onClick={() => alCambiar(pid)}
              onKeyDown={(e) => alTeclear(e, i)}
              className={cn(
                '-mb-px flex flex-auto items-center justify-center gap-1.5 border-b-2 px-2 py-3 font-semibold whitespace-nowrap transition-colors sm:flex-1 sm:gap-2',
                seleccionada ? 'border-marea text-marea' : 'border-transparent text-pizarra hover:text-marea',
              )}
            >
              {Icono && <Icono className="hidden size-4 shrink-0 sm:block" aria-hidden />}
              <span>{texto}</span>
              {conteo !== undefined && conteo > 0 && (
                <span className={cn('rounded-full px-2 text-xs leading-5', seleccionada ? 'bg-marea text-white' : 'bg-niebla text-pizarra')}>{conteo}</span>
              )}
            </button>
          )
        })}
      </div>
      <div role="tabpanel" id={`${id}-${activa}-panel`} aria-labelledby={`${id}-${activa}`} tabIndex={0} className="pt-5 focus-visible:outline-offset-4">
        {children}
      </div>
    </div>
  )
}
