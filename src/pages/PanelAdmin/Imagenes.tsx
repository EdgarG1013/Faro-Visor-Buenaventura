import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useSearchParams } from 'react-router'
import { ArrowDown, ArrowUp, ImagePlus, Images, LoaderCircle, LogIn, Trash2 } from 'lucide-react'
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
import { Pestanas } from '@/components/ui/Pestanas'
import { Logo } from '@/components/comunes/Logo'
import type { TipoImagenConfig } from '@/types/database'

const MAXIMO_BYTES = 5 * 1024 * 1024

/**
 * Imágenes del sitio (tabla `configuracion_imagenes`): las fotos de la portada
 * (`landing_hero`) y el fondo del panel de las páginas de acceso
 * (`login_background`).
 */
export function Imagenes() {
  useSeo({ titulo: 'Imágenes del sitio' })
  const [parametros, setParametros] = useSearchParams()
  const seccion = parametros.get('seccion') === 'acceso' ? 'acceso' : 'portada'
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina titulo="Imágenes del sitio" descripcion="Las fotos de la portada y el fondo de las páginas de inicio de sesión, registro y recuperación de contraseña." />
      <Pestanas
        etiqueta="Sección del sitio"
        activa={seccion}
        alCambiar={(id) => setParametros(id === 'portada' ? {} : { seccion: id }, { replace: true })}
        pestanas={[
          { id: 'portada', etiqueta: 'Portada', icono: Images },
          { id: 'acceso', etiqueta: 'Fondo de acceso', icono: LogIn },
        ]}
      >
        {seccion === 'portada' ? <ImagenesPortada /> : <FondoAcceso />}
      </Pestanas>
    </div>
  )
}

function ImagenesPortada() {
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
    <div>
      <p className="mb-4 text-pizarra">Fotos de Buenaventura que rotan detrás del título de la página de inicio, en este orden.</p>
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
        <AgregarImagen tipo="landing_hero" siguienteOrden={lista.length} alAgregar={() => void recargar()} />
      </div>
    </div>
  )
}

interface AgregarImagenProps {
  tipo: TipoImagenConfig
  siguienteOrden: number
  alAgregar: (idNueva?: string) => Promise<void> | void
}

const TEXTOS: Partial<Record<TipoImagenConfig, { titulo: string; ayuda: string; boton: string; exito: string }>> = {
  landing_hero: { titulo: 'Agregar foto', ayuda: 'Foto (horizontal, mínimo 1600 px de ancho)', boton: 'Agregar a la portada', exito: 'Foto agregada a la portada' },
  login_background: { titulo: 'Cambiar el fondo', ayuda: 'Foto (vertical u horizontal, mínimo 1200 px de alto)', boton: 'Usar como fondo', exito: 'Fondo de acceso actualizado' },
}

function AgregarImagen({ tipo, siguienteOrden, alAgregar }: AgregarImagenProps) {
  const textos = TEXTOS[tipo] ?? TEXTOS.landing_hero!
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
      await agregarImagenConfig(tipo, modo === 'archivo' ? { archivo: archivo!, idUsuario: usuario!.id } : { url }, siguienteOrden)
      await alAgregar()
      toast.success(textos.exito)
      setArchivo(null)
      setUrl('')
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl border border-linea bg-white p-5">
      <h2 className="flex items-center gap-2 font-bold"><ImagePlus className="size-5 text-pacifico-700" aria-hidden />{textos.titulo}</h2>
      <div role="group" aria-label="Origen de la foto" className="flex rounded-full bg-niebla p-1">
        {(['archivo', 'url'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setModo(m)} aria-pressed={modo === m} className={cn('flex-1 rounded-full px-3 py-1.5 text-sm font-semibold', modo === m ? 'bg-marea text-white' : 'text-pizarra')}>
            {m === 'archivo' ? 'Subir archivo' : 'Desde un enlace'}
          </button>
        ))}
      </div>
      {modo === 'archivo' ? (
        <label className="block text-sm font-semibold">
          {textos.ayuda}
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
        {enviando ? 'Guardando…' : textos.boton}
      </button>
    </form>
  )
}

/**
 * Fondo del panel azul de las páginas de acceso. Es una sola foto: al subir
 * otra, la anterior se desactiva (queda en la tabla, sin borrarse).
 */
function FondoAcceso() {
  const { datos, cargando, error, recargar } = useConsulta(() => listarImagenesConfig('login_background'), [])
  const [quitando, setQuitando] = useState(false)
  const actuales = datos ?? []
  const actual = actuales[0] ?? null

  // Al agregar una nueva, se desactivan las anteriores
  const alAgregar = async () => {
    for (const anterior of actuales) await quitarImagenConfig(anterior.id)
    await recargar()
  }

  const quitar = async () => {
    setQuitando(true)
    try {
      for (const img of actuales) await quitarImagenConfig(img.id)
      toast.success('Fondo quitado', { description: 'Las páginas de acceso quedan con el azul de la marca.' })
      await recargar()
    } catch (err) {
      toast.error('No pudimos quitar el fondo', { description: mensajeDeError(err) })
    } finally {
      setQuitando(false)
    }
  }

  return (
    <div>
      <p className="mb-4 text-pizarra">La foto va detrás del panel azul de inicio de sesión, registro y recuperación de contraseña, con el color de la marca encima para que el texto se lea bien.</p>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="min-w-0" aria-label="Fondo actual">
          {error ? (
            <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar el fondo." />
          ) : cargando ? (
            <Esqueleto className="aspect-[4/3]" />
          ) : (
            <>
              {/* Así se ve en las páginas de acceso */}
              <div className="relative isolate flex aspect-[4/3] flex-col justify-center overflow-hidden rounded-xl bg-hondo px-8 text-white sm:px-12">
                {actual && <img src={actual.url_imagen} alt="" className="absolute inset-0 -z-20 size-full object-cover grayscale-[35%]" />}
                <div className={cn('absolute inset-0 -z-10', actual ? 'bg-linear-to-br from-hondo/95 via-hondo/88 to-marea/80' : 'bg-hondo')} aria-hidden />
                <Logo variante="negativo" className="h-12 sm:h-16" />
                <p className="mt-5 font-display text-2xl font-bold sm:text-3xl">Que tu barrio se vea.</p>
                <p className="mt-2 max-w-sm text-sm text-white/80">Reporta los problemas de tu calle y sigue cada paso hasta que se resuelvan.</p>
                <span className="absolute top-3 right-3 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">Vista previa</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 truncate text-sm text-pizarra">
                  {actual ? `Foto actual: ${decodeURIComponent(actual.url_imagen.split('/').pop() ?? '')}` : 'Sin foto: se usa el azul de la marca.'}
                </p>
                {actual && (
                  <button type="button" onClick={() => void quitar()} disabled={quitando} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-senal-700 hover:bg-senal-50 disabled:opacity-60">
                    {quitando ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
                    Quitar fondo
                  </button>
                )}
              </div>
            </>
          )}
        </section>
        <AgregarImagen tipo="login_background" siguienteOrden={0} alAgregar={alAgregar} />
      </div>
    </div>
  )
}
