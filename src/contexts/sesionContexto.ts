import { createContext } from 'react'
import type { User } from '@supabase/supabase-js'
import type { Usuario } from '@/types/database'

export interface EstadoSesion {
  /** Usuario de Supabase Auth (null si no hay sesión). */
  usuario: User | null
  /** Fila de la tabla `usuario`: nombre, rol, datos de contacto. */
  perfil: Usuario | null
  cargando: boolean
  /** Mensaje si la sesión existe pero no se pudo cargar o crear el perfil. */
  error: string | null
  cerrarSesion: () => Promise<void>
  actualizarPerfilLocal: (perfil: Usuario) => void
}

export const SesionContexto = createContext<EstadoSesion | null>(null)
