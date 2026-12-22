import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

interface EstadoConsulta<T> {
  datos: T | undefined
  /** true mientras no hay datos para las dependencias actuales (primera carga o cambio de página). */
  cargando: boolean
  error: unknown
  /** Vuelve a pedir los datos conservando los actuales mientras llegan (p. ej. después de guardar). */
  recargar: () => Promise<void>
}

/** Pide datos asíncronos con estados de carga y error; se repite cuando cambian `dependencias`. */
export function useConsulta<T>(consulta: () => Promise<T>, dependencias: unknown[]): EstadoConsulta<T> {
  const clave = JSON.stringify(dependencias)
  const [estado, setEstado] = useState<{ clave: string | null; datos?: T; error: unknown }>({ clave: null, error: null })
  const consultaActual = useRef(consulta)
  useLayoutEffect(() => {
    consultaActual.current = consulta
  })

  useEffect(() => {
    let vigente = true
    consultaActual.current().then(
      (datos) => vigente && setEstado({ clave, datos, error: null }),
      (error) => vigente && setEstado({ clave, error }),
    )
    return () => {
      vigente = false
    }
  }, [clave])

  const recargar = useCallback(async () => {
    try {
      const datos = await consultaActual.current()
      setEstado((s) => ({ clave: s.clave, datos, error: null }))
    } catch (error) {
      setEstado((s) => ({ ...s, error }))
    }
  }, [])

  const vigente = estado.clave === clave
  return { datos: vigente ? estado.datos : undefined, cargando: !vigente, error: vigente ? estado.error : null, recargar }
}
