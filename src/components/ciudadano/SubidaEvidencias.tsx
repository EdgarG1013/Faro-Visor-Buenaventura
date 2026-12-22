import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Camera, FileText, Film, X } from 'lucide-react'
import { MAXIMO_ARCHIVOS, MAXIMO_TOTAL_BYTES, TIPOS_IMAGEN, TIPOS_PERMITIDOS, TIPOS_VIDEO } from '@/api/adjuntoService'
import { formatearTamano } from '@/lib/formato'

interface SubidaEvidenciasProps {
  archivos: File[]
  alCambiar: (archivos: File[]) => void
  /** Archivos que ya tiene el reporte (al editar), para respetar el límite total. */
  existentes?: number
  /** Máximo de archivos (por defecto, el de un reporte). */
  maximo?: number
  /** Solo fotos y videos (sin PDF), p. ej. al confirmar un reporte ajeno. */
  soloMedios?: boolean
}

/** Fotos, videos o PDF del problema. En el celular abre la cámara o la galería. */
export function SubidaEvidencias({ archivos, alCambiar, existentes = 0, maximo = MAXIMO_ARCHIVOS, soloMedios = false }: SubidaEvidenciasProps) {
  const permitidos = soloMedios ? [...TIPOS_IMAGEN, ...TIPOS_VIDEO] : TIPOS_PERMITIDOS
  const id = useId()
  const entrada = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const vistas = useMemo(() => archivos.map((a) => (a.type.startsWith('image/') ? URL.createObjectURL(a) : null)), [archivos])
  useEffect(() => () => vistas.forEach((v) => v && URL.revokeObjectURL(v)), [vistas])

  const total = archivos.reduce((s, a) => s + a.size, 0)
  const disponibles = maximo - existentes - archivos.length

  const agregar = (lista: FileList | null) => {
    setError('')
    if (!lista?.length) return
    const nuevos = Array.from(lista)
    const rechazados = nuevos.filter((a) => !permitidos.includes(a.type))
    const validos = nuevos.filter((a) => permitidos.includes(a.type))
    if (rechazados.length) setError(`No se admite ${rechazados.map((a) => a.name).join(', ')}. Usa fotos (JPG, PNG, WEBP)${soloMedios ? ' o' : ','} videos (MP4, MOV, WEBM)${soloMedios ? '' : ' o PDF'}.`)
    if (validos.length > disponibles) {
      setError(`Puedes adjuntar hasta ${maximo} archivos; te quedan ${Math.max(0, disponibles)}.`)
      return
    }
    const nuevoTotal = total + validos.reduce((s, a) => s + a.size, 0)
    if (nuevoTotal > MAXIMO_TOTAL_BYTES) {
      setError(`Los archivos suman ${formatearTamano(nuevoTotal)} y el máximo es ${formatearTamano(MAXIMO_TOTAL_BYTES)}. Quita alguno o usa archivos más livianos.`)
      return
    }
    alCambiar([...archivos, ...validos])
  }

  return (
    <div>
      {archivos.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {archivos.map((a, i) => (
            <li key={`${a.name}-${i}`} className="relative aspect-square overflow-hidden rounded-lg border border-linea bg-niebla">
              {vistas[i] ? (
                <img src={vistas[i]!} alt={a.name} className="size-full object-cover" />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-pizarra">
                  {a.type.startsWith('video/') ? <Film className="size-6" aria-hidden /> : <FileText className="size-6" aria-hidden />}
                  <span className="line-clamp-2 text-xs break-all">{a.name}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => alCambiar(archivos.filter((_, j) => j !== i))}
                aria-label={`Quitar ${a.name}`}
                className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-hondo/75 text-white hover:bg-hondo"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={entrada}
        id={id}
        type="file"
        multiple
        accept={permitidos.join(',')}
        className="sr-only"
        onChange={(e) => {
          agregar(e.target.files)
          e.target.value = ''
        }}
      />
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-linea bg-white px-4 py-5 text-pizarra transition-colors hover:border-marea/40 hover:text-marea has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-marea"
      >
        <Camera className="size-6" aria-hidden />
        <span>
          <span className="block font-semibold text-marea">{soloMedios ? 'Agregar fotos o videos' : 'Agregar fotos, videos o PDF'}</span>
          <span className="block text-sm">
            Hasta {maximo} archivos y {formatearTamano(MAXIMO_TOTAL_BYTES)} en total
            {archivos.length > 0 && `. Llevas ${archivos.length} (${formatearTamano(total)})`}
          </span>
        </span>
      </label>
      {error && (
        <p className="mt-2 text-sm text-senal-700" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
