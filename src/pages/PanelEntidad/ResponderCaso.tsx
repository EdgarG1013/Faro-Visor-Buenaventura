import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, Calendar, Eye, FileQuestion, FileText, History, Image as ImageIcon, LoaderCircle, Mail, MapPin, MessageSquare, MessageSquareReply, Send, Tag, UserRound } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { obtenerCaso, type CasoAdmin } from '@/api/adminService'
import { ESTADOS_ENTIDAD, guardarFirma, obtenerFirma, responderCaso, type FirmaEntidad } from '@/api/entidadService'
import { listarRespuestas } from '@/api/reporteService'
import { listarAdjuntos } from '@/api/adjuntoService'
import { mensajeDeError } from '@/api/authService'
import type { EstadoReporte, RespuestaEntidad } from '@/types/database'
import { ESTILO_ESTADO } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { evidenciasDe } from '@/lib/evidencias'
import { formatearFecha, numeroCaso } from '@/lib/formato'
import { cuerpoConTexto, oficioInicial } from '@/lib/oficio/plantilla'
import { dataUrlABlob } from '@/lib/oficio/imagenes'
import type { DatosOficio } from '@/lib/oficio/tipos'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado, InsigniaPrioridad } from '@/components/ui/InsigniaEstado'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'
import { SubidaEvidencias } from '@/components/ciudadano/SubidaEvidencias'
import { ListaRespuestas } from '@/components/reporte/PiezasDetalle'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { VisorMedios } from '@/components/visor/VisorMedios'
import { useEntidad } from '@/components/entidad/contexto'
import { EditorTexto } from '@/components/entidad/oficio/EditorTexto'
import { HojaOficio } from '@/components/entidad/oficio/HojaOficio'
import { DialogoFirma, type FirmaElegida } from '@/components/entidad/oficio/DialogoFirma'

type Modo = 'oficio' | 'mensaje'
interface Borrador {
  modo: Modo
  oficio: DatosOficio
  mensaje: string
  estado: EstadoReporte
  guardado: string
}

const claveBorrador = (id: number) => `faro-visor:borrador-respuesta:${id}`
const leerBorrador = (id: number): Borrador | null => {
  try {
    const crudo = localStorage.getItem(claveBorrador(id))
    return crudo ? (JSON.parse(crudo) as Borrador) : null
  } catch {
    return null
  }
}

/**
 * Responder un caso (la vista "Responder" de la plataforma anterior):
 * información del ciudadano, descripción, evidencias, respuestas anteriores,
 * la respuesta (oficio institucional en PDF o mensaje) y el estado.
 */
