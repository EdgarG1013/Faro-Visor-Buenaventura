import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { BadgeCheck, Building2, Calendar, FileText, Image as ImageIcon, LoaderCircle, Lock, MapPin, UsersRound } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { MAXIMO_EVIDENCIAS_VALIDACION, obtenerDetallePublico, retirarValidacion, validarReporte, type DetallePublico } from '@/api/validacionService'
import { mensajeDeError } from '@/api/authService'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { formatearFecha, formatearFechaHora, numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { InsigniaEstado } from '@/components/ui/InsigniaEstado'
import { Pestanas } from '@/components/ui/Pestanas'
import { LineaEstados } from '@/components/comunes/LineaEstados'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'
import { SubidaEvidencias } from '@/components/ciudadano/SubidaEvidencias'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { ListaConfirmaciones } from '@/components/reporte/ConfirmacionesComunidad'
import { comoAdjuntos } from '@/lib/evidencias'

/**
 * Ficha de cualquier reporte del mapa: los detalles públicos (sin datos de
 * quien lo hizo) y la pestaña para confirmarlo con evidencias propias.
 */
export function FichaReportePublico({ idReporte, alCambiar }: { idReporte: number; alCambiar: () => void }) {
  const detalle = useConsulta(() => obtenerDetallePublico(idReporte), [idReporte])
  const [pestana, setPestana] = useState<'detalles' | 'validar'>('detalles')

  if (detalle.error) return <div className="pt-4"><ErrorCarga alReintentar={() => void detalle.recargar()} texto={mensajeDeError(detalle.error)} /></div>
  if (detalle.cargando) {
    return (
      <div className="space-y-3 pt-4" aria-busy>
        <Esqueleto className="h-8 w-2/3" />
        <Esqueleto className="h-24" />
        <Esqueleto className="h-40" />
      </div>
    )
  }
  const d = detalle.datos
  if (!d) return <p className="py-10 text-center text-pizarra">Este reporte ya no está disponible.</p>

  const categoria = categoriaPorValor(d.categoria)
  const evidencias = comoAdjuntos(
    [...(d.foto_evidencia && !d.evidencias.some((e) => e.url === d.foto_evidencia) ? [{ url: d.foto_evidencia, tipo: 'foto' as const }] : []), ...d.evidencias],
    d.id_reporte,
  )
  const recargar = () => {
    void detalle.recargar()
    alCambiar()
  }

  return (
    <div className="pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-linea px-2.5 py-0.5 text-sm font-semibold">
          <span className="size-2.5 rounded-full" style={{ background: categoria.color }} aria-hidden />
          {categoria.nombre}
        </span>
        <InsigniaEstado estado={d.estado} variante="detalle" />
        <span className="font-mono text-xs text-pizarra">#{numeroCaso(d.id_reporte)}</span>
      </div>
      <h3 className="mt-3 font-display text-xl font-bold text-balance">{d.titulo || 'Reporte sin título'}</h3>
      {d.propio && (
        <Link to={`/panel/reportes/${d.id_reporte}`} className={botonClases('marea', 'mt-4 w-full sm:w-auto')}>
          <FileText className="size-4" aria-hidden />
          Es tu reporte: ver todos los detalles
        </Link>
      )}

      <div className="mt-5">
        <Pestanas
          etiqueta="Información del reporte"
          activa={pestana}
          alCambiar={(p) => setPestana(p as 'detalles' | 'validar')}
          pestanas={[
            { id: 'detalles', etiqueta: 'Detalles', icono: FileText },
            { id: 'validar', etiqueta: d.propio ? 'Confirmaciones' : 'Validar', icono: BadgeCheck, conteo: d.validaciones },
          ]}
        >
          {pestana === 'detalles' ? <PestanaDetalles d={d} evidencias={evidencias} /> : <PestanaValidar d={d} alCambiar={recargar} />}
        </Pestanas>
      </div>
    </div>
  )
}

function PestanaDetalles({ d, evidencias }: { d: DetallePublico; evidencias: ReturnType<typeof comoAdjuntos> }) {
  const evidenciasComunidad = d.comunidad.flatMap((c) => c.evidencias)
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <Calendar className="mt-0.5 size-4 shrink-0 text-pizarra" aria-hidden />
          <div><dt className="text-xs text-pizarra">Reportado</dt><dd>{formatearFechaHora(d.fecha_creacion)}</dd></div>
        </div>
        <div className="flex items-start gap-2.5">
          <Building2 className="mt-0.5 size-4 shrink-0 text-pizarra" aria-hidden />
          <div><dt className="text-xs text-pizarra">Entidad responsable</dt><dd>{d.entidad ?? 'Por asignar'}</dd></div>
        </div>
        {d.direccion && (
          <div className="flex items-start gap-2.5 sm:col-span-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-pizarra" aria-hidden />
            <div><dt className="text-xs text-pizarra">Ubicación</dt><dd>{d.direccion}</dd></div>
          </div>
        )}
      </dl>
      <div>
        <h4 className="font-semibold">Descripción</h4>
        <p className="mt-1 whitespace-pre-line text-pizarra">{d.descripcion || 'Sin descripción.'}</p>
      </div>
      <div>
        <h4 className="flex items-center gap-2 font-semibold"><ImageIcon className="size-4 text-pacifico-700" aria-hidden />Evidencias del reporte</h4>
        <div className="mt-2">{evidencias.length ? <GaleriaEvidencias adjuntos={evidencias} variante="grande" /> : <p className="text-sm text-pizarra">Sin fotos ni videos.</p>}</div>
      </div>
      {evidenciasComunidad.length > 0 && (
        <div>
          <h4 className="flex items-center gap-2 font-semibold"><UsersRound className="size-4 text-pacifico-700" aria-hidden />Evidencias de la comunidad</h4>
          <div className="mt-2"><GaleriaEvidencias adjuntos={comoAdjuntos(evidenciasComunidad, d.id_reporte)} /></div>
        </div>
      )}
      <div>
        <h4 className="font-semibold">Seguimiento</h4>
        <LineaEstados estadoActual={d.estado} conDetalle={false} className="mt-3" />
      </div>
    </div>
  )
}

