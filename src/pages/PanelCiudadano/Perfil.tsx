import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { LoaderCircle, LogOut } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useSeo } from '@/hooks/useSeo'
import { actualizarPerfil, nombreVisible } from '@/api/usuarioService'
import { mensajeDeError } from '@/api/authService'
import { formatearFecha } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { CampoTexto } from '@/components/autenticacion/Campos'
import { FotoPerfil } from '@/components/panel/FotoPerfil'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'

export function Perfil() {
  useSeo({ titulo: 'Mi perfil' })
  const { perfil, cerrarSesion, actualizarPerfilLocal } = useSesion()
  const [datos, setDatos] = useState({
    nombre: perfil?.nombre ?? '',
    apellido: perfil?.apellido ?? '',
    telefono: perfil?.telefono ?? '',
    direccion: perfil?.direccion ?? '',
  })
  const [errorNombre, setErrorNombre] = useState('')
  const [guardando, setGuardando] = useState(false)

  if (!perfil) return null
  const cambio = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) => setDatos((d) => ({ ...d, [campo]: e.target.value }))
  const hayCambios = (Object.keys(datos) as (keyof typeof datos)[]).some((k) => datos[k] !== (perfil[k] ?? ''))

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (!datos.nombre.trim()) return setErrorNombre('Escribe tu nombre.')
    setErrorNombre('')
    setGuardando(true)
    try {
      const actualizado = await actualizarPerfil(perfil.id, {
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim() || null,
        telefono: datos.telefono.trim() || null,
        direccion: datos.direccion.trim() || null,
      })
      actualizarPerfilLocal(actualizado)
      toast.success('Perfil actualizado')
    } catch (error) {
      toast.error('No pudimos guardar tu perfil', { description: mensajeDeError(error) })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        titulo="Mi perfil"
        descripcion={perfil.rol === 'ciudadano' ? 'Tus datos de contacto ayudan a la entidad si necesita más información.' : 'Tu foto y tu nombre acompañan los cambios y respuestas que haces en los casos.'}
      />

      <section className="flex flex-col items-center gap-4 rounded-xl border border-linea bg-white p-5 text-center sm:flex-row sm:items-start sm:text-left">
        <FotoPerfil />
        <div className="min-w-0 sm:ml-auto sm:text-right">
          <p className="truncate text-lg font-bold">{nombreVisible(perfil)}</p>
          <p className="truncate text-pizarra">{perfil.correo}</p>
          {perfil.fecha_registro && <p className="text-sm text-pizarra">En Faro Visor desde {formatearFecha(perfil.fecha_registro)}</p>}
        </div>
      </section>

      <form onSubmit={guardar} noValidate className="mt-5 space-y-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold">Datos personales</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <CampoTexto etiqueta="Nombre" autoComplete="given-name" value={datos.nombre} onChange={cambio('nombre')} error={errorNombre} />
          <CampoTexto etiqueta="Apellido" autoComplete="family-name" value={datos.apellido} onChange={cambio('apellido')} />
        </div>
        <CampoTexto etiqueta="Teléfono" type="tel" inputMode="tel" autoComplete="tel" placeholder="Ej.: 300 123 4567" value={datos.telefono} onChange={cambio('telefono')} />
        <CampoTexto etiqueta="Dirección" autoComplete="street-address" placeholder="Barrio y dirección" value={datos.direccion} onChange={cambio('direccion')} />
        <p className="text-sm text-pizarra">El correo ({perfil.correo}) es el de tu cuenta y no se puede cambiar aquí.</p>
        <div className="flex justify-end">
          <button type="submit" disabled={guardando || !hayCambios} className={botonClases('marea')}>
            {guardando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>

      <section className="mt-5 flex flex-col gap-3 rounded-xl border border-linea bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="font-bold">Sesión</h2>
          <p className="text-sm text-pizarra">Cierra la sesión si usas un celular o computador compartido.</p>
        </div>
        <button type="button" onClick={() => void cerrarSesion()} className={botonClases('contorno', 'shrink-0')}>
          <LogOut className="size-4" aria-hidden />
          Cerrar sesión
        </button>
      </section>
    </div>
  )
}
