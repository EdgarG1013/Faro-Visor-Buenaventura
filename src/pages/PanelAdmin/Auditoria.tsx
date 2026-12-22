import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Globe, History, Info, LogIn, LogOut, Search, ShieldAlert, X } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarAccesos, listarCambios, type EventoAuditoria, type Persona, type SeccionAuditoria } from '@/api/superadminService'
import type { Rol } from '@/types/database'
import { describirDispositivo } from '@/lib/dispositivo'
import { mostrarValor, nombreCampo } from '@/lib/historial'
import { formatearFechaHora, haceCuanto, numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { Pestanas } from '@/components/ui/Pestanas'
import { Avatar } from '@/components/panel/Avatar'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { InsigniaRol } from './Usuarios'

const PERIODOS = [
  { id: '7', etiqueta: '7 días', dias: 7 },
  { id: '30', etiqueta: '30 días', dias: 30 },
  { id: 'todo', etiqueta: 'Todo', dias: null },
] as const

const QUIEN = [
  { id: 'todos', etiqueta: 'Todas las personas', roles: null },
  { id: 'administracion', etiqueta: 'Administración', roles: ['admin', 'admin_super'] },
  { id: 'entidades', etiqueta: 'Entidades', roles: ['entidad'] },
  { id: 'ciudadanos', etiqueta: 'Ciudadanos', roles: ['ciudadano'] },
] as const satisfies readonly { id: string; etiqueta: string; roles: readonly Rol[] | null }[]

const SECCIONES: { id: SeccionAuditoria | ''; etiqueta: string }[] = [
  { id: '', etiqueta: 'Todo' },
  { id: 'reporte', etiqueta: 'Reportes' },
  { id: 'usuario', etiqueta: 'Usuarios' },
  { id: 'entidad', etiqueta: 'Entidades' },
  { id: 'testimonios', etiqueta: 'Testimonios' },
  { id: 'configuracion_imagenes', etiqueta: 'Imágenes del sitio' },
]

const claseFiltro = 'h-10 w-full rounded-full border border-linea bg-white px-4 text-sm focus-visible:border-marea'
const POR_PAGINA = 60

const fechaDia = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const hora = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' })

/**
 * Auditoría (solo superadministrador): quién cambió qué y desde qué IP, y los
 * inicios de sesión. Los filtros viven en la URL para poder enlazarlos (por
 * ejemplo, "Ver su actividad" desde la ficha de un usuario).
 */
export function Auditoria() {
  useSeo({ titulo: 'Auditoría' })
  const [parametros, setParametros] = useSearchParams()
  const vista = parametros.get('vista') === 'accesos' ? 'accesos' : 'cambios'
  const periodo = PERIODOS.find((p) => p.id === parametros.get('periodo')) ?? PERIODOS[1]
  // En accesos interesa sobre todo la administración
  const quien = QUIEN.find((q) => q.id === parametros.get('quien')) ?? (vista === 'accesos' && !parametros.get('persona') ? QUIEN[1] : QUIEN[0])
  const persona = parametros.get('persona')
  const q = parametros.get('q') ?? ''
  const seccion = parametros.get('seccion') ?? ''

  const cambiar = (clave: string, valor: string | null) => {
    const p = new URLSearchParams(parametros)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParametros(p, { replace: true })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina titulo="Auditoría" descripcion="Quién hizo cambios en la plataforma, cuándo, desde qué IP, y los inicios de sesión." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Periodo" className="inline-flex rounded-full border border-linea bg-white p-1">
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={periodo.id === p.id}
              onClick={() => cambiar('periodo', p.id === '30' ? null : p.id)}
              className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors', periodo.id === p.id ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}
            >
              {p.etiqueta}
            </button>
          ))}
        </div>
        {/* En el celular, los dos selectores comparten fila */}
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <select aria-label="Quién" value={quien.id} onChange={(e) => cambiar('quien', e.target.value)} className={cn(claseFiltro, 'sm:w-auto sm:min-w-44', vista === 'accesos' && 'col-span-2')}>
            {QUIEN.map((x) => <option key={x.id} value={x.id}>{x.etiqueta}</option>)}
          </select>
          {vista === 'cambios' && (
            <select aria-label="Sección" value={seccion} onChange={(e) => cambiar('seccion', e.target.value)} className={cn(claseFiltro, 'sm:w-auto sm:min-w-40')}>
              {SECCIONES.map((s) => <option key={s.id} value={s.id}>{s.id ? s.etiqueta : 'Todas las secciones'}</option>)}
            </select>
          )}
        </div>
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Buscar persona</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input type="search" value={q} onChange={(e) => cambiar('q', e.target.value)} placeholder={vista === 'cambios' ? 'Buscar persona o caso' : 'Buscar persona o IP'} className={`${claseFiltro} pl-10`} />
        </label>
      </div>

      <Pestanas
        etiqueta="Tipo de registro"
        activa={vista}
        alCambiar={(v) => cambiar('vista', v === 'cambios' ? null : v)}
        pestanas={[
          { id: 'cambios', etiqueta: 'Cambios', icono: History },
          { id: 'accesos', etiqueta: 'Accesos', icono: LogIn },
        ]}
      >
        {vista === 'cambios' ? (
          <VistaCambios dias={periodo.dias} roles={quien.roles} persona={persona} q={q} seccion={seccion} quitarPersona={() => cambiar('persona', null)} />
        ) : (
          <VistaAccesos dias={periodo.dias} roles={quien.roles} persona={persona} q={q} quitarPersona={() => cambiar('persona', null)} />
        )}
      </Pestanas>
    </div>
  )
}

