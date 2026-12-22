import type { User } from '@supabase/supabase-js'
import type { Usuario } from '@/types/database'
import { cliente } from './supabase'
import { borrarDeStorage, subirArchivo } from './adjuntoService'

const DIRECCION_POR_DEFECTO = 'Buenaventura, Valle del Cauca, Colombia'

export async function obtenerPerfil(id: string): Promise<Usuario | null> {
  const { data, error } = await cliente().from('usuario').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as Usuario | null
}

/**
 * Devuelve el perfil del usuario y, si es su primer ingreso, lo crea como
 * ciudadano con los datos que dio al registrarse (o los de su cuenta de Google).
 * El rol siempre sale de la tabla `usuario`, nunca de los metadatos de la sesión.
 */
export async function asegurarPerfil(usuario: User): Promise<Usuario> {
  const existente = await obtenerPerfil(usuario.id)
  if (existente) return existente

  const meta = usuario.user_metadata ?? {}
  const nombreCompleto: string = meta.full_name || meta.name || ''
  const [primero, ...resto] = nombreCompleto.trim().split(/\s+/)
  const nuevo = {
    id: usuario.id,
    correo: usuario.email?.toLowerCase() ?? null,
    nombre: meta.nombre || primero || usuario.email?.split('@')[0] || 'Ciudadano',
    apellido: meta.apellido || resto.join(' ') || null,
    rol: 'ciudadano' as const,
    telefono: meta.phone || null,
    direccion: DIRECCION_POR_DEFECTO,
    foto_perfil: meta.avatar_url || meta.picture || null,
    verificado_email: Boolean(usuario.email_confirmed_at),
    estado_cuenta: 'activo' as const,
  }
  const { data, error } = await cliente().from('usuario').insert(nuevo).select().single()
  if (error) throw error
  return data as Usuario
}

/**
 * Registra el acceso en `registro_acceso` (la base guarda la IP y la fecha) y
 * actualiza el último acceso. Sin la migración nueva, solo actualiza la fecha.
 */
export async function registrarAcceso(id: string, evento: 'inicio_sesion' | 'cierre_sesion' = 'inicio_sesion') {
  const { describirDispositivo } = await import('@/lib/dispositivo')
  const { error } = await cliente().rpc('registrar_acceso', { p_evento: evento, p_agente: describirDispositivo() })
  if (error && evento === 'inicio_sesion') {
    await cliente().from('usuario').update({ fecha_ultimo_acceso: new Date().toISOString() }).eq('id', id)
  }
}

export type CambiosPerfil = Partial<Pick<Usuario, 'nombre' | 'apellido' | 'telefono' | 'direccion'>>

export async function actualizarPerfil(id: string, cambios: CambiosPerfil): Promise<Usuario> {
  const { data, error } = await cliente().from('usuario').update(cambios).eq('id', id).select().single()
  if (error) throw error
  return data as Usuario
}

/**
 * Sube la nueva foto de perfil (ya recortada), la guarda en `foto_perfil` y
 * borra la anterior si estaba en nuestro almacenamiento.
 */
export async function cambiarFotoPerfil(perfil: Pick<Usuario, 'id' | 'foto_perfil'>, foto: File): Promise<Usuario> {
  const { url } = await subirArchivo(foto, perfil.id)
  const actualizado = await actualizarFoto(perfil.id, url)
  void borrarDeStorage(perfil.foto_perfil).catch(() => {})
  return actualizado
}

export async function quitarFotoPerfil(perfil: Pick<Usuario, 'id' | 'foto_perfil'>): Promise<Usuario> {
  const actualizado = await actualizarFoto(perfil.id, null)
  void borrarDeStorage(perfil.foto_perfil).catch(() => {})
  return actualizado
}

async function actualizarFoto(id: string, url: string | null): Promise<Usuario> {
  const { data, error } = await cliente().from('usuario').update({ foto_perfil: url }).eq('id', id).select().single()
  if (error) throw error
  return data as Usuario
}

export function nombreVisible(perfil: Pick<Usuario, 'nombre' | 'apellido'> | null): string {
  if (!perfil) return ''
  return [perfil.nombre, perfil.apellido].filter(Boolean).join(' ')
}
