import { Bell, House, ListChecks, Map, Plus, UserRound, type LucideIcon } from 'lucide-react'

export interface DestinoPanel {
  ruta: string
  etiqueta: string
  icono: LucideIcon
  /** Coincidencia exacta (solo para Inicio). */
  exacta?: boolean
}

export const DESTINOS = {
  inicio: { ruta: '/panel', etiqueta: 'Inicio', icono: House, exacta: true },
  reportes: { ruta: '/panel/reportes', etiqueta: 'Mis reportes', icono: ListChecks },
  nuevo: { ruta: '/panel/reportes/nuevo', etiqueta: 'Reportar', icono: Plus },
  mapa: { ruta: '/panel/mapa', etiqueta: 'Mapa', icono: Map },
  notificaciones: { ruta: '/panel/notificaciones', etiqueta: 'Notificaciones', icono: Bell },
  perfil: { ruta: '/panel/perfil', etiqueta: 'Perfil', icono: UserRound },
} satisfies Record<string, DestinoPanel>

/** Barra lateral (pantallas medianas y grandes). "Reportar" va aparte como botón principal. */
export const DESTINOS_BARRA_LATERAL: DestinoPanel[] = [DESTINOS.inicio, DESTINOS.reportes, DESTINOS.mapa, DESTINOS.notificaciones, DESTINOS.perfil]

/** Pestañas inferiores (celular), con "Reportar" en el centro. */
export const DESTINOS_INFERIORES: DestinoPanel[] = [DESTINOS.inicio, { ...DESTINOS.reportes, etiqueta: 'Reportes' }, DESTINOS.nuevo, DESTINOS.mapa, DESTINOS.perfil]

/** Datos que cada ruta del panel declara en `handle` para la barra superior. */
export interface DatosRutaPanel {
  titulo: string
  /** Ruta del botón "atrás" en el celular (pantallas secundarias). */
  atras?: string
  /** Oculta las pestañas inferiores (formularios a pantalla completa). */
  sinPestanas?: boolean
  /** La página trae su propio h1 (p. ej. el título del reporte); la barra superior no lo repite como h1. */
  h1Propio?: boolean
  /** La página ocupa todo el espacio disponible, sin márgenes (p. ej. el mapa). */
  pantallaCompleta?: boolean
}