export function ResponderCaso() {
  const { id } = useParams()
  const idReporte = Number(id)
  useSeo({ titulo: `Responder ${numeroCaso(idReporte)}` })
  const entidad = useEntidad()

  const caso = useConsulta(() => obtenerCaso(idReporte), [idReporte])
  const adjuntos = useConsulta(() => listarAdjuntos(idReporte), [idReporte])
  const respuestas = useConsulta(() => listarRespuestas(idReporte), [idReporte])
  const firma = useConsulta(() => obtenerFirma(entidad.id_entidad), [entidad.id_entidad])

  if (caso.error) return <ErrorCarga alReintentar={() => void caso.recargar()} texto="No pudimos cargar el caso." />
  if (caso.cargando || firma.cargando || respuestas.cargando) {
    return (
      <div className="mx-auto max-w-5xl space-y-4" aria-busy>
        <Esqueleto className="h-9 w-2/3" />
        <Esqueleto className="h-28" />
        <Esqueleto className="h-[32rem]" />
      </div>
    )
  }
  if (!caso.datos || caso.datos.id_entidad_asignada !== entidad.id_entidad) {
    return (
      <EstadoVacio
        icono={FileQuestion}
        titulo={caso.datos ? 'Este caso no está asignado a tu entidad' : 'No encontramos este caso'}
        texto={caso.datos ? 'Puede que la administración lo haya reasignado a otra entidad.' : 'Puede que el enlace no sea correcto.'}
        accion={<Link to="/panel/entidad/respuestas" className={botonClases('marea')}>Volver a la lista</Link>}
      />
    )
  }

  const c = caso.datos
  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/panel/entidad/respuestas" className="hidden items-center gap-1.5 text-sm font-semibold text-pacifico-700 hover:underline md:inline-flex">
        <ArrowLeft className="size-4" aria-hidden />
        Volver a la lista
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-balance">Responder: {c.titulo || 'Reporte sin título'}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm text-pizarra">#{numeroCaso(c.id_reporte)}</span>
        <InsigniaEstado estado={c.estado} variante="detalle" />
        <InsigniaPrioridad prioridad={c.prioridad} />
      </div>

      <div className="mt-6 space-y-5">
        <InformacionCaso caso={c} evidencias={evidenciasDe(c, adjuntos.datos ?? [])} cargandoEvidencias={adjuntos.cargando} />

        <Seccion icono={History} titulo={`Respuestas anteriores${respuestas.datos?.length ? ` (${respuestas.datos.length})` : ''}`}>
          <ListaRespuestas cargando={false} respuestas={respuestas.datos ?? []} reporte={c} vacio={['Aún no has respondido este caso.', 'Tu respuesta será la primera que reciba el ciudadano.']} />
        </Seccion>

        <Redactor caso={c} firma={firma.datos ?? null} respuestas={respuestas.datos ?? []} />
      </div>
    </div>
  )
}

function Seccion({ icono: Icono, titulo, children, accion }: { icono: typeof UserRound; titulo: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Icono className="size-5 text-pacifico-700" strokeWidth={1.9} aria-hidden />
          {titulo}
        </h2>
        {accion}
      </div>
      {children}
    </section>
  )
}