function PestanaValidar({ d, alCambiar }: { d: DetallePublico; alCambiar: () => void }) {
  const { usuario } = useSesion()
  const [comentario, setComentario] = useState('')
  const [archivos, setArchivos] = useState<File[]>([])
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cerrado = d.estado === 'cerrado' || d.estado === 'cerrado y aprobado'

  const confirmar = async () => {
    const soloMedios = archivos.filter((a) => a.type.startsWith('image/') || a.type.startsWith('video/'))
    if (soloMedios.length !== archivos.length) return setError('Para confirmar solo se aceptan fotos y videos.')
    if (soloMedios.length > MAXIMO_EVIDENCIAS_VALIDACION) return setError(`Puedes agregar hasta ${MAXIMO_EVIDENCIAS_VALIDACION} fotos o videos.`)
    setError('')
    setEnviando(true)
    try {
      const { archivosFallidos } = await validarReporte(d.id_reporte, usuario!.id, comentario, soloMedios)
      toast.success('Gracias por confirmar el reporte', { description: 'Tu confirmación le da más fuerza al caso. A quien lo reportó le llegó un aviso.' })
      if (archivosFallidos) toast.warning(archivosFallidos === 1 ? 'Un archivo no se pudo subir' : `${archivosFallidos} archivos no se pudieron subir`)
      setComentario('')
      setArchivos([])
      alCambiar()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  const retirar = async () => {
    if (!d.mi_validacion) return
    setEnviando(true)
    try {
      await retirarValidacion(d.mi_validacion.id_validacion)
      toast.success('Retiraste tu confirmación')
      alCambiar()
    } catch (e) {
      toast.error('No pudimos retirar tu confirmación', { description: mensajeDeError(e) })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="flex items-center gap-2.5 rounded-xl bg-niebla p-4 text-sm">
        <UsersRound className="size-5 shrink-0 text-pacifico-700" aria-hidden />
        <span>
          {d.validaciones === 0 ? 'Nadie ha confirmado este reporte todavía.' : <><strong>{d.validaciones}</strong> {d.validaciones === 1 ? 'persona confirmó' : 'personas confirmaron'} que el problema existe.</>}
          {' '}Las confirmaciones ayudan a la entidad a priorizar el caso.
        </span>
      </p>

      {d.propio ? (
        <p className="text-sm text-pizarra">Es tu reporte: aquí ves las confirmaciones y evidencias que suman otros vecinos.</p>
      ) : d.mi_validacion ? (
        <div className="rounded-xl border border-pacifico/40 bg-pacifico-50 p-4">
          <p className="flex items-center gap-2 font-semibold"><BadgeCheck className="size-5 text-pacifico-700" aria-hidden />Confirmaste este reporte el {formatearFecha(d.mi_validacion.fecha)}</p>
          {!cerrado && (
            <button type="button" onClick={() => void retirar()} disabled={enviando} className="mt-3 text-sm font-semibold text-senal-700 hover:underline disabled:opacity-60">
              Retirar mi confirmación
            </button>
          )}
        </div>
      ) : !d.puede_validar ? (
        <p className="flex items-start gap-2.5 rounded-xl border border-dashed border-linea p-4 text-sm text-pizarra">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {cerrado ? 'Este caso ya está cerrado: no recibe más confirmaciones.' : 'Solo las cuentas de ciudadanos pueden confirmar reportes.'}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
          className="space-y-4 rounded-xl border border-marea/25 p-4 sm:p-5"
        >
          <div>
            <h4 className="font-semibold">¿También viste este problema?</h4>
            <p className="mt-1 text-sm text-pizarra">Confírmalo y, si puedes, agrega una foto o un video tuyo. Tu nombre no se muestra.</p>
          </div>
          <label className="block text-sm font-semibold">
            Comentario (opcional)
            <textarea
              rows={3}
              maxLength={500}
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="Ej.: Pasé esta mañana y sigue igual; ya hay agua estancada."
              className="mt-1.5 w-full rounded-xl border border-linea bg-white px-3.5 py-2.5 font-normal focus-visible:border-marea"
            />
          </label>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Tus fotos o videos (opcional, hasta {MAXIMO_EVIDENCIAS_VALIDACION})</p>
            <SubidaEvidencias archivos={archivos} alCambiar={setArchivos} maximo={MAXIMO_EVIDENCIAS_VALIDACION} soloMedios />
          </div>
          {error && <p className="text-sm font-semibold text-senal-700" role="alert">{error}</p>}
          <button type="submit" disabled={enviando} className={botonClases('marea', 'w-full')}>
            {enviando ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <BadgeCheck className="size-4" aria-hidden />}
            {enviando ? 'Confirmando…' : 'Confirmar el reporte'}
          </button>
        </form>
      )}

      {d.comunidad.length > 0 && (
        <div>
          <h4 className="mb-3 font-semibold">Confirmaciones</h4>
          <ListaConfirmaciones comunidad={d.comunidad} idReporte={d.id_reporte} />
        </div>
      )}
    </div>
  )
}
