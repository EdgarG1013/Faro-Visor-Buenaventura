import type { AuthError } from '@supabase/supabase-js'
import { cliente, ErrorSinConexion } from './supabase'
import { marcarBienvenida, tomarBienvenida } from '@/lib/transicionSesion'

/** Traduce los errores de Supabase Auth a mensajes que explican qué hacer. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorSinConexion) return error.message
  const { message = '', status } = (error ?? {}) as Partial<AuthError>
  const texto = message.toLowerCase()

  if (texto.includes('invalid login credentials')) return 'El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.'
  if (texto.includes('email not confirmed')) return 'Primero confirma tu correo: te enviamos un enlace cuando creaste la cuenta.'
  if (texto.includes('already registered') || texto.includes('already been registered'))
    return 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.'
  if (texto.includes('should be different')) return 'La contraseña nueva debe ser distinta de la anterior.'
  if (texto.includes('weak') || texto.includes('pwned')) return 'Esa contraseña es muy fácil de adivinar. Elige otra más segura.'
  if (texto.includes('password should be')) return 'La contraseña debe tener al menos 8 caracteres.'
  if (texto.includes('session') && texto.includes('missing')) return 'El enlace ya no es válido. Pide uno nuevo desde "Recuperar contraseña".'
  if (status === 429 || texto.includes('rate limit')) return 'Hiciste varios intentos seguidos. Espera un minuto y vuelve a intentarlo.'
  if (texto.includes('fetch') || texto.includes('network')) return 'No pudimos conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.'
  return 'Algo salió mal al procesar tu solicitud. Inténtalo de nuevo en unos minutos.'
}

const urlDe = (ruta: string) => `${window.location.origin}${ruta}`

export async function iniciarSesion(correo: string, contrasena: string) {
  // Antes de entrar: el aviso de sesión iniciada puede llegar antes de que esto termine
  marcarBienvenida()
  const { error } = await cliente().auth.signInWithPassword({ email: correo, password: contrasena })
  if (error) {
    tomarBienvenida()
    throw error
  }
}

export async function iniciarConGoogle() {
  marcarBienvenida()
  const { error } = await cliente().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: urlDe('/panel') },
  })
  if (error) throw error
}

export interface DatosRegistro {
  nombre: string
  apellido: string
  correo: string
  contrasena: string
}

/** Crea la cuenta; Supabase envía un correo de confirmación antes del primer ingreso. */
export async function registrarse({ nombre, apellido, correo, contrasena }: DatosRegistro) {
  const { error } = await cliente().auth.signUp({
    email: correo,
    password: contrasena,
    options: {
      // Solo datos de presentación: el rol se asigna en la tabla `usuario`
      data: { nombre, apellido },
      emailRedirectTo: urlDe('/iniciar-sesion'),
    },
  })
  if (error) throw error
}

/** Guarda la contraseña nueva (con la sesión que abre el enlace del correo de recuperación). */
export async function crearContrasenaNueva(contrasena: string) {
  const { error } = await cliente().auth.updateUser({ password: contrasena })
  if (error) throw error
}

export async function recuperarContrasena(correo: string) {
  const { error } = await cliente().auth.resetPasswordForEmail(correo, {
    redirectTo: urlDe('/restablecer-contrasena'),
  })
  if (error) throw error
}
