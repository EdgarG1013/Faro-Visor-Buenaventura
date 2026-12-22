import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { LoaderCircle } from 'lucide-react'
import type { Rol } from '@/types/database'
import { useSesion } from '@/hooks/useSesion'
import { botonClases } from '@/components/ui/boton'
import { PANEL_POR_ROL } from '@/constants/roles'

interface RutaProtegidaProps {
  roles: Rol[]
  children: ReactNode
}

/**
 * Exige sesión iniciada y un rol permitido. Sin sesión envía a iniciar sesión
 * (y vuelve aquí después); con otro rol envía a su propio panel.
 */
export function RutaProtegida({ roles, children }: RutaProtegidaProps) {
  const { usuario, perfil, cargando, error, cerrarSesion } = useSesion()
  const ubicacion = useLocation()

  if (cargando) {
    return (
      <div className="grid min-h-screen place-items-center bg-niebla" role="status">
        <div className="flex flex-col items-center gap-3 text-pizarra">
          <LoaderCircle className="size-8 animate-spin text-marea motion-reduce:animate-none" aria-hidden />
          Verificando tu sesión…
        </div>
      </div>
    )
  }

  if (!usuario) return <Navigate to="/iniciar-sesion" replace state={{ desde: ubicacion.pathname }} />

  if (error || !perfil) {
    return (
      <div className="grid min-h-screen place-items-center bg-niebla px-4">
        <div className="max-w-sm text-center" role="alert">
          <p className="text-lg font-bold">No pudimos abrir tu panel</p>
          <p className="mt-2 text-pizarra">{error ?? 'Tu perfil no está disponible.'}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className={botonClases('marea')}>
              Reintentar
            </button>
            <button type="button" onClick={() => void cerrarSesion()} className={botonClases('contorno')}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (perfil.estado_cuenta === 'inactivo') {
    return (
      <div className="grid min-h-screen place-items-center bg-niebla px-4">
        <div className="max-w-sm text-center" role="alert">
          <p className="text-lg font-bold">Tu cuenta está inactiva</p>
          <p className="mt-2 text-pizarra">Si crees que es un error, comunícate con la administración de la plataforma.</p>
          <button type="button" onClick={() => void cerrarSesion()} className={botonClases('marea', 'mt-6')}>
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  if (!roles.includes(perfil.rol)) return <Navigate to={PANEL_POR_ROL[perfil.rol]} replace />

  return <>{children}</>
}
