import { createBrowserRouter } from 'react-router'
import { Landing } from './pages/Landing'
import type { DatosRutaPanel } from './components/panel/tipos'

/** Carga una página en su propio archivo JS, solo cuando se visita. */
const pagina = (cargar: () => Promise<{ Component: React.ComponentType }>) => async () => cargar()

const enConstruccion = (titulo: string) =>
  pagina(async () => {
    const { EnConstruccion } = await import('./pages/EnConstruccion')
    return { Component: () => <EnConstruccion titulo={titulo} /> }
  })

/** Panel protegido para un rol, con su layout cargado de forma diferida. */
const panelProtegido = (roles: Parameters<typeof import('./components/RutaProtegida').RutaProtegida>[0]['roles'], cargarLayout: () => Promise<React.ComponentType>) =>
  pagina(async () => {
    const [{ RutaProtegida }, Layout] = await Promise.all([import('./components/RutaProtegida'), cargarLayout()])
    return {
      Component: () => (
        <RutaProtegida roles={roles}>
          <Layout />
        </RutaProtegida>
      ),
    }
  })

/** Página reservada al superadministrador. */
const soloSuper = (cargar: () => Promise<React.ComponentType>) =>
  pagina(async () => {
    const [{ SoloSuperadmin }, Pagina] = await Promise.all([import('./components/admin/SoloSuperadmin'), cargar()])
    return {
      Component: () => (
        <SoloSuperadmin>
          <Pagina />
        </SoloSuperadmin>
      ),
    }
  })

const panel = (titulo: string, extra: Omit<DatosRutaPanel, 'titulo'> = {}): DatosRutaPanel => ({ titulo, ...extra })

/**
 * Rutas de la aplicación. La landing va en el paquete inicial; el resto se
 * descarga al visitarlo. Las rutas `enConstruccion` se reemplazan a medida que
 * avance la migración (ver docs/PLAN-MIGRACION.md).
 */
