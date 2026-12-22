import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  FileQuestion,
  FileText,
  History,
  Image as ImageIcon,
  LoaderCircle,
  MapPin,
  MessageSquare,
  Paperclip,
  Pencil,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { calificarReporte, eliminarReporte, listarHistorial, listarRespuestas, obtenerReporte, reabrirReporte, type ReporteConDetalle } from '@/api/reporteService'
import { listarAdjuntos } from '@/api/adjuntoService'
import { mensajeDeError } from '@/api/authService'
import { nombreVisible } from '@/api/usuarioService'
import type { Adjunto, RespuestaEntidad } from '@/types/database'
import { estaCerrado, puedeEditar, puedeEliminar } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { formatearFecha, formatearFechaHora, numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { prepararHistorial } from '@/lib/historial'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { Pestanas } from '@/components/ui/Pestanas'
import { LineaEstados } from '@/components/comunes/LineaEstados'
import { MapaPuntos } from '@/components/mapa/MapaPuntos'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'
import { HistorialReporte } from '@/components/ciudadano/HistorialReporte'
import { VisorMedios } from '@/components/visor/VisorMedios'
import { ETIQUETA_MEDIO, nombreArchivo, tipoDeMedio } from '@/lib/medios'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/ciudadano/EstadoVacio'

const claseCampo = 'w-full rounded-xl border border-linea bg-white px-4 py-3 text-base placeholder:text-pizarra/80 focus-visible:border-marea'
const PESTANAS_VALIDAS = ['detalles', 'respuestas', 'historial'] as const
type IdPestana = (typeof PESTANAS_VALIDAS)[number]

/** Fila de información con ícono a la izquierda, como en el detalle de la plataforma anterior. */
function Dato({ icono: Icono, titulo, children }: { icono: typeof MapPin; titulo: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icono className="mt-0.5 size-5 shrink-0 text-pacifico-700" strokeWidth={1.9} aria-hidden />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{titulo}</h3>
        <div className="mt-1 text-pizarra">{children}</div>
      </div>
    </div>
  )
}

export function DetalleReporte() {
  const { id } = useParams()
  const idReporte = Number(id)
  useSeo({ titulo: numeroCaso(idReporte) })
  const { usuario } = useSesion()
  const [parametros, setParametros] = useSearchParams()
  const pestanaUrl = parametros.get('pestana') as IdPestana | null
  const pestana: IdPestana = pestanaUrl && PESTANAS_VALIDAS.includes(pestanaUrl) ? pestanaUrl : 'detalles'
  const [eliminando, setEliminando] = useState(false)

  const reporte = useConsulta(() => obtenerReporte(idReporte), [idReporte])
  const adjuntos = useConsulta(() => listarAdjuntos(idReporte), [idReporte])
  const respuestas = useConsulta(() => listarRespuestas(idReporte), [idReporte])
  const historial = useConsulta(() => listarHistorial(idReporte), [idReporte])

  if (reporte.error) return <ErrorCarga alReintentar={() => void reporte.recargar()} texto="No pudimos cargar el reporte." />
  if (reporte.cargando) {
    return (
      <div className="mx-auto max-w-5xl space-y-4" aria-busy>
        <Esqueleto className="h-9 w-2/3" />
        <Esqueleto className="h-7 w-72" />
        <Esqueleto className="h-12" />
        <Esqueleto className="h-96" />
      </div>
    )
  }
  if (!reporte.datos) {
    return (
      <EstadoVacio
        icono={FileQuestion}
        titulo="No encontramos este reporte"
        texto="Puede que se haya eliminado o que el enlace no sea correcto."
        accion={<Link to="/panel/reportes" className={botonClases('marea')}>Ir a mis reportes</Link>}
      />
    )
  }

  const r = reporte.datos
  const esMio = r.id_usuario === usuario!.id
  const categoria = categoriaPorValor(r.categoria)
  const calificacion = r.calificacion[0]
  const listaRespuestas = respuestas.datos ?? []
  const evidencias: Adjunto[] = [...(adjuntos.datos ?? [])]
  if (r.foto_evidencia && !evidencias.some((a) => a.url_archivo === r.foto_evidencia)) {
    evidencias.unshift({ id_adjunto: -1, id_reporte: r.id_reporte, tipo: 'foto', url_archivo: r.foto_evidencia, fecha_subida: r.fecha_creacion })
  }
  const recargarTodo = () => {
    void reporte.recargar()
    void respuestas.recargar()
    void historial.recargar()
  }
  const cambiarPestana = (p: string) => setParametros(p === 'detalles' ? {} : { pestana: p }, { replace: true })

  return (
    <div className="mx-auto max-w-5xl">
      {/* Encabezado: título, estado, prioridad y número de caso */}
      <Link to="/panel/reportes" className="hidden text-sm font-semibold text-pacifico-700 hover:underline md:inline-block">
        Mis reportes
      </Link>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-balance">{r.titulo || 'Reporte sin título'}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <InsigniaEstado estado={r.estado} variante="detalle" />
            <InsigniaPrioridad prioridad={r.prioridad} />
            <span className="inline-flex items-center rounded-full border border-linea bg-white px-2.5 py-0.5 text-sm font-semibold text-pizarra">#{numeroCaso(r.id_reporte)}</span>
          </div>
        </div>
        {esMio && (puedeEditar(r.estado) || puedeEliminar(r.estado)) && (
          <div className="flex shrink-0 gap-2">
            {puedeEditar(r.estado) && (
              <Link to={`/panel/reportes/${r.id_reporte}/editar`} className={botonClases('contorno', 'px-5 py-2.5')}>
                <Pencil className="size-4" aria-hidden />
                Editar
              </Link>
            )}
            {puedeEliminar(r.estado) && (
              <button type="button" onClick={() => setEliminando(true)} className="inline-flex items-center gap-2 rounded-full border-2 border-senal/30 px-5 py-2.5 font-semibold text-senal-700 hover:border-senal-700">
                <Trash2 className="size-4" aria-hidden />
                Eliminar
              </button>
            )}
          </div>
        )}
      </div>

      {eliminando && <ConfirmarEliminacion reporte={r} alCancelar={() => setEliminando(false)} />}

      <div className="mt-6">
        <Pestanas
          etiqueta="Información del reporte"
          activa={pestana}
          alCambiar={cambiarPestana}
          pestanas={[
            { id: 'detalles', etiqueta: 'Detalles', icono: FileText },
            { id: 'respuestas', etiqueta: 'Respuestas', icono: MessageSquare, conteo: listaRespuestas.length },
            { id: 'historial', etiqueta: 'Historial', icono: History, conteo: historial.datos ? prepararHistorial(historial.datos).length : undefined },
          ]}
        >
          {pestana === 'detalles' && (
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-5">
                {esMio && estaCerrado(r.estado) && !calificacion && (
                  <CierreCaso reporte={r} ultimaRespuesta={listaRespuestas.at(-1)} alTerminar={recargarTodo} />
                )}

                <section className="space-y-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
                  <Dato icono={FileText} titulo="Descripción">
                    <p className="whitespace-pre-line text-marea">{r.descripcion || 'Sin descripción.'}</p>
                  </Dato>
                  <Dato icono={MapPin} titulo="Ubicación">
                    <p className="text-marea">{r.direccion || 'Sin dirección'}</p>
                    {r.ubicacion_lat != null && r.ubicacion_lng != null && (
                      <p className="mt-1 text-sm">
                        Coordenadas: {Number(r.ubicacion_lat).toFixed(4)}, {Number(r.ubicacion_lng).toFixed(4)}
                      </p>
                    )}
                  </Dato>
                  <Dato icono={Calendar} titulo="Fecha de reporte">
                    <p className="text-marea">{formatearFechaHora(r.fecha_creacion)}</p>
                  </Dato>
                  <Dato icono={AlertCircle} titulo="Categoría">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-linea px-2.5 py-0.5 text-sm font-semibold text-marea">
                      <categoria.icono className="size-4" aria-hidden />
                      {categoria.nombre}
                    </span>
                  </Dato>
                  <Dato icono={Building2} titulo="Entidad responsable">
                    <p className="text-marea">{r.entidad?.nombre_entidad ?? 'Pendiente de asignación: la administración lo revisa y lo envía a la entidad que corresponde.'}</p>
                  </Dato>
                  {r.nota_admin && (
                    <Dato icono={StickyNote} titulo="Notas del administrador">
                      <p className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">{r.nota_admin}</p>
                    </Dato>
                  )}
                </section>

                <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
                  <h2 className="flex items-center gap-2 font-semibold">
                    <ImageIcon className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
                    Evidencia multimedia
                  </h2>
                  <div className="mt-4">
                    {adjuntos.cargando ? (
                      <Esqueleto className="h-40" />
                    ) : evidencias.length === 0 ? (
                      <p className="text-pizarra">Este reporte no tiene fotos ni archivos.{esMio && puedeEditar(r.estado) && ' Puedes agregarlos con "Editar".'}</p>
                    ) : (
                      <GaleriaEvidencias adjuntos={evidencias} variante="grande" />
                    )}
                  </div>
                </section>

                {calificacion && (
                  <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
                    <h2 className="font-semibold text-amber-900">Tu calificación</h2>
                    <p className="mt-2 flex gap-0.5" aria-label={`${calificacion.puntuacion} de 5 estrellas`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} aria-hidden className={cn('size-6', i < calificacion.puntuacion ? 'fill-amber-400 text-amber-400' : 'text-amber-900/20')} />
                      ))}
                    </p>
                    {calificacion.comentario && <p className="mt-2 text-amber-950 italic">“{calificacion.comentario}”</p>}
                    <p className="mt-2 text-sm text-amber-900">Calificado el {formatearFecha(calificacion.fecha_calificacion)}</p>
                  </section>
                )}
              </div>

              <div className="min-w-0 space-y-5">
                <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
                  <h2 className="font-semibold">Estado del caso</h2>
                  <LineaEstados estadoActual={r.estado} conDetalle={false} className="mt-4" />
                </section>
                {r.ubicacion_lat != null && r.ubicacion_lng != null && (
                  <section className="overflow-hidden rounded-xl border border-linea bg-white">
                    <div className="relative isolate">
                      <MapaPuntos
                        interactivo={false}
                        className="h-56 w-full"
                        puntos={[{ id: r.id_reporte, lat: Number(r.ubicacion_lat), lng: Number(r.ubicacion_lng), titulo: r.titulo ?? '', estado: r.estado, color: categoria.color }]}
                      />
                    </div>
                    <p className="flex items-start gap-2 p-4 text-sm text-pizarra">
                      <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {r.direccion || 'Ubicación marcada en el mapa'}
                    </p>
                  </section>
                )}
              </div>
            </div>
          )}

          {pestana === 'respuestas' && <ListaRespuestas cargando={respuestas.cargando} respuestas={listaRespuestas} reporte={r} />}

          {pestana === 'historial' &&
            (historial.cargando ? (
              <div className="space-y-3">
                <Esqueleto className="h-24" />
                <Esqueleto className="h-24" />
              </div>
            ) : historial.error ? (
              <ErrorCarga alReintentar={() => void historial.recargar()} texto="No pudimos cargar el historial." />
            ) : (
              <HistorialReporte
                registros={historial.datos ?? []}
                entidades={r.id_entidad_asignada && r.entidad?.nombre_entidad ? { [r.id_entidad_asignada]: r.entidad.nombre_entidad } : undefined}
              />
            ))}
        </Pestanas>
      </div>
    </div>
  )
}