/** Fecha de inicio del periodo (se calcula al consultar, no al dibujar). */
const desdeHace = (dias: number | null) => (dias ? new Date(Date.now() - dias * 24 * 60 * 60 * 1000) : null)

interface FiltrosVista {
  dias: number | null
  roles: readonly Rol[] | null
  persona: string | null
  q: string
  quitarPersona: () => void
}

function FiltroPersona({ persona, quitar }: { persona: Persona | undefined; quitar: () => void }) {
  return (
    <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-linea bg-white py-1 pr-1 pl-1.5 text-sm">
      {persona && <Avatar perfil={{ nombre: persona.nombre, foto_perfil: persona.foto_perfil }} className="size-6 text-xs" />}
      Solo {persona?.nombre ?? 'esta persona'}
      <button type="button" onClick={quitar} aria-label="Ver a todas las personas" className="grid size-7 place-items-center rounded-full hover:bg-niebla">
        <X className="size-4" aria-hidden />
      </button>
    </p>
  )
}

/* ------------------------------------------------------------------ */

function VistaCambios({ dias, roles, persona, q, seccion, quitarPersona }: FiltrosVista & { seccion: string }) {
  const datos = useConsulta(() => listarCambios(desdeHace(dias)), [dias])
  const [cantidad, setCantidad] = useState(POR_PAGINA)

  const visibles = useMemo(() => {
    if (!datos.datos) return []
    const { eventos, personas, nombres } = datos.datos
    const texto = q.trim().toLowerCase()
    return eventos.filter((e) => {
      const p = e.idUsuario ? personas.get(e.idUsuario) : undefined
      if (persona && e.idUsuario !== persona) return false
      if (roles && !(p?.rol && (roles as readonly Rol[]).includes(p.rol))) return false
      if (seccion && e.seccion !== seccion && !(seccion === 'entidad' && e.seccion === 'tipo_entidad')) return false
      if (!texto) return true
      const objetivo = e.seccion === 'reporte' ? numeroCaso(Number(e.idRegistro)) : (nombres.get(`${e.seccion}:${e.idRegistro}`) ?? '')
      return [p?.nombre, objetivo, e.idRegistro, e.ip].some((t) => t?.toLowerCase().includes(texto))
    })
  }, [datos.datos, roles, persona, q, seccion])

  if (datos.error) return <ErrorCarga alReintentar={() => void datos.recargar()} texto="No pudimos cargar la auditoría." />
  if (datos.cargando || !datos.datos) return <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24" />)}</div>
  const { personas, nombres, entidades, conCambiosGenerales } = datos.datos

  // Agrupados por día
  const porDia: { dia: string; eventos: EventoAuditoria[] }[] = []
  for (const e of visibles.slice(0, cantidad)) {
    const dia = fechaDia.format(new Date(e.fecha))
    if (porDia.at(-1)?.dia !== dia) porDia.push({ dia, eventos: [] })
    porDia.at(-1)!.eventos.push(e)
  }

  return (
    <div>
      {persona && <FiltroPersona persona={personas.get(persona)} quitar={quitarPersona} />}
      {!conCambiosGenerales && (
        <p className="mb-4 flex items-start gap-2.5 rounded-xl border border-haz/50 bg-haz-50 p-3.5 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Por ahora solo se ven los cambios de reportes. Los de usuarios, entidades, testimonios e imágenes, y la IP de cada cambio, se registran al aplicar las migraciones de la base (docs/BASE-DE-DATOS.md).
        </p>
      )}
      {visibles.length === 0 ? (
        <EstadoVacio icono={History} titulo="No hay cambios con estos filtros" texto="Prueba con un periodo más largo o con otra persona." />
      ) : (
        <>
          <p className="mb-3 text-sm text-pizarra" aria-live="polite">{visibles.length} cambios</p>
          <div className="space-y-6">
            {porDia.map(({ dia, eventos }) => (
              <section key={dia} aria-label={dia}>
                <h3 className="mb-2 text-sm font-semibold first-letter:uppercase text-pizarra">{dia}</h3>
                <ol className="divide-y divide-linea rounded-xl border border-linea bg-white">
                  {eventos.map((e) => <FilaCambio key={e.clave} evento={e} persona={e.idUsuario ? personas.get(e.idUsuario) : undefined} nombres={nombres} entidades={entidades} />)}
                </ol>
              </section>
            ))}
          </div>
          {visibles.length > cantidad && (
            <div className="mt-5 flex justify-center">
              <button type="button" onClick={() => setCantidad((c) => c + POR_PAGINA)} className="rounded-full border-2 border-marea/25 px-5 py-2 text-sm font-semibold hover:border-marea">
                Mostrar más ({visibles.length - cantidad})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/** "editó CASO-115", "creó la entidad Invias", "publicó un testimonio"… */
function describirCambio(e: EventoAuditoria, nombres: Map<string, string>) {
  const nombre = nombres.get(`${e.seccion}:${e.idRegistro}`)
  switch (e.seccion) {
    case 'reporte': {
      const caso = numeroCaso(Number(e.idRegistro))
      const verbo = e.accion === 'crear' ? 'creó el reporte' : e.accion === 'eliminar' ? 'eliminó el reporte' : e.cambios.estado ? 'cambió el estado de' : 'editó'
      return { verbo, objetivo: caso, enlace: `/panel/admin/casos/${e.idRegistro}` }
    }
    case 'usuario': {
      if (e.idRegistro === e.idUsuario) return { verbo: e.accion === 'crear' ? 'se registró en la plataforma' : 'editó su perfil', objetivo: null, enlace: null }
      const verbo = e.accion === 'crear' ? 'creó la cuenta de' : e.accion === 'eliminar' ? 'eliminó la cuenta de' : e.cambios.rol ? 'cambió el rol de' : e.cambios.estado_cuenta ? 'cambió el estado de la cuenta de' : 'editó la cuenta de'
      return { verbo, objetivo: nombre ?? 'un usuario', enlace: e.idRegistro ? `/panel/admin/usuarios?usuario=${e.idRegistro}` : null }
    }
    case 'entidad':
      return { verbo: e.accion === 'crear' ? 'creó la entidad' : e.accion === 'eliminar' ? 'eliminó la entidad' : 'editó la entidad', objetivo: nombre ?? 'una entidad', enlace: e.accion === 'eliminar' ? null : `/panel/admin/entidades/${e.idRegistro}` }
    case 'tipo_entidad':
      return { verbo: e.accion === 'crear' ? 'creó un tipo de entidad' : e.accion === 'eliminar' ? 'eliminó un tipo de entidad' : 'editó un tipo de entidad', objetivo: null, enlace: null }
    case 'testimonios': {
      const activo = e.cambios.activo
      const verbo = e.accion === 'crear' ? 'envió un testimonio' : e.accion === 'eliminar' ? 'eliminó un testimonio' : activo ? (activo.nuevo ? 'publicó un testimonio' : 'ocultó un testimonio') : 'editó un testimonio'
      return { verbo, objetivo: null, enlace: '/panel/admin/testimonios' }
    }
    case 'configuracion_imagenes': {
      const activo = e.cambios.activo
      const verbo = e.accion === 'crear' ? 'agregó una imagen del sitio' : e.accion === 'eliminar' || (activo && !activo.nuevo) ? 'quitó una imagen del sitio' : e.cambios.orden ? 'reordenó las imágenes del sitio' : 'editó una imagen del sitio'
      return { verbo, objetivo: null, enlace: '/panel/admin/imagenes' }
    }
  }
}

// Campos que no aportan en la lista (identificadores internos)
const OCULTOS = new Set(['id', 'id_entidad', 'id_tipo', 'fecha_registro', 'fecha_creacion', 'verificado_email'])

function FilaCambio({ evento: e, persona, nombres, entidades }: { evento: EventoAuditoria; persona: Persona | undefined; nombres: Map<string, string>; entidades: Record<number, string> }) {
  const { verbo, objetivo, enlace } = describirCambio(e, nombres)
  const campos = Object.entries(e.cambios).filter(([campo]) => !OCULTOS.has(campo))
  const mostrar = e.accion === 'editar' || e.seccion !== 'reporte'
  return (
    <li className="flex gap-3 px-4 py-3.5">
      <Avatar perfil={persona ? { nombre: persona.nombre, foto_perfil: persona.foto_perfil } : null} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-semibold">{persona?.nombre ?? 'Usuario eliminado'}</span>
          {persona?.rol && <InsigniaRol rol={persona.rol} className="mx-1.5 align-middle" />} {verbo}{' '}
          {objetivo && (enlace ? <Link to={enlace} className="font-semibold text-pacifico-700 hover:underline">{objetivo}</Link> : <span className="font-semibold">{objetivo}</span>)}
        </p>
        {mostrar && campos.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-sm text-pizarra">
            {campos.slice(0, 4).map(([campo, { anterior, nuevo }]) => (
              <li key={campo} className="min-w-0 truncate">
                <span className="text-marea">{nombreCampo(campo)}:</span>{' '}
                {e.accion === 'crear' ? mostrarValor(campo, nuevo, entidades) : e.accion === 'eliminar' ? mostrarValor(campo, anterior, entidades) : `${mostrarValor(campo, anterior, entidades)} → ${mostrarValor(campo, nuevo, entidades)}`}
              </li>
            ))}
            {campos.length > 4 && <li>y {campos.length - 4} campos más</li>}
          </ul>
        )}
        {e.razon && <p className="mt-1.5 text-sm text-pizarra">Motivo: “{e.razon}”</p>}
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-pizarra">
          <time dateTime={e.fecha} title={formatearFechaHora(e.fecha)}>{hora.format(new Date(e.fecha))}</time>
          {e.ip && <span className="font-mono">IP {e.ip}</span>}
        </p>
      </div>
    </li>
  )
}

/* ------------------------------------------------------------------ */

function VistaAccesos({ dias, roles, persona, q, quitarPersona }: FiltrosVista) {
  const datos = useConsulta(() => listarAccesos(desdeHace(dias)), [dias])
  const [cantidad, setCantidad] = useState(POR_PAGINA)

  const filas = useMemo(() => {
    if (!datos.datos) return []
    const { accesos, personas } = datos.datos
    // IP nueva: la primera vez que una persona entra desde esa IP (si ya usó otras)
    const vistas = new Map<string, Set<string>>()
    const nuevas = new Set<number>()
    for (const a of [...accesos].reverse()) {
      if (!a.id_usuario || !a.ip || a.evento !== 'inicio_sesion') continue
      const ips = vistas.get(a.id_usuario) ?? new Set<string>()
      if (ips.size > 0 && !ips.has(a.ip)) nuevas.add(a.id_acceso)
      ips.add(a.ip)
      vistas.set(a.id_usuario, ips)
    }
    const texto = q.trim().toLowerCase()
    return accesos
      .map((a) => ({ ...a, persona: a.id_usuario ? personas.get(a.id_usuario) : undefined, ipNueva: nuevas.has(a.id_acceso) }))
      .filter((a) => {
        if (persona && a.id_usuario !== persona) return false
        if (roles && !(a.persona?.rol && (roles as readonly Rol[]).includes(a.persona.rol))) return false
        return !texto || [a.persona?.nombre, a.ip].some((t) => t?.toLowerCase().includes(texto))
      })
  }, [datos.datos, roles, persona, q])

  if (datos.error) return <ErrorCarga alReintentar={() => void datos.recargar()} texto="No pudimos cargar los accesos." />
  if (datos.cargando) return <Esqueleto className="h-80" />
  if (datos.datos === null || datos.datos === undefined) {
    return (
      <EstadoVacio
        icono={ShieldAlert}
        titulo="El registro de accesos aún no está activo"
        texto="Para guardar cada inicio de sesión con su IP y dispositivo hay que aplicar las migraciones de la base (supabase/migrations, ver docs/BASE-DE-DATOS.md). Desde ese momento empezará a llenarse."
      />
    )
  }
  const visibles = filas.slice(0, cantidad)

  return (
    <div>
      {persona && <FiltroPersona persona={datos.datos.personas.get(persona)} quitar={quitarPersona} />}
      {filas.length === 0 ? (
        <EstadoVacio icono={Globe} titulo="No hay accesos con estos filtros" texto="Prueba con un periodo más largo o con «Todas las personas»." />
      ) : (
        <>
          <p className="mb-3 text-sm text-pizarra" aria-live="polite">{filas.length} registros</p>
          <div className="hidden overflow-hidden rounded-xl border border-linea bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-linea bg-niebla/60 text-pizarra">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Persona</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Evento</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Fecha</th>
                  <th scope="col" className="px-4 py-3 font-semibold">IP</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Dispositivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {visibles.map((a) => (
                  <tr key={a.id_acceso}>
                    <td className="max-w-64 px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar perfil={a.persona ? { nombre: a.persona.nombre, foto_perfil: a.persona.foto_perfil } : null} className="size-8" />
                        <div className="min-w-0">
                          <span className="block truncate font-semibold">{a.persona?.nombre ?? 'Usuario eliminado'}</span>
                          {a.persona?.rol && <InsigniaRol rol={a.persona.rol} className="mt-0.5" />}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap"><Evento evento={a.evento} /></td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-pizarra">
                      <span className="block">{formatearFechaHora(a.fecha)}</span>
                      {a.evento === 'inicio_sesion' && a.ultima_actividad !== a.fecha && <span className="text-xs">Activo hasta {haceCuanto(a.ultima_actividad)}</span>}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="font-mono text-xs">{a.ip ?? '—'}</span>
                      {a.ipNueva && <span className="ml-2 rounded-full bg-haz-50 px-2 py-0.5 text-xs font-semibold">IP nueva</span>}
                    </td>
                    <td className="px-4 py-2.5 text-pizarra">{describirDispositivo(a.agente ?? '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 md:hidden">
            {visibles.map((a) => (
              <li key={a.id_acceso} className="rounded-xl border border-linea bg-white p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar perfil={a.persona ? { nombre: a.persona.nombre, foto_perfil: a.persona.foto_perfil } : null} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{a.persona?.nombre ?? 'Usuario eliminado'}</span>
                    <Evento evento={a.evento} />
                  </div>
                  {a.persona?.rol && <InsigniaRol rol={a.persona.rol} />}
                </div>
                <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-pizarra">Fecha</dt>
                  <dd>{formatearFechaHora(a.fecha)}</dd>
                  <dt className="text-pizarra">IP</dt>
                  <dd className="font-mono text-xs leading-5">
                    {a.ip ?? '—'}
                    {a.ipNueva && <span className="ml-2 rounded-full bg-haz-50 px-2 py-0.5 font-sans font-semibold">IP nueva</span>}
                  </dd>
                  <dt className="text-pizarra">Dispositivo</dt>
                  <dd>{describirDispositivo(a.agente ?? '')}</dd>
                </dl>
              </li>
            ))}
          </ul>
          {filas.length > cantidad && (
            <div className="mt-5 flex justify-center">
              <button type="button" onClick={() => setCantidad((c) => c + POR_PAGINA)} className="rounded-full border-2 border-marea/25 px-5 py-2 text-sm font-semibold hover:border-marea">
                Mostrar más ({filas.length - cantidad})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Evento({ evento }: { evento: 'inicio_sesion' | 'cierre_sesion' }) {
  const Icono = evento === 'cierre_sesion' ? LogOut : LogIn
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Icono className="size-4 text-pizarra" aria-hidden />
      {evento === 'cierre_sesion' ? 'Cerró sesión' : 'Inició sesión'}
    </span>
  )
}
