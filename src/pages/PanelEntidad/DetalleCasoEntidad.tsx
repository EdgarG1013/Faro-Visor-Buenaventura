import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, Calendar, FileQuestion, FileText, History, Image as ImageIcon, LoaderCircle, Mail, MapPin, MessageSquare, MessageSquareReply, Phone, Send, ShieldCheck, StickyNote, UserRound } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { obtenerCaso, type CasoAdmin } from '@/api/adminService'
import { ESTADOS_ENTIDAD, responderCaso } from '@/api/entidadService'
import { listarHistorial, listarRespuestas } from '@/api/reporteService'
import { listarAdjuntos } from '@/api/adjuntoService'
import { mensajeDeError } from '@/api/authService'
import type { EstadoReporte } from '@/types/database'
import { ESTILO_ESTADO } from '@/constants/estados'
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
import { SubidaEvidencias } from '@/components/ciudadano/SubidaEvidencias'
import { Dato, ListaRespuestas } from '@/components/reporte/PiezasDetalle'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { useEntidad } from '@/components/entidad/contexto'

const PESTANAS = ['detalles', 'respuestas', 'historial'] as const
type IdPestana = (typeof PESTANAS)[number]
const claseCampo = 'w-full rounded-xl border border-linea bg-white px-3.5 text-base focus-visible:border-marea'

export function DetalleCasoEntidad() {
  const { id } = useParams()
  const idReporte = Number(id)
  useSeo({ titulo: numeroCaso(idReporte) })
  const entidad = useEntidad()
  const [parametros, setParametros] = useSearchParams()
  const valor = parametros.get('pestana') as IdPestana | null
  const pestana: IdPestana = valor && PESTANAS.includes(valor) ? valor : 'detalles'

  const caso = useConsulta(() => obtenerCaso(idReporte), [idReporte])
  const adjuntos = useConsulta(() => listarAdjuntos(idReporte), [idReporte])
  const respuestas = useConsulta(() => listarRespuestas(idReporte), [idReporte])
  const historial = useConsulta(() => listarHistorial(idReporte), [idReporte])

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
  // Solo los casos asignados a la entidad
  if (!caso.datos || caso.datos.id_entidad_asignada !== entidad.id_entidad) {
    return (
      <EstadoVacio
        icono={FileQuestion}
        titulo={caso.datos ? 'Este caso no está asignado a tu entidad' : 'No encontramos este caso'}
        texto={caso.datos ? 'Puede que la administración lo haya reasignado a otra entidad.' : 'Puede que el enlace no sea correcto.'}
        accion={<Link to="/panel/entidad/casos" className={botonClases('marea')}>Ir a mis casos</Link>}
      />
    )
  }

  const c = caso.datos
  const categoria = categoriaPorValor(c.categoria)
  const evidencias = evidenciasDe(c, adjuntos.datos ?? [])
  const ciudadano = c.usuario ? [c.usuario.nombre, c.usuario.apellido].filter(Boolean).join(' ') : null
  const alResponder = () => {
    void caso.recargar()
    void respuestas.recargar()
    void historial.recargar()
    setParametros({ pestana: 'respuestas' }, { replace: true })
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/panel/entidad/casos" className="hidden text-sm font-semibold text-pacifico-700 hover:underline md:inline-block">
        Gestión de casos
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-balance">{c.titulo || 'Reporte sin título'}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <InsigniaEstado estado={c.estado} variante="detalle" />
        <InsigniaPrioridad prioridad={c.prioridad} />
        <span className="inline-flex items-center rounded-full border border-linea bg-white px-2.5 py-0.5 text-sm font-semibold text-pizarra">#{numeroCaso(c.id_reporte)}</span>
      </div>
      {/* En el celular el formulario queda al final: atajo para llegar */}
      <a href="#responder" className={botonClases('marea', 'mt-4 w-full lg:hidden')}>
        <MessageSquareReply className="size-5" aria-hidden />
        Responder al ciudadano
      </a>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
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
                {c.nota_admin && (
                  <section className="flex items-start gap-3 rounded-xl border border-haz/50 bg-haz-50 p-5">
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-marea" strokeWidth={1.9} aria-hidden />
                    <div>
                      <h2 className="font-semibold">Nota de la administración</h2>
                      <p className="mt-1 whitespace-pre-line text-marea">{c.nota_admin}</p>
                    </div>
                  </section>
                )}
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
              </div>
            )}
            {pestana === 'respuestas' && (
              <ListaRespuestas
                cargando={respuestas.cargando}
                respuestas={respuestas.datos ?? []}
                reporte={c}
                vacio={['Aún no has respondido este caso.', 'Escribe al ciudadano qué se hará y cuándo; le llegará por notificación y correo.']}
              />
            )}
            {pestana === 'historial' &&
              (historial.cargando ? <Esqueleto className="h-40" /> : <HistorialReporte registros={historial.datos ?? []} entidades={{ [entidad.id_entidad]: entidad.nombre_entidad ?? 'Tu entidad' }} />)}
          </Pestanas>
        </div>

        <div className="min-w-0 space-y-5">
          <ResponderCaso key={`${c.estado}-${respuestas.datos?.length ?? 0}`} caso={c} alResponder={alResponder} />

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
                    <dd className="min-w-0 truncate"><a href={`mailto:${c.usuario.correo}`} className="text-pacifico-700 hover:underline">{c.usuario.correo}</a></dd>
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

