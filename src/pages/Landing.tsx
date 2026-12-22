import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { PiePagina } from '@/components/comunes/PiePagina'
import { SeccionHero } from '@/components/landing/SeccionHero'
import { SeccionComoFunciona } from '@/components/landing/SeccionComoFunciona'
import { SeccionCategorias } from '@/components/landing/SeccionCategorias'
import { SeccionPorQue } from '@/components/landing/SeccionPorQue'
import { SeccionSeguimiento } from '@/components/landing/SeccionSeguimiento'
import { SeccionTestimonios } from '@/components/landing/SeccionTestimonios'
import { SeccionEntidades } from '@/components/landing/SeccionEntidades'
import { SeccionPreguntasFrecuentes } from '@/components/landing/SeccionPreguntasFrecuentes'
import { useSeo } from '@/hooks/useSeo'

/**
 * Landing pública. Conserva el contenido de la versión anterior (hero, cómo
 * funciona, tipos de reporte, por qué existe, proceso y testimonios) con el
 * nuevo diseño de marca, y suma entidades y preguntas frecuentes.
 */
export function Landing() {
  useSeo()

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only z-50 rounded-full bg-haz px-5 py-3 font-semibold text-hondo focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <BarraNavegacion />
      <main id="contenido" className="flex-1">
        <SeccionHero />
        <SeccionComoFunciona />
        <SeccionCategorias />
        <SeccionPorQue />
        <SeccionSeguimiento />
        <SeccionTestimonios />
        <SeccionEntidades />
        <SeccionPreguntasFrecuentes />
      </main>
      <PiePagina />
    </div>
  )
}
