import { useSearchParams } from 'react-router'
import { CheckCircle2, MessageSquareReply } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'
import { haceCuanto } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { avisoRespuesta, useBandeja } from '@/components/entidad/contexto'

const FILTROS = [
  { id: 'pendientes', etiqueta: 'Por responder' },
  { id: 'respondidos', etiqueta: 'Respondidos' },
  { id: 'todos', etiqueta: 'Todos' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

/**
 * Respuestas: los casos que esperan a la entidad primero. Responder se hace en
 * el detalle del caso (el formulario se abre listo para escribir).
 */
export function RespuestasEntidad() {
  useSeo({ titulo: 'Respuestas' })
  const bandeja = useBandeja()
  const [parametros, setParametros] = useSearchParams()
  const valor = parametros.get('ver') as Filtro | null
  const filtro: Filtro = valor && FILTROS.some((f) => f.id === valor) ? valor : 'pendientes'

  const lista = bandeja.datos ?? []
  const conteo = {
    pendientes: lista.filter((c) => c.esperaRespuesta).length,
    respondidos: lista.filter((c) => !c.esperaRespuesta && c.ultima).length,
    todos: lista.length,
  }
  const visibles = lista
    .filter((c) => (filtro === 'pendientes' ? c.esperaRespuesta : filtro === 'respondidos' ? !c.esperaRespuesta && c.ultima : true))
    // Lo más antiguo sin respuesta primero; lo respondido, lo más reciente primero
    .sort((a, b) =>
      filtro === 'pendientes'
        ? new Date(a.ultima?.fecha ?? a.fecha_creacion).getTime() - new Date(b.ultima?.fecha ?? b.fecha_creacion).getTime()
        : new Date(b.ultima?.fecha ?? b.fecha_creacion).getTime() - new Date(a.ultima?.fecha ?? a.fecha_creacion).getTime(),
    )

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina titulo="Respuestas" descripcion="Responde a la ciudadanía y actualiza el estado de tus casos. Cada respuesta le llega al ciudadano por notificación y correo." />

      <div role="group" aria-label="Mostrar" className="mb-5 grid grid-cols-3 gap-1 rounded-full border border-linea bg-white p-1 sm:inline-flex">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filtro === f.id}
            onClick={() => setParametros(f.id === 'pendientes' ? {} : { ver: f.id }, { replace: true })}
            className={cn('rounded-full px-2 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4', filtro === f.id ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}
          >
            {f.etiqueta}
            {!bandeja.cargando && <span className={cn('ml-1.5 tabular-nums', filtro === f.id ? 'text-white/80' : 'text-pizarra/80')}>{conteo[f.id]}</span>}
          </button>
        ))}
      </div>

      {bandeja.error ? (
        <ErrorCarga alReintentar={() => void bandeja.recargar()} texto="No pudimos cargar tus casos." />
      ) : bandeja.cargando ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-28" />)}</div>
      ) : visibles.length === 0 ? (
        filtro === 'pendientes' ? (
          <EstadoVacio icono={CheckCircle2} titulo="No hay casos por responder" texto={lista.length ? 'Respondiste todos tus casos abiertos. Cuando llegue uno nuevo o el ciudadano escriba, aparecerá aquí.' : 'Cuando la administración te asigne casos, aparecerán aquí.'} />
        ) : (
          <EstadoVacio icono={MessageSquareReply} titulo="Aún no has respondido casos" texto="Tus respuestas a la ciudadanía aparecerán aquí." />
        )
      ) : (
        <ul className="space-y-2">
          {visibles.map((c) => (
            <li key={c.id_reporte}>
              <TarjetaReporte
                reporte={c}
                ruta={`/panel/entidad/casos/${c.id_reporte}${c.esperaRespuesta ? '?responder=1' : '?pestana=respuestas'}`}
                aviso={avisoRespuesta(c) ?? (c.ultima ? `Respondiste ${haceCuanto(c.ultima.fecha)}` : undefined)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
