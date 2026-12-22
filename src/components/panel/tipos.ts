import type { LucideIcon } from 'lucide-react'

export interface DestinoPanel {
  ruta: string
  etiqueta: string
  /** Etiqueta corta para las pestañas del celular. */
  etiquetaCorta?: string
  icono: LucideIcon
  /** Coincidencia exacta (para la ruta de inicio). */
  exacta?: boolean
  /** Muestra el contador de notificaciones sin leer. */
  conContador?: boolean
}

export interface GrupoDestinos {
  /** Título del grupo en la barra lateral y el cajón (opcional para el primero). */
  titulo?: string
  destinos: DestinoPanel[]
}

export interface ConfigPanel {
  /** Nombre del panel para lectores de pantalla ("Panel ciudadano", "Panel de administración"). */
  nombre: string
  /** Ruta de inicio del panel (logo). */
  inicio: string
  /** Secciones de la barra lateral y del cajón "Más", agrupadas. */
  grupos: GrupoDestinos[]
  /** Pestañas inferiores del celular (máximo 5 contando "Más"). */
  pestanas: DestinoPanel[]
  /** Botón destacado (amarillo). En el celular va como pestaña central. */
  accionPrincipal?: DestinoPanel
  /** Añade la pestaña "Más" que abre el cajón con todas las secciones. */
  conMas?: boolean
  /** Ruta de notificaciones: muestra la campana en el celular y activa el contador. */
  notificaciones?: string
}

/** Datos que cada ruta del panel declara en `handle` para la barra superior. */
export interface DatosRutaPanel {
  titulo: string
  /** Ruta del botón "atrás" en el celular (pantallas secundarias). */
  atras?: string
  /** Oculta las pestañas inferiores (formularios a pantalla completa). */
  sinPestanas?: boolean
  /** La página trae su propio h1; la barra superior no lo repite como h1. */
  h1Propio?: boolean
  /** La página ocupa todo el espacio disponible, sin márgenes (p. ej. el mapa). */
  pantallaCompleta?: boolean
}
