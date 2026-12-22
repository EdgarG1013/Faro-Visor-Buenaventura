import { useState } from 'react'
import { FileText, Play, Trash2 } from 'lucide-react'
import type { Adjunto } from '@/types/database'
import { ETIQUETA_MEDIO, nombreArchivo, tipoDeMedio } from '@/lib/medios'
import { cn } from '@/lib/utils'
import { VisorMedios } from '@/components/visor/VisorMedios'

interface GaleriaEvidenciasProps {
  adjuntos: Adjunto[]
  /** Si se indica, cada evidencia muestra un botón para quitarla (al editar). */
  alQuitar?: (adjunto: Adjunto) => void
  quitando?: number | null
  /** `grande`: dos columnas (detalle del reporte). `miniaturas`: cuadrícula compacta (edición). */
  variante?: 'miniaturas' | 'grande'
}

/** Evidencias del reporte según su tipo real; al tocarlas se abren en el visor de la plataforma. */
export function GaleriaEvidencias({ adjuntos, alQuitar, quitando, variante = 'miniaturas' }: GaleriaEvidenciasProps) {
  const [abierto, setAbierto] = useState<number | null>(null)
  const grande = variante === 'grande'

  return (
    <>
      <ul className={cn('grid', grande ? 'grid-cols-1 gap-3 sm:grid-cols-2' : 'grid-cols-3 gap-2 sm:grid-cols-4')}>
        {adjuntos.map((a, i) => {
          const tipo = tipoDeMedio(a.url_archivo, a.tipo)
          return (
            <li key={a.id_adjunto} className={cn('relative overflow-hidden rounded-lg border border-linea bg-niebla', grande ? 'aspect-video' : 'aspect-square')}>
              <button
                type="button"
                onClick={() => setAbierto(i)}
                aria-label={`Ver ${ETIQUETA_MEDIO[tipo].toLowerCase()} ${i + 1} de ${adjuntos.length}`}
                className="group block size-full"
              >
                {tipo === 'imagen' && (
                  <img src={a.url_archivo} alt="" loading="lazy" className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none" />
                )}
                {tipo === 'video' && (
                  <span className="relative block size-full bg-hondo">
                    {/* El primer cuadro del video sirve de miniatura */}
                    <video src={`${a.url_archivo}#t=0.1`} preload="metadata" muted playsInline className="size-full object-cover opacity-80" tabIndex={-1} aria-hidden />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className={cn('grid place-items-center rounded-full bg-white/90 text-marea shadow-md', grande ? 'size-14' : 'size-10')}>
                        <Play className={cn('fill-current', grande ? 'ml-1 size-6' : 'ml-0.5 size-4')} aria-hidden />
                      </span>
                    </span>
                  </span>
                )}
                {(tipo === 'pdf' || tipo === 'otro') && (
                  <span className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-pizarra group-hover:text-marea">
                    <FileText className={grande ? 'size-10' : 'size-7'} strokeWidth={1.6} aria-hidden />
                    <span className="rounded bg-white px-1.5 text-xs font-bold text-marea">{tipo === 'pdf' ? 'PDF' : 'Archivo'}</span>
                    {grande && <span className="line-clamp-2 text-xs break-all">{nombreArchivo(a.url_archivo)}</span>}
                  </span>
                )}
              </button>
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
          )
        })}
      </ul>
      <VisorMedios elementos={adjuntos.map((a) => ({ url: a.url_archivo, tipo: a.tipo }))} indice={abierto} alCambiar={setAbierto} />
    </>
  )
}
