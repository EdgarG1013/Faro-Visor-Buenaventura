import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Star } from 'lucide-react'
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

const POR_PAGINA = 3
const INTERVALO = 8000

/**
 * Páginas de tres reseñas. Las más largas se reparten una por página, en la
 * tarjeta destacada, para que ninguna página quede con la tarjeta grande casi
 * vacía; el resto completa las páginas en el orden de la administración (la
 * última se completa con las primeras).
 */
function paginar(lista: Testimonio[]): Testimonio[][] {
  if (!lista.length) return []
  const paginas = Math.ceil(lista.length / POR_PAGINA)
  const destacadas = [...lista].sort((a, b) => b.contenido_testimonio.length - a.contenido_testimonio.length).slice(0, paginas)
  const resto = lista.filter((t) => !destacadas.includes(t))
  // Si faltan reseñas para completar la última página, se repiten las primeras del resto
  const relleno = [...resto, ...resto, ...destacadas].slice(0, paginas * (POR_PAGINA - 1))
  return destacadas.map((d, p) => [d, ...relleno.slice(p * (POR_PAGINA - 1), (p + 1) * (POR_PAGINA - 1))].slice(0, Math.min(POR_PAGINA, lista.length)))
}

const movimientoReducido = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Pagina({ testimonios }: { testimonios: Testimonio[] }) {
  const [destacado, ...resto] = testimonios
  return (
    <div className="grid h-full gap-6 lg:grid-cols-[1.25fr_1fr]">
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

      {resto.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
          {resto.map((t) => (
            <li key={t.id}>
              <blockquote className="h-full rounded-2xl bg-white p-7">
                <Estrellas puntuacion={t.puntuacion} />
                <p className="mt-3">“{t.contenido_testimonio}”</p>
                <Autor t={t} />
              </blockquote>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function SeccionTestimonios() {
  const { testimonios, sonEjemplo, cargando } = useTestimonios()
  const paginas = paginar(testimonios)
  const total = paginas.length
  const [actual, setActual] = useState(0)
  const [pausado, setPausado] = useState(() => movimientoReducido())
  const [encima, setEncima] = useState(false)
  const [visible, setVisible] = useState(true)
  const inicioToque = useRef<number | null>(null)
  const seccion = useRef<HTMLElement>(null)

  // Solo rota cuando la sección está en pantalla
  useEffect(() => {
    const el = seccion.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(([entrada]) => setVisible(entrada.isIntersecting), { threshold: 0.3 })
    observador.observe(el)
    return () => observador.disconnect()
  }, [total])

  useEffect(() => {
    if (total <= 1 || pausado || encima || !visible) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setActual((a) => (a + 1) % total)
    }, INTERVALO)
    return () => window.clearInterval(id)
  }, [total, pausado, encima, visible])

  // Sin testimonios aprobados no se muestra la sección
  if (!cargando && testimonios.length === 0) return null
  const pagina = Math.min(actual, Math.max(total - 1, 0))
  const ir = (paso: number) => setActual((a) => (a + paso + total) % total)

  return (
    <section id="voces" ref={seccion} className="bg-niebla" aria-busy={cargando}>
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

        {total > 0 && (
          <div
            role="region"
            aria-roledescription="carrusel"
            aria-label="Reseñas de la ciudadanía"
            className="mt-12"
            onMouseEnter={() => setEncima(true)}
            onMouseLeave={() => setEncima(false)}
            onFocus={() => setEncima(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setEncima(false)}
          >
            {/* Todas las páginas en la misma celda: la sección no cambia de alto al rotar */}
            <div
              className="grid touch-pan-y"
              onPointerDown={(e) => (inicioToque.current = e.clientX)}
              onPointerUp={(e) => {
                if (inicioToque.current === null || total <= 1) return
                const dx = e.clientX - inicioToque.current
                inicioToque.current = null
                if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1)
              }}
            >
              {paginas.map((p, i) => (
                <div
                  key={p.map((t) => t.id).join('-')}
                  role="group"
                  aria-roledescription="diapositiva"
                  aria-label={`${i + 1} de ${total}`}
                  aria-hidden={i !== pagina}
                  inert={i !== pagina}
                  className={cn(
                    '[grid-area:1/1] transition-[opacity,translate] duration-500 ease-(--ease-salida) motion-reduce:transition-none',
                    i === pagina ? 'translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0',
                  )}
                >
                  <Pagina testimonios={p} />
                </div>
              ))}
            </div>

            {total > 1 && (
              <div className="mt-8 flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5" role="group" aria-label="Elegir página de reseñas">
                  {paginas.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActual(i)}
                      aria-label={`Ver reseñas, página ${i + 1} de ${total}`}
                      aria-current={i === pagina ? 'true' : undefined}
                      className="grid size-6 place-items-center"
                    >
                      <span className={cn('h-2 rounded-full transition-all duration-300 motion-reduce:transition-none', i === pagina ? 'w-6 bg-marea' : 'w-2 bg-marea/25 hover:bg-marea/50')} />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-pizarra tabular-nums" aria-live="polite">
                    {pagina + 1} / {total}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPausado((p) => !p)}
                    aria-label={pausado ? 'Reanudar el paso automático de reseñas' : 'Pausar el paso automático de reseñas'}
                    className="grid size-11 place-items-center rounded-full text-pizarra hover:bg-white hover:text-marea"
                  >
                    {pausado ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                  </button>
                  <button type="button" onClick={() => ir(-1)} aria-label="Reseñas anteriores" className="grid size-11 place-items-center rounded-full border-2 border-marea/20 bg-white hover:border-marea">
                    <ChevronLeft className="size-5" aria-hidden />
                  </button>
                  <button type="button" onClick={() => ir(1)} aria-label="Reseñas siguientes" className="grid size-11 place-items-center rounded-full border-2 border-marea/20 bg-white hover:border-marea">
                    <ChevronRight className="size-5" aria-hidden />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