function ListaRespuestas({ cargando, respuestas, reporte }: { cargando: boolean; respuestas: RespuestaEntidad[]; reporte: ReporteConDetalle }) {
  const { usuario } = useSesion()
  const [adjuntoAbierto, setAdjuntoAbierto] = useState<string | null>(null)
  if (cargando) return <Esqueleto className="h-28" />
  if (respuestas.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center text-pizarra">
        <MessageSquare className="size-10 opacity-30" aria-hidden />
        <p className="mt-3">Aún no hay respuestas de las entidades.</p>
        <p className="text-sm">Cuando la entidad responsable escriba, lo verás aquí y te llegará un aviso.</p>
      </div>
    )
  }
  return (
    <ol className="space-y-3">
      {respuestas.map((resp) => {
        const propia = resp.id_usuario_responde === usuario!.id
        const autor = propia
          ? 'Tú'
          : resp.usuario
            ? [resp.usuario.nombre, resp.usuario.apellido].filter(Boolean).join(' ') || 'Entidad responsable'
            : reporte.entidad?.nombre_entidad || 'Entidad responsable'
        return (
          <li key={resp.id_respuesta} className={cn('rounded-xl border p-5', propia ? 'border-linea bg-white' : 'border-pacifico/30 bg-pacifico-50')}>
            <div className="flex items-start gap-3">
              <MessageSquare className="mt-0.5 size-5 shrink-0 text-pacifico-700" strokeWidth={1.9} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                  <span className="font-bold">{autor}</span>
                  <time dateTime={resp.fecha_respuesta} className="text-sm text-pizarra">{formatearFechaHora(resp.fecha_respuesta)}</time>
                </p>
                <p className="mt-2 whitespace-pre-line">{resp.mensaje}</p>
                {resp.adjunto && <AdjuntoRespuesta url={resp.adjunto} alAbrir={() => setAdjuntoAbierto(resp.adjunto)} />}
              </div>
            </div>
          </li>
        )
      })}
      <VisorMedios elementos={adjuntoAbierto ? [{ url: adjuntoAbierto }] : []} indice={adjuntoAbierto ? 0 : null} alCambiar={(i) => i === null && setAdjuntoAbierto(null)} />
    </ol>
  )
}

