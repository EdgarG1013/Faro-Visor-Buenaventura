import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'
import { DESTINOS, DESTINOS_INFERIORES } from './navegacion'

/**
 * Pestañas inferiores del celular (patrón de navegación de Material 3):
 * indicador en forma de píldora detrás del ícono activo y botón central
 * destacado para reportar. Respeta el área segura de los gestos del sistema.
 */
export function PestanasInferiores() {
  return (
    <nav
      aria-label="Panel"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        {DESTINOS_INFERIORES.map(({ ruta, etiqueta, icono: Icono, exacta }) => {
          const esReportar = ruta === DESTINOS.nuevo.ruta
          return (
            <li key={ruta} className="flex">
              <NavLink to={ruta} end={exacta} className="group flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold">
                {({ isActive }) =>
                  esReportar ? (
                    <>
                      <span className="-mt-7 grid size-14 place-items-center rounded-2xl bg-haz text-hondo shadow-lg shadow-hondo/20 ring-4 ring-white transition-colors group-active:bg-haz-300">
                        <Icono className="size-7" strokeWidth={2.5} aria-hidden />
                      </span>
                      <span className="text-marea">{etiqueta}</span>
                    </>
                  ) : (
                    <>
                      <span
                        className={cn(
                          'grid h-8 w-16 place-items-center rounded-full transition-colors duration-200',
                          isActive ? 'bg-marea/12 text-marea' : 'text-pizarra group-active:bg-niebla',
                        )}
                      >
                        <Icono className="size-6" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                      </span>
                      <span className={isActive ? 'text-marea' : 'text-pizarra'}>{etiqueta}</span>
                    </>
                  )
                }
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
