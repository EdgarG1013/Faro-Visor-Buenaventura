import type { Usuario } from '@/types/database'
import { cn } from '@/lib/utils'

/** Foto del perfil o, si no hay, la inicial del nombre. */
export function Avatar({ perfil, className }: { perfil: Pick<Usuario, 'nombre' | 'foto_perfil'> | null; className?: string }) {
  const inicial = perfil?.nombre?.trim().charAt(0).toUpperCase() || '?'
  if (perfil?.foto_perfil) {
    return <img src={perfil.foto_perfil} alt="" referrerPolicy="no-referrer" className={cn('size-9 shrink-0 rounded-full object-cover', className)} />
  }
  return (
    <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-pacifico-700 font-bold text-white', className)}>
      {inicial}
    </span>
  )
}