/** Adjunto de una respuesta: miniatura si es foto o video; al tocarlo se abre en el visor. */
function AdjuntoRespuesta({ url, alAbrir }: { url: string; alAbrir: () => void }) {
  const tipo = tipoDeMedio(url)
  return (
    <button type="button" onClick={alAbrir} className="group mt-3 flex items-center gap-3 rounded-lg border border-linea bg-white p-2 pr-4 text-left hover:border-marea/40">
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-niebla text-pizarra">
        {tipo === 'imagen' ? <img src={url} alt="" loading="lazy" className="size-full object-cover" /> : <Paperclip className="size-5" aria-hidden />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-pacifico-700 group-hover:underline">Ver {ETIQUETA_MEDIO[tipo].toLowerCase()} adjunto</span>
        <span className="block truncate text-xs text-pizarra">{nombreArchivo(url)}</span>
      </span>
    </button>
  )
}

/** "¿Se ha resuelto tu caso?": confirmar y calificar, o solicitar la reapertura (igual que antes). */
function CierreCaso({ reporte, ultimaRespuesta, alTerminar }: { reporte: ReporteConDetalle; ultimaRespuesta?: RespuestaEntidad; alTerminar: () => void }) {
  const { usuario, perfil } = useSesion()
  const [modo, setModo] = useState<'eleccion' | 'calificar' | 'reabrir'>('eleccion')
  const [puntuacion, setPuntuacion] = useState(0)
  const [comentario, setComentario] = useState('')
  const [justificacion, setJustificacion] = useState('')
  const [evidencia, setEvidencia] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const calificar = async () => {
    if (!puntuacion) return setError('Elige de 1 a 5 estrellas.')
    setEnviando(true)
    try {
      await calificarReporte(reporte, usuario!.id, { nombre: nombreVisible(perfil), foto: perfil?.foto_perfil ?? null }, puntuacion, comentario.trim())
      toast.success('Gracias por tu calificación', { description: 'El caso quedó cerrado.' })
      alTerminar()
    } catch (e) {
      setError(mensajeDeError(e))
      setEnviando(false)
    }
  }

  const reabrir = async () => {
    if (justificacion.trim().length < 10) return setError('Explica por qué la solución no fue satisfactoria (al menos 10 letras).')
    setEnviando(true)
    try {
      await reabrirReporte(reporte.id_reporte, usuario!.id, justificacion.trim(), evidencia)
      toast.success('Caso reabierto', { description: 'Se envió de nuevo a revisión.' })
      alTerminar()
    } catch (e) {
      setError(mensajeDeError(e))
      setEnviando(false)
    }
  }

  const cerrar = () => {
    setModo('eleccion')
    setError('')
  }

  if (modo === 'eleccion') {
    return (
      <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <CheckCircle2 className="mx-auto size-11 text-emerald-600" aria-hidden />
        <h2 className="mt-3 text-lg font-bold text-emerald-950">¿Se ha resuelto tu caso?</h2>
        <p className="mx-auto mt-1 max-w-md text-emerald-900">La entidad marcó este caso como resuelto. Confirma si estás satisfecho con la solución.</p>
        {reporte.observaciones_cierre && <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900 italic">“{reporte.observaciones_cierre}”</p>}
        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => setModo('calificar')} className={botonClases('marea')}>
            <CheckCircle2 className="size-4" aria-hidden />
            Sí, cerrar caso
          </button>
          <button type="button" onClick={() => setModo('reabrir')} className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-amber-300 bg-white px-6 py-3 font-semibold text-amber-800 hover:bg-amber-50">
            <AlertTriangle className="size-4" aria-hidden />
            No, solicitar reapertura
          </button>
        </div>
      </section>
    )
  }

  if (modo === 'calificar') {
    return (
      <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6" aria-live="polite">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold text-emerald-950">Califica la atención recibida</h2>
          <button type="button" onClick={cerrar} aria-label="Volver" className="grid size-9 place-items-center rounded-full text-emerald-900 hover:bg-white">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid gap-3 rounded-lg bg-white p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold">Tu reporte</p>
            <p className="mt-0.5 line-clamp-2">{reporte.titulo}</p>
          </div>
          {ultimaRespuesta && (
            <div>
              <p className="font-semibold">Última respuesta</p>
              <p className="mt-0.5 line-clamp-3 text-pizarra italic">“{ultimaRespuesta.mensaje}”</p>
            </div>
          )}
        </div>
        <fieldset>
          <legend className="sr-only">Calificación de 1 a 5 estrellas</legend>
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setPuntuacion(n)} aria-pressed={puntuacion === n} aria-label={`${n} de 5 estrellas`} className="grid size-12 place-items-center rounded-lg hover:bg-white">
                <Star className={cn('size-9', n <= puntuacion ? 'fill-amber-400 text-amber-400' : 'text-emerald-900/25')} aria-hidden />
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="comentario" className="sr-only">Comentario</label>
          <textarea id="comentario" rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} className={claseCampo} placeholder="Comparte tu experiencia (opcional)" />
          <p className="mt-1 text-sm text-emerald-900">Tu comentario podría publicarse en la página de inicio después de que la administración lo revise.</p>
        </div>
        <Acciones enviando={enviando} texto="Enviar calificación" alEnviar={() => void calificar()} alCancelar={cerrar} />
        {error && <p className="text-sm text-senal-700" role="alert">{error}</p>}
      </section>
    )
  }

  return (
    <section className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:p-6" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-amber-950">
          <AlertTriangle className="size-5 text-amber-700" aria-hidden />
          Solicitud de reapertura
        </h2>
        <button type="button" onClick={cerrar} aria-label="Volver" className="grid size-9 place-items-center rounded-full text-amber-900 hover:bg-white">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div>
        <label htmlFor="justificacion" className="font-semibold text-amber-950">¿Por qué deseas reabrir el caso?</label>
        <textarea id="justificacion" rows={4} value={justificacion} onChange={(e) => setJustificacion(e.target.value)} maxLength={1000} className={`${claseCampo} mt-2`} placeholder="Explica por qué la solución no fue satisfactoria…" />
      </div>
      <div>
        <label htmlFor="evidencia-reapertura" className="font-semibold text-amber-950">Evidencia adicional (opcional)</label>
        <input id="evidencia-reapertura" type="file" accept="image/*,video/*" onChange={(e) => setEvidencia(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-amber-700 file:px-4 file:py-2 file:font-semibold file:text-white" />
        <p className="mt-1 text-sm text-amber-900">Adjunta una foto o video que muestre que el problema sigue.</p>
      </div>
      <Acciones enviando={enviando} texto="Enviar solicitud" alEnviar={() => void reabrir()} alCancelar={cerrar} />
      {error && <p className="text-sm text-senal-700" role="alert">{error}</p>}
    </section>
  )
}

function Acciones({ enviando, texto, alEnviar, alCancelar }: { enviando: boolean; texto: string; alEnviar: () => void; alCancelar: () => void }) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      <button type="button" onClick={alCancelar} disabled={enviando} className={botonClases('contorno', 'bg-white')}>Cancelar</button>
      <button type="button" onClick={alEnviar} disabled={enviando} className={botonClases('marea', 'sm:flex-1')}>
        {enviando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
        {enviando ? 'Enviando…' : texto}
      </button>
    </div>
  )
}

