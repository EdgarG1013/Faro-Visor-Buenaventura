import { Link } from 'react-router'
import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { botonClases } from '@/components/ui/boton'
import { useSeo } from '@/hooks/useSeo'

export function PaginaNoEncontrada() {
  useSeo({ titulo: 'Página no encontrada' })

  return (
    <div className="flex min-h-screen flex-col">
      <BarraNavegacion />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center px-4 py-20 sm:px-6">
        <p className="titular text-7xl text-pacifico">404</p>
        <h1 className="subtitular mt-4 text-3xl">Esta página no existe</h1>
        <p className="mt-4 text-lg text-pizarra">
          Puede que el enlace esté mal escrito o que la página se haya movido. Desde el inicio puedes hacer un
          reporte o consultar el mapa.
        </p>
        <Link to="/" className={botonClases('marea', 'mt-8')}>
          Ir al inicio
        </Link>
      </main>
    </div>
  )
}
