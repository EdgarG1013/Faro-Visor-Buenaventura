import { Bell, House, ListChecks, Map, Plus, UserRound } from 'lucide-react'
import type { ConfigPanel } from '@/components/panel/tipos'

const inicio = { ruta: '/panel', etiqueta: 'Inicio', icono: House, exacta: true }
const reportes = { ruta: '/panel/reportes', etiqueta: 'Mis reportes', etiquetaCorta: 'Reportes', icono: ListChecks }
const mapa = { ruta: '/panel/mapa', etiqueta: 'Mapa', icono: Map }
const notificaciones = { ruta: '/panel/notificaciones', etiqueta: 'Notificaciones', icono: Bell, conContador: true }
const perfil = { ruta: '/panel/perfil', etiqueta: 'Perfil', icono: UserRound }

/** Panel ciudadano: barra lateral con todo y, en el celular, cuatro pestañas con "Reportar" al centro. */
export const CONFIG_CIUDADANO: ConfigPanel = {
  nombre: 'Panel ciudadano',
  inicio: '/panel',
  grupos: [{ destinos: [inicio, reportes, mapa, notificaciones, perfil] }],
  pestanas: [inicio, reportes, mapa, perfil],
  accionPrincipal: { ruta: '/panel/reportes/nuevo', etiqueta: 'Nuevo reporte', etiquetaCorta: 'Reportar', icono: Plus },
  notificaciones: notificaciones.ruta,
}
