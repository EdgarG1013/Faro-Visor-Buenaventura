import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { PANEL_POR_ROL } from '@/constants/roles'
import { Avatar } from '@/components/panel/Avatar'
import { botonClases } from '@/components/ui/boton'
import { cn } from '@/lib/utils'

interface BotonSesionProps {
  /** `barra`: en la barra superior. `menu`: a todo el ancho, en el menú del celular. */
  variante?: 'barra' | 'menu'
  alNavegar?: () => void
}

/**
 * Acceso a la cuenta en las páginas públicas: con sesión iniciada muestra la
 * foto y el nombre con "Entrar al panel"; sin sesión, iniciar sesión y crear
 * cuenta. Mientras se verifica la sesión reserva el espacio para no saltar.
 */
export function BotonSesion({ variante = 'barra', alNavegar }: BotonSesionProps) {
  const { perfil, cargando } = useSesion()
  const menu = variante === 'menu'

  if (cargando) return <span aria-hidden className={cn('block', menu ? 'h-28' : 'h-11 w-64')} />

  if (perfil) {
    return (
      <Link
        to={PANEL_POR_ROL[perfil.rol]}
        onClick={alNavegar}
        className={cn(
          'group inline-flex items-center gap-3 rounded-full bg-marea py-1.5 pr-4 pl-1.5 text-white transition-colors hover:bg-marea-800',
          menu && 'w-full',
        )}
      >
        <Avatar perfil={perfil} className="size-9 ring-2 ring-white/30" />
        <span className="min-w-0 flex-1 text-left leading-tight">
          <span className="block max-w-40 truncate text-sm font-semibold">{perfil.nombre ?? 'Mi cuenta'}</span>
          <span className="block text-xs text-white/80">Entrar al panel</span>
        </span>
        <ChevronRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
      </Link>
    )
  }

  if (menu) {
    return (
      <div className="flex flex-col gap-3">
        <Link to="/registrarse" onClick={alNavegar} className={botonClases('marea')}>Crear cuenta</Link>
        <Link to="/iniciar-sesion" onClick={alNavegar} className={botonClases('contorno')}>Iniciar sesión</Link>
      </div>
    )
  }
  return (
    <>
      <Link to="/iniciar-sesion" className="font-semibold text-marea hover:text-pacifico-700">Iniciar sesión</Link>
      <Link to="/registrarse" className={botonClases('marea', 'py-2.5')}>Crear cuenta</Link>
    </>
  )
}
