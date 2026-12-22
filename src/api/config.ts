/**
 * Indica si hay credenciales de Supabase. Vive aparte de `supabase.ts` para
 * que la landing pueda consultarlo sin descargar la librería de Supabase.
 */
export const supabaseConfigurado = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY,
)
