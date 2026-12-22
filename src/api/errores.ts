/**
 * true si el error viene de una tabla o función que todavía no existe en la
 * base (las migraciones de supabase/migrations no se han aplicado).
 */
export function faltaMigracion(error: unknown): boolean {
  const codigo = (error as { code?: string } | null)?.code
  return codigo === 'PGRST202' || codigo === 'PGRST205' || codigo === '42P01' || codigo === '42883'
}
