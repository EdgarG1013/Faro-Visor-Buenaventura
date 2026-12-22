import { useEffect, useRef, useState } from 'react'
import { Eraser, ImageUp, LoaderCircle, PenLine } from 'lucide-react'
import { botonClases } from '@/components/ui/boton'
import { Ventana } from '@/components/panel/Ventana'
import { cn } from '@/lib/utils'
import type { FirmaOficio } from '@/lib/oficio/tipos'

export interface FirmaElegida extends FirmaOficio {
  /** Guardarla en la entidad para los próximos oficios. */
  guardar: boolean
}

interface DialogoFirmaProps {
  abierta: boolean
  inicial: FirmaOficio
  alCerrar: () => void
  alElegir: (firma: FirmaElegida) => Promise<void> | void
}

const claseCampo = 'mt-1.5 h-11 w-full rounded-xl border border-linea bg-white px-3.5 font-normal focus-visible:border-marea'

/** Responsable, cargo e imagen de la firma: dibujada aquí mismo o subida como imagen. */
export function DialogoFirma({ abierta, inicial, alCerrar, alElegir }: DialogoFirmaProps) {
  return (
    <Ventana abierta={abierta} alCerrar={alCerrar} titulo="Firma del oficio">
      {abierta && <Contenido inicial={inicial} alCerrar={alCerrar} alElegir={alElegir} />}
    </Ventana>
  )
}

function Contenido({ inicial, alCerrar, alElegir }: Omit<DialogoFirmaProps, 'abierta'>) {
  const [nombre, setNombre] = useState(inicial.nombre)
  const [cargo, setCargo] = useState(inicial.cargo)
  const [imagen, setImagen] = useState<string | null>(inicial.imagen)
  const [modo, setModo] = useState<'actual' | 'dibujar' | 'subir'>(inicial.imagen ? 'actual' : 'dibujar')
  const [guardar, setGuardar] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const lienzo = useRef<HTMLCanvasElement>(null)
  const dibujo = useRef<{ activo: boolean; trazos: number }>({ activo: false, trazos: 0 })

  // Lienzo nítido en pantallas de alta densidad
  useEffect(() => {
    if (modo !== 'dibujar' || !lienzo.current) return
    const c = lienzo.current
    const escala = window.devicePixelRatio || 1
    c.width = c.clientWidth * escala
    c.height = c.clientHeight * escala
    const ctx = c.getContext('2d')!
    ctx.scale(escala, escala)
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0B1F3A'
    dibujo.current.trazos = 0
  }, [modo])

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }
  const empezar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const ctx = e.currentTarget.getContext('2d')!
    const [x, y] = punto(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.01, y + 0.01)
    ctx.stroke()
    dibujo.current.activo = true
    dibujo.current.trazos++
  }
  const mover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dibujo.current.activo) return
    const ctx = e.currentTarget.getContext('2d')!
    const [x, y] = punto(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }
  const terminar = () => {
    dibujo.current.activo = false
  }
  const borrar = () => {
    const c = lienzo.current
    if (!c) return
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    dibujo.current.trazos = 0
  }

  const subir = (archivo: File | undefined) => {
    if (!archivo) return
    if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) return setError('Usa una imagen PNG, JPG o WEBP (mejor PNG con fondo transparente).')
    if (archivo.size > 3 * 1024 * 1024) return setError('La imagen de la firma no puede pasar de 3 MB.')
    setError('')
    const lector = new FileReader()
    lector.onload = () => setImagen(String(lector.result))
    lector.readAsDataURL(archivo)
  }

  const usar = async () => {
    if (!nombre.trim()) return setError('Escribe el nombre de quien firma.')
    let final = imagen
    if (modo === 'dibujar') final = dibujo.current.trazos > 0 && lienzo.current ? lienzo.current.toDataURL('image/png') : null
    setGuardando(true)
    try {
      await alElegir({ nombre: nombre.trim(), cargo: cargo.trim(), imagen: final, guardar })
      alCerrar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar la firma.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-4 pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Nombre de quien firma
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: María Angulo Riascos" className={claseCampo} />
        </label>
        <label className="block text-sm font-semibold">
          Cargo
          <input value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Ej.: Directora regional" className={claseCampo} />
        </label>
      </div>

      <div>
        <div role="group" aria-label="Imagen de la firma" className="mb-2 flex flex-wrap gap-1 rounded-full border border-linea bg-white p-1 sm:inline-flex">
          {inicial.imagen && <BotonModo activo={modo === 'actual'} onClick={() => { setModo('actual'); setImagen(inicial.imagen) }}>Firma guardada</BotonModo>}
          <BotonModo activo={modo === 'dibujar'} onClick={() => setModo('dibujar')}><PenLine className="size-4" aria-hidden />Dibujar</BotonModo>
          <BotonModo activo={modo === 'subir'} onClick={() => { setModo('subir'); setImagen(null) }}><ImageUp className="size-4" aria-hidden />Subir imagen</BotonModo>
        </div>

        {modo === 'dibujar' ? (
          <div>
            <canvas
              ref={lienzo}
              aria-label="Área para dibujar la firma con el dedo o el mouse"
              onPointerDown={empezar}
              onPointerMove={mover}
              onPointerUp={terminar}
              onPointerCancel={terminar}
              className="h-40 w-full cursor-crosshair touch-none rounded-xl border-2 border-dashed border-linea bg-[linear-gradient(transparent_calc(100%-2.5rem),var(--color-linea)_calc(100%-2.5rem),var(--color-linea)_calc(100%-2.5rem+1px),transparent_calc(100%-2.5rem+1px))]"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-pizarra">
              <span>Firma con el dedo o el mouse sobre la línea.</span>
              <button type="button" onClick={borrar} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold hover:bg-niebla">
                <Eraser className="size-3.5" aria-hidden />
                Borrar
              </button>
            </div>
          </div>
        ) : modo === 'subir' && !imagen ? (
          <label className="flex h-40 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-linea text-sm text-pizarra hover:border-marea/40">
            <ImageUp className="size-6" aria-hidden />
            <span className="font-semibold text-marea">Elegir imagen de la firma</span>
            <span className="text-xs">PNG con fondo transparente se ve mejor · máx. 3 MB</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => subir(e.target.files?.[0])} />
          </label>
        ) : (
          <div className="flex h-40 items-center justify-center rounded-xl border border-linea bg-niebla/40 p-3">
            {imagen ? <img src={imagen} alt="Vista previa de la firma" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" /> : <span className="text-sm text-pizarra">Sin imagen: el oficio llevará solo el nombre y el cargo.</span>}
          </div>
        )}
      </div>

      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} className="mt-0.5 size-4 accent-marea" />
        <span>
          Guardar como firma de la entidad
          <span className="block text-xs text-pizarra">Se usará sola en los próximos oficios. Puedes cambiarla cuando quieras.</span>
        </span>
      </label>

      {error && <p className="text-sm font-semibold text-senal-700" role="alert">{error}</p>}

      <div className="flex justify-end gap-2 border-t border-linea pt-4">
        <button type="button" onClick={alCerrar} className="rounded-full px-4 py-2 text-sm font-semibold text-pizarra hover:bg-niebla">Cancelar</button>
        <button type="button" onClick={() => void usar()} disabled={guardando} className={botonClases('marea')}>
          {guardando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
          Usar esta firma
        </button>
      </div>
    </div>
  )
}

function BotonModo({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors', activo ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}>
      {children}
    </button>
  )
}
