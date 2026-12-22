import type { EstadoReporte, Prioridad } from '@/types/database'
import { ESTILO_ESTADO, ESTILO_PRIORIDAD, GRUPOS, grupoDe } from '@/constants/estados'
import { cn } from '@/lib/utils'

interface InsigniaEstadoProps {
  estado: EstadoReporte
  /** `grupo`: Pendiente / En progreso / Resuelto (listas). `detalle`: el estado exacto (página del reporte). */
  variante?: 'grupo' | 'detalle'
  className?: string
}

/** Estado del reporte con los colores de la plataforma anterior; siempre con texto, nunca solo color. */
export function InsigniaEstado({ estado, variante = 'grupo', className }: InsigniaEstadoProps) {
  if (variante === 'detalle') {
    const e = ESTILO_ESTADO[estado] ?? ESTILO_ESTADO.registrado
    return <span className={cn('inline-flex shrink-0 items-center rounded-full px-3 py-1 text-sm font-semibold', e.solida, className)}>{e.etiqueta}</span>
  }
  const g = GRUPOS[grupoDe(estado)]
  return <span className={cn('inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold', g.insignia, className)}>{g.etiqueta}</span>
}

export function InsigniaPrioridad({ prioridad, className }: { prioridad: Prioridad | null; className?: string }) {
  const p = ESTILO_PRIORIDAD[prioridad ?? 'media'] ?? ESTILO_PRIORIDAD.media
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold', p.insignia, className)}>
      Prioridad: {p.etiqueta.toLowerCase()}
    </span>
  )
}
