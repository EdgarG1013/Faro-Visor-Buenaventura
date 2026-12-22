import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Crown, Plus, ShieldCheck } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { cambiarEstadoCuenta, cambiarTipoAdmin, listarAdministradores } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import { nombreVisible } from '@/api/usuarioService'
import type { Usuario } from '@/types/database'
import { esSuperadmin } from '@/constants/roles'
import { haceCuanto } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { Avatar } from '@/components/panel/Avatar'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { FichaDato } from '@/components/estadisticas/Graficas'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

export function Administradores() {
  useSeo({ titulo: 'Administradores' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarAdministradores(), [])
  const lista = datos ?? []
  const supers = lista.filter(esSuperadmin).length

  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Administradores"
        descripcion="Quién administra la plataforma. Los superadministradores además gestionan entidades, testimonios, imágenes y administradores."
        acciones={
          <Link to="/panel/admin/administradores/nuevo" className={botonClases('marea')}>
            <Plus className="size-5" aria-hidden />
            Nuevo administrador
          </Link>
        }
      />
      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar los administradores." />
      ) : cargando ? (
        <Esqueleto className="h-80" />
      ) : lista.length === 0 ? (
        <EstadoVacio icono={ShieldCheck} titulo="No hay administradores" texto="Crea una cuenta de administrador para repartir la gestión de casos." />
      ) : (
        <>
          <section aria-label="Resumen" className="mb-5 grid grid-cols-3 gap-3">
            <FichaDato etiqueta="Total" valor={lista.length} />
            <FichaDato etiqueta="Superadministradores" valor={supers} />
            <FichaDato etiqueta="Administradores" valor={lista.length - supers} />
          </section>
          <ul className="divide-y divide-linea overflow-hidden rounded-xl border border-linea bg-white">
            {lista.map((a) => (
              <li key={a.id}>
                <FilaAdmin admin={a} alCambiar={() => void recargar()} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function FilaAdmin({ admin: a, alCambiar }: { admin: Usuario; alCambiar: () => void }) {
  const { usuario } = useSesion()
  const [trabajando, setTrabajando] = useState(false)
  const esSuper = esSuperadmin(a)
  const activo = a.estado_cuenta !== 'inactivo'
  const soyYo = a.id === usuario?.id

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
    }
  }

  return (
    <div className={cn('flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5', !activo && 'bg-niebla/50')}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar perfil={a} className="size-10" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="truncate">{nombreVisible(a) || 'Sin nombre'}</span>
            {soyYo && <span className="text-sm font-normal text-pizarra">(tú)</span>}
          </p>
          <p className="truncate text-sm text-pizarra">{a.correo}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold', esSuper ? 'border-amber-300 bg-amber-100 text-amber-800' : 'border-linea bg-niebla text-pizarra')}>
              {esSuper && <Crown className="size-3" aria-hidden />}
              {esSuper ? 'Superadministrador' : 'Administrador'}
            </span>
            {!activo && <span className="rounded-full border border-linea bg-white px-2 py-0.5 font-semibold text-pizarra">Inactivo</span>}
            <span className="text-pizarra">Último acceso: {a.fecha_ultimo_acceso ? haceCuanto(a.fecha_ultimo_acceso) : 'nunca'}</span>
          </p>
        </div>
      </div>
      {!soyYo && (
        <div className="flex shrink-0 flex-wrap gap-2">
          <button type="button" disabled={trabajando} onClick={() => void accion(() => cambiarTipoAdmin(a.id, !esSuper), esSuper ? 'Ahora es administrador' : 'Ahora es superadministrador')} className={botonClases('contorno', 'px-4 py-1.5 text-sm')}>
            {esSuper ? 'Quitar superadmin' : 'Hacer superadmin'}
          </button>
          <button type="button" disabled={trabajando} onClick={() => void accion(() => cambiarEstadoCuenta(a.id, activo ? 'inactivo' : 'activo'), activo ? 'Cuenta desactivada' : 'Cuenta activada')} className={botonClases('contorno', 'px-4 py-1.5 text-sm')}>
            {activo ? 'Desactivar' : 'Activar'}
          </button>
        </div>
      )}
    </div>
  )
}
