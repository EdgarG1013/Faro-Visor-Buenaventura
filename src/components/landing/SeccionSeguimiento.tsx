import { Link } from 'react-router'
import { Bell, Check } from 'lucide-react'
import { ESTADOS } from '@/constants/reportes'
import { botonClases } from '@/components/ui/boton'
import { cn } from '@/lib/utils'
import { useDestinoReportar } from '@/hooks/useDestinoReportar'

/** Posición del reporte de ejemplo dentro de la lista de estados. */
const ESTADO_ACTUAL = 2

export function SeccionSeguimiento() {
  const destinoReportar = useDestinoReportar()
  return (
    <section id="proceso" className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-28">
      <div className="max-w-lg">
        <h2 className="subtitular">Proceso de reporte</h2>
        <p className="mt-4 texto-intro text-pizarra">
          Describes el problema y adjuntas fotos; el sistema lo clasifica y lo asigna a la entidad responsable; tú
          recibes un aviso con cada cambio y, al final, calificas la atención.
        </p>
        <p className="mt-8 flex gap-3 rounded-xl bg-niebla p-5">
          <Bell className="mt-0.5 size-5 shrink-0 text-pacifico-700" aria-hidden />
          <span>Te avisamos en la plataforma y por correo cada vez que tu reporte cambia de estado.</span>
        </p>
        <Link to={destinoReportar} className={botonClases('marea', 'mt-8')}>
          Comienza a reportar ahora
        </Link>
      </div>

      <article className="rounded-2xl border border-linea p-6 sm:p-9">
        <header className="border-b border-linea pb-5">
          <p className="text-sm text-pizarra">Reporte de ejemplo</p>
          <h3 className="mt-1 text-lg font-bold">Luminaria apagada frente al colegio, barrio Lleras</h3>
        </header>

        <ol className="mt-6">
          {ESTADOS.map((estado, i) => {
            const hecho = i < ESTADO_ACTUAL
            const actual = i === ESTADO_ACTUAL
            const ultimo = i === ESTADOS.length - 1
            return (
              <li key={estado.valor} className="relative flex gap-5 pb-7 last:pb-0" aria-current={actual ? 'step' : undefined}>
                {!ultimo && (
                  <span
                    aria-hidden
                    className={cn('absolute top-10 bottom-1 left-[1.1875rem] w-0.5', hecho ? 'bg-marea' : 'bg-linea')}
                  />
                )}
                <span
                  className={cn(
                    'relative grid size-10 shrink-0 place-items-center rounded-full font-bold',
                    hecho && 'bg-marea text-white',
                    actual && 'bg-haz text-hondo ring-4 ring-haz/30',
                    !hecho && !actual && 'border-2 border-linea text-pizarra',
                  )}
                >
                  {hecho ? <Check className="size-5" strokeWidth={3} aria-label="Completado" /> : i + 1}
                </span>
                <div className="pt-1.5">
                  <p className={cn('font-bold', !hecho && !actual && 'text-pizarra')}>
                    {estado.nombre}
                    {actual && (
                      <span className="ml-2 rounded-full bg-haz/25 px-2.5 py-0.5 text-sm font-semibold text-hondo">
                        Va aquí
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-pizarra">{estado.detalle}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </article>
    </section>
  )
}