/** Confirmación de eliminación en la página (sin ventana emergente). */
function ConfirmarEliminacion({ reporte, alCancelar }: { reporte: ReporteConDetalle; alCancelar: () => void }) {
  const { usuario } = useSesion()
  const navegar = useNavigate()
  const [razon, setRazon] = useState('')
  const [enviando, setEnviando] = useState(false)

  const eliminar = async () => {
    setEnviando(true)
    try {
      await eliminarReporte(reporte.id_reporte, usuario!.id, razon.trim())
      toast.success(`${numeroCaso(reporte.id_reporte)} eliminado`)
      navegar('/panel/reportes', { replace: true })
    } catch (e) {
      toast.error('No pudimos eliminar el reporte', { description: mensajeDeError(e) })
      setEnviando(false)
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-senal/40 bg-senal-50 p-5" aria-live="polite">
      <h2 className="flex items-center gap-2 font-bold text-senal-900">
        <AlertTriangle className="size-5" aria-hidden />
        ¿Seguro que quieres eliminar este reporte?
      </h2>
      <p className="mt-1 text-sm text-senal-900">El reporte quedará marcado como eliminado; la administración verá el registro en el historial.</p>
      <label htmlFor="razon" className="mt-4 block text-sm font-semibold text-senal-900">Razón de la eliminación (opcional)</label>
      <textarea id="razon" rows={2} value={razon} onChange={(e) => setRazon(e.target.value)} maxLength={300} className={`${claseCampo} mt-1.5`} placeholder="Ej.: Registré el problema equivocado" />
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={alCancelar} disabled={enviando} className={botonClases('contorno', 'bg-white')}>Cancelar</button>
        <button type="button" onClick={() => void eliminar()} disabled={enviando} className="inline-flex items-center justify-center gap-2 rounded-full bg-senal-700 px-6 py-3 font-semibold text-white hover:bg-senal-900 disabled:opacity-60">
          {enviando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
          {enviando ? 'Eliminando…' : 'Eliminar reporte'}
        </button>
      </div>
    </section>
  )
}