/** Respuesta al ciudadano con cambio de estado y archivos (el diálogo "Responder" del panel anterior). */
function ResponderCaso({ caso, alResponder }: { caso: CasoAdmin; alResponder: () => void }) {
  const { usuario } = useSesion()
  const entidad = useEntidad()
  const [parametros] = useSearchParams()
  const campo = useRef<HTMLTextAreaElement>(null)
  const [mensaje, setMensaje] = useState('')
  const [estado, setEstado] = useState<EstadoReporte>(caso.estado)
  const [archivos, setArchivos] = useState<File[]>([])
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const aprobado = caso.estado === 'cerrado y aprobado'
  const opciones = [...new Set<EstadoReporte>([caso.estado, ...ESTADOS_ENTIDAD])]

  // Desde "Por responder": el formulario se abre listo para escribir
  const abrirListo = parametros.get('responder') === '1'
  useEffect(() => {
    if (!abrirListo || !campo.current) return
    campo.current.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    campo.current.focus({ preventScroll: true })
  }, [abrirListo])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!mensaje.trim()) {
      setError('Escribe la respuesta para el ciudadano.')
      campo.current?.focus()
      return
    }
    setError('')
    setEnviando(true)
    try {
      const { archivosFallidos } = await responderCaso(caso.id_reporte, usuario!.id, entidad.nombre_entidad ?? 'La entidad responsable', { mensaje: mensaje.trim(), nuevoEstado: estado, archivos })
      toast.success('Respuesta enviada', {
        description: estado !== caso.estado ? `El caso pasó a "${ESTILO_ESTADO[estado].etiqueta}". Se avisó al ciudadano.` : 'Se avisó al ciudadano por notificación y correo.',
      })
      if (archivosFallidos) toast.warning(archivosFallidos === 1 ? 'Un archivo no se pudo subir' : `${archivosFallidos} archivos no se pudieron subir`, { description: 'La respuesta se envió sin ellos.' })
      alResponder()
    } catch (err) {
      toast.error('No pudimos enviar la respuesta', { description: mensajeDeError(err) })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form id="responder" onSubmit={enviar} noValidate className="scroll-mt-20 space-y-4 rounded-xl border border-marea/25 bg-white p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <MessageSquareReply className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
        Responder al ciudadano
      </h2>
      <div>
        <label htmlFor="mensaje-respuesta" className="block text-sm font-semibold">Mensaje</label>
        <textarea
          id="mensaje-respuesta"
          ref={campo}
          rows={5}
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          maxLength={2000}
          aria-invalid={!!error}
          aria-describedby={error ? 'error-respuesta' : undefined}
          placeholder="Ej.: Programamos la reparación para el jueves. La cuadrilla llegará en la mañana."
          className={`${claseCampo} mt-1.5 py-2.5`}
        />
        {error && <p id="error-respuesta" className="mt-1.5 text-sm font-semibold text-senal-700">{error}</p>}
      </div>
      <label className="block text-sm font-semibold">
        Estado del caso
        <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoReporte)} disabled={aprobado} className={`${claseCampo} mt-1.5 h-11 font-normal disabled:bg-niebla`}>
          {opciones.map((v) => (
            <option key={v} value={v}>{v === caso.estado ? `${ESTILO_ESTADO[v].etiqueta} (sin cambio)` : ESTILO_ESTADO[v].etiqueta}</option>
          ))}
        </select>
      </label>
      {aprobado ? (
        <p className="-mt-2 text-xs text-pizarra">El ciudadano aprobó el cierre; ya no se puede cambiar el estado.</p>
      ) : estado === 'cerrado' && caso.estado !== 'cerrado' ? (
        <p className="-mt-2 text-xs text-pizarra">Al cerrarlo, el ciudadano podrá aprobar la solución o pedir que se reabra.</p>
      ) : null}
      <div>
        <p className="mb-1.5 text-sm font-semibold">Archivos (opcional)</p>
        <SubidaEvidencias archivos={archivos} alCambiar={setArchivos} />
      </div>
      <button type="submit" disabled={enviando} className={botonClases('marea', 'w-full')}>
        {enviando ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Send className="size-4" aria-hidden />}
        {enviando ? 'Enviando…' : 'Enviar respuesta'}
      </button>
    </form>
  )
}
