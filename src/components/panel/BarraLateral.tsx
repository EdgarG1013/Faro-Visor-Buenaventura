import { Fragment } from 'react'
import { Link, NavLink } from 'react-router'
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Logo } from '@/components/comunes/Logo'
import { Faro } from '@/components/comunes/Faro'
import { useSesion } from '@/hooks/useSesion'
import { nombreVisible } from '@/api/usuarioService'
import { cn } from '@/lib/utils'
import { Avatar } from './Avatar'
import type { ConfigPanel } from './tipos'

interface BarraLateralProps {
  config: ConfigPanel
  contraida: boolean
  alternar: () => void
  noLeidas: number
}

/** Navegación del panel en pantallas medianas y grandes; se contrae a solo íconos. */
export function BarraLateral({ config, contraida, alternar, noLeidas }: BarraLateralProps) {
  const { perfil, cerrarSesion } = useSesion()
  const accion = config.accionPrincipal

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-svh shrink-0 flex-col print:hidden! border-r border-linea bg-white transition-[width] duration-200 ease-salida motion-reduce:transition-none md:flex',
        contraida ? 'w-[4.75rem]' : 'w-64',
      )}
    >
      <div className={cn('flex h-18 items-center border-b border-linea', contraida ? 'justify-center px-2' : 'px-5')}>
        {contraida ? (
          <Link to={config.inicio} aria-label="Faro Visor, ir al inicio del panel" className="grid size-10 place-items-center">
            <Faro variante="color" className="h-9 w-auto" />
          </Link>
        ) : (
          <Logo className="h-16" />
        )}
      </div>

      {accion && (
        <div className={cn('pt-4', contraida ? 'px-3' : 'px-4')}>
          <Link
            to={accion.ruta}
            aria-label={contraida ? accion.etiqueta : undefined}
            title={contraida ? accion.etiqueta : undefined}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-haz px-4 font-semibold text-hondo transition-colors hover:bg-haz-300"
          >
            <accion.icono className="size-5" strokeWidth={2.5} aria-hidden />
            {!contraida && accion.etiqueta}
          </Link>
        </div>
      )}

      <nav aria-label={config.nombre} className={cn('mt-4 flex-1 overflow-x-hidden overflow-y-auto pb-2', contraida ? 'px-3' : 'px-4')}>
        {config.grupos.map((grupo, g) => (
          <Fragment key={grupo.titulo ?? g}>
            {grupo.titulo &&
              (contraida ? (
                <hr className="mx-2 my-3 border-linea" aria-hidden />
              ) : (
                <p className="mt-5 mb-2 px-3 text-xs font-semibold text-pizarra">{grupo.titulo}</p>
              ))}
            <ul className="space-y-1">
              {grupo.destinos.map(({ ruta, etiqueta, icono: Icono, exacta, conContador }) => {
                const conteo = conContador ? noLeidas : 0
                return (
                  <li key={ruta}>
                    <NavLink
                      to={ruta}
                      end={exacta}
                      title={contraida ? etiqueta : undefined}
                      aria-label={contraida ? `${etiqueta}${conteo ? `, ${conteo} sin leer` : ''}` : undefined}
                      className={({ isActive }) =>
                        cn(
                          'relative flex h-11 items-center gap-3 rounded-xl font-medium transition-colors',
                          contraida ? 'justify-center' : 'px-3',
                          isActive ? 'bg-marea text-white' : 'text-pizarra hover:bg-niebla hover:text-marea',
                        )
                      }
                    >
                      <Icono className="size-5 shrink-0" strokeWidth={1.9} aria-hidden />
                      {!contraida && <span className="flex-1 truncate">{etiqueta}</span>}
                      {conteo > 0 &&
                        (contraida ? (
                          <span className="absolute top-2 right-2.5 size-2.5 rounded-full bg-senal ring-2 ring-white" aria-hidden />
                        ) : (
                          <span className="rounded-full bg-senal px-2 text-xs leading-5 font-bold text-white">
                            {conteo > 99 ? '99+' : conteo}
                            <span className="sr-only"> sin leer</span>
                          </span>
                        ))}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </Fragment>
        ))}
      </nav>

      <div className={cn('border-t border-linea py-3', contraida ? 'px-3' : 'px-4')}>
        {!contraida && perfil && (
          <div className="mb-2 flex items-center gap-3 px-1">
            <Avatar perfil={perfil} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{nombreVisible(perfil)}</p>
              <p className="truncate text-xs text-pizarra">{perfil.correo}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => void cerrarSesion()}
          title={contraida ? 'Cerrar sesión' : undefined}
          aria-label={contraida ? 'Cerrar sesión' : undefined}
          className={cn('flex h-10 w-full items-center gap-3 rounded-xl text-sm font-medium text-pizarra hover:bg-niebla hover:text-marea', contraida ? 'justify-center' : 'px-3')}
        >
          <LogOut className="size-5 shrink-0" strokeWidth={1.9} aria-hidden />
          {!contraida && 'Cerrar sesión'}
        </button>
        <button
          type="button"
          onClick={alternar}
          aria-expanded={!contraida}
          aria-label={contraida ? 'Expandir menú' : 'Contraer menú'}
          title={contraida ? 'Expandir menú' : 'Contraer menú'}
          className={cn('mt-1 flex h-10 w-full items-center gap-3 rounded-xl text-sm font-medium text-pizarra hover:bg-niebla hover:text-marea', contraida ? 'justify-center' : 'px-3')}
        >
          {contraida ? <PanelLeftOpen className="size-5" strokeWidth={1.9} aria-hidden /> : <PanelLeftClose className="size-5" strokeWidth={1.9} aria-hidden />}
          {!contraida && 'Contraer menú'}
        </button>
      </div>
    </aside>
  )
}
