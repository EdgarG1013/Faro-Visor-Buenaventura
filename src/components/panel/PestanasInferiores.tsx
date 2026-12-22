import { NavLink, useLocation } from 'react-router'
import { Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ConfigPanel, DestinoPanel } from './tipos'

const claseIndicador = 'grid h-8 w-16 place-items-center rounded-full transition-colors duration-200'

/** Ícono y etiqueta de una pestaña con el indicador en píldora de Material 3. */
function Contenido({ destino, activa }: { destino: DestinoPanel; activa: boolean }) {
  const Icono = destino.icono
  return (
    <>
      <span className={cn(claseIndicador, activa ? 'bg-marea/12 text-marea' : 'text-pizarra group-active:bg-niebla')}>
        <Icono className="size-6" strokeWidth={activa ? 2.2 : 1.8} aria-hidden />
      </span>
      <span className={cn('max-w-full truncate px-1', activa ? 'text-marea' : 'text-pizarra')}>{destino.etiquetaCorta ?? destino.etiqueta}</span>
    </>
  )
}

/**
 * Pestañas inferiores del celular. Lleva las secciones más usadas; si el panel
 * tiene acción principal, va en el centro como botón destacado, y si tiene
 * más secciones, la última pestaña ("Más") abre el cajón con todas.
 */
export function PestanasInferiores({ config, abrirMas, masAbierto }: { config: ConfigPanel; abrirMas: () => void; masAbierto: boolean }) {
  const { pathname } = useLocation()
  const accion = config.accionPrincipal
  const IconoAccion = accion?.icono
  const mitad = Math.ceil(config.pestanas.length / 2)
  const items: (DestinoPanel | 'accion')[] = accion ? [...config.pestanas.slice(0, mitad), 'accion', ...config.pestanas.slice(mitad)] : config.pestanas
  // "Más" queda activo cuando la sección actual no tiene pestaña propia
  const enOtraSeccion = !config.pestanas.some((p) => (p.exacta ? pathname === p.ruta : pathname.startsWith(p.ruta))) && !(accion && pathname.startsWith(accion.ruta))
  const columnas = items.length + (config.conMas ? 1 : 0)

  return (
    <nav aria-label={config.nombre} className="fixed inset-x-0 bottom-0 z-30 border-t print:hidden border-linea bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
        {items.map((item) =>
          item === 'accion' ? (
            <li key="accion" className="flex">
              <NavLink to={accion!.ruta} className="group flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold">
                <span className="-mt-7 grid size-14 place-items-center rounded-2xl bg-haz text-hondo shadow-lg shadow-hondo/20 ring-4 ring-white transition-colors group-active:bg-haz-300">
                  {IconoAccion && <IconoAccion className="size-7" strokeWidth={2.5} aria-hidden />}
                </span>
                <span className="text-marea">{accion!.etiquetaCorta ?? accion!.etiqueta}</span>
              </NavLink>
            </li>
          ) : (
            <li key={item.ruta} className="flex min-w-0">
              <NavLink to={item.ruta} end={item.exacta} className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold">
                {({ isActive }) => <Contenido destino={item} activa={isActive} />}
              </NavLink>
            </li>
          ),
        )}
        {config.conMas && (
          <li className="flex min-w-0">
            <button
              type="button"
              onClick={abrirMas}
              aria-haspopup="dialog"
              aria-expanded={masAbierto}
              className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold"
            >
              <Contenido destino={{ ruta: '', etiqueta: 'Más', icono: Menu }} activa={masAbierto || enOtraSeccion} />
            </button>
          </li>
        )}
      </ul>
    </nav>
  )
}
