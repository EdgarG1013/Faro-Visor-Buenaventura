import { useCallback, useEffect, useState } from 'react'
import { Outlet, useMatches } from 'react-router'
import { Toaster } from 'sonner'
import { useSesion } from '@/hooks/useSesion'
import { cn } from '@/lib/utils'
import { BarraLateral } from './BarraLateral'
import { BarraSuperiorMovil } from './BarraSuperiorMovil'
import { PestanasInferiores } from './PestanasInferiores'
import { CajonNavegacion } from './CajonNavegacion'
import type { ConfigPanel, DatosRutaPanel } from './tipos'

const CLAVE_CONTRAIDA = 'faro-visor:barra-contraida'

/** Contexto que el layout comparte con las páginas del panel (useOutletContext). */
export interface ContextoPanel {
  recargarNoLeidas: () => void
}

function preferenciaInicial(): boolean {
  try {
    const guardada = localStorage.getItem(CLAVE_CONTRAIDA)
    if (guardada !== null) return guardada === '1'
  } catch {
    // Sin acceso a localStorage: se decide por el ancho
  }
  // En tabletas arranca contraída para dejar más espacio al contenido
  return window.innerWidth < 1024
}

/**
 * Estructura común de los paneles: barra lateral contraíble (md+) y, en el
 * celular, barra superior, pestañas inferiores y cajón "Más".
 */
export function LayoutPanel({ config, reemplazo }: { config: ConfigPanel; /** Se muestra en lugar de la página (carga, error o cuenta sin datos). */ reemplazo?: React.ReactNode }) {
  const { usuario } = useSesion()
  const [contraida, setContraida] = useState(preferenciaInicial)
  const [masAbierto, setMasAbierto] = useState(false)
  const [noLeidas, setNoLeidas] = useState(0)

  const coincidencias = useMatches()
  const datos = ([...coincidencias].reverse().find((m) => (m.handle as DatosRutaPanel | undefined)?.titulo)?.handle as DatosRutaPanel | undefined) ?? {
    titulo: 'Panel',
  }

  const alternar = () =>
    setContraida((c) => {
      try {
        localStorage.setItem(CLAVE_CONTRAIDA, c ? '0' : '1')
      } catch {
        // Preferencia no persistente
      }
      return !c
    })

  const recargarNoLeidas = useCallback(() => {
    if (!usuario || !config.notificaciones) return
    void import('@/api/notificacionService')
      .then(({ contarNoLeidas }) => contarNoLeidas(usuario.id))
      .then(setNoLeidas)
      .catch(() => {})
  }, [usuario, config.notificaciones])

  // Conteo inicial, en tiempo real y al volver a la pestaña del navegador
  useEffect(() => {
    if (!usuario || !config.notificaciones) return
    recargarNoLeidas()
    let dejarDeEscuchar = () => {}
    void import('@/api/notificacionService').then(({ escucharNotificaciones }) => {
      dejarDeEscuchar = escucharNotificaciones(usuario.id, recargarNoLeidas)
    })
    const alVolver = () => document.visibilityState === 'visible' && recargarNoLeidas()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      dejarDeEscuchar()
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [usuario, config.notificaciones, recargarNoLeidas])

  const contexto: ContextoPanel = { recargarNoLeidas }

  return (
    <div className="flex min-h-svh bg-fondo-app">
      <a href="#contenido-panel" className="sr-only z-50 rounded-full bg-haz px-5 py-3 font-semibold text-hondo focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <BarraLateral config={config} contraida={contraida} alternar={alternar} noLeidas={noLeidas} />
      <div className="flex min-w-0 flex-1 flex-col">
        <BarraSuperiorMovil config={config} datos={datos} noLeidas={noLeidas} />
        <main
          id="contenido-panel"
          className={cn(
            'flex-1',
            datos.pantallaCompleta
              ? 'min-w-0'
              : cn('px-4 pt-5 sm:px-6 md:px-8 md:pt-8 md:pb-10 print:p-0', datos.sinPestanas ? 'pb-8' : 'pb-[calc(6rem+env(safe-area-inset-bottom))]'),
          )}
        >
          {reemplazo ?? <Outlet context={contexto} />}
        </main>
      </div>
      {!datos.sinPestanas && <PestanasInferiores config={config} abrirMas={() => setMasAbierto(true)} masAbierto={masAbierto} />}
      {config.conMas && <CajonNavegacion config={config} abierto={masAbierto} cerrar={() => setMasAbierto(false)} noLeidas={noLeidas} />}
      <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: 'var(--font-sans)' } }} />
    </div>
  )
}
