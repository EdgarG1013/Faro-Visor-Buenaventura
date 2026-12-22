import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, LoaderCircle, X, ZoomIn, ZoomOut } from 'lucide-react'
import { ETIQUETA_MEDIO, nombreArchivo, tipoDeMedio, urlDescarga, type TipoMedio } from '@/lib/medios'
import type { TipoAdjunto } from '@/types/database'
import { cn } from '@/lib/utils'

// pdf.js solo se descarga cuando alguien abre un PDF
const VisorPdf = lazy(() => import('./VisorPdf'))

export interface ElementoVisor {
  url: string
  tipo?: TipoAdjunto | null
  /** Fuerza el tipo cuando la URL no lo dice (p. ej. un PDF recién generado, `blob:`). */
  medio?: TipoMedio
  /** Texto alternativo o nombre a mostrar. */
  titulo?: string
}

interface VisorMediosProps {
  elementos: ElementoVisor[]
  /** Índice abierto; null = visor cerrado. */
  indice: number | null
  alCambiar: (indice: number | null) => void
}

const botonBarra = 'grid size-10 place-items-center rounded-full text-white hover:bg-white/15 disabled:opacity-40'

/**
 * Visor de evidencias dentro de la plataforma: fotos (con zoom), videos y PDF.
 * Usa <dialog> nativo (foco atrapado y Escape para cerrar). Flechas del
 * teclado o deslizar el dedo para pasar de un archivo a otro.
 */
