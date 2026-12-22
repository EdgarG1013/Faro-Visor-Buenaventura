import type { Rol } from '@/types/database'

/** Panel de inicio de cada rol. */
export const PANEL_POR_ROL: Record<Rol, string> = {
  ciudadano: '/panel',
  entidad: '/panel/entidad',
  admin: '/panel/admin',
  admin_super: '/panel/admin',
}

/** Superadministrador: rol `admin_super` (o, en datos antiguos, `admin` con `tipo_admin = 'super'`). */
export function esSuperadmin(perfil: { rol: Rol; tipo_admin?: 'super' | 'normal' | null } | null): boolean {
  return perfil?.rol === 'admin_super' || (perfil?.rol === 'admin' && perfil.tipo_admin === 'super')
}
