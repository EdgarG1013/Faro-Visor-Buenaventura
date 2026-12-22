import { Link } from 'react-router'
import { botonClases } from '@/components/ui/boton'
import { MapaFaro } from './MapaFaro'

export function SeccionHero() {
  return (
    <section className="overflow-hidden bg-hondo text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:pt-20 lg:pb-24">
        <div className="max-w-xl">
          <h1 className="titular text-[clamp(3rem,8.5vw,6.25rem)]">Que tu barrio se vea.</h1>
          <p className="mt-7 max-w-[34rem] text-lg text-white/80 sm:text-xl">
            Reporta luminarias dañadas, huecos, basuras y otros problemas de Buenaventura. Tu reporte llega a la
            entidad responsable y puedes seguirlo hasta que se resuelva.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/registrarse" className={botonClases('haz', 'px-7 py-3.5 text-lg')}>
              Hacer un reporte
            </Link>
            <Link to="/mapa" className={botonClases('contorno-claro', 'px-7 py-3.5 text-lg')}>
              Ver el mapa de reportes
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/60">Es gratis. Entra con tu correo o con tu cuenta de Google.</p>
        </div>

        <MapaFaro className="-mx-2 sm:mx-0" />
      </div>
    </section>
  )
}
