import { Bell, Camera, CheckCheck, History, type LucideIcon, MapPin, MessageSquare, Star, TriangleAlert } from 'lucide-react'
import { PantallaReporte } from './PantallaReporte'

interface Funcion {
  icono: LucideIcon
  titulo: string
  texto: string
}

/** Las ocho funciones de la landing anterior, agrupadas por el momento del reporte en que se usan. */
const ETAPAS: { nombre: string; funciones: Funcion[] }[] = [
  {
    nombre: 'Cuando reportas',
    funciones: [
      { icono: TriangleAlert, titulo: 'Reporta problemas', texto: 'Luminarias dañadas, vías en mal estado, alcantarillado tapado, basura no recogida y más.' },
      { icono: Camera, titulo: 'Adjunta evidencias', texto: 'Sube fotos y videos para que la entidad entienda el problema sin tener que ir a verlo.' },
      { icono: MapPin, titulo: 'Ubicación precisa', texto: 'Marca en el mapa el punto exacto donde está el problema.' },
    ],
  },
  {
    nombre: 'Mientras se atiende',
    funciones: [
      { icono: CheckCheck, titulo: 'Seguimiento en tiempo real', texto: 'Mira en qué estado va tu reporte en cada paso del proceso.' },
      { icono: Bell, titulo: 'Notificaciones automáticas', texto: 'Te llega un correo cada vez que tu reporte cambia de estado.' },
      { icono: MessageSquare, titulo: 'Comunicación directa', texto: 'Conversa con la entidad responsable de tu zona desde el mismo reporte.' },
    ],
  },
  {
    nombre: 'Cuando se cierra',
    funciones: [
      { icono: Star, titulo: 'Califica el servicio', texto: 'Evalúa la atención que recibiste cuando tu caso se cierra.' },
      { icono: History, titulo: 'Transparencia total', texto: 'Historial completo de acciones, respuestas y documentos oficiales.' },
    ],
  },
]

export function SeccionComoFunciona() {
  return (
    <section id="como-funciona" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
      <div className="max-w-2xl">
        <h2 className="subtitular">¿Cómo funciona?</h2>
        <p className="mt-4 texto-intro text-pizarra">
          Un sistema de reportes pensado para Buenaventura: desde que ves el problema hasta que lo calificas resuelto.
        </p>
      </div>

      <div className="mt-14 grid items-start gap-14 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28">
          <PantallaReporte />
        </div>

        <ol className="space-y-12">
          {ETAPAS.map((etapa) => (
            <li key={etapa.nombre}>
              <h3 className="flex items-center gap-3 text-lg font-bold">
                <span className="h-1 w-8 rounded-full bg-haz" aria-hidden />
                {etapa.nombre}
              </h3>
              <ul className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
                {etapa.funciones.map(({ icono: Icono, titulo, texto }) => (
                  <li key={titulo} className="flex gap-4">
                    <Icono className="mt-0.5 size-6 shrink-0 text-pacifico-700" strokeWidth={1.8} aria-hidden />
                    <div>
                      <p className="font-bold">{titulo}</p>
                      <p className="mt-1 text-pizarra">{texto}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
