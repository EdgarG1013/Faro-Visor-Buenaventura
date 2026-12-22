import { Link } from 'react-router'
import { CheckCircle2, MessageSquareReply } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useSeo } from '@/hooks/useSeo'
import { CATEGORIAS } from '@/constants/reportes'
import { porCategoria, porGrupo, resumen } from '@/lib/estadisticas'
import { botonClases } from '@/components/ui/boton'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { BarraSegmentada, BarrasHorizontales, FichaDato, TablaDatos, TarjetaGrafica } from '@/components/estadisticas/Graficas'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { avisoRespuesta, useBandeja, useEntidad } from '@/components/entidad/contexto'

/** Inicio de la entidad (el "Dashboard" del panel anterior). */
export function InicioEntidad() {
  useSeo({ titulo: 'Panel de entidad' })
  const { perfil } = useSesion()
  const entidad = useEntidad()
  const bandeja = useBandeja()

  const lista = bandeja.datos ?? []
  const r = resumen(lista)
  const grupos = porGrupo(lista)
  const enProceso = grupos.find((g) => g.grupo === 'en_progreso')?.valor ?? 0
  const porResponder = lista.filter((c) => c.esperaRespuesta)
  const categorias = porCategoria(lista)
  const atiende = (entidad.categorias_asignadas ?? []).map((id) => CATEGORIAS.find((c) => c.id === id)).filter((c) => !!c)

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="hidden font-display text-2xl font-bold md:block">Hola, {perfil?.nombre}</h1>
        <p className="font-display text-2xl font-bold md:hidden">Hola, {perfil?.nombre}</p>
        <p className="mt-1 text-pizarra">
          Así van los casos asignados a <strong className="font-semibold text-marea">{entidad.nombre_entidad}</strong>.
        </p>
        {atiende.length > 0 && (
          <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Categorías que atiende tu entidad">
            {atiende.map((c) => (
              <li key={c.id} className="inline-flex items-center gap-1.5 rounded-full border border-linea bg-white px-2.5 py-0.5 text-sm font-semibold text-marea">
                <c.icono className="size-4" style={{ color: c.color }} aria-hidden />
                {c.nombre}
              </li>
            ))}
          </ul>
        )}
      </div>

      {bandeja.error ? (
        <ErrorCarga alReintentar={() => void bandeja.recargar()} texto="No pudimos cargar tus casos." />
      ) : (
        <>
          <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {bandeja.cargando ? (
              [0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24" />)
            ) : (
              <>
                <FichaDato etiqueta="Casos asignados" valor={r.total} />
                <FichaDato etiqueta="Por responder" valor={porResponder.length} nota="Esperan tu respuesta" />
                <FichaDato etiqueta="En atención" valor={enProceso} nota="En revisión o en proceso" />
                <FichaDato etiqueta="Resueltos" valor={r.resueltos} nota={`de ${r.total} asignados`} />
              </>
            )}
          </section>

          <div className="mt-6">
            <TarjetaGrafica titulo="Estado de tus casos" descripcion="Pendientes, en atención y resueltos sobre el total asignado.">
              {bandeja.cargando ? <Esqueleto className="h-16" /> : <BarraSegmentada partes={grupos} nombre="Casos de la entidad por estado" />}
            </TarjetaGrafica>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Por responder</h2>
                {porResponder.length > 0 && (
                  <Link to="/panel/entidad/respuestas" className="text-sm font-semibold text-pacifico-700 hover:underline">
                    Ver los {porResponder.length}
                  </Link>
                )}
              </div>
              {bandeja.cargando ? (
                <Esqueleto className="h-48" />
              ) : porResponder.length === 0 ? (
                <p className="flex items-center gap-3 rounded-xl border border-dashed border-linea bg-white p-5 text-sm text-pizarra">
                  <CheckCircle2 className="size-5 shrink-0 text-emerald-700" aria-hidden />
                  {lista.length ? 'Respondiste todos tus casos. Todo al día.' : 'Aún no tienes casos asignados.'}
                </p>
              ) : (
                <ul className="space-y-2">
                  {porResponder.slice(0, 4).map((c) => (
                    <li key={c.id_reporte}>
                      <TarjetaReporte reporte={c} ruta={`/panel/entidad/casos/${c.id_reporte}?responder=1`} aviso={avisoRespuesta(c)} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <TarjetaGrafica titulo="Casos por categoría" descripcion="Tipos de problema que más llegan a tu entidad." tabla={<TablaDatos datos={categorias} columnaValor="Casos" />}>
              {bandeja.cargando ? <Esqueleto className="h-40" /> : <BarrasHorizontales datos={categorias} color="var(--color-marea)" vacio="Aún no tienes casos asignados." />}
            </TarjetaGrafica>
          </div>

          {porResponder.length > 0 && (
            <div className="mt-6 flex justify-center md:hidden">
              <Link to="/panel/entidad/respuestas" className={botonClases('marea')}>
                <MessageSquareReply className="size-5" aria-hidden />
                Responder casos
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}
