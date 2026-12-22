import { LayoutPanel } from '@/components/panel/LayoutPanel'
import { CONFIG_CIUDADANO } from './navegacion'

/** Panel ciudadano: barra lateral (md+) o barra superior y pestañas con "Reportar" al centro (celular). */
export function LayoutCiudadano() {
  return <LayoutPanel config={CONFIG_CIUDADANO} />
}
