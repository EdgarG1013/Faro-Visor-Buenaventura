import { Link } from 'react-router'
import { ChevronRight, MapPin } from 'lucide-react'
import type { Reporte } from '@/types/database'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { haceCuanto, numeroCaso } from '@/lib/formato'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'

/** Fila de un reporte en las listas; lleva a su detalle. */
export function TarjetaReporte({ reporte, aviso, ruta }: { reporte: Reporte; aviso?: string; /** Destino al tocarla (por defecto, el detalle del ciudadano). */ ruta?: string }) {
  const categoria = categoriaPorValor(reporte.categoria)
  const Icono = categoria.icono
  return (
    <Link
      to={ruta ?? `/panel/reportes/${reporte.id_reporte}`}
      className="group flex items-center gap-4 rounded-xl border border-linea bg-white p-4 transition-colors hover:border-marea/40 sm:p-5"
    >
      <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-niebla text-marea sm:grid">
        <Icono className="size-5" strokeWidth={1.8} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{reporte.titulo || 'Reporte sin título'}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <InsigniaEstado estado={reporte.estado} className="text-xs" />
          <InsigniaPrioridad prioridad={reporte.prioridad} className="text-xs" />
        </div>
        <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-pizarra">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{reporte.direccion || 'Sin dirección'}</span>
        </p>
        <p className="mt-1 text-xs text-pizarra">
          {numeroCaso(reporte.id_reporte)}, {categoria.nombre.toLowerCase()}, {haceCuanto(reporte.fecha_creacion)}
        </p>
        {aviso && <p className="mt-2 text-sm font-semibold text-pacifico-700">{aviso}</p>}
      </div>
      <ChevronRight className="size-5 shrink-0 text-pizarra transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}
