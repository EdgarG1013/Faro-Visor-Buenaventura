import { CATEGORIAS } from '@/constants/reportes'

const principales = CATEGORIAS.filter((c) => c.principal)
const otras = CATEGORIAS.filter((c) => !c.principal)

export function SeccionCategorias() {
  return (
    <section id="categorias" className="bg-niebla">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-2xl">
          <h2 className="subtitular">Tipos de reportes que puedes hacer</h2>
          <p className="mt-4 texto-intro text-pizarra">
            Cualquier problema de infraestructura o servicios públicos de Buenaventura, con foto y ubicación exacta.
          </p>
        </div>

        <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-linea bg-linea sm:grid-cols-2 lg:grid-cols-3">
          {principales.map(({ id, nombre, descripcion, icono: Icono }) => (
            <li key={id} className="flex gap-4 bg-white p-6 sm:p-7">
              <Icono className="size-7 shrink-0 text-marea" strokeWidth={1.7} aria-hidden />
              <div>
                <h3 className="font-bold">{nombre}</h3>
                <p className="mt-1.5 text-pizarra">{descripcion}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <p className="shrink-0 font-semibold">También puedes reportar:</p>
          <ul className="flex flex-wrap gap-2">
            {otras.map(({ id, nombre, icono: Icono }) => (
              <li
                key={id}
                className="inline-flex items-center gap-2 rounded-full border border-linea bg-white px-3.5 py-1.5 text-pizarra"
              >
                <Icono className="size-4 text-pacifico-700" aria-hidden />
                {nombre}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
