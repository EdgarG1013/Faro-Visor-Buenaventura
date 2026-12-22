import type { Rol } from '@/types/database'

/** Panel de inicio de cada rol. */
export const PANEL_POR_ROL: Record<Rol, string> = {
  ciudadano: '/panel',
  entidad: '/panel/entidad',
  admin: '/panel/admin',
  admin_super: '/panel/admin',
}

/** Superadministrador: rol `admin_super` (la columna `tipo_admin` se eliminó; ver docs/BASE-DE-DATOS.md). */
export function esSuperadmin(perfil: { rol: Rol } | null): boolean {
  return perfil?.rol === 'admin_super'
}

/** Nombre de cada rol para mostrar. */
export const ETIQUETA_ROL: Record<Rol, string> = {
  ciudadano: 'Ciudadano',
  entidad: 'Entidad',
  admin: 'Administrador',
  admin_super: 'Superadministrador',
}

/** Insignia de cada rol (borde y fondo suaves, texto oscuro). */
export const INSIGNIA_ROL: Record<Rol, string> = {
  ciudadano: 'border-linea bg-niebla text-marea',
  entidad: 'border-pacifico/30 bg-pacifico-50 text-pacifico-900',
  admin: 'border-marea/25 bg-marea/5 text-marea',
  admin_super: 'border-haz/60 bg-haz-50 text-marea',
}
