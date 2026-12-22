import { BarChart3, Building2, ClipboardList, FileClock, House, Images, Map, MessageSquareQuote, ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import type { ConfigPanel, DestinoPanel } from '@/components/panel/tipos'

const inicio: DestinoPanel = { ruta: '/panel/admin', etiqueta: 'Inicio', icono: House, exacta: true }
const casos: DestinoPanel = { ruta: '/panel/admin/casos', etiqueta: 'Gestión de casos', etiquetaCorta: 'Casos', icono: ClipboardList }
const mapa: DestinoPanel = { ruta: '/panel/admin/mapa', etiqueta: 'Mapa de reportes', etiquetaCorta: 'Mapa', icono: Map }
const estadisticas: DestinoPanel = { ruta: '/panel/admin/estadisticas', etiqueta: 'Estadísticas', icono: BarChart3 }
const perfil: DestinoPanel = { ruta: '/panel/admin/perfil', etiqueta: 'Mi perfil', icono: UserRound }

/** Secciones exclusivas del superadministrador. */
const superadmin: DestinoPanel[] = [
  { ruta: '/panel/admin/usuarios', etiqueta: 'Usuarios', icono: UsersRound },
  { ruta: '/panel/admin/entidades', etiqueta: 'Entidades', icono: Building2 },
  { ruta: '/panel/admin/administradores', etiqueta: 'Administradores', icono: ShieldCheck },
  { ruta: '/panel/admin/testimonios', etiqueta: 'Testimonios', icono: MessageSquareQuote },
  { ruta: '/panel/admin/imagenes', etiqueta: 'Imágenes del sitio', icono: Images },
  { ruta: '/panel/admin/auditoria', etiqueta: 'Auditoría', icono: FileClock },
]

/**
 * Panel de administración. Las secciones dependen del rol (como en la
 * plataforma anterior): el superadministrador suma entidades,
 * administradores, testimonios e imágenes. En el celular, las cuatro
 * secciones más usadas van en pestañas y el resto en el cajón "Más".
 */
export function configAdmin(esSuper: boolean): ConfigPanel {
  return {
    nombre: 'Panel de administración',
    inicio: '/panel/admin',
    grupos: [
      { destinos: [inicio, casos, mapa, estadisticas] },
      ...(esSuper ? [{ titulo: 'Superadministración', destinos: superadmin }] : []),
      { titulo: 'Cuenta', destinos: [perfil] },
    ],
    pestanas: [inicio, casos, mapa, estadisticas],
    conMas: true,
  }
}
