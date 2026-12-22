import { Link } from 'react-router'
import { botonClases } from '@/components/ui/boton'
import { MapaFaro } from './MapaFaro'

export function SeccionHero() {
  return (
    <section className="overflow-hidden bg-hondo text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:pt-20 lg:pb-24">
        <div className="max-w-xl">
          <p className="font-semibold text-haz">Sistema de seguimiento ciudadano de Buenaventura</p>
          <h1 className="titular mt-4">Que tu barrio se vea.</h1>
          <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-white/85 sm:text-lg">
            Reporta problemas de infraestructura y servicios públicos con foto y ubicación. Habla directamente con la
            entidad responsable y sigue cada paso, con todo el historial a la vista.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/registrarse" className={botonClases('haz', 'px-7 py-3.5')}>
              Comenzar a reportar
            </Link>
            <Link to="/mapa" className={botonClases('contorno-claro', 'px-7 py-3.5')}>
              Ver el mapa de reportes
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/70">Es gratis. Entra con tu correo o con tu cuenta de Google.</p>
        </div>

        <MapaFaro className="-mx-2 sm:mx-0" />
      </div>
    </section>
  )
}
