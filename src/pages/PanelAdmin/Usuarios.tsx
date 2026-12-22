import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Building2, ChevronRight, ClipboardList, Globe, History, LoaderCircle, Mail, MapPin, MessageSquareReply, Phone, Search, SearchX, Star, UsersRound } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarUsuarios, obtenerDetalleUsuario } from '@/api/superadminService'
import { cambiarEstadoCuenta } from '@/api/adminService'
import { nombreVisible } from '@/api/usuarioService'
import { mensajeDeError } from '@/api/authService'
import type { Rol, Usuario } from '@/types/database'
import { ETIQUETA_ROL, INSIGNIA_ROL } from '@/constants/roles'
import { describirDispositivo } from '@/lib/dispositivo'
import { porGrupo } from '@/lib/estadisticas'
import { formatearFecha, formatearFechaHora, haceCuanto, numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado } from '@/components/ui/InsigniaEstado'
import { Avatar } from '@/components/panel/Avatar'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { Ventana } from '@/components/panel/Ventana'
import { BarraSegmentada, FichaDato } from '@/components/estadisticas/Graficas'

const GRUPOS_ROL = [
  { id: '', etiqueta: 'Todos', roles: null },
  { id: 'ciudadanos', etiqueta: 'Ciudadanos', roles: ['ciudadano'] },
  { id: 'entidades', etiqueta: 'Entidades', roles: ['entidad'] },
  { id: 'administracion', etiqueta: 'Administración', roles: ['admin', 'admin_super'] },
] as const satisfies readonly { id: string; etiqueta: string; roles: readonly Rol[] | null }[]

const claseFiltro = 'h-10 w-full rounded-full border border-linea bg-white px-4 text-sm focus-visible:border-marea'

