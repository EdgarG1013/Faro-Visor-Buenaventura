import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { PiePagina } from '@/components/comunes/PiePagina'
import { SeccionHero } from '@/components/landing/SeccionHero'
import { SeccionCategorias } from '@/components/landing/SeccionCategorias'
import { SeccionSeguimiento } from '@/components/landing/SeccionSeguimiento'
import { SeccionEntidades } from '@/components/landing/SeccionEntidades'
import { SeccionPreguntasFrecuentes } from '@/components/landing/SeccionPreguntasFrecuentes'
import { useSeo } from '@/hooks/useSeo'

export function Landing() {
  useSeo()

  return (
    <div className="flex min-h-screen flex-col">
      <BarraNavegacion />
      <main className="flex-1">
        <SeccionHero />
        <SeccionCategorias />
        <SeccionSeguimiento />
        <SeccionEntidades />
        <SeccionPreguntasFrecuentes />
      </main>
      <PiePagina />
    </div>
  )
}
