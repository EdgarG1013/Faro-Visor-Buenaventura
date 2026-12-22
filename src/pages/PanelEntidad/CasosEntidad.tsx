import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ClipboardList, Search, SearchX } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'
import type { EstadoReporte, Prioridad } from '@/types/database'
import { ESTILO_ESTADO, ESTILO_PRIORIDAD } from '@/constants/estados'
import { CATEGORIAS } from '@/constants/reportes'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { formatearFecha, haceCuanto, numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { avisoRespuesta, useBandeja } from '@/components/entidad/contexto'

const claseFiltro = 'h-10 w-full rounded-full border border-linea bg-white px-4 text-sm focus-visible:border-marea'

/** Gestión de casos de la entidad: sus casos asignados, con búsqueda y filtros en la URL. */
export function CasosEntidad() {
  useSeo({ titulo: 'Gestión de casos' })
  const bandeja = useBandeja()
  const [parametros, setParametros] = useSearchParams()
  const filtro = {
    q: parametros.get('q') ?? '',
    estado: parametros.get('estado') ?? '',
    prioridad: parametros.get('prioridad') ?? '',
    categoria: parametros.get('categoria') ?? '',
  }
  const cambiar = (clave: keyof typeof filtro, valor: string) => {
    const p = new URLSearchParams(parametros)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParametros(p, { replace: true })
  }
  const hayFiltros = Object.values(filtro).some(Boolean)
  const lista = bandeja.datos ?? []
  // Solo las categorías que de verdad tiene la entidad
  const categorias = CATEGORIAS.filter((cat) => lista.some((c) => categoriaPorValor(c.categoria).id === cat.id))

  const visibles = useMemo(() => {
    const q = filtro.q.trim().toLowerCase()
    return (bandeja.datos ?? []).filter((c) => {
      if (filtro.estado && c.estado !== filtro.estado) return false
      if (filtro.prioridad && (c.prioridad ?? 'media') !== filtro.prioridad) return false
      if (filtro.categoria && categoriaPorValor(c.categoria).id !== filtro.categoria) return false
      if (!q) return true
      const ciudadano = [c.usuario?.nombre, c.usuario?.apellido].filter(Boolean).join(' ')
      return [c.titulo, c.descripcion, c.direccion, ciudadano, numeroCaso(c.id_reporte), String(c.id_reporte)].some((t) => t?.toLowerCase().includes(q))
    })
  }, [bandeja.datos, filtro.q, filtro.estado, filtro.prioridad, filtro.categoria])

  return (
    <div className="mx-auto max-w-7xl">
      <EncabezadoPagina titulo="Gestión de casos" descripcion="Los reportes que la administración asignó a tu entidad." />

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative col-span-2 sm:col-span-3 lg:col-span-1">
          <span className="sr-only">Buscar casos</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input type="search" value={filtro.q} onChange={(e) => cambiar('q', e.target.value)} placeholder="Buscar por número, título, descripción o ciudadano" className={`${claseFiltro} pl-10`} />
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
        <select aria-label="Categoría" value={filtro.categoria} onChange={(e) => cambiar('categoria', e.target.value)} className={`${claseFiltro} col-span-2 sm:col-span-1`}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {!bandeja.cargando && !bandeja.error && lista.length > 0 && (
        <p className="mb-3 flex flex-wrap items-center gap-3 text-sm text-pizarra" aria-live="polite">
          {visibles.length === lista.length ? `${visibles.length} casos` : `${visibles.length} de ${lista.length} casos`}
          {hayFiltros && (
            <button type="button" onClick={() => setParametros({}, { replace: true })} className="font-semibold text-pacifico-700 hover:underline">
              Quitar filtros
            </button>
          )}
        </p>
      )}

      {bandeja.error ? (
        <ErrorCarga alReintentar={() => void bandeja.recargar()} texto="No pudimos cargar tus casos." />
      ) : bandeja.cargando ? (
        <Esqueleto className="h-96" />
      ) : lista.length === 0 ? (
        <EstadoVacio icono={ClipboardList} titulo="Aún no tienes casos asignados" texto="Cuando la administración asigne un reporte a tu entidad, aparecerá aquí y te llegará una notificación." />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={SearchX}
          titulo="Ningún caso coincide con los filtros"
          texto="Prueba con otra búsqueda o quita algún filtro."
          accion={<button type="button" onClick={() => setParametros({}, { replace: true })} className={botonClases('contorno')}>Quitar filtros</button>}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-linea bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-linea bg-niebla/60 text-pizarra">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Caso</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Categoría</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Ciudadano</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Estado</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Prioridad</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Respuesta</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {visibles.map((c) => (
                  <tr key={c.id_reporte} className="hover:bg-niebla/50">
                    <td className="max-w-72 px-4 py-3">
                      <Link to={`/panel/entidad/casos/${c.id_reporte}`} className="block font-semibold hover:underline">
                        <span className="block truncate">{c.titulo || 'Reporte sin título'}</span>
                      </Link>
                      <span className="text-xs text-pizarra">{numeroCaso(c.id_reporte)}</span>
                    </td>
                    <td className="px-4 py-3 text-pizarra">{categoriaPorValor(c.categoria).nombre}</td>
                    <td className="max-w-40 truncate px-4 py-3 text-pizarra">{[c.usuario?.nombre, c.usuario?.apellido].filter(Boolean).join(' ') || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap"><InsigniaEstado estado={c.estado} variante="detalle" className="text-xs" /></td>
                    <td className="px-4 py-3 whitespace-nowrap"><InsigniaPrioridad prioridad={c.prioridad} className="text-xs" /></td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {c.esperaRespuesta ? (
                        <Link to={`/panel/entidad/casos/${c.id_reporte}?responder=1`} className="font-semibold text-amber-800 hover:underline">
                          {c.ultima?.deCiudadano ? 'El ciudadano escribió' : 'Por responder'}
                        </Link>
                      ) : (
                        <span className="text-pizarra">{c.ultima ? haceCuanto(c.ultima.fecha) : '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-pizarra tabular-nums">{formatearFecha(c.fecha_creacion)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2 lg:hidden">
            {visibles.map((c) => (
              <li key={c.id_reporte}>
                <TarjetaReporte reporte={c} ruta={`/panel/entidad/casos/${c.id_reporte}`} aviso={avisoRespuesta(c)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
