import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** Estado vacío que explica qué hacer, no solo que no hay nada. */
export function EstadoVacio({ icono: Icono, titulo, texto, accion }: { icono: LucideIcon; titulo: string; texto: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-linea bg-white px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-niebla text-marea">
        <Icono className="size-6" strokeWidth={1.8} aria-hidden />
      </span>
      <p className="mt-4 text-lg font-bold">{titulo}</p>
      <p className="mt-1 max-w-sm text-pizarra">{texto}</p>
      {accion && <div className="mt-6">{accion}</div>}
    </div>
  )
}

/** Bloque gris animado mientras cargan los datos. */
export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-linea/70 motion-reduce:animate-none ${className ?? ''}`} />
}

/** Mensaje de error de carga con opción de reintentar. */
export function ErrorCarga({ alReintentar, texto = 'No pudimos cargar esta información.' }: { alReintentar: () => void; texto?: string }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-senal/30 bg-senal-50 p-5 text-senal-900 sm:flex-row sm:items-center sm:justify-between">
      <p>{texto} Revisa tu conexión e inténtalo de nuevo.</p>
      <button type="button" onClick={alReintentar} className="shrink-0 rounded-full border-2 border-senal-900/30 px-4 py-1.5 font-semibold hover:border-senal-900">
        Reintentar
      </button>
    </div>
  )
}
