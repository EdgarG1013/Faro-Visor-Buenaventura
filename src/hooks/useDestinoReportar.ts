import { useSesion } from './useSesion'
import { PANEL_POR_ROL } from '@/constants/roles'

/** A dónde lleva "Reportar": al formulario si ya es ciudadano con sesión, a su panel si tiene otro rol, o al registro. */
export function useDestinoReportar(): string {
  const { perfil } = useSesion()
  if (!perfil) return '/registrarse'
  return perfil.rol === 'ciudadano' ? '/panel/reportes/nuevo' : PANEL_POR_ROL[perfil.rol]
}
