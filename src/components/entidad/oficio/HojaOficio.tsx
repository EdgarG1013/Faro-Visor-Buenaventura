import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react'
import { PenLine } from 'lucide-react'
import logoFaro from '@/assets/marca/faro-visor-color.svg'
import type { DatosOficio } from '@/lib/oficio/tipos'
import { numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { EditorTexto } from './EditorTexto'

const campo =
  'w-full min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 -mx-1.5 transition-colors hover:border-linea hover:bg-niebla/40 focus-visible:border-marea focus-visible:bg-white focus-visible:outline-none'

/** Área de texto que crece con su contenido (referencia, dirección). */
function TextoLargo({ className, value, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return <textarea ref={ref} rows={1} value={value} className={cn(campo, 'resize-none overflow-hidden', className)} {...props} />
}

interface HojaOficioProps {
  datos: DatosOficio
  alCambiar: (datos: DatosOficio) => void
  alEditarFirma: () => void
  errores: { cuerpo?: string; firma?: string }
  /** Cambia para reiniciar el editor del cuerpo (p. ej. al descartar un borrador). */
  versionCuerpo: number
}

/**
 * Oficio editable con la forma del PDF: membrete, fecha y radicado,
 * destinatario, asunto y referencia (llenos desde el caso), cuerpo con
 * formato y firma del responsable. Lo que se ve aquí es lo que sale en el PDF.
 */
export function HojaOficio({ datos: d, alCambiar, alEditarFirma, errores, versionCuerpo }: HojaOficioProps) {
  const poner = <K extends keyof DatosOficio>(clave: K, valor: DatosOficio[K]) => alCambiar({ ...d, [clave]: valor })
  const destinatario = (clave: keyof DatosOficio['destinatario'], valor: string) => alCambiar({ ...d, destinatario: { ...d.destinatario, [clave]: valor } })

  return (
    <article
      aria-label="Oficio de respuesta"
      className="mx-auto w-full max-w-[52rem] rounded-sm bg-white px-4 py-6 text-[0.9375rem] leading-relaxed text-[#1F2A37] shadow-[0_1px_2px_rgb(6_27_51/0.08),0_12px_32px_-16px_rgb(6_27_51/0.35)] ring-1 ring-linea sm:px-12 sm:py-10"
    >
      {/* Membrete */}
      <header className="flex items-center justify-between gap-4">
        <img src={logoFaro} alt="Faro Visor Buenaventura" className="h-9 w-auto sm:h-10" />
        <div className="flex min-w-0 items-center gap-2.5">
          <p className="min-w-0 text-right font-display text-sm font-bold text-marea sm:text-base">{d.entidad.nombre}</p>
          {d.entidad.logo ? (
            <img src={d.entidad.logo} alt="" className="size-10 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pacifico-700 font-bold text-white" aria-hidden>{d.entidad.nombre.charAt(0)}</span>
          )}
        </div>
      </header>
      <div className="mt-3 mb-6 h-0.5 bg-marea" aria-hidden />

      <div className="flex flex-col items-end gap-0.5">
        <input aria-label="Lugar y fecha" value={d.lugarFecha} onChange={(e) => poner('lugarFecha', e.target.value)} className={cn(campo, 'max-w-sm text-right')} />
        <label className="flex max-w-sm items-baseline justify-end gap-1 text-xs text-pizarra">
          Radicado:
          <input aria-label="Radicado" value={d.radicado} onChange={(e) => poner('radicado', e.target.value)} size={Math.max(d.radicado.length, 8)} className={cn(campo, 'w-auto text-right font-mono text-xs')} />
        </label>
      </div>

      <div className="mt-6 max-w-md">
        <input aria-label="Tratamiento" value={d.destinatario.tratamiento} onChange={(e) => destinatario('tratamiento', e.target.value)} className={campo} />
        <input aria-label="Nombre del destinatario" value={d.destinatario.nombre} onChange={(e) => destinatario('nombre', e.target.value)} className={cn(campo, 'font-bold')} />
        <input aria-label="Correo del destinatario" value={d.destinatario.correo} onChange={(e) => destinatario('correo', e.target.value)} className={campo} />
        <TextoLargo aria-label="Dirección del destinatario" value={d.destinatario.direccion} onChange={(e) => destinatario('direccion', e.target.value)} />
      </div>

      <div className="mt-5 space-y-1">
        <label className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
          <span className="shrink-0 font-bold">Asunto:</span>
          <TextoLargo value={d.asunto} onChange={(e) => poner('asunto', e.target.value)} />
        </label>
        <label className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
          <span className="shrink-0 font-bold">Referencia:</span>
          <TextoLargo value={d.referencia} onChange={(e) => poner('referencia', e.target.value)} />
        </label>
      </div>

      <input aria-label="Saludo" value={d.saludo} onChange={(e) => poner('saludo', e.target.value)} className={cn(campo, 'mt-5 max-w-sm')} />

      <div className="mt-2">
        <EditorTexto
          key={versionCuerpo}
          variante="hoja"
          etiqueta="Contenido del oficio"
          marcador="Escribe aquí la respuesta: qué se hará, cuándo y quién se encarga…"
          valorInicial={d.cuerpoHtml}
          alCambiar={(html) => poner('cuerpoHtml', html)}
          invalido={!!errores.cuerpo}
          idDescripcion={errores.cuerpo ? 'error-cuerpo' : undefined}
        />
        {errores.cuerpo && <p id="error-cuerpo" className="mt-1 text-sm font-semibold text-senal-700">{errores.cuerpo}</p>}
      </div>

      <input aria-label="Despedida" value={d.despedida} onChange={(e) => poner('despedida', e.target.value)} className={cn(campo, 'mt-4 max-w-sm')} />

      {/* Firma */}
      <div className="mt-6 max-w-xs">
        <button
          type="button"
          onClick={alEditarFirma}
          className={cn(
            'group flex h-20 w-full items-end justify-start rounded-lg border-2 border-dashed px-2 pb-1 text-left transition-colors',
            d.firma.imagen ? 'border-transparent hover:border-linea' : errores.firma ? 'border-senal-700/60 bg-senal-50' : 'border-linea hover:border-marea/40 hover:bg-niebla/40',
          )}
        >
          {d.firma.imagen ? (
            <img src={d.firma.imagen} alt="Firma del responsable" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
          ) : (
            <span className="m-auto flex items-center gap-2 text-sm font-semibold text-pizarra group-hover:text-marea">
              <PenLine className="size-4" aria-hidden />
              Agregar firma
            </span>
          )}
          <span className="sr-only">{d.firma.imagen ? 'Cambiar la firma' : ''}</span>
        </button>
        <div className="mt-1 h-px bg-[#1F2A37]" aria-hidden />
        <input aria-label="Nombre de quien firma" placeholder="Nombre del responsable" value={d.firma.nombre} onChange={(e) => alCambiar({ ...d, firma: { ...d.firma, nombre: e.target.value } })} className={cn(campo, 'mt-1 font-bold', errores.firma && 'border-senal-700/60')} />
        <input aria-label="Cargo de quien firma" placeholder="Cargo (p. ej. Director regional)" value={d.firma.cargo} onChange={(e) => alCambiar({ ...d, firma: { ...d.firma, cargo: e.target.value } })} className={campo} />
        <p className="px-0.5">{d.entidad.nombre}</p>
        {errores.firma && <p className="mt-1 text-sm font-semibold text-senal-700">{errores.firma}</p>}
      </div>

      <footer className="mt-10 flex justify-between border-t border-linea pt-2 text-xs text-pizarra">
        <span>Faro Visor Buenaventura · {numeroCaso(d.caso)}</span>
        <span>Página 1</span>
      </footer>
    </article>
  )
}
