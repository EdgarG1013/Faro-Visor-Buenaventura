import { createBrowserRouter } from 'react-router'
import { Landing } from './pages/Landing'
import type { DatosRutaPanel } from './components/ciudadano/navegacion'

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
  { path: '/restablecer-contrasena', lazy: enConstruccion('Crear contraseña nueva') },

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

  // -------- paneles pendientes de migrar (Fases 4 y 5) -------- //
  {
    path: '/panel/entidad',
    lazy: panelProtegido(['entidad'], async () => {
      const { EnConstruccion } = await import('./pages/EnConstruccion')
      return () => <EnConstruccion titulo="Panel de entidad" />
    }),
  },
  {
    path: '/panel/admin',
    lazy: panelProtegido(['admin', 'admin_super'], async () => {
      const { EnConstruccion } = await import('./pages/EnConstruccion')
      return () => <EnConstruccion titulo="Panel de administración" />
    }),
  },

  { path: '*', lazy: pagina(() => import('./pages/PaginaNoEncontrada').then((m) => ({ Component: m.PaginaNoEncontrada }))) },
])