export function VisorMedios({ elementos, indice, alCambiar }: VisorMediosProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(false)
  const [pdfFallido, setPdfFallido] = useState(false)
  const inicioToque = useRef<number | null>(null)

  const abierto = indice !== null && elementos[indice] !== undefined
  const actual = abierto ? elementos[indice] : null
  const tipo = actual ? (actual.medio ?? tipoDeMedio(actual.url, actual.tipo)) : 'otro'
  const nombre = actual ? actual.titulo || nombreArchivo(actual.url) : ''
  const hayVarios = elementos.length > 1

  const ir = useCallback(
    (paso: number) => {
      if (indice === null) return
      setZoom(false)
      setPdfFallido(false)
      alCambiar((indice + paso + elementos.length) % elementos.length)
    },
    [indice, elementos.length, alCambiar],
  )

  // Abrir y cerrar el <dialog> según el estado
  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierto && !d.open) {
      d.showModal()
      document.documentElement.style.overflow = 'hidden'
    } else if (!abierto && d.open) d.close()
  }, [abierto])

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    const alCerrar = () => {
      document.documentElement.style.overflow = ''
      setZoom(false)
      setPdfFallido(false)
      alCambiar(null)
    }
    d.addEventListener('close', alCerrar)
    return () => d.removeEventListener('close', alCerrar)
  }, [alCambiar])

  useEffect(() => {
    if (!abierto || !hayVarios) return
    const alPresionar = (e: KeyboardEvent) => {
      // En el PDF las flechas sirven para desplazarse por el documento
      if (tipo === 'pdf' || zoom) return
      if (e.key === 'ArrowRight') ir(1)
      if (e.key === 'ArrowLeft') ir(-1)
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto, hayVarios, tipo, zoom, ir])

  const alTocar = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') inicioToque.current = e.clientX
  }
  const alSoltar = (e: PointerEvent) => {
    const inicio = inicioToque.current
    inicioToque.current = null
    if (inicio === null || zoom || tipo === 'pdf' || !hayVarios) return
    const dx = e.clientX - inicio
    if (Math.abs(dx) > 60) ir(dx < 0 ? 1 : -1)
  }

  return (
    <dialog
      ref={dialogo}
      aria-label={actual ? `${ETIQUETA_MEDIO[tipo]}: ${nombre}` : 'Visor de evidencias'}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-hondo p-0 text-white backdrop:bg-hondo open:flex open:flex-col"
    >
      {actual && (
        <>
          {/* Barra superior */}
          <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{nombre}</p>
              <p className="text-xs text-white/70">
                {ETIQUETA_MEDIO[tipo]}
                {hayVarios && ` ${indice! + 1} de ${elementos.length}`}
              </p>
            </div>
            {tipo === 'pdf' && hayVarios && (
              <>
                <button type="button" onClick={() => ir(-1)} aria-label="Anterior" className={botonBarra}>
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button type="button" onClick={() => ir(1)} aria-label="Siguiente" className={botonBarra}>
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}
            {tipo === 'imagen' && (
              <button type="button" onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Alejar' : 'Acercar'} aria-pressed={zoom} className={botonBarra}>
                {zoom ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
              </button>
            )}
            <a href={urlDescarga(actual.url, nombreArchivo(actual.url))} download aria-label="Descargar" title="Descargar" className={botonBarra}>
              <Download className="size-5" aria-hidden />
            </a>
            <button type="button" onClick={() => dialogo.current?.close()} aria-label="Cerrar visor" className={botonBarra}>
              <X className="size-6" aria-hidden />
            </button>
          </div>

          {/* Contenido */}
          <div className="relative min-h-0 flex-1" onPointerDown={alTocar} onPointerUp={alSoltar}>
            {tipo === 'imagen' && (
              <div className={cn('size-full', zoom ? 'cursor-zoom-out overflow-auto' : 'grid cursor-zoom-in place-items-center p-2 sm:p-6')} onDoubleClick={() => setZoom((z) => !z)}>
                <img
                  key={actual.url}
                  src={actual.url}
                  alt={actual.titulo || `Evidencia ${indice! + 1}`}
                  onClick={() => !zoom && setZoom(true)}
                  className={cn('select-none', zoom ? 'max-w-none' : 'max-h-full max-w-full object-contain')}
                  style={zoom ? { width: 'min(200%, 2400px)' } : undefined}
                  draggable={false}
                />
              </div>
            )}

            {tipo === 'video' && (
              <div className="grid size-full place-items-center p-2 sm:p-6">
                <video key={actual.url} src={actual.url} controls autoPlay playsInline className="max-h-full max-w-full bg-black">
                  <a href={actual.url}>Descargar el video</a>
                </video>
              </div>
            )}

            {tipo === 'pdf' && !pdfFallido && (
              <Suspense
                fallback={
                  <div className="grid size-full place-items-center" role="status">
                    <LoaderCircle className="size-8 animate-spin motion-reduce:animate-none" aria-label="Preparando el visor de PDF" />
                  </div>
                }
              >
                <VisorPdf key={actual.url} url={actual.url} alFallar={() => setPdfFallido(true)} />
              </Suspense>
            )}

            {(tipo === 'otro' || (tipo === 'pdf' && pdfFallido)) && (
              <div className="grid size-full place-items-center p-6 text-center">
                <div className="max-w-sm">
                  <FileText className="mx-auto size-12 text-white/60" aria-hidden />
                  <p className="mt-4 font-semibold">{pdfFallido ? 'No pudimos mostrar este PDF aquí' : 'Este tipo de archivo no se puede ver en la plataforma'}</p>
                  <p className="mt-1 text-sm text-white/70">Puedes descargarlo o abrirlo en otra pestaña.</p>
                  <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                    <a href={urlDescarga(actual.url)} download className="inline-flex items-center justify-center gap-2 rounded-full bg-haz px-5 py-2.5 font-semibold text-hondo hover:bg-haz-300">
                      <Download className="size-4" aria-hidden />
                      Descargar
                    </a>
                    <a href={actual.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/40 px-5 py-2.5 font-semibold hover:border-white">
                      <ExternalLink className="size-4" aria-hidden />
                      Abrir en otra pestaña
                    </a>
                  </div>
                </div>
              </div>
            )}

            {hayVarios && tipo !== 'pdf' && (
              <>
                <button type="button" onClick={() => ir(-1)} aria-label="Anterior" className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-hondo/70 text-white hover:bg-hondo sm:left-4">
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button type="button" onClick={() => ir(1)} aria-label="Siguiente" className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-hondo/70 text-white hover:bg-hondo sm:right-4">
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}
