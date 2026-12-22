import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MailCheck } from 'lucide-react'
import { LayoutAutenticacion } from '@/components/autenticacion/LayoutAutenticacion'
import { CampoContrasena, CampoTexto } from '@/components/autenticacion/Campos'
import { AccionesFormulario, Aviso, BotonGoogle, Separador } from '@/components/autenticacion/Piezas'
import { iniciarConGoogle, mensajeDeError, registrarse } from '@/api/authService'
import { botonClases } from '@/components/ui/boton'
import { useSeo } from '@/hooks/useSeo'
import { CORREO_VALIDO } from '@/lib/validacion'

type Campo = 'nombre' | 'apellido' | 'correo' | 'contrasena' | 'confirmacion' | 'terminos'
type Errores = Partial<Record<Campo, string>>

const MINIMO_CONTRASENA = 8

export function Registrarse() {
  useSeo({ titulo: 'Crear cuenta' })
  const [datos, setDatos] = useState({ nombre: '', apellido: '', correo: '', contrasena: '', confirmacion: '' })
  const [terminos, setTerminos] = useState(false)
  const [errores, setErrores] = useState<Errores>({})
  const [errorServidor, setErrorServidor] = useState('')
  const [cargando, setCargando] = useState(false)
  const [correoEnviado, setCorreoEnviado] = useState('')

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }))

  const validar = (): Errores => {
    const e: Errores = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe tu nombre.'
    if (!datos.apellido.trim()) e.apellido = 'Escribe tu apellido.'
    if (!datos.correo.trim()) e.correo = 'Escribe tu correo electrónico.'
    else if (!CORREO_VALIDO.test(datos.correo.trim())) e.correo = 'Revisa el correo: debe tener la forma nombre@dominio.com.'
    if (datos.contrasena.length < MINIMO_CONTRASENA) e.contrasena = `Usa al menos ${MINIMO_CONTRASENA} caracteres.`
    if (!datos.confirmacion) e.confirmacion = 'Repite la contraseña.'
    else if (datos.confirmacion !== datos.contrasena) e.confirmacion = 'Las contraseñas no coinciden.'
    if (!terminos) e.terminos = 'Para crear la cuenta debes aceptar los términos y la política de privacidad.'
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
      await registrarse({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo: datos.correo.trim(),
        contrasena: datos.contrasena,
      })
      setCorreoEnviado(datos.correo.trim())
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

  if (correoEnviado) {
    return (
      <LayoutAutenticacion titulo="Revisa tu correo" descripcion="Te falta un paso para activar tu cuenta.">
        <div className="rounded-2xl bg-niebla p-6">
          <MailCheck className="size-8 text-pacifico-700" aria-hidden />
          <p className="mt-4" role="status">
            Enviamos un enlace de confirmación a <strong>{correoEnviado}</strong>. Ábrelo desde tu celular o computador
            y luego inicia sesión.
          </p>
          <p className="mt-3 text-sm text-pizarra">Si no lo ves en unos minutos, revisa la carpeta de spam.</p>
        </div>
        <Link to="/iniciar-sesion" className={botonClases('marea', 'mt-6 w-full')}>
          Ir a iniciar sesión
        </Link>
      </LayoutAutenticacion>
    )
  }

  return (
    <LayoutAutenticacion titulo="Crear cuenta" descripcion="Es gratis. Con tu cuenta haces reportes y sigues su avance.">
      <form onSubmit={enviar} noValidate className="space-y-5">
        {errorServidor && <Aviso tipo="error">{errorServidor}</Aviso>}
        <div className="grid gap-5 sm:grid-cols-2">
          <CampoTexto etiqueta="Nombre" autoComplete="given-name" placeholder="Juan" value={datos.nombre} onChange={cambiar('nombre')} error={errores.nombre} />
          <CampoTexto etiqueta="Apellido" autoComplete="family-name" placeholder="Rodríguez" value={datos.apellido} onChange={cambiar('apellido')} error={errores.apellido} />
        </div>
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@correo.com"
          value={datos.correo}
          onChange={cambiar('correo')}
          error={errores.correo}
        />
        <CampoContrasena
          etiqueta="Contraseña"
          autoComplete="new-password"
          placeholder={`Mínimo ${MINIMO_CONTRASENA} caracteres`}
          value={datos.contrasena}
          onChange={cambiar('contrasena')}
          error={errores.contrasena}
        />
        <CampoContrasena
          etiqueta="Confirmar contraseña"
          autoComplete="new-password"
          placeholder="Repite tu contraseña"
          value={datos.confirmacion}
          onChange={cambiar('confirmacion')}
          error={errores.confirmacion}
        />

        <div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={terminos}
              onChange={(e) => setTerminos(e.target.checked)}
              aria-invalid={Boolean(errores.terminos)}
              aria-describedby={errores.terminos ? 'terminos-error' : undefined}
              className="mt-1 size-5 shrink-0 accent-marea"
            />
            <span className="text-pizarra">
              Acepto los{' '}
              <Link to="/terminos" className="font-semibold text-pacifico-700 hover:underline">términos de servicio</Link> y la{' '}
              <Link to="/privacidad" className="font-semibold text-pacifico-700 hover:underline">política de privacidad</Link>.
            </span>
          </label>
          {errores.terminos && (
            <p id="terminos-error" className="mt-1.5 text-sm text-senal-700">
              {errores.terminos}
            </p>
          )}
        </div>

        <AccionesFormulario texto="Crear cuenta" textoCargando="Creando cuenta…" cargando={cargando} />
      </form>

      <Separador />
      <BotonGoogle onClick={conGoogle} deshabilitado={cargando} />

      <p className="mt-8 text-center text-pizarra">
        ¿Ya tienes cuenta?{' '}
        <Link to="/iniciar-sesion" className="font-semibold text-pacifico-700 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </LayoutAutenticacion>
  )
}
