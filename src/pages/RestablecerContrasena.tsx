import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { LoaderCircle } from 'lucide-react'
import { LayoutAutenticacion } from '@/components/autenticacion/LayoutAutenticacion'
import { CampoContrasena } from '@/components/autenticacion/Campos'
import { AccionesFormulario, Aviso } from '@/components/autenticacion/Piezas'
import { botonClases } from '@/components/ui/boton'
import { crearContrasenaNueva, mensajeDeError } from '@/api/authService'
import { useSesion } from '@/hooks/useSesion'
import { useSeo } from '@/hooks/useSeo'
import { PANEL_POR_ROL } from '@/constants/roles'
import { URL_INICIAL } from '@/lib/urlInicial'

const MINIMO_CONTRASENA = 8

/** Error que Supabase deja en la URL cuando el enlace venció o ya se usó. */
function errorDelEnlace(): string | null {
  if (URL_INICIAL.ruta !== '/restablecer-contrasena') return null
  const enHash = new URLSearchParams(URL_INICIAL.hash.replace(/^#/, ''))
  const enBusqueda = new URLSearchParams(URL_INICIAL.busqueda)
  const codigo = enHash.get('error_code') ?? enBusqueda.get('error_code')
  const descripcion = enHash.get('error_description') ?? enBusqueda.get('error_description')
  if (!codigo && !descripcion) return null
  if (codigo === 'otp_expired' || /expired|invalid/i.test(descripcion ?? '')) return 'El enlace venció o ya se usó. Los enlaces sirven una sola vez y duran 1 hora.'
  return 'No pudimos validar el enlace.'
}

/**
 * Crear la contraseña nueva. Se llega desde el correo de recuperación: el
 * enlace abre una sesión temporal (Supabase la toma de la URL) y aquí se
 * guarda la contraseña.
 */
export function RestablecerContrasena() {
  useSeo({ titulo: 'Crear contraseña nueva' })
  const { usuario, perfil, cargando } = useSesion()
  const navegar = useNavigate()
  const [errorEnlace] = useState(errorDelEnlace)
  const [datos, setDatos] = useState({ contrasena: '', confirmacion: '' })
  const [errores, setErrores] = useState<{ contrasena?: string; confirmacion?: string }>({})
  const [errorServidor, setErrorServidor] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [listo, setListo] = useState(false)

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setErrorServidor('')
    const e: typeof errores = {}
    if (datos.contrasena.length < MINIMO_CONTRASENA) e.contrasena = `Usa al menos ${MINIMO_CONTRASENA} caracteres.`
    if (!datos.confirmacion) e.confirmacion = 'Repite la contraseña.'
    else if (datos.confirmacion !== datos.contrasena) e.confirmacion = 'Las contraseñas no coinciden.'
    setErrores(e)
    if (Object.keys(e).length) {
      evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setGuardando(true)
    try {
      await crearContrasenaNueva(datos.contrasena)
      setListo(true)
    } catch (err) {
      setErrorServidor(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const enlaceNuevo = (
    <Link to="/recuperar-contrasena" className={botonClases('marea', 'w-full')}>
      Pedir un enlace nuevo
    </Link>
  )

  return (
    <LayoutAutenticacion titulo="Crea una contraseña nueva" descripcion="Elige una contraseña que no uses en otros sitios. La usarás para entrar a Faro Visor.">
      {errorEnlace ? (
        <div className="space-y-5">
          <Aviso tipo="error">{errorEnlace}</Aviso>
          {enlaceNuevo}
        </div>
      ) : cargando ? (
        <p className="flex items-center gap-3 text-pizarra" role="status">
          <LoaderCircle className="size-5 animate-spin text-marea motion-reduce:animate-none" aria-hidden />
          Validando el enlace…
        </p>
      ) : !usuario ? (
        <div className="space-y-5">
          <Aviso tipo="error">Para crear una contraseña nueva abre el enlace que te enviamos al correo. Si ya lo usaste o venció, pide otro.</Aviso>
          {enlaceNuevo}
        </div>
      ) : listo ? (
        <div className="space-y-5">
          <Aviso tipo="exito">Listo: tu contraseña quedó guardada. La próxima vez entra con ella.</Aviso>
          <button type="button" onClick={() => navegar(perfil ? PANEL_POR_ROL[perfil.rol] : '/panel', { replace: true })} className={botonClases('marea', 'w-full')}>
            Ir a mi panel
          </button>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="space-y-5">
          {errorServidor && <Aviso tipo="error">{errorServidor}</Aviso>}
          <p className="text-sm text-pizarra">
            Cuenta: <strong className="text-marea">{usuario.email}</strong>
          </p>
          <CampoContrasena
            etiqueta="Contraseña nueva"
            autoComplete="new-password"
            placeholder={`Mínimo ${MINIMO_CONTRASENA} caracteres`}
            value={datos.contrasena}
            onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
            error={errores.contrasena}
          />
          <CampoContrasena
            etiqueta="Confirmar contraseña"
            autoComplete="new-password"
            placeholder="Repite tu contraseña"
            value={datos.confirmacion}
            onChange={(e) => setDatos((d) => ({ ...d, confirmacion: e.target.value }))}
            error={errores.confirmacion}
          />
          <AccionesFormulario texto="Guardar contraseña" textoCargando="Guardando…" cargando={guardando} volverA="/iniciar-sesion" />
        </form>
      )}
    </LayoutAutenticacion>
  )
}
