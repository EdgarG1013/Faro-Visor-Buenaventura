import { Camera, Image as ImageIcon, Lightbulb, MapPin, Send, Sparkles } from 'lucide-react'

/**
 * Maqueta en código de la pantalla "Nuevo reporte" de la app, dentro de un
 * celular. Sirve de imagen de producto en la sección "Cómo funciona".
 */
export function PantallaReporte() {
  return (
    <div
      className="mx-auto w-full max-w-[19rem] rounded-[2.5rem] bg-hondo p-2.5 shadow-lg shadow-hondo/25"
      role="img"
      aria-label="Pantalla de la app para crear un reporte: foto adjunta, categoría detectada, ubicación en el mapa y botón para enviar."
    >
      <div className="overflow-hidden rounded-[2rem] bg-white" aria-hidden>
        {/* Barra superior */}
        <div className="flex items-center justify-between bg-marea px-5 pt-5 pb-4 text-white">
          <p className="text-base font-bold">Nuevo reporte</p>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">Paso 2 de 2</span>
        </div>

        <div className="space-y-4 p-4">
          {/* Evidencia */}
          <div>
            <p className="text-xs font-semibold text-pizarra">Evidencia</p>
            <ul className="mt-1.5 space-y-1.5">
              {[
                { nombre: 'poste-apagado.jpg', peso: '1,2 MB' },
                { nombre: 'calle-oscura.jpg', peso: '980 KB' },
              ].map((archivo) => (
                <li key={archivo.nombre} className="flex items-center gap-2.5 rounded-lg bg-niebla px-3 py-2">
                  <ImageIcon className="size-4 shrink-0 text-pacifico-700" />
                  <span className="min-w-0 flex-1 truncate text-sm">{archivo.nombre}</span>
                  <span className="text-[0.6875rem] text-pizarra">{archivo.peso}</span>
                </li>
              ))}
              <li className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-linea py-1.5 text-xs font-semibold text-pizarra">
                <Camera className="size-4" /> Agregar foto o video
              </li>
            </ul>
          </div>

          {/* Categoría detectada */}
          <div>
            <p className="text-xs font-semibold text-pizarra">Categoría</p>
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-linea px-3 py-2">
              <Lightbulb className="size-4 text-pacifico-700" />
              <span className="text-sm font-semibold">Luminarias dañadas</span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[0.6875rem] text-pacifico-700">
              <Sparkles className="size-3" /> Detectada a partir de tu descripción
            </p>
          </div>

          {/* Ubicación */}
          <div>
            <p className="text-xs font-semibold text-pizarra">Ubicación</p>
            <div className="relative mt-1.5 h-20 overflow-hidden rounded-lg bg-niebla">
              <svg viewBox="0 0 240 80" className="absolute inset-0 h-full w-full">
                <g fill="var(--color-linea)">
                  <rect x="8" y="8" width="60" height="26" rx="3" />
                  <rect x="78" y="8" width="70" height="26" rx="3" />
                  <rect x="158" y="8" width="74" height="26" rx="3" />
                  <rect x="8" y="44" width="90" height="28" rx="3" />
                  <rect x="108" y="44" width="56" height="28" rx="3" />
                  <rect x="174" y="44" width="58" height="28" rx="3" />
                </g>
              </svg>
              <MapPin className="absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-[85%] fill-haz text-marea" />
            </div>
            <p className="mt-1 text-[0.6875rem] text-pizarra">Calle 6 con carrera 5, barrio Lleras</p>
          </div>

          <div className="flex items-center justify-center gap-2 rounded-full bg-marea py-2.5 text-sm font-semibold text-white">
            <Send className="size-4" /> Enviar reporte
          </div>
        </div>
      </div>
    </div>
  )
}
