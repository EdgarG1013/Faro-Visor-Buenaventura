import { createClient } from '@supabase/supabase-js'

/**
 * Cliente único de Supabase para toda la app.
 * Las credenciales vienen de variables de entorno (ver `.env.example`);
 * nunca se escriben en el código.
 *
 * Los servicios por dominio (reportes, usuarios, entidades…) viven en
 * archivos hermanos de este: `reporteService.ts`, `usuarioService.ts`, etc.
 */
const url = import.meta.env.VITE_SUPABASE_URL
const claveAnonima = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !claveAnonima) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Copia .env.example como .env y complétalo.',
  )
}

export const supabase = createClient(url, claveAnonima, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
