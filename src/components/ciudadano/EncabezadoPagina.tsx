import type { ReactNode } from 'react'

interface EncabezadoPaginaProps {
  titulo: string
  descripcion?: ReactNode
  acciones?: ReactNode
}

/**
 * Título de la página en pantallas medianas y grandes. En el celular el título
 * va en la barra superior, así que aquí solo queda la descripción.
 */
export function EncabezadoPagina({ titulo, descripcion, acciones }: EncabezadoPaginaProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="hidden font-display text-2xl font-bold md:block">{titulo}</h1>
        {descripcion && <p className="text-pizarra md:mt-1">{descripcion}</p>}
      </div>
      {acciones && <div className="flex shrink-0 flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}
