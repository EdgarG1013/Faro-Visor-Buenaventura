/**
 * La bienvenida solo se muestra tras un inicio de sesión real (no al recargar
 * la página con la sesión abierta). Se marca al iniciar sesión, también antes
 * de ir a Google, y se consume una vez al cargar el perfil.
 */
const CLAVE = 'faro-visor:bienvenida'

export function marcarBienvenida() {
  try {
    sessionStorage.setItem(CLAVE, '1')
  } catch {
    // Sin almacenamiento no hay animación de bienvenida
  }
}

export function tomarBienvenida(): boolean {
  try {
    const hay = sessionStorage.getItem(CLAVE) === '1'
    sessionStorage.removeItem(CLAVE)
    return hay
  } catch {
    return false
  }
}

export const movimientoReducido = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