export const router = createBrowserRouter([
  { path: '/', Component: Landing },

  // -------- autenticación -------- //
  { path: '/iniciar-sesion', lazy: pagina(() => import('./pages/IniciarSesion').then((m) => ({ Component: m.IniciarSesion }))) },
  { path: '/registrarse', lazy: pagina(() => import('./pages/Registrarse').then((m) => ({ Component: m.Registrarse }))) },
  { path: '/recuperar-contrasena', lazy: pagina(() => import('./pages/RecuperarContrasena').then((m) => ({ Component: m.RecuperarContrasena }))) },
  { path: '/restablecer-contrasena', lazy: pagina(() => import('./pages/RestablecerContrasena').then((m) => ({ Component: m.RestablecerContrasena }))) },

  // -------- público -------- //
  { path: '/mapa', lazy: enConstruccion('Mapa de reportes') },
  { path: '/terminos', lazy: enConstruccion('Términos de servicio') },
  { path: '/privacidad', lazy: enConstruccion('Política de privacidad') },
  { path: '/cookies', lazy: enConstruccion('Política de cookies') },

  // -------- panel ciudadano -------- //
  {
    path: '/panel',
    lazy: panelProtegido(['ciudadano'], () => import('./components/ciudadano/LayoutCiudadano').then((m) => m.LayoutCiudadano)),
    children: [
      { index: true, handle: panel('Inicio'), lazy: pagina(() => import('./pages/PanelCiudadano/Inicio').then((m) => ({ Component: m.Inicio }))) },
      { path: 'reportes', handle: panel('Mis reportes'), lazy: pagina(() => import('./pages/PanelCiudadano/MisReportes').then((m) => ({ Component: m.MisReportes }))) },
      {
        path: 'reportes/nuevo',
        handle: panel('Nuevo reporte', { atras: '/panel/reportes', sinPestanas: true }),
        lazy: pagina(() => import('./pages/PanelCiudadano/NuevoReporte').then((m) => ({ Component: m.NuevoReporte }))),
      },
      {
        path: 'reportes/:id',
        handle: panel('Reporte', { atras: '/panel/reportes', h1Propio: true }),
        lazy: pagina(() => import('./pages/PanelCiudadano/DetalleReporte').then((m) => ({ Component: m.DetalleReporte }))),
      },
      {
        path: 'reportes/:id/editar',
        handle: panel('Editar reporte', { atras: '/panel/reportes', sinPestanas: true }),
        lazy: pagina(() => import('./pages/PanelCiudadano/EditarReporte').then((m) => ({ Component: m.EditarReporte }))),
      },
      { path: 'mapa', handle: panel('Mapa', { pantallaCompleta: true, h1Propio: true }), lazy: pagina(() => import('./pages/PanelCiudadano/Mapa').then((m) => ({ Component: m.Mapa }))) },
      { path: 'notificaciones', handle: panel('Notificaciones'), lazy: pagina(() => import('./pages/PanelCiudadano/Notificaciones').then((m) => ({ Component: m.Notificaciones }))) },
      { path: 'perfil', handle: panel('Perfil'), lazy: pagina(() => import('./pages/PanelCiudadano/Perfil').then((m) => ({ Component: m.Perfil }))) },
    ],
  },

  // -------- panel de administración y superadministración -------- //
  {
    path: '/panel/admin',
    lazy: panelProtegido(['admin', 'admin_super'], () => import('./components/admin/LayoutAdmin').then((m) => m.LayoutAdmin)),
    children: [
      { index: true, handle: panel('Inicio'), lazy: pagina(() => import('./pages/PanelAdmin/InicioAdmin').then((m) => ({ Component: m.InicioAdmin }))) },
      { path: 'casos', handle: panel('Casos'), lazy: pagina(() => import('./pages/PanelAdmin/CasosAdmin').then((m) => ({ Component: m.CasosAdmin }))) },
      {
        path: 'casos/:id',
        handle: panel('Caso', { atras: '/panel/admin/casos', h1Propio: true }),
        lazy: pagina(() => import('./pages/PanelAdmin/DetalleCasoAdmin').then((m) => ({ Component: m.DetalleCasoAdmin }))),
      },
      { path: 'mapa', handle: panel('Mapa', { pantallaCompleta: true, h1Propio: true }), lazy: pagina(() => import('./pages/PanelAdmin/MapaAdmin').then((m) => ({ Component: m.MapaAdmin }))) },
      { path: 'estadisticas', handle: panel('Estadísticas'), lazy: pagina(() => import('./pages/PanelAdmin/Estadisticas').then((m) => ({ Component: m.Estadisticas }))) },
      { path: 'perfil', handle: panel('Mi perfil'), lazy: pagina(() => import('./pages/PanelCiudadano/Perfil').then((m) => ({ Component: m.Perfil }))) },
      // Solo superadministración
      { path: 'entidades', handle: panel('Entidades'), lazy: soloSuper(() => import('./pages/PanelAdmin/Entidades').then((m) => m.Entidades)) },
      {
        path: 'entidades/nueva',
        handle: panel('Nueva entidad', { atras: '/panel/admin/entidades', sinPestanas: true }),
        lazy: soloSuper(() => import('./pages/PanelAdmin/FormularioEntidad').then((m) => m.FormularioEntidad)),
      },
      {
        path: 'entidades/:id',
        handle: panel('Editar entidad', { atras: '/panel/admin/entidades', sinPestanas: true }),
        lazy: soloSuper(() => import('./pages/PanelAdmin/FormularioEntidad').then((m) => m.FormularioEntidad)),
      },
      { path: 'administradores', handle: panel('Administradores'), lazy: soloSuper(() => import('./pages/PanelAdmin/Administradores').then((m) => m.Administradores)) },
      {
        path: 'administradores/nuevo',
        handle: panel('Nuevo administrador', { atras: '/panel/admin/administradores', sinPestanas: true }),
        lazy: soloSuper(() => import('./pages/PanelAdmin/NuevoAdministrador').then((m) => m.NuevoAdministrador)),
      },
      { path: 'testimonios', handle: panel('Testimonios'), lazy: soloSuper(() => import('./pages/PanelAdmin/Testimonios').then((m) => m.Testimonios)) },
      { path: 'imagenes', handle: panel('Imágenes del sitio'), lazy: soloSuper(() => import('./pages/PanelAdmin/Imagenes').then((m) => m.Imagenes)) },
      { path: 'usuarios', handle: panel('Usuarios'), lazy: soloSuper(() => import('./pages/PanelAdmin/Usuarios').then((m) => m.Usuarios)) },
      { path: 'auditoria', handle: panel('Auditoría'), lazy: soloSuper(() => import('./pages/PanelAdmin/Auditoria').then((m) => m.Auditoria)) },
    ],
  },

  // -------- panel de entidad -------- //
  {
    path: '/panel/entidad',
    lazy: panelProtegido(['entidad'], () => import('./components/entidad/LayoutEntidad').then((m) => m.LayoutEntidad)),
    children: [
      { index: true, handle: panel('Inicio'), lazy: pagina(() => import('./pages/PanelEntidad/InicioEntidad').then((m) => ({ Component: m.InicioEntidad }))) },
      { path: 'casos', handle: panel('Casos'), lazy: pagina(() => import('./pages/PanelEntidad/CasosEntidad').then((m) => ({ Component: m.CasosEntidad }))) },
      {
        path: 'casos/:id',
        handle: panel('Caso', { atras: '/panel/entidad/casos', h1Propio: true }),
        lazy: pagina(() => import('./pages/PanelEntidad/DetalleCasoEntidad').then((m) => ({ Component: m.DetalleCasoEntidad }))),
      },
      { path: 'respuestas', handle: panel('Respuestas', { h1Propio: true }), lazy: pagina(() => import('./pages/PanelEntidad/RespuestasEntidad').then((m) => ({ Component: m.RespuestasEntidad }))) },
      {
        path: 'respuestas/:id',
        handle: panel('Responder', { atras: '/panel/entidad/respuestas', sinPestanas: true, h1Propio: true }),
        lazy: pagina(() => import('./pages/PanelEntidad/ResponderCaso').then((m) => ({ Component: m.ResponderCaso }))),
      },
      { path: 'mapa', handle: panel('Mapa', { pantallaCompleta: true, h1Propio: true }), lazy: pagina(() => import('./pages/PanelEntidad/MapaEntidad').then((m) => ({ Component: m.MapaEntidad }))) },
      { path: 'estadisticas', handle: panel('Estadísticas'), lazy: pagina(() => import('./pages/PanelEntidad/EstadisticasEntidad').then((m) => ({ Component: m.EstadisticasEntidad }))) },
      { path: 'notificaciones', handle: panel('Notificaciones'), lazy: pagina(() => import('./pages/PanelCiudadano/Notificaciones').then((m) => ({ Component: m.Notificaciones }))) },
      { path: 'perfil', handle: panel('Mi perfil'), lazy: pagina(() => import('./pages/PanelCiudadano/Perfil').then((m) => ({ Component: m.Perfil }))) },
    ],
  },

  { path: '*', lazy: pagina(() => import('./pages/PaginaNoEncontrada').then((m) => ({ Component: m.PaginaNoEncontrada }))) },
])
