import { Link, useSearchParams } from 'react-router'
import { Calendar, CheckCircle2, MessageSquareReply, UserRound } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'
import { grupoDe, type GrupoEstado } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { formatearFecha, haceCuanto, numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { avisoRespuesta, useBandeja } from '@/components/entidad/contexto'
import type { CasoEntidad } from '@/api/entidadService'

const FILTROS = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'por_responder', etiqueta: 'Por responder' },
  { id: 'pendiente', etiqueta: 'Pendientes' },
  { id: 'en_progreso', etiqueta: 'En proceso' },
  { id: 'resuelto', etiqueta: 'Resueltos' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

/**
 * Responder casos (como en la plataforma anterior): lista de los casos
 * asignados con su botón "Responder" y filtro por estado. Los que esperan
 * respuesta van primero.
 */
export function RespuestasEntidad() {
  useSeo({ titulo: 'Respuestas' })
  const bandeja = useBandeja()
  const [parametros, setParametros] = useSearchParams()
  const valor = parametros.get('estado') as Filtro | null
  const filtro: Filtro = valor && FILTROS.some((f) => f.id === valor) ? valor : 'todos'

  const lista = bandeja.datos ?? []
  const pasa = (c: CasoEntidad, f: Filtro) => (f === 'todos' ? true : f === 'por_responder' ? c.esperaRespuesta : grupoDe(c.estado) === (f as GrupoEstado))
  const visibles = lista
    .filter((c) => pasa(c, filtro))
    // Primero lo que espera respuesta (lo más antiguo arriba); luego lo demás, lo más reciente primero
    .sort((a, b) => {
      if (a.esperaRespuesta !== b.esperaRespuesta) return a.esperaRespuesta ? -1 : 1
      const fa = new Date(a.ultima?.fecha ?? a.fecha_creacion).getTime()
      const fb = new Date(b.ultima?.fecha ?? b.fecha_creacion).getTime()
      return a.esperaRespuesta ? fa - fb : fb - fa
    })

  return (
    <div className="mx-auto max-w-4xl">
      {/* Cabecera con el filtro, como el panel anterior */}
      <header className="mb-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold">
          <MessageSquareReply className="size-6 text-pacifico-700" strokeWidth={1.9} aria-hidden />
          Responder casos
        </h1>
        <p className="mt-1 text-pizarra">Responde a la ciudadanía con un oficio institucional en PDF o con un mensaje, y actualiza el estado de tus casos.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-linea pt-4">
          <label htmlFor="filtro-estado" className="text-sm font-semibold">Filtrar por estado:</label>
          <select
            id="filtro-estado"
            value={filtro}
            onChange={(e) => setParametros(e.target.value === 'todos' ? {} : { estado: e.target.value }, { replace: true })}
            className="h-10 w-full rounded-full border border-linea bg-white px-4 text-sm focus-visible:border-marea sm:w-64"
          >
            {FILTROS.map((f) => (
              <option key={f.id} value={f.id}>{bandeja.cargando ? f.etiqueta : `${f.etiqueta} (${lista.filter((c) => pasa(c, f.id)).length})`}</option>
            ))}
          </select>
        </div>
      </header>

      {bandeja.error ? (
        <ErrorCarga alReintentar={() => void bandeja.recargar()} texto="No pudimos cargar tus casos." />
      ) : bandeja.cargando ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-40" />)}</div>
      ) : visibles.length === 0 ? (
        filtro === 'por_responder' ? (
          <EstadoVacio icono={CheckCircle2} titulo="No hay casos por responder" texto="Respondiste todos tus casos abiertos. Cuando llegue uno nuevo o el ciudadano escriba, aparecerá aquí." />
        ) : (
          <EstadoVacio icono={MessageSquareReply} titulo="No hay casos para responder" texto={lista.length ? 'Ningún caso tiene este estado.' : 'Los casos que la administración asigne a tu entidad aparecerán aquí.'} />
        )
      ) : (
        <ul className="space-y-3">
          {visibles.map((c) => (
            <TarjetaResponder key={c.id_reporte} caso={c} />
          ))}
        </ul>
      )}
    </div>
  )
}

function TarjetaResponder({ caso: c }: { caso: CasoEntidad }) {
  const categoria = categoriaPorValor(c.categoria)
  const ciudadano = [c.usuario?.nombre, c.usuario?.apellido].filter(Boolean).join(' ') || 'Ciudadano'
  const aviso = avisoRespuesta(c)
  return (
    <li className={cn('rounded-xl border bg-white p-5 transition-shadow hover:shadow-md sm:p-6', c.esperaRespuesta ? 'border-haz/60' : 'border-linea')}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-pizarra">#{numeroCaso(c.id_reporte)}</span>
            <InsigniaEstado estado={c.estado} className="text-xs" />
            <InsigniaPrioridad prioridad={c.prioridad} className="text-xs" />
            <span className="inline-flex items-center gap-1 rounded-full border border-pacifico/30 bg-pacifico-50 px-2 py-0.5 text-xs font-semibold text-pacifico-900">
              <categoria.icono className="size-3.5" aria-hidden />
              {categoria.nombre}
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold">
              <Link to={`/panel/entidad/casos/${c.id_reporte}`} className="hover:underline">{c.titulo || 'Reporte sin título'}</Link>
            </h2>
            {c.descripcion && <p className="mt-1 line-clamp-2 text-sm text-pizarra">{c.descripcion}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-linea pt-3 text-sm text-pizarra">
            <span className="inline-flex items-center gap-1.5"><UserRound className="size-4" aria-hidden />{ciudadano}</span>
            <span className="inline-flex items-center gap-1.5"><Calendar className="size-4" aria-hidden />{formatearFecha(c.fecha_creacion)}</span>
            {aviso ? <span className="font-semibold text-amber-800">{aviso}</span> : c.ultima && <span>Respondiste {haceCuanto(c.ultima.fecha)}</span>}
          </div>
        </div>
        <Link to={`/panel/entidad/respuestas/${c.id_reporte}`} className={botonClases(c.esperaRespuesta ? 'marea' : 'contorno', 'w-full shrink-0 sm:w-auto')}>
          <MessageSquareReply className="size-4" aria-hidden />
          Responder
        </Link>
      </div>
    </li>
  )
}
