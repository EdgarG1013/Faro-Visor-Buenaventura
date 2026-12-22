import { createContext, useContext } from 'react'
import type { EntidadConUsuario } from '@/api/adminService'
import { listarBandeja } from '@/api/entidadService'
import { useConsulta } from '@/hooks/useConsulta'

/** Entidad vinculada a la cuenta; el layout solo muestra las páginas cuando existe. */
export const ContextoEntidad = createContext<EntidadConUsuario | null>(null)

export function useEntidad(): EntidadConUsuario {
  const entidad = useContext(ContextoEntidad)
  if (!entidad) throw new Error('useEntidad solo funciona dentro del panel de entidad.')
  return entidad
}

/** Casos asignados a la entidad con su última respuesta. */
export function useBandeja() {
  const entidad = useEntidad()
  return useConsulta(() => listarBandeja(entidad.id_entidad), [entidad.id_entidad])
}

/** Aviso corto del estado de la conversación (tarjetas y tabla). */
export function avisoRespuesta(c: { esperaRespuesta: boolean; ultima?: { deCiudadano: boolean } }): string | undefined {
  if (!c.esperaRespuesta) return undefined
  return c.ultima?.deCiudadano ? 'El ciudadano escribió y espera respuesta' : 'Sin respuesta de tu entidad'
}
