import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Crown, LoaderCircle } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'
import { crearAdministrador, type DatosAdmin } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import { CORREO_VALIDO } from '@/lib/validacion'
import { botonClases } from '@/components/ui/boton'
import { CampoContrasena, CampoTexto } from '@/components/autenticacion/Campos'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'

type Errores = Partial<Record<'nombre' | 'correo' | 'contrasena', string>>

export function NuevoAdministrador() {
  useSeo({ titulo: 'Nuevo administrador' })
  const navegar = useNavigate()
  const [datos, setDatos] = useState<DatosAdmin>({ nombre: '', apellido: '', correo: '', contrasena: '', esSuper: false })
  const [errores, setErrores] = useState<Errores>({})
  const [guardando, setGuardando] = useState(false)
  const campo = (c: keyof DatosAdmin) => (e: React.ChangeEvent<HTMLInputElement>) => setDatos({ ...datos, [c]: e.target.value })

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos: Errores = {}
    if (!datos.nombre.trim()) nuevos.nombre = 'Escribe el nombre.'
    if (!CORREO_VALIDO.test(datos.correo.trim())) nuevos.correo = 'Escribe un correo válido.'
    if (datos.contrasena.length < 8) nuevos.contrasena = 'Usa al menos 8 caracteres.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      e.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setGuardando(true)
    try {
      await crearAdministrador(datos)
      toast.success('Administrador creado', { description: `Le enviamos a ${datos.correo.trim()} un correo para confirmar la cuenta.` })
      navegar('/panel/admin/administradores')
    } catch (err) {
      toast.error('No pudimos crear el administrador', { description: mensajeDeError(err) })
      setGuardando(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina titulo="Nuevo administrador" descripcion="La persona recibirá un correo para confirmar su cuenta antes de ingresar." />
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <CampoTexto etiqueta="Nombre" autoComplete="off" placeholder="Juan" value={datos.nombre} onChange={campo('nombre')} error={errores.nombre} />
          <CampoTexto etiqueta="Apellido (opcional)" autoComplete="off" placeholder="Pérez" value={datos.apellido} onChange={campo('apellido')} />
        </div>
        <CampoTexto etiqueta="Correo electrónico" type="email" autoComplete="off" placeholder="admin@buenaventura.gov.co" value={datos.correo} onChange={campo('correo')} error={errores.correo} />
        <div>
          <CampoContrasena etiqueta="Contraseña temporal" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={datos.contrasena} onChange={campo('contrasena')} error={errores.contrasena} />
          <p className="mt-1.5 text-sm text-pizarra">Compártela por un canal seguro; la persona puede cambiarla con "¿Olvidaste tu contraseña?".</p>
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-linea p-4 has-checked:border-amber-300 has-checked:bg-amber-50">
          <input type="checkbox" checked={datos.esSuper} onChange={(e) => setDatos({ ...datos, esSuper: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-marea" />
          <span>
            <span className="flex items-center gap-1.5 font-semibold"><Crown className="size-4 text-amber-700" aria-hidden />Superadministrador</span>
            <span className="block text-sm text-pizarra">Además de los casos, podrá gestionar entidades, administradores, testimonios e imágenes del sitio.</span>
          </span>
        </label>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link to="/panel/admin/administradores" className={botonClases('contorno')}>Cancelar</Link>
          <button type="submit" disabled={guardando} className={botonClases('marea', 'sm:min-w-48')}>
            {guardando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
            {guardando ? 'Creando…' : 'Crear administrador'}
          </button>
        </div>
      </form>
    </div>
  )
}
