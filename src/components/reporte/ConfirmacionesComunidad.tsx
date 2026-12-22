import { BadgeCheck, UsersRound } from 'lucide-react'
import type { ConfirmacionComunidad } from '@/api/validacionService'
import { obtenerDetallePublico } from '@/api/validacionService'
import { useConsulta } from '@/hooks/useConsulta'
import { haceCuanto } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { comoAdjuntos } from '@/lib/evidencias'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'

/** Lista de confirmaciones de otros ciudadanos (anónimas), con sus fotos y videos. */
export function ListaConfirmaciones({ comunidad, idReporte }: { comunidad: ConfirmacionComunidad[]; idReporte: number }) {
  if (!comunidad.length) return null
  return (
    <ol className="space-y-3">
      {comunidad.map((c, i) => (
        <li key={`${c.fecha}-${i}`} className={cn('rounded-xl border p-4', c.propia ? 'border-pacifico/40 bg-pacifico-50' : 'border-linea bg-white')}>
          <p className="flex items-center justify-between gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BadgeCheck className="size-4 text-pacifico-700" aria-hidden />
              {c.propia ? 'Tú' : 'Un vecino'} confirmó el reporte
            </span>
            <time dateTime={c.fecha} className="shrink-0 text-xs text-pizarra">{haceCuanto(c.fecha)}</time>
          </p>
          {c.comentario && <p className="mt-2 text-sm whitespace-pre-line">“{c.comentario}”</p>}
          {c.evidencias.length > 0 && (
            <div className="mt-3">
              <GaleriaEvidencias adjuntos={comoAdjuntos(c.evidencias, idReporte)} />
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

/**
 * Sección "Confirmaciones de la comunidad" para el detalle del reporte (dueño,
 * administración y entidad). No se muestra si nadie lo ha confirmado o si la
 * base aún no tiene la migración 5.
 */
export function SeccionConfirmaciones({ idReporte }: { idReporte: number }) {
  const { datos } = useConsulta(() => obtenerDetallePublico(idReporte).catch(() => null), [idReporte])
  if (!datos || datos.validaciones === 0) return null
  return (
    <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold">
        <UsersRound className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
        Confirmaciones de la comunidad
        <span className="rounded-full bg-pacifico-50 px-2 py-0.5 text-xs font-bold text-pacifico-900">{datos.validaciones}</span>
      </h2>
      <p className="mt-1 text-sm text-pizarra">
        {datos.validaciones === 1 ? 'Otra persona confirmó' : `${datos.validaciones} personas confirmaron`} que el problema existe. Sus nombres no se muestran.
      </p>
      <div className="mt-4">
        <ListaConfirmaciones comunidad={datos.comunidad} idReporte={idReporte} />
      </div>
    </section>
  )
}
