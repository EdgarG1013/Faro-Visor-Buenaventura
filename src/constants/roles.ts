import type { Rol } from '@/types/database'

/** Panel de inicio de cada rol. */
export const PANEL_POR_ROL: Record<Rol, string> = {
  ciudadano: '/panel',
  entidad: '/panel/entidad',
  admin: '/panel/admin',
  admin_super: '/panel/admin',
}
