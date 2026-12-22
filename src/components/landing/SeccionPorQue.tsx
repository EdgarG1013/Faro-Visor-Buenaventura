import { Faro } from '@/components/comunes/Faro'

/** Datos comprobables de la plataforma (no cifras de impacto sin respaldo). */
const DATOS = [
  { dato: '10 categorías', detalle: 'de problemas urbanos y de servicios públicos' },
  { dato: '5 estados', detalle: 'visibles, de registrado a cerrado y aprobado' },
  { dato: 'Todo el día', detalle: 'puedes reportar desde el celular, cualquier día' },
  { dato: 'Cada respuesta', detalle: 'de la entidad queda documentada en el reporte' },
]

export function SeccionPorQue() {
  return (
    <section id="por-que" className="relative isolate overflow-hidden bg-marea text-white">
      <Faro
        variante="blanco"
        className="pointer-events-none absolute -right-40 -bottom-48 -z-10 w-[30rem] opacity-[0.06] sm:w-[36rem]"
      />
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:py-28">
        <div>
          <h2 className="subtitular">¿Por qué existe Faro Visor?</h2>
          <div className="mt-6 max-w-[62ch] space-y-5 texto-intro text-white/85">
            <p>
              Buenaventura es el principal puerto del Pacífico colombiano y enfrenta retos grandes en infraestructura y
              servicios públicos. Faro Visor nace para mejorar la comunicación entre los bonaverenses y las entidades
              que deben atender esos problemas.
            </p>
            <p>
              La idea es simple: que cada reporte se atienda con profesionalismo, que cada respuesta quede documentada
              y que la ciudadanía pueda calificar el servicio que recibió. Un proceso claro y centrado en las personas
              de Buenaventura.
            </p>
          </div>
        </div>

        <div className="self-center">
          <h3 className="font-bold text-haz">Lo que encuentras hoy</h3>
          <dl className="mt-5 divide-y divide-white/15 border-y border-white/15">
            {DATOS.map(({ dato, detalle }) => (
              <div key={dato} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                <dt className="shrink-0 text-lg font-bold sm:w-36">{dato}</dt>
                <dd className="text-white/80">{detalle}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
