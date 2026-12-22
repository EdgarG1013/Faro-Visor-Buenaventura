import { Link } from 'react-router'
import { Check } from 'lucide-react'
import { botonClases } from '@/components/ui/boton'

const BENEFICIOS = [
  'Recibe solo los reportes asignados a tu entidad, con foto, ubicación y descripción.',
  'Responde a la ciudadanía y adjunta evidencias del trabajo realizado.',
  'Consulta tus tiempos de atención y las calificaciones que recibes.',
]

export function SeccionEntidades() {
  return (
    <section id="entidades" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
      <div className="grid gap-10 rounded-[2rem] bg-marea p-8 text-white sm:p-12 lg:grid-cols-2 lg:gap-16 lg:p-16">
        <div>
          <h2 className="subtitular text-[clamp(1.875rem,3.8vw,2.75rem)]">¿Trabajas en una entidad de la ciudad?</h2>
          <p className="mt-5 max-w-md text-white/80">
            Secretarías, empresas de servicios públicos y dependencias de la Alcaldía atienden aquí los reportes que
            les corresponden. La administración de la plataforma crea las cuentas de cada entidad.
          </p>
          <Link to="/iniciar-sesion" className={botonClases('haz', 'mt-8')}>
            Ingresar como entidad
          </Link>
        </div>

        <ul className="space-y-5 self-center">
          {BENEFICIOS.map((beneficio) => (
            <li key={beneficio} className="flex gap-4">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-pacifico text-hondo">
                <Check className="size-4" strokeWidth={3} aria-hidden />
              </span>
              <span className="text-lg">{beneficio}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
