import { cn } from '@/lib/utils'
import { FaroAnimado } from './FaroAnimado'

export interface Transicion {
  tipo: 'entrada' | 'salida'
  titulo: string
  subtitulo: string
  /** Duración de la barra de progreso (ms). */
  duracion: number
  /** Se está desvaneciendo para dejar ver la página. */
  saliendo?: boolean
}

/**
 * Pantalla breve al iniciar o cerrar sesión (como en la plataforma anterior,
 * pero más corta): el faro enciende sus haces en el centro, con un saludo y
 * una barra de progreso. Cubre la carga del panel o la salida.
 */
export function TransicionSesion({ transicion: t }: { transicion: Transicion }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed inset-0 z-[100] grid place-items-center bg-hondo px-6 text-white transition-opacity duration-300 motion-reduce:transition-none',
        t.saliendo ? 'pointer-events-none opacity-0' : 'animate-[aparecer_200ms_ease-out] opacity-100 motion-reduce:animate-none',
      )}
    >
      <div className="flex flex-col items-center text-center">
        <FaroAnimado className="w-32 sm:w-36" />
        <p className="mt-8 font-display text-2xl font-bold text-balance sm:text-3xl">{t.titulo}</p>
        <p className="mt-2 text-white/70">{t.subtitulo}</p>
        <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-white/15" aria-hidden>
          <div className="h-full origin-left rounded-full bg-haz motion-reduce:animate-none" style={{ animation: `progreso ${t.duracion}ms var(--ease-salida) both` }} />
        </div>
      </div>
    </div>
  )
}
