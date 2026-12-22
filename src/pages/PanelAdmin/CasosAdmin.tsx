import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ClipboardList, Search, SearchX } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarCasos, listarEntidades } from '@/api/adminService'
import type { EstadoReporte, Prioridad } from '@/types/database'
import { ESTILO_ESTADO, ESTILO_PRIORIDAD } from '@/constants/estados'
import { CATEGORIAS } from '@/constants/reportes'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { formatearFecha, numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

const claseFiltro = 'h-10 w-full rounded-full border border-linea bg-white px-4 text-sm focus-visible:border-marea'

/**
 * Gestión de casos: todos los reportes con búsqueda y filtros por estado,
 * prioridad, categoría y entidad (como el panel anterior). Los filtros viven
 * en la URL para poder compartir o enlazar una vista ya filtrada.
 */
export function CasosAdmin() {
  useSeo({ titulo: 'Gestión de casos' })
  const casos = useConsulta(() => listarCasos(), [])
  const entidades = useConsulta(() => listarEntidades(), [])
  const [parametros, setParametros] = useSearchParams()
  const filtro = {
    q: parametros.get('q') ?? '',
    estado: parametros.get('estado') ?? '',
    prioridad: parametros.get('prioridad') ?? '',
    categoria: parametros.get('categoria') ?? '',
    entidad: parametros.get('entidad') ?? '',
  }
  const cambiar = (clave: keyof typeof filtro, valor: string) => {
    const p = new URLSearchParams(parametros)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParametros(p, { replace: true })
  }
  const hayFiltros = Object.values(filtro).some(Boolean)

  const visibles = useMemo(() => {
    const q = filtro.q.trim().toLowerCase()
    return (casos.datos ?? []).filter((c) => {
      if (filtro.estado && c.estado !== filtro.estado) return false
      if (filtro.prioridad && (c.prioridad ?? 'media') !== filtro.prioridad) return false
      if (filtro.categoria && categoriaPorValor(c.categoria).id !== filtro.categoria) return false
      if (filtro.entidad === 'sin' && c.id_entidad_asignada) return false
      if (filtro.entidad && filtro.entidad !== 'sin' && String(c.id_entidad_asignada) !== filtro.entidad) return false
      if (!q) return true
      return [c.titulo, c.descripcion, c.direccion, numeroCaso(c.id_reporte), String(c.id_reporte)].some((t) => t?.toLowerCase().includes(q))
    })
  }, [casos.datos, filtro.q, filtro.estado, filtro.prioridad, filtro.categoria, filtro.entidad])

  return (
    <div className="mx-auto max-w-7xl">
      <EncabezadoPagina titulo="Gestión de casos" descripcion="Revisa, prioriza y asigna los reportes a la entidad responsable." />

      {/* Filtros: una sola fila sobre la lista */}
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
        <label className="relative col-span-2 sm:col-span-3 lg:col-span-1">
          <span className="sr-only">Buscar casos</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input type="search" value={filtro.q} onChange={(e) => cambiar('q', e.target.value)} placeholder="Buscar por número, título o descripción" className={`${claseFiltro} pl-10`} />
        </label>
        <select aria-label="Estado" value={filtro.estado} onChange={(e) => cambiar('estado', e.target.value)} className={claseFiltro}>
          <option value="">Todos los estados</option>
          {(Object.keys(ESTILO_ESTADO) as EstadoReporte[]).map((e) => (
            <option key={e} value={e}>{ESTILO_ESTADO[e].etiqueta}</option>
          ))}
        </select>
        <select aria-label="Prioridad" value={filtro.prioridad} onChange={(e) => cambiar('prioridad', e.target.value)} className={claseFiltro}>
          <option value="">Todas las prioridades</option>
          {(Object.keys(ESTILO_PRIORIDAD) as Prioridad[]).map((p) => (
            <option key={p} value={p}>Prioridad {ESTILO_PRIORIDAD[p].etiqueta.toLowerCase()}</option>
          ))}
        </select>
        <select aria-label="Categoría" value={filtro.categoria} onChange={(e) => cambiar('categoria', e.target.value)} className={claseFiltro}>
          <option value="">Todas las categorías</option>
          {CATEGORIAS.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
        <select aria-label="Entidad asignada" value={filtro.entidad} onChange={(e) => cambiar('entidad', e.target.value)} className={claseFiltro}>
          <option value="">Todas las entidades</option>
          <option value="sin">Sin asignar</option>
          {(entidades.datos ?? []).map((e) => (
            <option key={e.id_entidad} value={e.id_entidad}>{e.nombre_entidad}</option>
          ))}
        </select>
      </div>

      {!casos.cargando && !casos.error && (
        <p className="mb-3 flex flex-wrap items-center gap-3 text-sm text-pizarra" aria-live="polite">
          {visibles.length === (casos.datos ?? []).length ? `${visibles.length} casos` : `${visibles.length} de ${(casos.datos ?? []).length} casos`}
          {hayFiltros && (
            <button type="button" onClick={() => setParametros({}, { replace: true })} className="font-semibold text-pacifico-700 hover:underline">
              Quitar filtros
            </button>
          )}
        </p>
      )}

      {casos.error ? (
        <ErrorCarga alReintentar={() => void casos.recargar()} texto="No pudimos cargar los casos." />
      ) : casos.cargando ? (
        <Esqueleto className="h-96" />
      ) : (casos.datos ?? []).length === 0 ? (
        <EstadoVacio icono={ClipboardList} titulo="Aún no hay casos" texto="Cuando la ciudadanía reporte problemas, aparecerán aquí para revisarlos y asignarlos." />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={SearchX}
          titulo="Ningún caso coincide con los filtros"
          texto="Prueba con otra búsqueda o quita algún filtro."
          accion={<button type="button" onClick={() => setParametros({}, { replace: true })} className={botonClases('contorno')}>Quitar filtros</button>}
        />
      ) : (
        <>
          {/* Escritorio: tabla densa */}
          <div className="hidden overflow-hidden rounded-xl border border-linea bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-linea bg-niebla/60 text-pizarra">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Caso</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Categoría</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Estado</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Prioridad</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Entidad</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {visibles.map((c) => (
                  <tr key={c.id_reporte} className="hover:bg-niebla/50">
                    <td className="max-w-80 px-4 py-3">
                      <Link to={`/panel/admin/casos/${c.id_reporte}`} className="block font-semibold hover:underline">
                        <span className="block truncate">{c.titulo || 'Reporte sin título'}</span>
                      </Link>
                      <span className="text-xs text-pizarra">{numeroCaso(c.id_reporte)}</span>
                    </td>
                    <td className="px-4 py-3 text-pizarra">{categoriaPorValor(c.categoria).nombre}</td>
                    <td className="px-4 py-3"><InsigniaEstado estado={c.estado} variante="detalle" className="text-xs" /></td>
                    <td className="px-4 py-3"><InsigniaPrioridad prioridad={c.prioridad} className="text-xs" /></td>
                    <td className="max-w-48 truncate px-4 py-3 text-pizarra">{c.entidad?.nombre_entidad ?? <span className="font-semibold text-amber-800">Sin asignar</span>}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-pizarra tabular-nums">{formatearFecha(c.fecha_creacion)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular y tableta: tarjetas */}
          <ul className="space-y-2 lg:hidden">
            {visibles.map((c) => (
              <li key={c.id_reporte}>
                <TarjetaReporte reporte={c} ruta={`/panel/admin/casos/${c.id_reporte}`} aviso={c.entidad?.nombre_entidad ? undefined : 'Sin entidad asignada'} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
