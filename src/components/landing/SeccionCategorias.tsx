import { CATEGORIAS } from '@/constants/reportes'

export function SeccionCategorias() {
  return (
    <section id="categorias" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="subtitular text-[clamp(2rem,4.2vw,3rem)]">Qué puedes reportar</h2>
          <p className="mt-5 text-pizarra">
            Problemas del espacio público y los servicios de la ciudad. Toma una foto, marca el punto en el mapa y
            cuéntanos qué pasa: la plataforma lo envía a la entidad que debe atenderlo.
          </p>
        </div>

        <ul className="grid gap-x-10 sm:grid-cols-2">
          {CATEGORIAS.map(({ id, nombre, descripcion, icono: Icono }) => (
            <li key={id} className="flex gap-4 border-t border-linea py-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-niebla text-marea">
                <Icono className="size-6" strokeWidth={1.8} aria-hidden />
              </span>
              <div>
                <h3 className="font-bold">{nombre}</h3>
                <p className="mt-1 text-pizarra">{descripcion}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
