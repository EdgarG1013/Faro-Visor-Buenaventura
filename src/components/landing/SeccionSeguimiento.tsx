import { Bell, Check } from 'lucide-react'
import { ESTADOS } from '@/constants/reportes'
import { cn } from '@/lib/utils'

/** Posición del reporte de ejemplo dentro de la lista de estados. */
const ESTADO_ACTUAL = 2

export function SeccionSeguimiento() {
  return (
    <section id="seguimiento" className="bg-niebla">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div className="max-w-lg">
          <h2 className="subtitular text-[clamp(2rem,4.2vw,3rem)]">Qué pasa después de reportar</h2>
          <p className="mt-5 text-pizarra">
            Cada reporte avanza por los mismos cinco pasos, y siempre puedes ver en cuál va, qué entidad lo tiene y
            qué te han respondido.
          </p>
          <p className="mt-8 flex gap-3 rounded-xl border border-linea bg-white p-5">
            <Bell className="mt-0.5 size-5 shrink-0 text-pacifico-700" aria-hidden />
            <span>Te avisamos en la plataforma y por correo cada vez que tu reporte cambia de estado.</span>
          </p>
        </div>

        <article className="rounded-3xl bg-white p-6 shadow-[0_24px_60px_-30px_rgb(13_59_110/0.35)] sm:p-9">
          <header className="border-b border-linea pb-5">
            <p className="text-sm text-pizarra">Reporte de ejemplo</p>
            <h3 className="mt-1 text-xl font-bold">Luminaria apagada frente al colegio, barrio Lleras</h3>
          </header>

          <ol className="mt-6">
            {ESTADOS.map((estado, i) => {
              const hecho = i < ESTADO_ACTUAL
              const actual = i === ESTADO_ACTUAL
              const ultimo = i === ESTADOS.length - 1
              return (
                <li key={estado.valor} className="relative flex gap-5 pb-7 last:pb-0">
                  {!ultimo && (
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-10 bottom-1 left-[1.1875rem] w-0.5',
                        hecho ? 'bg-marea' : 'bg-linea',
                      )}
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
      </div>
    </section>
  )
}
