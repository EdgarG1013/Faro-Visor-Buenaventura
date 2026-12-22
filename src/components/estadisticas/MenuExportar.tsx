import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Download, FileSpreadsheet, Printer, Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MenuExportarProps {
  alExportarResumen: () => void
  alExportarCasos: () => void
}

/** Botón "Exportar" con las opciones: resumen y lista de casos en CSV, o imprimir / guardar como PDF. */
export function MenuExportar({ alExportarResumen, alExportarCasos }: MenuExportarProps) {
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!abierto) return
    const alClic = (e: PointerEvent) => !contenedor.current?.contains(e.target as Node) && setAbierto(false)
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false)
        boton.current?.focus()
      }
    }
    document.addEventListener('pointerdown', alClic)
    document.addEventListener('keydown', alTecla)
    contenedor.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', alClic)
      document.removeEventListener('keydown', alTecla)
    }
  }, [abierto])

  const elegir = (accion: () => void) => () => {
    setAbierto(false)
    accion()
  }
  const opciones = [
    { icono: FileSpreadsheet, titulo: 'Resumen en Excel (CSV)', texto: 'Cifras y datos de todas las gráficas', accion: alExportarResumen },
    { icono: Table2, titulo: 'Lista de casos (CSV)', texto: 'Un caso por fila, sin datos personales', accion: alExportarCasos },
    { icono: Printer, titulo: 'Imprimir o guardar PDF', texto: 'Las gráficas tal como se ven', accion: () => window.print() },
  ]

  return (
    <div ref={contenedor} className="relative print:hidden">
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={id}
        className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-marea/25 bg-white px-4 text-sm font-semibold hover:border-marea"
      >
        <Download className="size-4" aria-hidden />
        Exportar
        <ChevronDown className={cn('size-4 transition-transform', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && (
        <div
          id={id}
          role="menu"
          aria-label="Exportar estadísticas"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
            e.preventDefault()
            const items = [...(contenedor.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
            const actual = items.indexOf(document.activeElement as HTMLButtonElement)
            items[(actual + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
          }}
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-linea bg-white p-1.5 shadow-lg"
        >
          {opciones.map((o) => (
            <button key={o.titulo} type="button" role="menuitem" onClick={elegir(o.accion)} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-niebla focus-visible:bg-niebla">
              <o.icono className="mt-0.5 size-5 shrink-0 text-pacifico-700" strokeWidth={1.9} aria-hidden />
              <span>
                <span className="block text-sm font-semibold">{o.titulo}</span>
                <span className="block text-xs text-pizarra">{o.texto}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