function InformacionCaso({ caso: c, evidencias, cargandoEvidencias }: { caso: CasoAdmin; evidencias: ReturnType<typeof evidenciasDe>; cargandoEvidencias: boolean }) {
  const categoria = categoriaPorValor(c.categoria)
  const ciudadano = [c.usuario?.nombre, c.usuario?.apellido].filter(Boolean).join(' ') || 'Sin nombre'
  return (
    <>
      <Seccion icono={UserRound} titulo="Información del ciudadano">
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            { titulo: 'Nombre completo', valor: ciudadano, icono: UserRound },
            { titulo: 'Correo electrónico', valor: c.usuario?.correo ?? 'Sin correo', icono: Mail },
            { titulo: 'Fecha del reporte', valor: formatearFecha(c.fecha_creacion), icono: Calendar },
          ].map((d) => (
            <div key={d.titulo} className="min-w-0 rounded-lg bg-niebla p-4">
              <dt className="text-xs text-pizarra">{d.titulo}</dt>
              <dd className="mt-1 flex items-center gap-2 font-semibold">
                <d.icono className="size-4 shrink-0 text-pacifico-700" aria-hidden />
                <span className="min-w-0 truncate">{d.valor}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Seccion>

      <Seccion icono={FileText} titulo="Descripción del problema">
        <p className="whitespace-pre-line text-marea">{c.descripcion || 'Sin descripción.'}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-linea pt-4">
          <Tag className="size-4 text-pizarra" aria-hidden />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-linea px-2.5 py-0.5 text-sm font-semibold">
            <categoria.icono className="size-4" aria-hidden />
            {categoria.nombre}
          </span>
          {c.direccion && (
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-linea px-2.5 py-0.5 text-sm text-pizarra">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{c.direccion}</span>
            </span>
          )}
        </div>
        {c.nota_admin && <p className="mt-4 rounded-lg border border-haz/50 bg-haz-50 p-3 text-sm"><strong>Nota de la administración:</strong> {c.nota_admin}</p>}
      </Seccion>

      <Seccion icono={ImageIcon} titulo={`Evidencias del ciudadano${evidencias.length ? ` (${evidencias.length})` : ''}`}>
        {cargandoEvidencias ? <Esqueleto className="h-32" /> : evidencias.length ? <GaleriaEvidencias adjuntos={evidencias} variante="grande" /> : <p className="text-pizarra">El ciudadano no adjuntó fotos ni archivos.</p>}
      </Seccion>
    </>
  )
}

/** Tu respuesta y estado del caso, con borrador guardado en este navegador. */
function Redactor({ caso: c, firma, respuestas }: { caso: CasoAdmin; firma: FirmaEntidad | null; respuestas: RespuestaEntidad[] }) {
  const { usuario, perfil } = useSesion()
  const entidad = useEntidad()
  const navegar = useNavigate()
  const nombreEntidad = entidad.nombre_entidad ?? 'La entidad responsable'

  const base = () =>
    oficioInicial({
      caso: c,
      entidad: { nombre: nombreEntidad, logo: perfil?.foto_perfil ?? null },
      firma: { nombre: firma?.firmante_nombre ?? '', cargo: firma?.firmante_cargo ?? '', imagen: firma?.firma_url ?? null },
      ciudad: firma?.ciudad ?? 'Buenaventura',
      respuestasPrevias: respuestas.filter((r) => r.id_usuario_responde === usuario?.id).length,
    })
  const [borradorInicial] = useState(() => leerBorrador(c.id_reporte))
  const [modo, setModo] = useState<Modo>(borradorInicial?.modo ?? 'oficio')
  const [oficio, setOficio] = useState<DatosOficio>(() => (borradorInicial ? { ...borradorInicial.oficio, entidad: base().entidad } : base()))
  const [mensaje, setMensaje] = useState(borradorInicial?.mensaje ?? '')
  const [estado, setEstado] = useState<EstadoReporte>(borradorInicial?.estado ?? c.estado)
  const [archivos, setArchivos] = useState<File[]>([])
  const [version, setVersion] = useState(0)
  const [aviso, setAviso] = useState(!!borradorInicial)
  const [errores, setErrores] = useState<{ cuerpo?: string; firma?: string; mensaje?: string }>({})
  const [firmaAbierta, setFirmaAbierta] = useState(false)
  const [previa, setPrevia] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState<'previa' | 'enviar' | null>(null)
  const aprobado = c.estado === 'cerrado y aprobado'
  const opciones = [...new Set<EstadoReporte>([c.estado, ...ESTADOS_ENTIDAD])]
  const ciudadano = oficio.destinatario.nombre

  // Borrador: se guarda en cada cambio (solo en este navegador), y solo si se cambió algo
  const [inicial] = useState(() => JSON.stringify({ oficio, mensaje, estado }))
  useEffect(() => {
    try {
      if (JSON.stringify({ oficio, mensaje, estado }) === inicial) localStorage.removeItem(claveBorrador(c.id_reporte))
      else localStorage.setItem(claveBorrador(c.id_reporte), JSON.stringify({ modo, oficio, mensaje, estado, guardado: new Date().toISOString() } satisfies Borrador))
    } catch {
      // Sin almacenamiento: el borrador dura mientras la página esté abierta
    }
  }, [c.id_reporte, modo, oficio, mensaje, estado, inicial])

  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa) }, [previa])

  const descartarBorrador = () => {
    setOficio(base())
    setMensaje('')
    setEstado(c.estado)
    setVersion((v) => v + 1)
    setAviso(false)
  }

  const validar = () => {
    const e: typeof errores = {}
    if (modo === 'oficio') {
      if (!cuerpoConTexto(oficio.cuerpoHtml)) e.cuerpo = 'Escribe el contenido del oficio.'
      if (!oficio.firma.nombre.trim()) e.firma = 'Agrega el nombre de quien firma.'
    } else if (!new DOMParser().parseFromString(mensaje, 'text/html').body.textContent?.trim()) {
      e.mensaje = 'Escribe la respuesta para el ciudadano.'
    }
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const verPrevia = async () => {
    setTrabajando('previa')
    try {
      const { generarOficioPdf } = await import('@/lib/oficio/generar')
      setPrevia(URL.createObjectURL(await generarOficioPdf(oficio)))
    } catch (e) {
      toast.error('No pudimos generar la vista previa', { description: mensajeDeError(e) })
    } finally {
      setTrabajando(null)
    }
  }

  const elegirFirma = async (f: FirmaElegida) => {
    let imagen = f.imagen
    if (f.guardar) {
      const nueva = imagen?.startsWith('data:') ? await dataUrlABlob(imagen) : null
      imagen = await guardarFirma(entidad.id_entidad, usuario!.id, { nombre: f.nombre, cargo: f.cargo, imagen: nueva, urlActual: nueva ? null : imagen })
      toast.success('Firma guardada para los próximos oficios')
    }
    setOficio((o) => ({ ...o, firma: { nombre: f.nombre, cargo: f.cargo, imagen } }))
    setErrores((e) => ({ ...e, firma: undefined }))
  }

  const enviar = async () => {
    if (!validar()) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    setTrabajando('enviar')
    try {
      const pdf = modo === 'oficio' ? await (await import('@/lib/oficio/generar')).generarOficioPdf(oficio) : null
      const resultado = await responderCaso(c.id_reporte, usuario!.id, nombreEntidad, {
        mensaje: modo === 'oficio' ? oficio.cuerpoHtml : mensaje,
        nuevoEstado: estado,
        archivos,
        oficio: pdf,
      })
      const texto = {
        oficio: `${ciudadano} recibirá el oficio en PDF en su correo.`,
        enlace: 'El correo salió con el enlace al PDF (la función enviar-oficio aún no está desplegada).',
        mensaje: `${ciudadano} recibirá tu respuesta en su correo.`,
        'sin-correo': 'El ciudadano la verá en su panel.',
        fallo: 'La respuesta quedó guardada y el ciudadano la verá en su panel, pero el correo no se pudo enviar.',
      }[resultado.correo]
      if (resultado.correo === 'fallo') toast.warning(modo === 'oficio' ? 'Oficio guardado' : 'Respuesta guardada', { description: texto })
      else toast.success(modo === 'oficio' ? 'Oficio enviado' : 'Respuesta enviada', { description: texto })
      if (resultado.archivosFallidos) toast.warning(resultado.archivosFallidos === 1 ? 'Un archivo no se pudo subir' : `${resultado.archivosFallidos} archivos no se pudieron subir`)
      try {
        localStorage.removeItem(claveBorrador(c.id_reporte))
      } catch {
        // nada que limpiar
      }
      navegar(`/panel/entidad/casos/${c.id_reporte}?pestana=respuestas`)
    } catch (e) {
      toast.error('No pudimos enviar la respuesta', { description: mensajeDeError(e) })
    } finally {
      setTrabajando(null)
    }
  }

  return (
    <>
      <Seccion
        icono={MessageSquareReply}
        titulo="Tu respuesta"
        accion={
          <div role="group" aria-label="Tipo de respuesta" className="inline-flex rounded-full border border-linea bg-white p-1">
            {([['oficio', 'Oficio institucional'], ['mensaje', 'Mensaje simple']] as const).map(([valor, etiqueta]) => (
              <button key={valor} type="button" aria-pressed={modo === valor} onClick={() => setModo(valor)} className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors', modo === valor ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}>
                {etiqueta}
              </button>
            ))}
          </div>
        }
      >
        {aviso && (
          <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-niebla px-3.5 py-2.5 text-sm">
            Recuperamos el borrador que dejaste sin enviar.
            <button type="button" onClick={descartarBorrador} className="font-semibold text-pacifico-700 hover:underline">Empezar de nuevo</button>
          </p>
        )}
        {modo === 'oficio' ? (
          <>
            <p className="mb-4 text-sm text-pizarra">
              Los datos de {ciudadano} y del caso ya están llenos; toca cualquier texto de la hoja para cambiarlo. Al enviar, el oficio se guarda en el caso y le llega al ciudadano por correo como PDF con el logo de Faro Visor y el de tu entidad.
            </p>
            {/* La hoja respira sobre un fondo gris, como un documento */}
            <div className="-mx-5 bg-niebla px-3 py-5 sm:-mx-6 sm:px-6 sm:py-8">
              <HojaOficio datos={oficio} alCambiar={setOficio} alEditarFirma={() => setFirmaAbierta(true)} errores={errores} versionCuerpo={version} />
            </div>
          </>
        ) : (
          <div>
            <p className="mb-3 text-sm text-pizarra">Un mensaje corto que el ciudadano verá en su panel y recibirá por correo.</p>
            <EditorTexto
              key={`mensaje-${version}`}
              etiqueta="Mensaje para el ciudadano"
              marcador="Escribe tu respuesta aquí…"
              valorInicial={mensaje}
              alCambiar={setMensaje}
              invalido={!!errores.mensaje}
              idDescripcion={errores.mensaje ? 'error-mensaje' : undefined}
            />
            {errores.mensaje && <p id="error-mensaje" className="mt-1.5 text-sm font-semibold text-senal-700">{errores.mensaje}</p>}
          </div>
        )}
      </Seccion>

      <Seccion icono={MessageSquare} titulo="Estado y archivos">
        <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <label className="block text-sm font-semibold">
            Estado del caso
            <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoReporte)} disabled={aprobado} className="mt-1.5 h-11 w-full rounded-xl border border-linea bg-white px-3.5 font-normal focus-visible:border-marea disabled:bg-niebla">
              {opciones.map((v) => (
                <option key={v} value={v}>{v === c.estado ? `${ESTILO_ESTADO[v].etiqueta} (sin cambio)` : ESTILO_ESTADO[v].etiqueta}</option>
              ))}
            </select>
            <span className="mt-1.5 block text-xs font-normal text-pizarra">
              {aprobado ? 'El ciudadano aprobó el cierre; ya no se puede cambiar.' : estado === 'cerrado' && c.estado !== 'cerrado' ? 'Al cerrarlo, el ciudadano podrá aprobar la solución o pedir que se reabra.' : 'El ciudadano recibe un aviso si cambias el estado.'}
            </span>
          </label>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Archivos adicionales (opcional)</p>
            <SubidaEvidencias archivos={archivos} alCambiar={setArchivos} />
          </div>
        </div>
      </Seccion>

      {/* Acciones fijas abajo para no perderlas en un oficio largo */}
      <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-end gap-2 border-t border-linea bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 md:-mx-8 md:px-8">
        <p className="mr-auto hidden text-sm text-pizarra lg:block">{modo === 'oficio' ? `Se enviará a ${oficio.destinatario.correo || 'su correo'} con el PDF adjunto.` : 'Se guardará en el caso y se avisará al ciudadano.'}</p>
        <Link to="/panel/entidad/respuestas" className="hidden rounded-full px-4 py-2.5 text-sm font-semibold text-pizarra hover:bg-niebla sm:inline-block">Cancelar</Link>
        {modo === 'oficio' && (
          <button type="button" onClick={() => void verPrevia()} disabled={trabajando !== null} className={botonClases('contorno', 'flex-1 sm:flex-none')}>
            {trabajando === 'previa' ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            Vista previa
          </button>
        )}
        <button type="button" onClick={() => void enviar()} disabled={trabajando !== null} className={botonClases('marea', 'flex-1 sm:flex-none')}>
          {trabajando === 'enviar' ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Send className="size-4" aria-hidden />}
          {trabajando === 'enviar' ? 'Enviando…' : modo === 'oficio' ? 'Enviar oficio' : 'Enviar respuesta'}
        </button>
      </div>

      <DialogoFirma abierta={firmaAbierta} inicial={oficio.firma} alCerrar={() => setFirmaAbierta(false)} alElegir={elegirFirma} />
      <VisorMedios
        elementos={previa ? [{ url: previa, medio: 'pdf', titulo: `Oficio-${numeroCaso(c.id_reporte)}.pdf` }] : []}
        indice={previa ? 0 : null}
        alCambiar={(i) => {
          if (i === null) setPrevia(null)
        }}
      />
    </>
  )
}
