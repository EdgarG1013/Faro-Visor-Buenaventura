import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { LayoutAutenticacion } from '@/components/autenticacion/LayoutAutenticacion'
import { CampoTexto } from '@/components/autenticacion/Campos'
import { AccionesFormulario, Aviso } from '@/components/autenticacion/Piezas'
import { mensajeDeError, recuperarContrasena } from '@/api/authService'
import { useSeo } from '@/hooks/useSeo'
import { CORREO_VALIDO } from '@/lib/validacion'

export function RecuperarContrasena() {
  useSeo({ titulo: 'Recuperar contraseña' })
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState('')
  const [errorServidor, setErrorServidor] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [cargando, setCargando] = useState(false)

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setErrorServidor('')
    const valor = correo.trim()
    const e = !valor ? 'Escribe el correo con el que creaste tu cuenta.' : !CORREO_VALIDO.test(valor) ? 'Revisa el correo: debe tener la forma nombre@dominio.com.' : ''
    setError(e)
    if (e) {
      evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setCargando(true)
    try {
      await recuperarContrasena(valor)
      setEnviado(true)
    } catch (err) {
      setErrorServidor(mensajeDeError(err))
    } finally {
      setCargando(false)
    }
  }

  return (
    <LayoutAutenticacion
      titulo="Recuperar contraseña"
      descripcion="Te enviamos un enlace a tu correo para que crees una contraseña nueva."
    >
      {enviado ? (
        <Aviso tipo="exito">
          Si existe una cuenta con <strong>{correo.trim()}</strong>, en unos minutos recibirás el enlace. Revisa también
          la carpeta de spam.
        </Aviso>
      ) : (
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
            error={error}
          />
          <AccionesFormulario texto="Enviar enlace" textoCargando="Enviando…" cargando={cargando} volverA="/iniciar-sesion" />
        </form>
      )}
      <p className="mt-8 text-center text-pizarra">
        ¿La recordaste?{' '}
        <Link to="/iniciar-sesion" className="font-semibold text-pacifico-700 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </LayoutAutenticacion>
  )
}
