import { useContext } from 'react'
import { SesionContexto } from '@/contexts/sesionContexto'

export function useSesion() {
  const sesion = useContext(SesionContexto)
  if (!sesion) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>')
  return sesion
}
