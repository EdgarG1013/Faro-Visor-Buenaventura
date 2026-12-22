import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ListChecks, Plus, Search, SearchX } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarMisReportes } from '@/api/reporteService'
import { GRUPOS, ORDEN_GRUPOS, grupoDe, type GrupoEstado } from '@/constants/estados'
import { numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { cn } from '@/lib/utils'
import { EncabezadoPagina } from '@/components/ciudadano/EncabezadoPagina'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/ciudadano/EstadoVacio'

/** Mismos filtros de la plataforma anterior: Todos, Pendientes, En progreso y Resueltos. */
type Filtro = 'todos' | GrupoEstado
const FILTROS: { id: Filtro; etiqueta: string }[] = [{ id: 'todos', etiqueta: 'Todos' }, ...ORDEN_GRUPOS.map((g) => ({ id: g, etiqueta: GRUPOS[g].filtro }))]

export function MisReportes() {
  useSeo({ titulo: 'Mis reportes' })
  const { usuario } = useSesion()
  const id = usuario!.id
  const { datos, cargando, error, recargar } = useConsulta(() => listarMisReportes(id), [id])
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busqueda, setBusqueda] = useState('')

  const lista = useMemo(() => datos ?? [], [datos])
  const conteos = useMemo(() => {
    const c: Record<Filtro, number> = { todos: lista.length, pendiente: 0, en_progreso: 0, resuelto: 0 }
    lista.forEach((r) => c[grupoDe(r.estado)]++)
    return c
  }, [lista])

  const visibles = lista.filter((r) => {
    if (filtro !== 'todos' && grupoDe(r.estado) !== filtro) return false
    const q = busqueda.trim().toLowerCase()
    if (!q) return true
    return [r.titulo, r.direccion, r.categoria, numeroCaso(r.id_reporte)].some((t) => t?.toLowerCase().includes(q))
  })

  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo="Mis reportes"
        descripcion="Todos los problemas que has reportado y en qué estado va cada uno."
        acciones={
          <Link to="/panel/reportes/nuevo" className={botonClases('marea', 'hidden md:inline-flex')}>
            <Plus className="size-5" aria-hidden />
            Nuevo reporte
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filtrar por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id)}
              aria-pressed={filtro === f.id}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                filtro === f.id ? 'border-marea bg-marea text-white' : 'border-linea bg-white text-pizarra hover:border-marea/40 hover:text-marea',
              )}
            >
              {f.etiqueta}
              {!cargando && <span className={cn('ml-1.5', filtro === f.id ? 'text-white/80' : 'text-pizarra/80')}>{conteos[f.id]}</span>}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Buscar en mis reportes</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por título, lugar o caso"
            className="h-11 w-full rounded-full border border-linea bg-white pr-4 pl-10 text-sm placeholder:text-pizarra/80 focus-visible:border-marea"
          />
        </label>
      </div>

      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar tus reportes." />
      ) : cargando ? (
        <div className="space-y-2" aria-busy>
          {[0, 1, 2].map((i) => (
            <Esqueleto key={i} className="h-24" />
          ))}
        </div>
      ) : lista.length === 0 ? (
        <EstadoVacio
          icono={ListChecks}
          titulo="Todavía no has hecho reportes"
          texto="Cuando veas una luminaria apagada, un hueco o basura acumulada, repórtalo con una foto y el punto en el mapa."
          accion={
            <Link to="/panel/reportes/nuevo" className={botonClases('marea')}>
              <Plus className="size-5" aria-hidden />
              Hacer mi primer reporte
            </Link>
          }
        />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={SearchX}
          titulo="Ningún reporte coincide"
          texto="Prueba con otra palabra o cambia el filtro de estado."
          accion={
            <button type="button" onClick={() => { setBusqueda(''); setFiltro('todos') }} className={botonClases('contorno')}>
              Ver todos los reportes
            </button>
          }
        />
      ) : (
        <ul className="space-y-2">
          {visibles.map((r) => (
            <li key={r.id_reporte}>
              <TarjetaReporte reporte={r} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
