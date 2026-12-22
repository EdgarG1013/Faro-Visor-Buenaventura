import { createBrowserRouter } from 'react-router'
import { Landing } from './pages/Landing'

/** Carga una página en su propio archivo JS, solo cuando se visita. */
const pagina = (cargar: () => Promise<{ Component: React.ComponentType }>) => async () => cargar()

const enConstruccion = (titulo: string) =>
  pagina(async () => {
    const { EnConstruccion } = await import('./pages/EnConstruccion')
    return { Component: () => <EnConstruccion titulo={titulo} /> }
  })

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

  // -------- paneles (protegidos, Fase 1) -------- //
  // /panel               → ciudadano
  // /panel/entidad       → entidad responsable
  // /panel/admin         → administrador y superadministrador
  { path: '/panel', lazy: enConstruccion('Tu panel') },

  { path: '*', lazy: pagina(() => import('./pages/PaginaNoEncontrada').then((m) => ({ Component: m.PaginaNoEncontrada }))) },
])
