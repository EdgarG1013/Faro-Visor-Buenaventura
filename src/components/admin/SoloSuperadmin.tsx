import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { esSuperadmin } from '@/constants/roles'
import { botonClases } from '@/components/ui/boton'
import { EstadoVacio } from '@/components/panel/EstadoVacio'

/** Secciones reservadas al superadministrador. */
export function SoloSuperadmin({ children }: { children: ReactNode }) {
  const { perfil } = useSesion()
  if (esSuperadmin(perfil)) return <>{children}</>
  return (
    <EstadoVacio
      icono={ShieldAlert}
      titulo="Esta sección es solo para superadministradores"
      texto="Si necesitas acceso, pídeselo a un superadministrador de la plataforma."
      accion={<Link to="/panel/admin" className={botonClases('marea')}>Volver al inicio</Link>}
    />
  )
}
