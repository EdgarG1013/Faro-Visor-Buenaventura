import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ChevronDown, LoaderCircle, Maximize, Minimize } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { listarPuntosMapa } from '@/api/reporteService'
import { GRUPOS, ORDEN_GRUPOS, grupoDe, type GrupoEstado } from '@/constants/estados'
import { CATEGORIAS } from '@/constants/reportes'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { cn } from '@/lib/utils'
import { MapaPuntos, type PuntoEnMapa } from '@/components/mapa/MapaPuntos'
import { ErrorCarga } from '@/components/panel/EstadoVacio'
import { Ventana } from '@/components/panel/Ventana'
import { FichaReportePublico } from './FichaReportePublico'

type Alcance = 'mios' | 'todos'
type FiltroEstado = 'todos' | GrupoEstado

const LEYENDA = CATEGORIAS.filter((c) => c.principal)

interface MapaReportesProps {
  /** `ciudadano`: elige entre sus reportes y toda la ciudad; solo los propios enlazan al detalle. `admin`: toda la ciudad, todos enlazan. */
  modo: 'ciudadano' | 'admin' | 'entidad'
  /** Con `modo="entidad"`: solo los casos asignados a esta entidad. */
  idEntidad?: number
}

/**
 * Mapa a pantalla completa dentro del panel (todo el alto, menos la barra
 * lateral o la barra superior y las pestañas). Tiene un botón para pasar a
 * pantalla completa real; donde el navegador no lo permite (p. ej. iPhone),
 * se simula ocupando toda la ventana.
 */
