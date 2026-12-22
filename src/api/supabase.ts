import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Cliente único de Supabase para toda la app.
 * Las credenciales vienen de variables de entorno (ver `.env.example`).
 *
 * Si faltan, la app sigue funcionando en modo sin conexión: las páginas
 * públicas cargan y los servicios devuelven un error claro en lugar de romper.
 */
import { supabaseConfigurado } from './config'

const url = import.meta.env.VITE_SUPABASE_URL
const claveAnonima = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase: SupabaseClient | null = supabaseConfigurado
  ? createClient(url, claveAnonima, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

export class ErrorSinConexion extends Error {
  constructor() {
    super('La conexión con el servidor no está configurada. Copia .env.example como .env y complétalo.')
    this.name = 'ErrorSinConexion'
  }
}

/** Devuelve el cliente o lanza un error explicativo si no hay configuración. */
export function cliente(): SupabaseClient {
  if (!supabase) throw new ErrorSinConexion()
  return supabase
}
