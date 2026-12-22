import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { LayoutAutenticacion } from '@/components/autenticacion/LayoutAutenticacion'
import { CampoContrasena, CampoTexto } from '@/components/autenticacion/Campos'
import { AccionesFormulario, Aviso, BotonGoogle, Separador } from '@/components/autenticacion/Piezas'
import { iniciarConGoogle, iniciarSesion, mensajeDeError } from '@/api/authService'
import { useSeo } from '@/hooks/useSeo'
import { useSesion } from '@/hooks/useSesion'
import { PANEL_POR_ROL } from '@/constants/roles'
import { CORREO_VALIDO } from '@/lib/validacion'

type Errores = Partial<Record<'correo' | 'contrasena', string>>

export function IniciarSesion() {
  useSeo({ titulo: 'Iniciar sesión' })
  const navegar = useNavigate()
  const { perfil } = useSesion()
  // Si venía de una página protegida, vuelve a ella después de ingresar
  const desde = (useLocation().state as { desde?: string } | null)?.desde
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorServidor, setErrorServidor] = useState('')
  const [cargando, setCargando] = useState(false)

  const validar = (): Errores => {
    const e: Errores = {}
    if (!correo.trim()) e.correo = 'Escribe tu correo electrónico.'
    else if (!CORREO_VALIDO.test(correo.trim())) e.correo = 'Revisa el correo: debe tener la forma nombre@dominio.com.'
    if (!contrasena) e.contrasena = 'Escribe tu contraseña.'
    return e
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setErrorServidor('')
    const e = validar()
    setErrores(e)
    if (Object.keys(e).length) {
      evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setCargando(true)
    try {
      await iniciarSesion(correo.trim(), contrasena)
      navegar(desde ?? '/panel', { replace: true })
    } catch (error) {
      setErrorServidor(mensajeDeError(error))
    } finally {
      setCargando(false)
    }
  }

  const conGoogle = async () => {
    setErrorServidor('')
    try {
      await iniciarConGoogle()
    } catch (error) {
      setErrorServidor(mensajeDeError(error))
    }
  }

  // Con la sesión ya iniciada no tiene sentido mostrar el formulario
  if (perfil) return <Navigate to={desde ?? PANEL_POR_ROL[perfil.rol]} replace />

  return (
    <LayoutAutenticacion titulo="Iniciar sesión" descripcion="Sigue tus reportes y recibe un aviso con cada cambio.">
      <form onSubmit={enviar} noValidate className="space-y-5">
        {errorServidor && <Aviso tipo="error">{errorServidor}</Aviso>}
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@correo.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={errores.correo}
        />
        <div>
          <CampoContrasena
            etiqueta="Contraseña"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            error={errores.contrasena}
          />
          <Link to="/recuperar-contrasena" className="mt-1.5 inline-block py-1.5 text-sm font-semibold text-pacifico-700 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <AccionesFormulario texto="Ingresar" textoCargando="Ingresando…" cargando={cargando} />
      </form>

      <Separador />
      <BotonGoogle onClick={conGoogle} deshabilitado={cargando} />

      <p className="mt-8 text-center text-pizarra">
        ¿No tienes cuenta?{' '}
        <Link to="/registrarse" className="font-semibold text-pacifico-700 hover:underline">
          Regístrate
        </Link>
      </p>
    </LayoutAutenticacion>
  )
}
