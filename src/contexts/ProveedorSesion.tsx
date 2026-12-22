import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabaseConfigurado } from '@/api/config'
import type { Usuario } from '@/types/database'
import type { Rol } from '@/types/database'
import { movimientoReducido, tomarBienvenida } from '@/lib/transicionSesion'
import { TransicionSesion, type Transicion } from '@/components/comunes/TransicionSesion'
import { router } from '@/routes'
import { SesionContexto, type EstadoSesion } from './sesionContexto'

const SUBTITULO_ENTRADA: Record<Rol, string> = {
  ciudadano: 'Abriendo tu panel…',
  entidad: 'Abriendo el panel de tu entidad…',
  admin: 'Abriendo el panel de administración…',
  admin_super: 'Abriendo el panel de administración…',
}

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
  const [transicion, setTransicion] = useState<Transicion | null>(null)

  /** Muestra la transición y la desvanece al terminar (o cuando se pida). */
  const ocultarTransicion = useCallback(() => {
    setTransicion((t) => t && { ...t, saliendo: true })
    window.setTimeout(() => setTransicion(null), 320)
  }, [])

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
        // Bienvenida solo tras iniciar sesión (no al recargar)
        if (tomarBienvenida()) {
          const duracion = movimientoReducido() ? 700 : 1600
          setTransicion({ tipo: 'entrada', titulo: p.nombre ? `Hola, ${p.nombre}` : 'Hola', subtitulo: SUBTITULO_ENTRADA[p.rol] ?? 'Abriendo tu panel…', duracion })
          window.setTimeout(ocultarTransicion, duracion)
        }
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
  }, [ocultarTransicion])

  /**
   * Cierra la sesión con la despedida en pantalla: se muestra al menos un
   * momento (aunque la salida sea instantánea) y termina en la portada.
   */
  const cerrarSesion = useCallback(async () => {
    const duracion = movimientoReducido() ? 600 : 1300
    setTransicion({ tipo: 'salida', titulo: perfil?.nombre ? `Hasta pronto, ${perfil.nombre}` : 'Hasta pronto', subtitulo: 'Cerrando tu sesión…', duracion })
    const minimo = new Promise((resolver) => window.setTimeout(resolver, duracion))
    try {
      const { cliente } = await import('@/api/supabase')
      const id = (await cliente().auth.getSession()).data.session?.user.id
      if (id) {
        const { registrarAcceso } = await import('@/api/usuarioService')
        await registrarAcceso(id, 'cierre_sesion').catch(() => {})
      }
      await cliente().auth.signOut()
    } finally {
      await minimo
      setUsuario(null)
      setPerfil(null)
      await router.navigate('/', { replace: true })
      ocultarTransicion()
    }
  }, [perfil?.nombre, ocultarTransicion])

  const valor = useMemo<EstadoSesion>(
    () => ({ usuario, perfil, cargando, error, cerrarSesion, actualizarPerfilLocal: setPerfil }),
    [usuario, perfil, cargando, error, cerrarSesion],
  )

  return (
    <SesionContexto.Provider value={valor}>
      {children}
      {transicion && <TransicionSesion transicion={transicion} />}
    </SesionContexto.Provider>
  )
}
