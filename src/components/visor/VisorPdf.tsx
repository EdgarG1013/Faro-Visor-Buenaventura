import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Minus, Plus, ScanLine } from 'lucide-react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import * as pdfjs from 'pdfjs-dist'
import urlTrabajador from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// El trabajador de pdf.js procesa el documento fuera del hilo principal
pdfjs.GlobalWorkerOptions.workerSrc = urlTrabajador

const ZOOM_MIN = 0.5
const ZOOM_MAX = 3

interface PaginaProps {
  pdf: PDFDocumentProxy
  numero: number
  ancho: number
  zoom: number
  alVerse: (numero: number) => void
}

/** Una página del PDF; se dibuja solo cuando se acerca a la vista. */
function Pagina({ pdf, numero, ancho, zoom, alVerse }: PaginaProps) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const caja = useRef<HTMLDivElement>(null)
  const [proporcion, setProporcion] = useState(1.414)
  const [cerca, setCerca] = useState(numero <= 2)

  // Proporción real de la página para reservar su espacio antes de dibujarla
  useEffect(() => {
    let vigente = true
    void pdf.getPage(numero).then((pagina) => {
      const vista = pagina.getViewport({ scale: 1 })
      if (vigente) setProporcion(vista.height / vista.width)
    })
    return () => {
      vigente = false
    }
  }, [pdf, numero])

  useEffect(() => {
    const el = caja.current
    if (!el) return
    const observador = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setCerca(true)
        if (e.intersectionRatio > 0.5) alVerse(numero)
      },
      { rootMargin: '600px 0px', threshold: [0, 0.5] },
    )
    observador.observe(el)
    return () => observador.disconnect()
  }, [numero, alVerse])

  useEffect(() => {
    if (!cerca || !lienzo.current || !ancho) return
    let tarea: RenderTask | null = null
    let vigente = true
    void pdf.getPage(numero).then((pagina) => {
      if (!vigente || !lienzo.current) return
      const base = pagina.getViewport({ scale: 1 })
      const escala = (ancho * zoom) / base.width
      const densidad = Math.min(window.devicePixelRatio || 1, 2)
      const vista = pagina.getViewport({ scale: escala * densidad })
      const c = lienzo.current
      c.width = Math.floor(vista.width)
      c.height = Math.floor(vista.height)
      tarea = pagina.render({ canvas: c, viewport: vista })
      tarea.promise.catch(() => {
        // Cancelada al cambiar el zoom o cerrar el visor
      })
    })
    return () => {
      vigente = false
      tarea?.cancel()
    }
  }, [pdf, numero, ancho, zoom, cerca])

  return (
    <div ref={caja} className="mx-auto bg-white shadow-lg" style={{ width: ancho * zoom, height: ancho * zoom * proporcion }}>
      <canvas ref={lienzo} className="block size-full" aria-label={`Página ${numero}`} />
    </div>
  )
}

/**
 * Visor de PDF dentro de la plataforma con pdf.js: funciona igual en
 * computador, Android e iPhone (el visor nativo del navegador no).
 */
export default function VisorPdf({ url, alFallar }: { url: string; alFallar: () => void }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [paginaVisible, setPaginaVisible] = useState(1)
  const contenedor = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(0)

  useEffect(() => {
    let vigente = true
    const tarea = pdfjs.getDocument({ url })
    tarea.promise.then(
      // Al desmontar, destruir la tarea de carga libera también el documento
      (doc) => vigente && setPdf(doc),
      () => vigente && setError(true),
    )
    return () => {
      vigente = false
      void tarea.destroy()
    }
  }, [url])

  // Ancho disponible para "ajustar a la pantalla"
  useEffect(() => {
    const el = contenedor.current
    if (!el) return
    const observador = new ResizeObserver(([e]) => setAncho(Math.min(e.contentRect.width - 32, 900)))
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    if (error) alFallar()
  }, [error, alFallar])

  const cambiarZoom = (delta: number) => setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round((z + delta) * 100) / 100)))

  return (
    <div className="flex size-full flex-col">
      <div className="flex items-center justify-center gap-1 border-b border-white/10 bg-hondo/60 px-3 py-2 text-sm text-white">
        <span className="mr-3 tabular-nums" aria-live="polite">
          {pdf ? `Página ${paginaVisible} de ${pdf.numPages}` : 'Cargando PDF…'}
        </span>
        <button type="button" onClick={() => cambiarZoom(-0.25)} disabled={zoom <= ZOOM_MIN} aria-label="Alejar" className="grid size-9 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-40">
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => cambiarZoom(0.25)} disabled={zoom >= ZOOM_MAX} aria-label="Acercar" className="grid size-9 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-40">
          <Plus className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={() => setZoom(1)} aria-label="Ajustar al ancho" title="Ajustar al ancho" className="grid size-9 place-items-center rounded-lg hover:bg-white/10">
          <ScanLine className="size-4" aria-hidden />
        </button>
      </div>
      <div ref={contenedor} className="flex-1 overflow-auto py-4">
        {!pdf && !error && (
          <div className="grid h-full place-items-center text-white/80" role="status">
            <LoaderCircle className="size-8 animate-spin motion-reduce:animate-none" aria-label="Cargando PDF" />
          </div>
        )}
        {pdf && ancho > 0 && (
          <div className="flex flex-col gap-4 px-4">
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <Pagina key={i + 1} pdf={pdf} numero={i + 1} ancho={ancho} zoom={zoom} alVerse={setPaginaVisible} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
