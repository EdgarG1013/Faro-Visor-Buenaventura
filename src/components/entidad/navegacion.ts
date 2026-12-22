import { BarChart3, Bell, ClipboardList, House, Map, MessageSquareReply, UserRound } from 'lucide-react'
import type { ConfigPanel, DestinoPanel } from '@/components/panel/tipos'

const inicio: DestinoPanel = { ruta: '/panel/entidad', etiqueta: 'Inicio', icono: House, exacta: true }
const casos: DestinoPanel = { ruta: '/panel/entidad/casos', etiqueta: 'Gestión de casos', etiquetaCorta: 'Casos', icono: ClipboardList }
const respuestas: DestinoPanel = { ruta: '/panel/entidad/respuestas', etiqueta: 'Respuestas', icono: MessageSquareReply }
const mapa: DestinoPanel = { ruta: '/panel/entidad/mapa', etiqueta: 'Mapa de reportes', etiquetaCorta: 'Mapa', icono: Map }
const estadisticas: DestinoPanel = { ruta: '/panel/entidad/estadisticas', etiqueta: 'Estadísticas', icono: BarChart3 }
const notificaciones: DestinoPanel = { ruta: '/panel/entidad/notificaciones', etiqueta: 'Notificaciones', icono: Bell, conContador: true }
const perfil: DestinoPanel = { ruta: '/panel/entidad/perfil', etiqueta: 'Mi perfil', icono: UserRound }

/**
 * Panel de la entidad responsable, con las secciones del panel anterior
 * (Dashboard, Gestión de casos, Mapa y Respuestas). En el celular, esas
 * cuatro van en pestañas; estadísticas, notificaciones y perfil, en "Más".
 */
export const CONFIG_ENTIDAD: ConfigPanel = {
  nombre: 'Panel de entidad',
  inicio: '/panel/entidad',
  grupos: [
    { destinos: [inicio, casos, respuestas, mapa, estadisticas] },
    { titulo: 'Cuenta', destinos: [notificaciones, perfil] },
  ],
  pestanas: [inicio, casos, respuestas, mapa],
  conMas: true,
  notificaciones: notificaciones.ruta,
}
