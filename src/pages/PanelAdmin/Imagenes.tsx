import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, ImagePlus, Images, LoaderCircle, Trash2 } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { agregarImagenConfig, listarImagenesConfig, quitarImagenConfig, reordenarImagenes } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import { TIPOS_IMAGEN } from '@/api/adjuntoService'
import { formatearTamano } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

const MAXIMO_BYTES = 5 * 1024 * 1024

/**
 * Fotos de fondo del hero de la página de inicio (tabla `configuracion_imagenes`,
 * tipo `landing_hero`). Es la única sección de imágenes que usa el sitio nuevo.
 */
export function Imagenes() {
  useSeo({ titulo: 'Imágenes del sitio' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarImagenesConfig('landing_hero'), [])
  const [moviendo, setMoviendo] = useState(false)
  const lista = datos ?? []

  const mover = async (desde: number, hacia: number) => {
    const ids = lista.map((i) => i.id)
    ;[ids[desde], ids[hacia]] = [ids[hacia], ids[desde]]
    setMoviendo(true)
    try {
      await reordenarImagenes(ids)
      await recargar()
    } catch (err) {
      toast.error('No pudimos cambiar el orden', { description: mensajeDeError(err) })
    } finally {
      setMoviendo(false)
    }
  }

  const quitar = async (id: string) => {
    try {
      await quitarImagenConfig(id)
      toast.success('Foto quitada de la portada')
      await recargar()
    } catch (err) {
      toast.error('No pudimos quitar la foto', { description: mensajeDeError(err) })
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina titulo="Imágenes del sitio" descripcion="Fotos de Buenaventura que rotan detrás del título de la página de inicio, en este orden." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          {error ? (
            <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar las fotos." />
          ) : cargando ? (
            <Esqueleto className="h-80" />
          ) : lista.length === 0 ? (
            <EstadoVacio icono={Images} titulo="La portada usa las fotos por defecto" texto="Mientras no agregues fotos, se muestran cuatro fotos libres de Buenaventura con el crédito de sus autores." />
          ) : (
            <ol className={cn('space-y-3', moviendo && 'opacity-60')}>
              {lista.map((img, i) => (
                <li key={img.id} className="flex items-center gap-3 rounded-xl border border-linea bg-white p-3">
                  <span className="w-6 text-center text-sm font-bold text-pizarra">{i + 1}</span>
                  <img src={img.url_imagen} alt={`Foto ${i + 1} de la portada`} loading="lazy" className="aspect-video w-32 shrink-0 rounded-lg bg-niebla object-cover sm:w-44" />
                  <p className="min-w-0 flex-1 truncate text-sm text-pizarra">{decodeURIComponent(img.url_imagen.split('/').pop() ?? '')}</p>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <button type="button" disabled={i === 0 || moviendo} onClick={() => void mover(i, i - 1)} aria-label={`Subir foto ${i + 1}`} className="grid size-10 place-items-center rounded-full hover:bg-niebla disabled:opacity-30"><ArrowUp className="size-4" aria-hidden /></button>
                    <button type="button" disabled={i === lista.length - 1 || moviendo} onClick={() => void mover(i, i + 1)} aria-label={`Bajar foto ${i + 1}`} className="grid size-10 place-items-center rounded-full hover:bg-niebla disabled:opacity-30"><ArrowDown className="size-4" aria-hidden /></button>
                    <button type="button" onClick={() => void quitar(img.id)} aria-label={`Quitar foto ${i + 1}`} className="grid size-10 place-items-center rounded-full text-senal-700 hover:bg-senal-50"><Trash2 className="size-4" aria-hidden /></button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-sm text-pizarra">Usa fotos propias o con licencia libre: las de otros sitios suelen tener derechos reservados.</p>
        </section>
        <AgregarImagen siguienteOrden={lista.length} alAgregar={() => void recargar()} />
      </div>
    </div>
  )
}

function AgregarImagen({ siguienteOrden, alAgregar }: { siguienteOrden: number; alAgregar: () => void }) {
  const { usuario } = useSesion()
  const [modo, setModo] = useState<'archivo' | 'url'>('archivo')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const vista = useMemo(() => (archivo ? URL.createObjectURL(archivo) : modo === 'url' && /^https:\/\//.test(url.trim()) ? url.trim() : null), [archivo, url, modo])
  useEffect(() => () => void (archivo && vista && URL.revokeObjectURL(vista)), [archivo, vista])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (modo === 'archivo') {
      if (!archivo) return setError('Elige una foto.')
      if (!TIPOS_IMAGEN.includes(archivo.type)) return setError('Usa una foto JPG, PNG o WEBP.')
      if (archivo.size > MAXIMO_BYTES) return setError(`La foto pesa ${formatearTamano(archivo.size)}; el máximo es ${formatearTamano(MAXIMO_BYTES)}.`)
    } else if (!/^https:\/\/\S+$/.test(url.trim())) return setError('Escribe un enlace que empiece por https://')
    setEnviando(true)
    try {
      await agregarImagenConfig('landing_hero', modo === 'archivo' ? { archivo: archivo!, idUsuario: usuario!.id } : { url }, siguienteOrden)
      toast.success('Foto agregada a la portada')
      setArchivo(null)
      setUrl('')
      alAgregar()
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl border border-linea bg-white p-5">
      <h2 className="flex items-center gap-2 font-bold"><ImagePlus className="size-5 text-pacifico-700" aria-hidden />Agregar foto</h2>
      <div role="group" aria-label="Origen de la foto" className="flex rounded-full bg-niebla p-1">
        {(['archivo', 'url'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setModo(m)} aria-pressed={modo === m} className={cn('flex-1 rounded-full px-3 py-1.5 text-sm font-semibold', modo === m ? 'bg-marea text-white' : 'text-pizarra')}>
            {m === 'archivo' ? 'Subir archivo' : 'Desde un enlace'}
          </button>
        ))}
      </div>
      {modo === 'archivo' ? (
        <label className="block text-sm font-semibold">
          Foto (horizontal, mínimo 1600 px de ancho)
          <input type="file" accept={TIPOS_IMAGEN.join(',')} onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-marea file:px-4 file:py-2 file:font-semibold file:text-white" />
        </label>
      ) : (
        <label className="block text-sm font-semibold">
          Enlace de la foto
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/foto.jpg" className="mt-2 h-11 w-full rounded-xl border border-linea px-3.5 font-normal focus-visible:border-marea" />
        </label>
      )}
      {vista && <img src={vista} alt="Vista previa" className="aspect-video w-full rounded-lg bg-niebla object-cover" />}
      {error && <p className="text-sm text-senal-700" role="alert">{error}</p>}
      <button type="submit" disabled={enviando} className={botonClases('marea', 'w-full')}>
        {enviando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
        {enviando ? 'Agregando…' : 'Agregar a la portada'}
      </button>
    </form>
  )
}
