import { AlertTriangle, CheckCircle2, FilePlus2, History, Pencil, RefreshCw, Trash2, UserRound } from 'lucide-react'
import type { CamposModificados, RegistroAuditoria } from '@/types/database'
import { useSesion } from '@/hooks/useSesion'
import { prepararHistorial, type EventoHistorial } from '@/lib/historial'
import { ESTILO_ESTADO } from '@/constants/estados'
import { formatearFechaHora } from '@/lib/formato'
import { cn } from '@/lib/utils'

const NOMBRE_CAMPO: Record<string, string> = {
  titulo: 'Título',
  descripcion: 'Descripción',
  categoria: 'Categoría',
  direccion: 'Dirección',
  ubicacion_lat: 'Latitud',
  ubicacion_lng: 'Longitud',
  estado: 'Estado',
  prioridad: 'Prioridad',
  id_entidad_asignada: 'Entidad asignada',
  fecha_cierre: 'Fecha de cierre',
  observaciones_cierre: 'Observaciones de cierre',
  nota_admin: 'Nota del administrador',
  foto_evidencia: 'Evidencia',
  evidencias: 'Evidencias',
}

/** Nombres de entidades conocidas, para no mostrar solo su número. */
type NombresEntidad = Record<number, string>

function mostrarValor(campo: string, valor: unknown, entidades: NombresEntidad = {}): string {
  if (valor === null || valor === undefined || valor === '') return '(vacío)'
  if (campo === 'id_entidad_asignada' && typeof valor === 'number') return entidades[valor] ?? `Entidad #${valor}`
  if (campo === 'estado' && typeof valor === 'string') return ESTILO_ESTADO[valor as keyof typeof ESTILO_ESTADO]?.etiqueta ?? valor
  if ((campo === 'ubicacion_lat' || campo === 'ubicacion_lng') && typeof valor === 'number') return valor.toFixed(5)
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return formatearFechaHora(valor)
  return String(valor)
}

/** Título, ícono y colores de cada evento, con la misma lógica de la plataforma anterior. */
function describir(r: EventoHistorial) {
  const estado = r.cambios.estado
  if (r.accion === 'crear') return { titulo: 'Reporte creado', Icono: FilePlus2, tono: 'border-blue-200 bg-blue-50', icono: 'text-blue-700' }
  if (r.accion === 'eliminar') return { titulo: 'Reporte eliminado', Icono: Trash2, tono: 'border-red-200 bg-red-50', icono: 'text-red-700' }
  if (estado) {
    if (estado.nuevo === 'cerrado' || estado.nuevo === 'cerrado y aprobado') return { titulo: 'Caso resuelto', Icono: CheckCircle2, tono: 'border-emerald-200 bg-emerald-50', icono: 'text-emerald-700' }
    if (estado.nuevo === 'en revisión' && (estado.anterior === 'cerrado' || estado.anterior === 'cerrado y aprobado'))
      return { titulo: 'Caso reabierto', Icono: AlertTriangle, tono: 'border-orange-200 bg-orange-50', icono: 'text-orange-700' }
    return { titulo: 'Cambio de estado', Icono: RefreshCw, tono: 'border-indigo-200 bg-indigo-50', icono: 'text-indigo-700' }
  }
  return { titulo: 'Reporte editado', Icono: Pencil, tono: 'border-amber-200 bg-amber-50', icono: 'text-amber-700' }
}

function Cambios({ campos, entidades }: { campos: CamposModificados; entidades?: NombresEntidad }) {
  return (
    <ul className="mt-3 space-y-2 rounded-lg bg-white/70 p-3 text-sm">
      {Object.entries(campos).map(([campo, { anterior, nuevo }]) => (
        <li key={campo} className="min-w-0">
          <span className="font-semibold">{NOMBRE_CAMPO[campo] ?? campo.replace(/_/g, ' ')}:</span>{' '}
          {campo === 'foto_evidencia' ? (
            <span className="text-pizarra">{anterior && !nuevo ? 'se eliminó una foto' : !anterior && nuevo ? 'se agregó una foto' : 'se actualizó la foto principal'}</span>
          ) : campo === 'evidencias' ? (
            <span className="text-pizarra">{mostrarValor(campo, nuevo)}</span>
          ) : (
            <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
              <span className="rounded bg-niebla px-1.5 py-0.5 break-all text-pizarra line-through decoration-pizarra/40">{mostrarValor(campo, anterior, entidades)}</span>
              <span aria-label="cambió a" className="text-pizarra">→</span>
              <span className="rounded bg-marea/10 px-1.5 py-0.5 font-medium break-all">{mostrarValor(campo, nuevo, entidades)}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Historial de auditoría del reporte: qué pasó, quién lo hizo, cuándo y qué cambió. */
export function HistorialReporte({ registros: crudos, entidades }: { registros: RegistroAuditoria[]; entidades?: NombresEntidad }) {
  const { usuario } = useSesion()
  const registros = prepararHistorial(crudos)
  if (registros.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center text-pizarra">
        <History className="size-10 opacity-30" aria-hidden />
        <p className="mt-3">Este caso todavía no tiene movimientos registrados.</p>
      </div>
    )
  }
  return (
    <ol className="space-y-3">
      {registros.map((r) => {
        const { titulo, Icono, tono, icono } = describir(r)
        const autor = r.id_usuario === usuario?.id ? 'Tú' : r.usuario ? [r.usuario.nombre, r.usuario.apellido].filter(Boolean).join(' ') || null : null
        const campos = Object.keys(r.cambios).length ? r.cambios : null
        return (
          <li key={r.id_auditoria} className={cn('flex gap-3 rounded-xl border p-4', tono)}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-current/20 bg-white">
              <Icono className={cn('size-5', icono)} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                <p className="font-bold">{titulo}</p>
                <time dateTime={r.fecha_accion} className="shrink-0 text-sm text-pizarra">{formatearFechaHora(r.fecha_accion)}</time>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-pizarra">
                <UserRound className="size-3.5" aria-hidden />
                {autor ?? <span className="italic">Sistema</span>}
              </p>
              {r.razon && <p className="mt-2 text-sm"><span className="font-semibold">Motivo:</span> {r.razon}</p>}
              {campos && <Cambios campos={campos} entidades={entidades} />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
