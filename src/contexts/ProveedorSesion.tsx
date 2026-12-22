import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabaseConfigurado } from '@/api/config'
import type { Usuario } from '@/types/database'
import { SesionContexto, type EstadoSesion } from './sesionContexto'

/**
 * Mantiene la sesión de Supabase y el perfil del usuario disponibles para toda
 * la app. En el primer ingreso crea el perfil como ciudadano.
 * Supabase se carga de forma diferida: la landing no lo descarga.
 */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null)
  const [perfil, setPerfil] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(supabaseConfigurado)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabaseConfigurado) return
    let vigente = true
    let desuscribir = () => {}

    const cargarPerfil = async (u: User | null) => {
      if (!vigente) return
      setUsuario(u)
      if (!u) {
        setPerfil(null)
        setCargando(false)
        return
      }
      try {
        const { asegurarPerfil, registrarAcceso } = await import('@/api/usuarioService')
        const p = await asegurarPerfil(u)
        if (!vigente) return
        setPerfil(p)
        setError(null)
        void registrarAcceso(u.id).catch(() => {})
      } catch {
        if (vigente) setError('No pudimos cargar tu perfil. Revisa tu conexión e inténtalo de nuevo.')
      } finally {
        if (vigente) setCargando(false)
      }
    }

    void import('@/api/supabase').then(({ cliente }) => {
      const auth = cliente().auth
      void auth.getSession().then(({ data }) => cargarPerfil(data.session?.user ?? null))
      const { data } = auth.onAuthStateChange((evento, sesion) => {
        // Solo recargar el perfil cuando cambia el usuario, no en cada renovación del token
        if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT' || evento === 'USER_UPDATED') {
          // Fuera del callback de Supabase para no bloquear su cola de eventos
          setTimeout(() => void cargarPerfil(sesion?.user ?? null), 0)
        }
      })
      desuscribir = () => data.subscription.unsubscribe()
    })

    return () => {
      vigente = false
      desuscribir()
    }
  }, [])

  const cerrarSesion = useCallback(async () => {
    const { cliente } = await import('@/api/supabase')
    const id = (await cliente().auth.getSession()).data.session?.user.id
    if (id) {
      const { registrarAcceso } = await import('@/api/usuarioService')
      await registrarAcceso(id, 'cierre_sesion').catch(() => {})
    }
    await cliente().auth.signOut()
    setUsuario(null)
    setPerfil(null)
  }, [])

  const valor = useMemo<EstadoSesion>(
    () => ({ usuario, perfil, cargando, error, cerrarSesion, actualizarPerfilLocal: setPerfil }),
    [usuario, perfil, cargando, error, cerrarSesion],
  )

  return <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>
}
