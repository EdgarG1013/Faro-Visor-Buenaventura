import { Link } from 'react-router'
import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { botonClases } from '@/components/ui/boton'
import { useSeo } from '@/hooks/useSeo'

interface EnConstruccionProps {
  titulo: string
}

/** Página temporal para las rutas que todavía no se han migrado. */
export function EnConstruccion({ titulo }: EnConstruccionProps) {
  useSeo({ titulo })

  return (
    <div className="flex min-h-screen flex-col">
      <BarraNavegacion />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center px-4 py-20 sm:px-6">
        <h1 className="subtitular text-[clamp(2rem,5vw,3rem)]">{titulo}</h1>
        <p className="mt-4 text-lg text-pizarra">
          Esta sección se está construyendo como parte de la nueva versión de Faro Visor. Muy pronto estará
          disponible.
        </p>
        <Link to="/" className={botonClases('marea', 'mt-8')}>
          Volver al inicio
        </Link>
      </main>
    </div>
  )
}
