import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, Building2, Calendar, FileQuestion, FileText, History, Image as ImageIcon, LoaderCircle, Mail, MapPin, MessageSquare, Phone, Save, StickyNote, UserRound } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { actualizarCaso, listarEntidades, obtenerCaso, type CambiosCaso, type CasoAdmin, type EntidadConUsuario } from '@/api/adminService'
import { listarHistorial, listarRespuestas } from '@/api/reporteService'
import { listarAdjuntos } from '@/api/adjuntoService'
import { mensajeDeError } from '@/api/authService'
import type { EstadoReporte, Prioridad } from '@/types/database'
import { ESTILO_ESTADO, ESTILO_PRIORIDAD } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { evidenciasDe } from '@/lib/evidencias'
import { prepararHistorial } from '@/lib/historial'
import { formatearFechaHora, numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { Pestanas } from '@/components/ui/Pestanas'
import { LineaEstados } from '@/components/comunes/LineaEstados'
import { MapaPuntos } from '@/components/mapa/MapaPuntos'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'
import { HistorialReporte } from '@/components/ciudadano/HistorialReporte'
import { Dato, ListaRespuestas } from '@/components/reporte/PiezasDetalle'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { SeccionConfirmaciones } from '@/components/reporte/ConfirmacionesComunidad'

const PESTANAS = ['detalles', 'respuestas', 'historial'] as const
type IdPestana = (typeof PESTANAS)[number]
const claseCampo = 'w-full rounded-xl border border-linea bg-white px-3.5 text-base focus-visible:border-marea'

export function DetalleCasoAdmin() {
  const { id } = useParams()
  const idReporte = Number(id)
  useSeo({ titulo: numeroCaso(idReporte) })
  const [parametros, setParametros] = useSearchParams()
  const valor = parametros.get('pestana') as IdPestana | null
  const pestana: IdPestana = valor && PESTANAS.includes(valor) ? valor : 'detalles'

  const caso = useConsulta(() => obtenerCaso(idReporte), [idReporte])
  const adjuntos = useConsulta(() => listarAdjuntos(idReporte), [idReporte])
  const respuestas = useConsulta(() => listarRespuestas(idReporte), [idReporte])
  const historial = useConsulta(() => listarHistorial(idReporte), [idReporte])
  const entidades = useConsulta(() => listarEntidades(), [])

  if (caso.error) return <ErrorCarga alReintentar={() => void caso.recargar()} texto="No pudimos cargar el caso." />
  if (caso.cargando) {
    return (
      <div className="mx-auto max-w-6xl space-y-4" aria-busy>
        <Esqueleto className="h-9 w-2/3" />
        <Esqueleto className="h-7 w-72" />
        <Esqueleto className="h-96" />
      </div>
    )
  }
  if (!caso.datos) {
    return (
      <EstadoVacio
        icono={FileQuestion}
        titulo="No encontramos este caso"
        texto="Puede que el enlace no sea correcto."
        accion={<Link to="/panel/admin/casos" className={botonClases('marea')}>Ir a la gestión de casos</Link>}
      />
    )
  }

  const c = caso.datos
  const categoria = categoriaPorValor(c.categoria)
  const evidencias = evidenciasDe(c, adjuntos.datos ?? [])
  const ciudadano = c.usuario ? [c.usuario.nombre, c.usuario.apellido].filter(Boolean).join(' ') : null
  const recargar = () => {
    void caso.recargar()
    void historial.recargar()
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/panel/admin/casos" className="hidden text-sm font-semibold text-pacifico-700 hover:underline md:inline-block">
        Gestión de casos
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-balance">{c.titulo || 'Reporte sin título'}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <InsigniaEstado estado={c.estado} variante="detalle" />
        <InsigniaPrioridad prioridad={c.prioridad} />
        <span className="inline-flex items-center rounded-full border border-linea bg-white px-2.5 py-0.5 text-sm font-semibold text-pizarra">#{numeroCaso(c.id_reporte)}</span>
        {c.eliminado && <span className="rounded-full bg-senal-50 px-2.5 py-0.5 text-sm font-semibold text-senal-900">Eliminado por el ciudadano</span>}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Columna principal: información del caso */}
        <div className="min-w-0">
          <Pestanas
            etiqueta="Información del caso"
            activa={pestana}
            alCambiar={(p) => setParametros(p === 'detalles' ? {} : { pestana: p }, { replace: true })}
            pestanas={[
              { id: 'detalles', etiqueta: 'Detalles', icono: FileText },
              { id: 'respuestas', etiqueta: 'Respuestas', icono: MessageSquare, conteo: respuestas.datos?.length },
              { id: 'historial', etiqueta: 'Historial', icono: History, conteo: historial.datos ? prepararHistorial(historial.datos).length : undefined },
            ]}
          >
            {pestana === 'detalles' && (
              <div className="space-y-5">
                <section className="space-y-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
                  <Dato icono={FileText} titulo="Descripción">
                    <p className="whitespace-pre-line text-marea">{c.descripcion || 'Sin descripción.'}</p>
                  </Dato>
                  <Dato icono={MapPin} titulo="Ubicación">
                    <p className="text-marea">{c.direccion || 'Sin dirección'}</p>
                    {c.ubicacion_lat != null && c.ubicacion_lng != null && (
                      <p className="mt-1 text-sm">Coordenadas: {Number(c.ubicacion_lat).toFixed(4)}, {Number(c.ubicacion_lng).toFixed(4)}</p>
                    )}
                  </Dato>
                  <Dato icono={Calendar} titulo="Fecha de reporte">
                    <p className="text-marea">{formatearFechaHora(c.fecha_creacion)}</p>
                  </Dato>
                  <Dato icono={AlertCircle} titulo="Categoría">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-linea px-2.5 py-0.5 text-sm font-semibold text-marea">
                      <categoria.icono className="size-4" aria-hidden />
                      {categoria.nombre}
                    </span>
                  </Dato>
                  {c.observaciones_cierre && (
                    <Dato icono={StickyNote} titulo="Observaciones de cierre">
                      <p className="text-marea">{c.observaciones_cierre}</p>
                    </Dato>
                  )}
                </section>
                <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
                  <h2 className="flex items-center gap-2 font-semibold">
                    <ImageIcon className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
                    Evidencia multimedia
                  </h2>
                  <div className="mt-4">
                    {adjuntos.cargando ? <Esqueleto className="h-40" /> : evidencias.length === 0 ? <p className="text-pizarra">El ciudadano no adjuntó fotos ni archivos.</p> : <GaleriaEvidencias adjuntos={evidencias} variante="grande" />}
                  </div>
                </section>
                <SeccionConfirmaciones idReporte={c.id_reporte} />
              </div>
            )}
            {pestana === 'respuestas' && <ListaRespuestas cargando={respuestas.cargando} respuestas={respuestas.datos ?? []} reporte={c} />}
            {pestana === 'historial' &&
              (historial.cargando ? (
                <Esqueleto className="h-40" />
              ) : (
                <HistorialReporte
                  registros={historial.datos ?? []}
                  entidades={Object.fromEntries((entidades.datos ?? []).map((e) => [e.id_entidad, e.nombre_entidad ?? `Entidad #${e.id_entidad}`]))}
                />
              ))}
          </Pestanas>
        </div>

        {/* Columna lateral: gestión y contexto */}
        <div className="min-w-0 space-y-5">
          <GestionCaso caso={c} entidades={entidades.datos ?? []} alGuardar={recargar} />

          <section className="rounded-xl border border-linea bg-white p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <UserRound className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
              Ciudadano que reportó
            </h2>
            {c.usuario ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="sr-only">Nombre</dt>
                  <dd className="font-semibold">{ciudadano || 'Sin nombre'}</dd>
                </div>
                {c.usuario.correo && (
                  <div className="flex items-center gap-2">
                    <dt><Mail className="size-4 text-pizarra" aria-label="Correo" /></dt>
                    <dd><a href={`mailto:${c.usuario.correo}`} className="text-pacifico-700 hover:underline">{c.usuario.correo}</a></dd>
                  </div>
                )}
                {c.usuario.telefono && (
                  <div className="flex items-center gap-2">
                    <dt><Phone className="size-4 text-pizarra" aria-label="Teléfono" /></dt>
                    <dd><a href={`tel:${c.usuario.telefono}`} className="text-pacifico-700 hover:underline">{c.usuario.telefono}</a></dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-pizarra">No hay datos del ciudadano disponibles.</p>
            )}
          </section>

          <section className="rounded-xl border border-linea bg-white p-5">
            <h2 className="font-semibold">Estado del caso</h2>
            <LineaEstados estadoActual={c.estado} conDetalle={false} className="mt-4" />
          </section>

          {c.ubicacion_lat != null && c.ubicacion_lng != null && (
            <section className="relative isolate overflow-hidden rounded-xl border border-linea bg-white">
              <MapaPuntos interactivo={false} className="h-52 w-full" puntos={[{ id: c.id_reporte, lat: Number(c.ubicacion_lat), lng: Number(c.ubicacion_lng), titulo: c.titulo ?? '', estado: c.estado, color: categoria.color }]} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

/** Cambios de estado, prioridad, entidad y nota (con aviso al ciudadano y a la entidad). */
function GestionCaso({ caso, entidades, alGuardar }: { caso: CasoAdmin; entidades: EntidadConUsuario[]; alGuardar: () => void }) {
  const { usuario } = useSesion()
  const inicial: CambiosCaso = {
    estado: caso.estado,
    prioridad: caso.prioridad ?? 'media',
    id_entidad_asignada: caso.id_entidad_asignada,
    nota_admin: caso.nota_admin ?? null,
  }
  const [datos, setDatos] = useState<CambiosCaso>(inicial)
  const [guardando, setGuardando] = useState(false)
  const hayCambios = JSON.stringify(datos) !== JSON.stringify(inicial)
  // Entidades activas que atienden la categoría del caso, primero
  const idCategoria = categoriaPorValor(caso.categoria).id
  const activas = entidades.filter((e) => e.estado !== 'inactivo' || e.id_entidad === caso.id_entidad_asignada)
  const sugeridas = activas.filter((e) => e.categorias_asignadas?.includes(idCategoria))
  const otras = activas.filter((e) => !e.categorias_asignadas?.includes(idCategoria))

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    try {
      await actualizarCaso(caso.id_reporte, usuario!.id, { ...datos, nota_admin: datos.nota_admin?.trim() || null })
      toast.success('Caso actualizado', { description: 'Se avisó al ciudadano y a la entidad de los cambios.' })
      alGuardar()
    } catch (err) {
      toast.error('No pudimos guardar los cambios', { description: mensajeDeError(err) })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-xl border border-marea/25 bg-white p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Building2 className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
        Gestión del caso
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-semibold">
          Estado
          <select value={datos.estado} onChange={(e) => setDatos({ ...datos, estado: e.target.value as EstadoReporte })} className={`${claseCampo} mt-1.5 h-11 font-normal`}>
            {(Object.keys(ESTILO_ESTADO) as EstadoReporte[]).map((v) => (
              <option key={v} value={v}>{ESTILO_ESTADO[v].etiqueta}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Prioridad
          <select value={datos.prioridad} onChange={(e) => setDatos({ ...datos, prioridad: e.target.value as Prioridad })} className={`${claseCampo} mt-1.5 h-11 font-normal`}>
            {(Object.keys(ESTILO_PRIORIDAD) as Prioridad[]).map((v) => (
              <option key={v} value={v}>{ESTILO_PRIORIDAD[v].etiqueta}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Entidad responsable
        <select
          value={datos.id_entidad_asignada ?? ''}
          onChange={(e) => setDatos({ ...datos, id_entidad_asignada: e.target.value ? Number(e.target.value) : null })}
          className={`${claseCampo} mt-1.5 h-11 font-normal`}
        >
          <option value="">Sin asignar</option>
          {sugeridas.length > 0 && (
            <optgroup label="Atienden esta categoría">
              {sugeridas.map((e) => <option key={e.id_entidad} value={e.id_entidad}>{e.nombre_entidad}</option>)}
            </optgroup>
          )}
          <optgroup label={sugeridas.length ? 'Otras entidades' : 'Entidades'}>
            {otras.map((e) => <option key={e.id_entidad} value={e.id_entidad}>{e.nombre_entidad}</option>)}
          </optgroup>
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Nota para el ciudadano y la entidad
        <textarea
          rows={3}
          value={datos.nota_admin ?? ''}
          onChange={(e) => setDatos({ ...datos, nota_admin: e.target.value })}
          maxLength={1000}
          placeholder="Ej.: Asignado a la empresa de aseo; visita programada esta semana."
          className={`${claseCampo} mt-1.5 py-2.5 font-normal`}
        />
      </label>
      <button type="submit" disabled={!hayCambios || guardando} className={botonClases('marea', 'w-full')}>
        {guardando ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Save className="size-4" aria-hidden />}
        {guardando ? 'Guardando…' : 'Guardar cambios'}
      </button>
      <p className="text-xs text-pizarra">Al guardar se notifica al ciudadano (y a la entidad, si corresponde) y queda en el historial.</p>
    </form>
  )
}
