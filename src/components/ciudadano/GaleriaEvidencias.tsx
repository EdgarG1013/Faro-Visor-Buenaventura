import { FileText, Film, Trash2 } from 'lucide-react'
import type { Adjunto } from '@/types/database'
import { cn } from '@/lib/utils'

interface GaleriaEvidenciasProps {
  adjuntos: Adjunto[]
  /** Si se indica, cada evidencia muestra un botón para quitarla (al editar). */
  alQuitar?: (adjunto: Adjunto) => void
  quitando?: number | null
  /** `grande`: dos columnas con videos reproducibles (detalle del reporte). */
  variante?: 'miniaturas' | 'grande'
}

/** Evidencias del reporte; las fotos se abren a tamaño completo en otra pestaña. */
export function GaleriaEvidencias({ adjuntos, alQuitar, quitando, variante = 'miniaturas' }: GaleriaEvidenciasProps) {
  const grande = variante === 'grande'
  return (
    <ul className={cn('grid gap-3', grande ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-3 gap-2 sm:grid-cols-4')}>
      {adjuntos.map((a, i) => (
        <li key={a.id_adjunto} className={cn('relative overflow-hidden rounded-lg border border-linea bg-niebla', grande ? 'aspect-video' : 'aspect-square')}>
          {grande && a.tipo === 'video' ? (
            <video src={a.url_archivo} controls preload="metadata" className="size-full bg-hondo object-contain">
              <a href={a.url_archivo}>Descargar video</a>
            </video>
          ) : (
            <a href={a.url_archivo} target="_blank" rel="noopener noreferrer" className="block size-full" aria-label={`Abrir evidencia ${i + 1} (${a.tipo}) en otra pestaña`}>
              {a.tipo === 'foto' ? (
                <img src={a.url_archivo} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full flex-col items-center justify-center gap-1 text-pizarra">
                  {a.tipo === 'video' ? <Film className="size-7" aria-hidden /> : <FileText className="size-7" aria-hidden />}
                  <span className="text-xs font-semibold capitalize">{a.tipo === 'documento' ? 'Documento' : a.tipo}</span>
                </span>
              )}
            </a>
          )}
          {alQuitar && (
            <button
              type="button"
              onClick={() => alQuitar(a)}
              disabled={quitando === a.id_adjunto}
              aria-label={`Quitar evidencia ${i + 1}`}
              className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-hondo/75 text-white hover:bg-senal disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
