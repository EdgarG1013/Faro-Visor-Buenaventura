import { Star } from 'lucide-react'
import { useTestimonios } from '@/hooks/useTestimonios'
import type { Testimonio } from '@/api/contenidoService'
import { cn } from '@/lib/utils'

function Estrellas({ puntuacion, className }: { puntuacion: number | null; className?: string }) {
  if (!puntuacion) return null
  return (
    <p className={cn('flex gap-0.5', className)}>
      <span className="sr-only">{puntuacion} de 5 estrellas</span>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden className={cn('size-4', i < puntuacion ? 'fill-haz text-haz' : 'text-linea')} />
      ))}
    </p>
  )
}

function Autor({ t }: { t: Testimonio }) {
  return (
    <footer className="mt-5 flex items-center gap-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pacifico-700 font-bold text-white">
        {t.nombre_ciudadano.charAt(0)}
      </span>
      <span>
        <span className="block font-bold">{t.nombre_ciudadano}</span>
        {t.cargo_ocupacion && <span className="block text-sm text-pizarra">{t.cargo_ocupacion}</span>}
      </span>
    </footer>
  )
}

export function SeccionTestimonios() {
  const { testimonios, sonEjemplo, cargando } = useTestimonios()
  // Sin testimonios aprobados no se muestra la sección
  if (!cargando && testimonios.length === 0) return null

  const [destacado, ...resto] = testimonios

  return (
    <section id="voces" className="bg-niebla" aria-busy={cargando}>
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2 className="subtitular">Voces de Buenaventura</h2>
            <p className="mt-4 texto-intro text-pizarra">Lo que cuentan quienes ya reportaron con la plataforma.</p>
          </div>
          {sonEjemplo && (
            <p className="max-w-xs text-sm text-pizarra sm:text-right">
              Testimonios de ejemplo. Se reemplazan por los reales al conectar la base de datos.
            </p>
          )}
        </div>

        {destacado && (
          <div className="mt-12 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
            <blockquote className="flex flex-col justify-between rounded-2xl bg-marea p-8 text-white sm:p-10">
              <div>
                <Estrellas puntuacion={destacado.puntuacion} />
                <p className="mt-5 font-display text-[clamp(1.1875rem,2vw,1.5rem)] leading-snug font-semibold">
                  “{destacado.contenido_testimonio}”
                </p>
              </div>
              <footer className="mt-8 flex items-center gap-3">
                <span aria-hidden className="grid size-11 place-items-center rounded-full bg-haz font-bold text-hondo">
                  {destacado.nombre_ciudadano.charAt(0)}
                </span>
                <span>
                  <span className="block font-bold">{destacado.nombre_ciudadano}</span>
                  {destacado.cargo_ocupacion && <span className="block text-sm text-white/75">{destacado.cargo_ocupacion}</span>}
                </span>
              </footer>
            </blockquote>

            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
              {resto.slice(0, 2).map((t) => (
                <li key={t.id}>
                  <blockquote className="h-full rounded-2xl bg-white p-7">
                    <Estrellas puntuacion={t.puntuacion} />
                    <p className="mt-3">“{t.contenido_testimonio}”</p>
                    <Autor t={t} />
                  </blockquote>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
