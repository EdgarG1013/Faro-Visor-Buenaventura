import { useState, type ReactNode } from 'react'
import { MapPin, MessageSquare, Paperclip } from 'lucide-react'
import type { RespuestaEntidad } from '@/types/database'
import { useSesion } from '@/hooks/useSesion'
import { ETIQUETA_MEDIO, nombreArchivo, tipoDeMedio } from '@/lib/medios'
import { formatearFechaHora } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { sanearHtml, tieneHtml } from '@/lib/html'
import { VisorMedios } from '@/components/visor/VisorMedios'
import { Esqueleto } from '@/components/panel/EstadoVacio'
import type { ReporteConDetalle } from '@/api/reporteService'

/** Fila de información con ícono a la izquierda, como en el detalle de la plataforma anterior. */
export function Dato({ icono: Icono, titulo, children }: { icono: typeof MapPin; titulo: string; children: ReactNode }) {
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

export function ListaRespuestas({
  cargando,
  respuestas,
  reporte,
  vacio = ['Aún no hay respuestas de las entidades.', 'Cuando la entidad responsable escriba, lo verás aquí y te llegará un aviso.'],
}: {
  cargando: boolean
  respuestas: RespuestaEntidad[]
  reporte: Pick<ReporteConDetalle, 'entidad'>
  /** Título y texto cuando no hay respuestas. */
  vacio?: [string, string]
}) {
  const { usuario } = useSesion()
  const [abierto, setAbierto] = useState<{ urls: string[]; indice: number } | null>(null)
  if (cargando) return <Esqueleto className="h-28" />
  if (respuestas.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center text-pizarra">
        <MessageSquare className="size-10 opacity-30" aria-hidden />
        <p className="mt-3">{vacio[0]}</p>
        <p className="text-sm">{vacio[1]}</p>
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
                {tieneHtml(resp.mensaje) ? (
                  // Mensajes con formato escritos en la plataforma anterior (saneados)
                  <div className="mt-2 [&_a]:text-pacifico-700 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: sanearHtml(resp.mensaje) }} />
                ) : (
                  <p className="mt-2 whitespace-pre-line">{resp.mensaje}</p>
                )}
                {(() => {
                  const urls = [...new Set([resp.adjunto, ...(resp.adjunto_respuesta ?? []).map((a) => a.url_archivo)].filter((u): u is string => !!u))]
                  return urls.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {urls.map((url, i) => <AdjuntoRespuesta key={url} url={url} alAbrir={() => setAbierto({ urls, indice: i })} />)}
                    </div>
                  )
                })()}
              </div>
            </div>
          </li>
        )
      })}
      <VisorMedios elementos={(abierto?.urls ?? []).map((url) => ({ url }))} indice={abierto?.indice ?? null} alCambiar={(i) => setAbierto(i === null ? null : (a) => a && { ...a, indice: i })} />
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


