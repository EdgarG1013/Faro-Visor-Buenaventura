import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Building2, Mail, Pencil, Phone, Plus, Trash2, UserRound } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { cambiarEstadoEntidad, eliminarEntidad, listarEntidades, type EntidadConUsuario } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import { CATEGORIAS } from '@/constants/reportes'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { FichaDato } from '@/components/estadisticas/Graficas'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

const nombreCategoria = (id: string) => CATEGORIAS.find((c) => c.id === id)?.nombre ?? id

export function Entidades() {
  useSeo({ titulo: 'Entidades' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarEntidades(), [])
  const lista = datos ?? []
  const activas = lista.filter((e) => e.estado !== 'inactivo').length

  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Entidades"
        descripcion="Secretarías y empresas que atienden los reportes, con las categorías que reciben."
        acciones={
          <Link to="/panel/admin/entidades/nueva" className={botonClases('marea')}>
            <Plus className="size-5" aria-hidden />
            Nueva entidad
          </Link>
        }
      />
      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar las entidades." />
      ) : cargando ? (
        <Esqueleto className="h-96" />
      ) : lista.length === 0 ? (
        <EstadoVacio
          icono={Building2}
          titulo="No hay entidades registradas"
          texto="Crea la primera entidad para poder asignarle los reportes de sus categorías."
          accion={<Link to="/panel/admin/entidades/nueva" className={botonClases('marea')}>Crear entidad</Link>}
        />
      ) : (
        <>
          <section aria-label="Resumen" className="mb-5 grid grid-cols-3 gap-3">
            <FichaDato etiqueta="Total" valor={lista.length} />
            <FichaDato etiqueta="Activas" valor={activas} />
            <FichaDato etiqueta="Inactivas" valor={lista.length - activas} />
          </section>
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {lista.map((e) => (
              <li key={e.id_entidad}>
                <TarjetaEntidad entidad={e} alCambiar={() => void recargar()} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function TarjetaEntidad({ entidad: e, alCambiar }: { entidad: EntidadConUsuario; alCambiar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const activa = e.estado !== 'inactivo'

  const accion = async (hacer: () => Promise<void>, exito: string) => {
    setTrabajando(true)
    try {
      await hacer()
      toast.success(exito)
      alCambiar()
    } catch (err) {
      toast.error('No se pudo completar la acción', { description: mensajeDeError(err) })
    } finally {
      setTrabajando(false)
      setConfirmando(false)
    }
  }

  return (
    <article className={cn('flex h-full flex-col rounded-xl border border-linea bg-white p-5', !activa && 'bg-niebla/40')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold">{e.nombre_entidad}</h2>
          <p className="text-sm text-pizarra">{e.tipo_entidad}</p>
        </div>
        <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold', activa ? 'border-green-300 bg-green-100 text-green-800' : 'border-linea bg-niebla text-pizarra')}>
          {activa ? 'Activa' : 'Inactiva'}
        </span>
      </div>
      <dl className="mt-3 space-y-1.5 text-sm text-pizarra">
        {e.correo_contacto && <div className="flex items-center gap-2"><dt><Mail className="size-4" aria-label="Correo" /></dt><dd className="truncate">{e.correo_contacto}</dd></div>}
        {e.telefono_contacto && <div className="flex items-center gap-2"><dt><Phone className="size-4" aria-label="Teléfono" /></dt><dd>{e.telefono_contacto}</dd></div>}
        <div className="flex items-center gap-2">
          <dt><UserRound className="size-4" aria-label="Usuario asignado" /></dt>
          <dd className="truncate">{e.usuario ? `${[e.usuario.nombre, e.usuario.apellido].filter(Boolean).join(' ')} (${e.usuario.correo})` : e.id_usuario ? 'Usuario asignado' : <span className="font-semibold text-amber-800">Sin usuario asignado</span>}</dd>
        </div>
      </dl>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Categorías que recibe">
        {(e.categorias_asignadas ?? []).length === 0 ? (
          <li className="text-sm font-semibold text-amber-800">Sin categorías asignadas</li>
        ) : (
          e.categorias_asignadas!.map((id) => (
            <li key={id} className="rounded-full bg-niebla px-2.5 py-0.5 text-xs font-semibold">{nombreCategoria(id)}</li>
          ))
        )}
      </ul>
      <div className="mt-auto pt-4">
        {confirmando ? (
          <div className="rounded-lg border border-senal/40 bg-senal-50 p-3 text-sm" role="alert">
            <p className="font-semibold text-senal-900">¿Eliminar {e.nombre_entidad}? No se puede deshacer. Si tiene casos asignados es mejor desactivarla.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setConfirmando(false)} className="rounded-full border-2 border-linea bg-white px-4 py-1.5 font-semibold">Cancelar</button>
              <button type="button" disabled={trabajando} onClick={() => void accion(() => eliminarEntidad(e.id_entidad), 'Entidad eliminada')} className="rounded-full bg-senal-700 px-4 py-1.5 font-semibold text-white hover:bg-senal-900 disabled:opacity-60">Sí, eliminar</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Link to={`/panel/admin/entidades/${e.id_entidad}`} className={botonClases('contorno', 'px-4 py-1.5 text-sm')}>
              <Pencil className="size-4" aria-hidden />
              Editar
            </Link>
            <button type="button" disabled={trabajando} onClick={() => void accion(() => cambiarEstadoEntidad(e.id_entidad, activa ? 'inactivo' : 'activo'), activa ? 'Entidad desactivada' : 'Entidad activada')} className={botonClases('contorno', 'px-4 py-1.5 text-sm')}>
              {activa ? 'Desactivar' : 'Activar'}
            </button>
            <button type="button" onClick={() => setConfirmando(true)} className="ml-auto inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-senal-700 hover:underline">
              <Trash2 className="size-4" aria-hidden />
              Eliminar
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
