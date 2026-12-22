import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface VentanaProps {
  abierta: boolean
  alCerrar: () => void
  titulo: string
  /** Oculta el título a la vista (queda para lectores de pantalla) cuando el contenido trae su propio encabezado. */
  tituloOculto?: boolean
  children: ReactNode
  pie?: ReactNode
  className?: string
}

/**
 * Ventana emergente con <dialog> nativo: atrapa el foco, se cierra con Escape
 * o tocando fuera y devuelve el foco al cerrar. En el celular ocupa el ancho
 * y sube desde abajo; en pantallas grandes va centrada.
 */
export function Ventana({ abierta, alCerrar, titulo, tituloOculto, children, pie, className }: VentanaProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierta && !d.open) d.showModal()
    else if (!abierta && d.open) d.close()
  }, [abierta])

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      onClose={alCerrar}
      onClick={(e) => e.target === dialogo.current && dialogo.current?.close()}
      className={cn(
        'mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-white p-0 text-marea shadow-xl backdrop:bg-hondo/50 open:flex open:flex-col open:animate-[ventana-entrada_200ms_var(--ease-salida)] motion-reduce:open:animate-none sm:my-auto sm:max-h-[88dvh] sm:w-[min(42rem,calc(100vw-2rem))] sm:rounded-2xl',
        className,
      )}
    >
      <div className={cn('flex shrink-0 items-center justify-between gap-3 border-b border-linea py-2 pr-2 pl-5', tituloOculto && 'border-0 pb-0')}>
        <h2 id={id} className={cn('min-w-0 truncate font-bold', tituloOculto && 'sr-only')}>{titulo}</h2>
        <button type="button" onClick={() => dialogo.current?.close()} aria-label="Cerrar" className="ml-auto grid size-11 shrink-0 place-items-center rounded-full hover:bg-niebla">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-6">{children}</div>
      {pie && <div className="shrink-0 border-t border-linea bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">{pie}</div>}
    </dialog>
  )
}
