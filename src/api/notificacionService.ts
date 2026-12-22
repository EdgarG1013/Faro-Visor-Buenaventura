import type { Notificacion } from '@/types/database'
import { cliente } from './supabase'

export async function listarNotificaciones(idUsuario: string, limite = 50): Promise<Notificacion[]> {
  const { data, error } = await cliente()
    .from('notificaciones')
    .select('*')
    .eq('id_usuario', idUsuario)
    .order('fecha_creacion', { ascending: false })
    .limit(limite)
  if (error) throw error
  return (data ?? []) as Notificacion[]
}

export async function contarNoLeidas(idUsuario: string): Promise<number> {
  const { count, error } = await cliente()
    .from('notificaciones')
    .select('id_notificacion', { count: 'exact', head: true })
    .eq('id_usuario', idUsuario)
    .eq('leida', false)
  if (error) throw error
  return count ?? 0
}

export async function marcarLeida(idNotificacion: number) {
  const { error } = await cliente()
    .from('notificaciones')
    .update({ leida: true, fecha_leida: new Date().toISOString() })
    .eq('id_notificacion', idNotificacion)
  if (error) throw error
}

export async function marcarTodasLeidas(idUsuario: string) {
  const { error } = await cliente()
    .from('notificaciones')
    .update({ leida: true, fecha_leida: new Date().toISOString() })
    .eq('id_usuario', idUsuario)
    .eq('leida', false)
  if (error) throw error
}

/** Escucha notificaciones nuevas en tiempo real; devuelve la función para dejar de escuchar. */
export function escucharNotificaciones(idUsuario: string, alLlegar: () => void) {
  // Nombre único por suscripción: si el componente se vuelve a montar antes de
  // que Supabase cierre el canal anterior, reutilizar el nombre devolvería ese
  // canal ya suscrito y `.on()` fallaría.
  const sufijo = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)
  const canal = cliente()
    .channel(`notificaciones-${idUsuario}-${sufijo}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notificaciones', filter: `id_usuario=eq.${idUsuario}` }, alLlegar)
    .subscribe()
  return () => {
    void cliente().removeChannel(canal)
  }
}
