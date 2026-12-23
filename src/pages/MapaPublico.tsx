import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChevronDown, LoaderCircle, Megaphone } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { useSesion } from '@/hooks/useSesion'
import { useDestinoReportar } from '@/hooks/useDestinoReportar'
import { supabaseConfigurado } from '@/api/config'
import { GRUPOS, ORDEN_GRUPOS, grupoDe, type GrupoEstado } from '@/constants/estados'
import { CATEGORIAS } from '@/constants/reportes'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { MapaPuntos, type PuntoEnMapa } from '@/components/mapa/MapaPuntos'
import { ErrorCarga } from '@/components/panel/EstadoVacio'

const LEYENDA = CATEGORIAS.filter((c) => c.principal)
type Filtro = 'todos' | GrupoEstado

/**
 * Mapa público de reportes (sin iniciar sesión): todos los reportes de la
 * ciudad sin datos de quién los hizo. Los detalles completos y las
 * validaciones se abren en el mapa del panel, con sesión.
 */
export function MapaPublico() {
  useSeo({ titulo: 'Mapa de reportes', descripcion: 'Los problemas que la ciudadanía reportó en Buenaventura y en qué va cada uno.' })
  const { perfil } = useSesion()
  const destinoReportar = useDestinoReportar()
  const consulta = useConsulta(async () => {
    if (!supabaseConfigurado) return []
    const { listarPuntosMapa } = await import('@/api/reporteService')
    return listarPuntosMapa()
  }, [])
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [leyenda, setLeyenda] = useState(false)

  const todos = useMemo(() => (consulta.datos ?? []).filter((p) => Number.isFinite(Number(p.ubicacion_lat)) && Number.isFinite(Number(p.ubicacion_lng))), [consulta.datos])
  const conteo = (g: Filtro) => (g === 'todos' ? todos.length : todos.filter((p) => grupoDe(p.estado) === g).length)

  const puntos = useMemo<PuntoEnMapa[]>(() => {
    // Con sesión, el detalle se abre en el mapa de su panel; sin sesión, primero inicia sesión
    const enlace = (id: number) => {
      if (!perfil) return { enlace: '/iniciar-sesion', textoEnlace: 'Inicia sesión para ver detalles y validar', estadoEnlace: { desde: `/panel/mapa?reporte=${id}` } }
      if (perfil.rol === 'ciudadano') return { enlace: `/panel/mapa?reporte=${id}`, textoEnlace: 'Ver detalles y validar' }
      if (perfil.rol === 'entidad') return { enlace: '/panel/entidad/mapa', textoEnlace: 'Ir a mi panel' }
      return { enlace: `/panel/admin/casos/${id}`, textoEnlace: 'Ver caso' }
    }
    return todos
      .filter((p) => filtro === 'todos' || grupoDe(p.estado) === filtro)
      .map((p) => {
        const categoria = categoriaPorValor(p.categoria)
        return {
          id: p.id_reporte,
          lat: Number(p.ubicacion_lat),
          lng: Number(p.ubicacion_lng),
          titulo: p.titulo ?? 'Reporte',
          estado: p.estado,
          color: categoria.color,
          categoria: categoria.nombre,
          descripcion: p.descripcion ?? null,
          validaciones: p.validaciones ?? 0,
          ...enlace(p.id_reporte),
        }
      })
  }, [todos, filtro, perfil])

  return (
    <div className="flex min-h-svh flex-col">
      <BarraNavegacion />
      <main className="relative isolate h-[calc(100svh-5rem-1px)] bg-niebla">
        {consulta.error ? (
          <div className="mx-auto max-w-xl p-6">
            <ErrorCarga alReintentar={() => void consulta.recargar()} texto="No pudimos cargar el mapa de reportes." />
          </div>
        ) : (
          <MapaPuntos puntos={puntos} className="size-full" posicionZoom="bottomright" />
        )}

        {/* Título y filtro por estado */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] sm:right-auto sm:max-w-md">
          <div className="pointer-events-auto rounded-2xl bg-white/95 p-4 shadow-md backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-xl font-bold">Mapa de reportes</h1>
              {consulta.cargando && <LoaderCircle className="size-5 animate-spin text-marea motion-reduce:animate-none" aria-label="Cargando reportes" />}
            </div>
            <p className="mt-0.5 text-sm text-pizarra">{consulta.cargando ? 'Cargando los reportes de Buenaventura…' : `${todos.length} reportes en Buenaventura. Nadie ve quién los hizo.`}</p>
            <div role="group" aria-label="Filtrar por estado" className="mt-3 flex flex-wrap gap-1.5">
              {(['todos', ...ORDEN_GRUPOS] as Filtro[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={filtro === g}
                  onClick={() => setFiltro(g)}
                  className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors', filtro === g ? 'border-marea bg-marea text-white' : 'border-linea bg-white text-pizarra hover:text-marea')}
                >
                  {g !== 'todos' && <span className="size-2 rounded-full" style={{ background: GRUPOS[g].punto }} aria-hidden />}
                  {g === 'todos' ? 'Todos' : GRUPOS[g].filtro}
                  {!consulta.cargando && <span className={cn('tabular-nums', filtro === g ? 'text-white/80' : 'text-pizarra/80')}>{conteo(g)}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Llamado a reportar */}
        <Link to={destinoReportar} className={botonClases('haz', 'absolute right-3 bottom-24 z-[1000] shadow-lg sm:bottom-auto sm:top-3')}>
          <Megaphone className="size-4" aria-hidden />
          {perfil?.rol === 'ciudadano' ? 'Hacer un reporte' : '¿Viste un problema? Repórtalo'}
        </Link>

        {/* Leyenda por categoría */}
        <div className="absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-5rem)] rounded-2xl bg-white/95 shadow-md backdrop-blur">
          <button type="button" onClick={() => setLeyenda((v) => !v)} aria-expanded={leyenda} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm font-semibold sm:hidden">
            Categorías
            <ChevronDown className={cn('size-4 transition-transform', leyenda && 'rotate-180')} aria-hidden />
          </button>
          <ul className={cn('gap-x-4 gap-y-1.5 px-4 pb-3 text-sm sm:grid sm:grid-cols-2 sm:pt-3', leyenda ? 'grid' : 'hidden')} aria-label="Colores por categoría">
            {LEYENDA.map((c) => (
              <li key={c.id} className="flex items-center gap-2 whitespace-nowrap">
                <span className="size-3 shrink-0 rounded-full border-2 border-white shadow" style={{ background: c.color }} aria-hidden />
                {c.nombre}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  )
}