export function InsigniaRol({ rol, className }: { rol: Rol; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap', INSIGNIA_ROL[rol], className)}>{ETIQUETA_ROL[rol]}</span>
}

/** Todas las cuentas de la plataforma; al tocar una se abre su ficha. */
export function Usuarios() {
  useSeo({ titulo: 'Usuarios' })
  const usuarios = useConsulta(() => listarUsuarios(), [])
  const [parametros, setParametros] = useSearchParams()
  const filtro = { q: parametros.get('q') ?? '', grupo: parametros.get('grupo') ?? '', estado: parametros.get('estado') ?? '' }
  const abierto = parametros.get('usuario')

  const cambiar = (clave: string, valor: string) => {
    const p = new URLSearchParams(parametros)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParametros(p, { replace: clave !== 'usuario' })
  }

  const lista = usuarios.datos ?? []
  const conteo = (roles: readonly Rol[] | null) => (roles ? lista.filter((u) => roles.includes(u.rol)).length : lista.length)
  const visibles = useMemo(() => {
    const q = filtro.q.trim().toLowerCase()
    const roles = GRUPOS_ROL.find((g) => g.id === filtro.grupo)?.roles ?? null
    return (usuarios.datos ?? []).filter((u) => {
      if (roles && !(roles as readonly Rol[]).includes(u.rol)) return false
      if (filtro.estado === 'inactivo' && u.estado_cuenta !== 'inactivo') return false
      if (filtro.estado === 'activo' && u.estado_cuenta === 'inactivo') return false
      return !q || [nombreVisible(u), u.correo, u.telefono].some((t) => t?.toLowerCase().includes(q))
    })
  }, [usuarios.datos, filtro.q, filtro.grupo, filtro.estado])
  const seleccionado = lista.find((u) => u.id === abierto) ?? null

  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina titulo="Usuarios" descripcion="Todas las cuentas de la plataforma. Toca una para ver sus reportes, su actividad y sus accesos." />

      <div role="group" aria-label="Tipo de cuenta" className="mb-3 flex gap-1 overflow-x-auto rounded-full border border-linea bg-white p-1 sm:inline-flex">
        {GRUPOS_ROL.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={filtro.grupo === g.id}
            onClick={() => cambiar('grupo', g.id)}
            className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors', filtro.grupo === g.id ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}
          >
            {g.etiqueta}
            {!usuarios.cargando && <span className={cn('ml-1.5 tabular-nums', filtro.grupo === g.id ? 'text-white/80' : 'text-pizarra/80')}>{conteo(g.roles)}</span>}
          </button>
        ))}
      </div>
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <label className="relative">
          <span className="sr-only">Buscar usuarios</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input type="search" value={filtro.q} onChange={(e) => cambiar('q', e.target.value)} placeholder="Buscar por nombre, correo o teléfono" className={`${claseFiltro} pl-10`} />
        </label>
        <select aria-label="Estado de la cuenta" value={filtro.estado} onChange={(e) => cambiar('estado', e.target.value)} className={claseFiltro}>
          <option value="">Todas</option>
          <option value="activo">Activas</option>
          <option value="inactivo">Desactivadas</option>
        </select>
      </div>

      {usuarios.error ? (
        <ErrorCarga alReintentar={() => void usuarios.recargar()} texto="No pudimos cargar los usuarios." />
      ) : usuarios.cargando ? (
        <Esqueleto className="h-96" />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={lista.length ? SearchX : UsersRound}
          titulo={lista.length ? 'Ninguna cuenta coincide' : 'Aún no hay cuentas'}
          texto={lista.length ? 'Prueba con otra búsqueda o quita algún filtro.' : 'Las cuentas aparecerán aquí cuando la gente se registre.'}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-pizarra" aria-live="polite">{visibles.length === lista.length ? `${lista.length} cuentas` : `${visibles.length} de ${lista.length} cuentas`}</p>
          <div className="hidden overflow-hidden rounded-xl border border-linea bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-linea bg-niebla/60 text-pizarra">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Persona</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Rol</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Teléfono</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Registro</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Último acceso</th>
                  <th scope="col"><span className="sr-only">Abrir</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {visibles.map((u) => (
                  <tr key={u.id} className={cn('cursor-pointer hover:bg-niebla/50', u.estado_cuenta === 'inactivo' && 'text-pizarra')} onClick={() => cambiar('usuario', u.id)}>
                    <td className="max-w-80 px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <Avatar perfil={u} className="size-9" />
                        <div className="min-w-0">
                          <button type="button" onClick={(e) => { e.stopPropagation(); cambiar('usuario', u.id) }} className="block max-w-full truncate text-left font-semibold hover:underline">
                            {nombreVisible(u) || 'Sin nombre'}
                          </button>
                          <span className="block truncate text-xs text-pizarra">{u.correo ?? '—'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <InsigniaRol rol={u.rol} />
                      {u.estado_cuenta === 'inactivo' && <span className="ml-1.5 text-xs font-semibold text-senal-700">Desactivada</span>}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-pizarra">{u.telefono ?? '—'}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-pizarra tabular-nums">{u.fecha_registro ? formatearFecha(u.fecha_registro) : '—'}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-pizarra">{u.fecha_ultimo_acceso ? haceCuanto(u.fecha_ultimo_acceso) : 'Nunca'}</td>
                    <td className="pr-3 text-pizarra"><ChevronRight className="size-4" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 lg:hidden">
            {visibles.map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => cambiar('usuario', u.id)} className="flex w-full items-center gap-3 rounded-xl border border-linea bg-white p-3.5 text-left hover:border-marea/30">
                  <Avatar perfil={u} className="size-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{nombreVisible(u) || 'Sin nombre'}</span>
                    <span className="block truncate text-sm text-pizarra">{u.correo ?? '—'}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <InsigniaRol rol={u.rol} />
                      {u.estado_cuenta === 'inactivo' && <span className="text-xs font-semibold text-senal-700">Desactivada</span>}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-pizarra" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Ventana abierta={!!seleccionado} alCerrar={() => cambiar('usuario', '')} titulo={seleccionado ? nombreVisible(seleccionado) || 'Usuario' : 'Usuario'} tituloOculto>
        {seleccionado && <FichaUsuario key={seleccionado.id} usuario={seleccionado} alCambiar={() => void usuarios.recargar()} />}
      </Ventana>
    </div>
  )
}

/** Contenido de la ventana: datos, cifras, reportes, accesos y acciones. */
function FichaUsuario({ usuario: u, alCambiar }: { usuario: Usuario; alCambiar: () => void }) {
  const { usuario: yo } = useSesion()
  const detalle = useConsulta(() => obtenerDetalleUsuario(u.id), [u.id])
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const inactiva = u.estado_cuenta === 'inactivo'
  const d = detalle.datos
  const activos = d?.reportes.filter((r) => !r.eliminado) ?? []
  const personal = u.rol !== 'ciudadano'

  const alternarCuenta = async () => {
    setGuardando(true)
    try {
      await cambiarEstadoCuenta(u.id, inactiva ? 'activo' : 'inactivo')
      toast.success(inactiva ? 'Cuenta activada' : 'Cuenta desactivada', { description: inactiva ? undefined : 'Ya no podrá usar su panel hasta que la actives de nuevo.' })
      setConfirmando(false)
      alCambiar()
    } catch (e) {
      toast.error('No pudimos cambiar la cuenta', { description: mensajeDeError(e) })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar perfil={u} className="size-16 text-2xl" />
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-bold">{nombreVisible(u) || 'Sin nombre'}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <InsigniaRol rol={u.rol} />
            <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-semibold', inactiva ? 'bg-senal-50 text-senal-900' : 'bg-exito-50 text-exito-800')}>{inactiva ? 'Cuenta desactivada' : 'Cuenta activa'}</span>
          </div>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
        <DatoFicha icono={Mail} titulo="Correo">{u.correo ? <a href={`mailto:${u.correo}`} className="text-pacifico-700 hover:underline">{u.correo}</a> : '—'}</DatoFicha>
        <DatoFicha icono={Phone} titulo="Teléfono">{u.telefono ? <a href={`tel:${u.telefono}`} className="text-pacifico-700 hover:underline">{u.telefono}</a> : '—'}</DatoFicha>
        <DatoFicha icono={MapPin} titulo="Dirección">{u.direccion ?? '—'}</DatoFicha>
        <DatoFicha icono={History} titulo="Registro y último acceso">
          {u.fecha_registro ? formatearFecha(u.fecha_registro) : '—'} · {u.fecha_ultimo_acceso ? haceCuanto(u.fecha_ultimo_acceso) : 'nunca entró'}
        </DatoFicha>
        {d?.entidad && (
          <DatoFicha icono={Building2} titulo="Entidad vinculada">
            <Link to={`/panel/admin/entidades/${d.entidad.id_entidad}`} className="text-pacifico-700 hover:underline">{d.entidad.nombre_entidad}</Link>
          </DatoFicha>
        )}
      </dl>

      {detalle.error ? (
        <ErrorCarga alReintentar={() => void detalle.recargar()} texto="No pudimos cargar su actividad." />
      ) : !d ? (
        <div className="space-y-3" aria-busy>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-20" />)}</div>
          <Esqueleto className="h-32" />
        </div>
      ) : (
        <>
          <section aria-label="Cifras" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FichaDato etiqueta="Reportes" valor={activos.length} nota={d.reportes.length > activos.length ? `y ${d.reportes.length - activos.length} eliminados` : undefined} />
            <FichaDato
              etiqueta="Calificaciones"
              valor={d.calificaciones.promedio !== null ? <span className="inline-flex items-center gap-1">{d.calificaciones.promedio}<Star className="size-4 fill-haz text-haz" aria-label="estrellas" /></span> : '—'}
              nota={`${d.calificaciones.total} en total`}
            />
            <FichaDato etiqueta={personal ? 'Respuestas escritas' : 'Mensajes'} valor={d.respuestas} />
            <FichaDato etiqueta="Cambios registrados" valor={d.cambios} />
          </section>

          {activos.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <ClipboardList className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
                Sus reportes
              </h3>
              <BarraSegmentada partes={porGrupo(activos)} nombre="Reportes del usuario por estado" />
              <ul className="mt-4 divide-y divide-linea rounded-xl border border-linea">
                {d.reportes.slice(0, 5).map((r) => (
                  <li key={r.id_reporte}>
                    <Link to={`/panel/admin/casos/${r.id_reporte}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-niebla/50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{r.titulo || 'Reporte sin título'}</span>
                        <span className="text-xs text-pizarra">{numeroCaso(r.id_reporte)} · {formatearFecha(r.fecha_creacion)}{r.eliminado ? ' · eliminado' : ''}</span>
                      </span>
                      <InsigniaEstado estado={r.estado} className="shrink-0 text-xs" />
                    </Link>
                  </li>
                ))}
              </ul>
              {d.reportes.length > 5 && <p className="mt-2 text-xs text-pizarra">Se muestran los 5 más recientes de {d.reportes.length}.</p>}
            </section>
          )}

          <section>
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <Globe className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
              Últimos accesos
            </h3>
            {d.accesos === null ? (
              <p className="rounded-xl border border-dashed border-linea p-4 text-sm text-pizarra">El registro de accesos con IP se activa al aplicar las migraciones de la base (docs/BASE-DE-DATOS.md).</p>
            ) : d.accesos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-linea p-4 text-sm text-pizarra">Sin accesos registrados todavía.</p>
            ) : (
              <ul className="divide-y divide-linea rounded-xl border border-linea text-sm">
                {d.accesos.map((a) => (
                  <li key={a.id_acceso} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-3.5 py-2.5">
                    <span className="font-semibold">{a.evento === 'cierre_sesion' ? 'Cerró sesión' : 'Inició sesión'}</span>
                    <time dateTime={a.fecha} className="text-right text-pizarra">{formatearFechaHora(a.fecha)}</time>
                    <span className="truncate text-pizarra">{describirDispositivo(a.agente ?? '')}</span>
                    <span className="text-right font-mono text-xs text-pizarra">{a.ip ?? 'IP desconocida'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-3 border-t border-linea pt-4">
            <Link to={`/panel/admin/auditoria?persona=${u.id}`} className={botonClases('contorno')}>
              <MessageSquareReply className="size-4" aria-hidden />
              Ver su actividad
            </Link>
            {u.id !== yo?.id &&
              (confirmando ? (
                <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-senal-50 p-3 text-sm sm:w-auto">
                  <span className="font-semibold text-senal-900">{inactiva ? '¿Activar esta cuenta?' : '¿Desactivar esta cuenta? No podrá entrar a su panel.'}</span>
                  <button type="button" onClick={() => void alternarCuenta()} disabled={guardando} className="inline-flex items-center gap-1.5 rounded-full bg-senal-700 px-3.5 py-1.5 font-semibold text-white disabled:opacity-60">
                    {guardando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                    Sí, {inactiva ? 'activar' : 'desactivar'}
                  </button>
                  <button type="button" onClick={() => setConfirmando(false)} className="rounded-full px-3 py-1.5 font-semibold text-pizarra hover:bg-white">Cancelar</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmando(true)} className={cn('rounded-full px-4 py-2 text-sm font-semibold', inactiva ? 'text-exito-800 hover:bg-exito-50' : 'text-senal-700 hover:bg-senal-50')}>
                  {inactiva ? 'Activar cuenta' : 'Desactivar cuenta'}
                </button>
              ))}
          </div>
        </>
      )}
    </div>
  )
}

function DatoFicha({ icono: Icono, titulo, children }: { icono: typeof Mail; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icono className="mt-0.5 size-4 shrink-0 text-pizarra" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-pizarra">{titulo}</dt>
        <dd className="break-words">{children}</dd>
      </div>
    </div>
  )
}
