import { Link } from 'react-router'
import { botonClases } from '@/components/ui/boton'
import { MapaFaro } from './MapaFaro'
import { useDestinoReportar } from '@/hooks/useDestinoReportar'
import { FondoHero } from './FondoHero'

export function SeccionHero() {
  const destinoReportar = useDestinoReportar()
  return (
    <section className="relative isolate overflow-hidden bg-hondo text-white">
      <FondoHero />
      <div className="mx-auto grid min-h-[calc(100svh-4.5rem)] max-w-7xl content-center items-center gap-10 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-8 lg:py-20">
        <div className="max-w-xl">
          <p className="font-semibold text-haz">Sistema de seguimiento ciudadano de Buenaventura</p>
          <h1 className="titular mt-4">Que tu barrio se vea.</h1>
          <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-white/85 sm:text-lg">
            Reporta problemas de infraestructura y servicios públicos con foto y ubicación. Habla directamente con la
            entidad responsable y sigue cada paso, con todo el historial a la vista.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to={destinoReportar} className={botonClases('haz', 'px-7 py-3.5')}>
              Comenzar a reportar
            </Link>
            <Link to="/mapa" className={botonClases('contorno-claro', 'px-7 py-3.5')}>
              Ver el mapa de reportes
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/70">Es gratis. Entra con tu correo o con tu cuenta de Google.</p>
        </div>

        {/* El mapa se agranda más allá de su columna y la pantalla lo recorta por la derecha */}
        <MapaFaro claseLienzo="w-[135%] sm:w-[125%] lg:w-[150%] xl:w-[140%]" />
      </div>
    </section>
  )
}
