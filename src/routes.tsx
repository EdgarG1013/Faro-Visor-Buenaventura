import { createBrowserRouter } from 'react-router'
// -------- páginas públicas -------- //
import { Landing } from './pages/Landing'
import { EnConstruccion } from './pages/EnConstruccion'
import { PaginaNoEncontrada } from './pages/PaginaNoEncontrada'

/**
 * Rutas de la aplicación.
 * Las páginas marcadas con `EnConstruccion` se irán reemplazando a medida que
 * avance la migración (ver docs/PLAN-MIGRACION.md).
 */
export const router = createBrowserRouter([
  { path: '/', Component: Landing },

  // -------- autenticación -------- //
  { path: '/iniciar-sesion', element: <EnConstruccion titulo="Ingresar" /> },
  { path: '/registrarse', element: <EnConstruccion titulo="Crear cuenta" /> },
  { path: '/recuperar-contrasena', element: <EnConstruccion titulo="Recuperar contraseña" /> },

  // -------- público -------- //
  { path: '/mapa', element: <EnConstruccion titulo="Mapa de reportes" /> },

  // -------- paneles (protegidos) -------- //
  // /panel               → ciudadano
  // /panel/entidad       → entidad responsable
  // /panel/admin         → administrador y superadministrador

  { path: '*', Component: PaginaNoEncontrada },
])
