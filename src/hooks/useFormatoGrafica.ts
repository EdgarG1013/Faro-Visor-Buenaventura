import { useState } from 'react'

/** Formato elegido para una gráfica; se recuerda en este navegador (si se puede). */
export function useFormatoGrafica<T extends string>(clave: string, opciones: readonly T[], defecto: T): [T, (formato: T) => void] {
  const llave = `faro-visor:grafica:${clave}`
  const [formato, setFormato] = useState<T>(() => {
    try {
      const guardado = localStorage.getItem(llave) as T | null
      return guardado && opciones.includes(guardado) ? guardado : defecto
    } catch {
      return defecto
    }
  })
  const cambiar = (nuevo: T) => {
    setFormato(nuevo)
    try {
      localStorage.setItem(llave, nuevo)
    } catch {
      // Sin almacenamiento: el formato dura hasta salir de la página
    }
  }
  return [formato, cambiar]
}