export function MapaReportes({ modo, idEntidad }: MapaReportesProps) {
  const { usuario } = useSesion()
  const esAdmin = modo === 'admin'
  const esEntidad = modo === 'entidad'
  const { datos, cargando, error, recargar } = useConsulta(() => listarPuntosMapa(usuario?.id), [usuario?.id])
  const [alcance, setAlcance] = useState<Alcance>(modo === 'ciudadano' && !new URLSearchParams(window.location.search).has('reporte') ? 'mios' : 'todos')
  const [filtro, setFiltro] = useState<FiltroEstado>('todos')
  const [leyendaAbierta, setLeyendaAbierta] = useState(false)
  // Ficha del reporte abierta desde el mapa (panel ciudadano)
  const [parametros, setParametros] = useSearchParams()
  const [ficha, setFichaEstado] = useState<number | null>(() => (modo === 'ciudadano' && Number(parametros.get('reporte'))) || null)
  const setFicha = (id: number | null) => {
    setFichaEstado(id)
    if (id === null && parametros.has('reporte')) setParametros({}, { replace: true })
  }
  const contenedor = useRef<HTMLDivElement>(null)
  const [completa, setCompleta] = useState(false)
  const [simulada, setSimulada] = useState(false)

  useEffect(() => {
    const alCambiar = () => setCompleta(document.fullscreenElement === contenedor.current)
    document.addEventListener('fullscreenchange', alCambiar)
    return () => document.removeEventListener('fullscreenchange', alCambiar)
  }, [])

  useEffect(() => {
    if (!simulada) return
    const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && setSimulada(false)
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [simulada])

  const alternarPantallaCompleta = async () => {
    if (completa) return void document.exitFullscreen()
    if (simulada) return setSimulada(false)
    if (contenedor.current?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await contenedor.current.requestFullscreen()
        return
      } catch {
        // Si el navegador lo rechaza, se simula
      }
    }
    setSimulada(true)
  }
  const enPantallaCompleta = completa || simulada

  const puntos = useMemo<PuntoEnMapa[]>(
    () =>
      (datos ?? [])
        .filter((p) => (esEntidad ? p.id_entidad_asignada === idEntidad : alcance === 'mios' ? p.id_usuario === usuario!.id : true))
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
            // El ciudadano solo enlaza sus reportes; la administración, todos los casos
            enlace: esAdmin ? `/panel/admin/casos/${p.id_reporte}` : esEntidad ? `/panel/entidad/casos/${p.id_reporte}` : p.id_usuario === usuario!.id ? `/panel/reportes/${p.id_reporte}` : undefined,
          }
        })
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)),
    [datos, alcance, filtro, usuario, esAdmin, esEntidad, idEntidad],
  )

  return (
    <div
      ref={contenedor}
      className={cn(
        'relative isolate bg-niebla',
        simulada ? 'fixed inset-0 z-50' : 'h-[calc(100svh-3.5rem-4rem-env(safe-area-inset-bottom))] md:h-svh',
      )}
    >
      {error ? (
        <div className="p-4">
          <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar el mapa de reportes." />
        </div>
      ) : (
        <MapaPuntos puntos={puntos} className="size-full" posicionZoom="bottomright" alVerDetalles={modo === 'ciudadano' ? setFicha : undefined} />
      )}

      {/* Controles flotantes */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-2 rounded-2xl bg-white/95 p-2 shadow-md backdrop-blur sm:flex-row sm:items-center">
          <h1 className="sr-only">Mapa de reportes</h1>
          {modo === 'ciudadano' && (
          <div role="group" aria-label="Qué reportes ver" className="flex rounded-full bg-niebla p-1">
            {(
              [
                ['mios', 'Mis reportes'],
                ['todos', 'Toda la ciudad'],
              ] as const
            ).map(([valor, etiqueta]) => (
              <button
                key={valor}
                type="button"
                onClick={() => setAlcance(valor)}
                aria-pressed={alcance === valor}
                className={cn('flex-1 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors', alcance === valor ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}
              >
                {etiqueta}
              </button>
            ))}
          </div>
          )}
          <label className="flex items-center gap-2 px-1 text-sm">
            <span className="font-semibold">Estado</span>
            <select value={filtro} onChange={(e) => setFiltro(e.target.value as FiltroEstado)} className="h-9 rounded-full border border-linea bg-white px-3 focus-visible:border-marea">
              <option value="todos">Todos los estados</option>
              {ORDEN_GRUPOS.map((g) => (
                <option key={g} value={g}>{GRUPOS[g].filtro}</option>
              ))}
            </select>
          </label>
          {cargando && <LoaderCircle className="mx-auto size-5 animate-spin text-marea motion-reduce:animate-none" aria-label="Cargando reportes" />}
        </div>
        <button
          type="button"
          onClick={() => void alternarPantallaCompleta()}
          aria-label={enPantallaCompleta ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
          title={enPantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
          className="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-xl bg-white text-marea shadow-md hover:bg-niebla"
        >
          {enPantallaCompleta ? <Minimize className="size-5" aria-hidden /> : <Maximize className="size-5" aria-hidden />}
        </button>
      </div>

      {!cargando && !error && puntos.length === 0 && (
        <p className="absolute inset-x-3 top-1/2 z-[1000] mx-auto max-w-sm -translate-y-1/2 rounded-xl bg-white/95 p-4 text-center text-sm shadow-md">
          {alcance === 'mios' ? 'Ninguno de tus reportes tiene ubicación con este filtro.' : 'No hay reportes con ubicación para este filtro.'}
        </p>
      )}

      {/* Leyenda por categoría (colores de la plataforma anterior) */}
      <div className="absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-5rem)] rounded-2xl bg-white/95 shadow-md backdrop-blur">
        <button
          type="button"
          onClick={() => setLeyendaAbierta((v) => !v)}
          aria-expanded={leyendaAbierta}
          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm font-semibold sm:hidden"
        >
          Categorías
          <ChevronDown className={cn('size-4 transition-transform', leyendaAbierta && 'rotate-180')} aria-hidden />
        </button>
        <ul className={cn('grid gap-x-4 gap-y-1.5 px-4 pb-3 text-sm sm:grid sm:grid-cols-2 sm:pt-3', leyendaAbierta ? 'grid' : 'hidden')} aria-label="Colores por categoría">
          {LEYENDA.map((c) => (
            <li key={c.id} className="flex items-center gap-2 whitespace-nowrap">
              <span className="size-3 shrink-0 rounded-full border-2 border-white shadow" style={{ background: c.color }} aria-hidden />
              {c.nombre}
            </li>
          ))}
        </ul>
      </div>
      <Ventana abierta={ficha !== null} alCerrar={() => setFicha(null)} titulo="Detalles del reporte">
        {ficha !== null && <FichaReportePublico key={ficha} idReporte={ficha} alCambiar={() => void recargar()} />}
      </Ventana>
    </div>
  )
}
