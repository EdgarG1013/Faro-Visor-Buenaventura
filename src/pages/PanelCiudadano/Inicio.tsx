import { Link } from 'react-router'
import { Bell, ChevronRight, ListChecks, Plus, Star } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarMisReportes } from '@/api/reporteService'
import { listarNotificaciones } from '@/api/notificacionService'
import { GRUPOS, ORDEN_GRUPOS, estaCerrado, grupoDe } from '@/constants/estados'
import { haceCuanto } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { Faro } from '@/components/comunes/Faro'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { ErrorCarga, Esqueleto } from '@/components/ciudadano/EstadoVacio'

const PASOS = ['Toma una foto del problema', 'Marca el punto en el mapa', 'Sigue el avance hasta que se resuelva']

export function Inicio() {
  useSeo({ titulo: 'Inicio' })
  const { perfil, usuario } = useSesion()
  const id = usuario!.id
  const reportes = useConsulta(() => listarMisReportes(id), [id])
  const avisos = useConsulta(() => listarNotificaciones(id, 4), [id])

  const lista = reportes.datos ?? []
  const porCalificar = lista.filter((r) => estaCerrado(r.estado) && r.calificacion.length === 0)
  const conteo = (g: (typeof ORDEN_GRUPOS)[number]) => lista.filter((r) => grupoDe(r.estado) === g).length
  const hoy = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <p className="text-sm text-pizarra first-letter:uppercase">{hoy}</p>
        {/* En el celular el título de la página ("Inicio") va en la barra superior */}
        <h1 className="mt-1 hidden font-display text-2xl font-bold md:block">Hola, {perfil?.nombre ?? 'vecino'}</h1>
        <p className="mt-1 font-display text-2xl font-bold md:hidden">Hola, {perfil?.nombre ?? 'vecino'}</p>
      </div>

      {/* Llamado principal */}
      <section className="relative isolate overflow-hidden rounded-xl bg-hondo p-6 text-white sm:p-8">
        <Faro variante="blanco" rayos className="pointer-events-none absolute -right-10 -bottom-12 -z-10 w-56 opacity-[0.08] sm:w-72" />
        <h2 className="text-xl font-bold">¿Viste algo en tu barrio que hay que arreglar?</h2>
        <ol className="mt-4 grid gap-2 text-white/85 sm:grid-cols-3 sm:gap-4">
          {PASOS.map((paso, i) => (
            <li key={paso} className="flex items-center gap-3 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold">{i + 1}</span>
              {paso}
            </li>
          ))}
        </ol>
        <Link to="/panel/reportes/nuevo" className={botonClases('haz', 'mt-6')}>
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
          Hacer un reporte
        </Link>
      </section>

      {reportes.error ? (
        <div className="mt-6">
          <ErrorCarga alReintentar={() => void reportes.recargar()} texto="No pudimos cargar tus reportes." />
        </div>
      ) : (
        <>
          {/* Resumen */}
          <section aria-label="Resumen de tus reportes" className="mt-6 grid grid-cols-2 overflow-hidden rounded-xl border border-linea bg-white sm:grid-cols-4">
            {[
              { etiqueta: 'Total de casos', valor: lista.length, color: 'var(--color-marea)' },
              ...ORDEN_GRUPOS.map((g) => ({ etiqueta: GRUPOS[g].filtro, valor: conteo(g), color: GRUPOS[g].punto })),
            ].map((d, i) => (
              <div key={d.etiqueta} className={`border-linea px-4 py-4 sm:px-6 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t sm:border-t-0' : ''} ${i === 2 ? 'sm:border-l' : ''}`}>
                {reportes.cargando ? (
                  <Esqueleto className="h-12" />
                ) : (
                  <>
                    <p className="text-2xl font-bold">{d.valor}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-pizarra">
                      <span className="size-2 rounded-full" style={{ background: d.color }} aria-hidden />
                      {d.etiqueta}
                    </p>
                  </>
                )}
              </div>
            ))}
          </section>

          {/* Pendientes de calificar: lo único que requiere acción del ciudadano */}
          {porCalificar.length > 0 && (
            <section className="mt-6 rounded-xl border border-haz/60 bg-haz-50 p-5">
              <h2 className="flex items-center gap-2 font-bold text-haz-900">
                <Star className="size-5" aria-hidden />
                {porCalificar.length === 1 ? 'Un reporte espera tu calificación' : `${porCalificar.length} reportes esperan tu calificación`}
              </h2>
              <p className="mt-1 text-sm text-haz-900">Cuéntanos si el problema quedó resuelto; si no, puedes reabrirlo.</p>
              <ul className="mt-4 space-y-2">
                {porCalificar.slice(0, 3).map((r) => (
                  <li key={r.id_reporte}>
                    <TarjetaReporte reporte={r} aviso="Calificar o reabrir" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">Tus reportes recientes</h2>
                {lista.length > 0 && (
                  <Link to="/panel/reportes" className="text-sm font-semibold text-pacifico-700 hover:underline">
                    Ver todos
                  </Link>
                )}
              </div>
              {reportes.cargando ? (
                <div className="space-y-2">
                  <Esqueleto className="h-24" />
                  <Esqueleto className="h-24" />
                </div>
              ) : lista.length === 0 ? (
                <div className="rounded-xl border border-dashed border-linea bg-white p-6 text-center">
                  <ListChecks className="mx-auto size-7 text-marea" aria-hidden />
                  <p className="mt-3 font-bold">Aún no tienes reportes</p>
                  <p className="mt-1 text-sm text-pizarra">Cuando reportes un problema, aquí verás en qué estado va.</p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {lista.slice(0, 3).map((r) => (
                    <li key={r.id_reporte}>
                      <TarjetaReporte reporte={r} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">Últimos avisos</h2>
                <Link to="/panel/notificaciones" className="text-sm font-semibold text-pacifico-700 hover:underline">
                  Ver todos
                </Link>
              </div>
              <div className="rounded-xl border border-linea bg-white">
                {avisos.cargando ? (
                  <div className="space-y-3 p-4">
                    <Esqueleto className="h-10" />
                    <Esqueleto className="h-10" />
                  </div>
                ) : (avisos.datos ?? []).length === 0 ? (
                  <p className="flex items-center gap-3 p-5 text-sm text-pizarra">
                    <Bell className="size-5 shrink-0" aria-hidden />
                    Te avisaremos aquí cuando tus reportes cambien de estado o reciban respuesta.
                  </p>
                ) : (
                  <ul className="divide-y divide-linea">
                    {avisos.datos!.map((n) => (
                      <li key={n.id_notificacion}>
                        <Link to="/panel/notificaciones" className="flex items-start gap-3 p-4 hover:bg-niebla/60">
                          <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.leida ? 'bg-linea' : 'bg-senal'}`} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold break-words">{n.titulo}</span>
                            <span className="mt-0.5 line-clamp-2 text-sm break-words text-pizarra">{n.mensaje}</span>
                            <span className="mt-1 block text-xs text-pizarra">{haceCuanto(n.fecha_creacion)}</span>
                          </span>
                          <ChevronRight className="mt-1 size-4 shrink-0 text-pizarra" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
