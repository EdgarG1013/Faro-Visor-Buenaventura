import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'
import { LogOut, X } from 'lucide-react'
import { Logo } from '@/components/comunes/Logo'
import { useSesion } from '@/hooks/useSesion'
import { nombreVisible } from '@/api/usuarioService'
import { cn } from '@/lib/utils'
import { Avatar } from './Avatar'
import type { ConfigPanel } from './tipos'

/**
 * Cajón lateral del celular con todas las secciones (patrón "navigation
 * drawer" de Android). Se abre desde la pestaña "Más"; usa <dialog> nativo,
 * así que atrapa el foco y se cierra con Escape o tocando fuera.
 */
export function CajonNavegacion({ config, abierto, cerrar, noLeidas }: { config: ConfigPanel; abierto: boolean; cerrar: () => void; noLeidas: number }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const { perfil, cerrarSesion } = useSesion()
  const { pathname } = useLocation()

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    else if (!abierto && d.open) d.close()
  }, [abierto])

  // Al navegar a otra sección, el cajón se cierra
  useEffect(() => {
    if (dialogo.current?.open) dialogo.current.close()
  }, [pathname])

  return (
    <dialog
      ref={dialogo}
      onClose={cerrar}
      onClick={(e) => e.target === dialogo.current && dialogo.current?.close()}
      aria-label={`Secciones del ${config.nombre.toLowerCase()}`}
      className="m-0 h-dvh max-h-none w-[min(20rem,85vw)] max-w-none bg-white p-0 text-marea backdrop:bg-hondo/50 open:flex open:flex-col open:animate-[cajon-entrada_200ms_var(--ease-salida)] motion-reduce:open:animate-none md:hidden"
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-linea pr-2 pl-4">
        <Logo className="h-12" />
        <button type="button" onClick={() => dialogo.current?.close()} aria-label="Cerrar menú" className="grid size-11 place-items-center rounded-full hover:bg-niebla">
          <X className="size-6" aria-hidden />
        </button>
      </div>

      {perfil && (
        <div className="flex items-center gap-3 border-b border-linea px-4 py-3">
          <Avatar perfil={perfil} className="size-10" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{nombreVisible(perfil)}</p>
            <p className="truncate text-sm text-pizarra">{perfil.correo}</p>
          </div>
        </div>
      )}

      <nav aria-label={config.nombre} className="flex-1 overflow-y-auto px-3 py-2">
        {config.grupos.map((grupo, g) => (
          <div key={grupo.titulo ?? g}>
            {grupo.titulo && <p className="mt-4 mb-1.5 px-3 text-xs font-semibold text-pizarra">{grupo.titulo}</p>}
            <ul className="space-y-1">
              {grupo.destinos.map(({ ruta, etiqueta, icono: Icono, exacta, conContador }) => (
                <li key={ruta}>
                  <NavLink
                    to={ruta}
                    end={exacta}
                    className={({ isActive }) =>
                      cn('flex h-12 items-center gap-3 rounded-full px-4 font-medium', isActive ? 'bg-marea/12 font-semibold text-marea' : 'text-pizarra hover:bg-niebla')
                    }
                  >
                    <Icono className="size-5 shrink-0" strokeWidth={1.9} aria-hidden />
                    <span className="flex-1">{etiqueta}</span>
                    {conContador && noLeidas > 0 && <span className="rounded-full bg-senal px-2 text-xs leading-5 font-bold text-white">{noLeidas}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-linea p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => void cerrarSesion()} className="flex h-12 w-full items-center gap-3 rounded-full px-4 font-medium text-pizarra hover:bg-niebla">
          <LogOut className="size-5" strokeWidth={1.9} aria-hidden />
          Cerrar sesión
        </button>
      </div>
    </dialog>
  )
}
