import { Link, NavLink } from 'react-router'
import { ArrowLeft, Bell } from 'lucide-react'
import { Faro } from '@/components/comunes/Faro'
import { cn } from '@/lib/utils'
import type { ConfigPanel, DatosRutaPanel } from './tipos'

/** Barra superior del celular, al estilo de una app de Android. */
export function BarraSuperiorMovil({ config, datos, noLeidas }: { config: ConfigPanel; datos: DatosRutaPanel; noLeidas: number }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 print:hidden items-center gap-2 border-b border-linea bg-white/95 px-2 backdrop-blur md:hidden">
      {datos.atras ? (
        <Link to={datos.atras} aria-label="Volver" className="grid size-11 place-items-center rounded-full text-marea hover:bg-niebla">
          <ArrowLeft className="size-6" aria-hidden />
        </Link>
      ) : (
        <Link to={config.inicio} aria-label="Faro Visor, ir al inicio del panel" className="grid size-11 place-items-center">
          <Faro variante="color" className="h-8 w-auto" />
        </Link>
      )}
      {datos.h1Propio ? (
        <p className="min-w-0 flex-1 truncate font-display text-lg font-bold">{datos.titulo}</p>
      ) : (
        <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{datos.titulo}</h1>
      )}
      {config.notificaciones && (
        <NavLink
          to={config.notificaciones}
          aria-label={noLeidas ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
          className={({ isActive }) => cn('relative grid size-11 place-items-center rounded-full hover:bg-niebla', isActive ? 'text-marea' : 'text-pizarra')}
        >
          <Bell className="size-6" strokeWidth={1.9} aria-hidden />
          {noLeidas > 0 && (
            <span className="absolute top-1.5 right-1.5 grid min-w-5 place-items-center rounded-full bg-senal px-1 text-[0.6875rem] leading-5 font-bold text-white ring-2 ring-white" aria-hidden>
              {noLeidas > 9 ? '9+' : noLeidas}
            </span>
          )}
        </NavLink>
      )}
    </header>
  )
}
