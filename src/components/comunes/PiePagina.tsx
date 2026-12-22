import { Link } from 'react-router'
import { Logo } from './Logo'

/** Olas del logo, usadas como borde superior del pie de página. */
function Olas() {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden className="block h-12 w-full sm:h-16">
      <path d="M0 50 C 240 10, 480 10, 720 40 S 1200 80, 1440 30 V80 H0 Z" fill="var(--color-pacifico)" />
      <path d="M0 64 C 260 30, 520 34, 760 56 S 1220 84, 1440 52 V80 H0 Z" fill="var(--color-marea)" />
    </svg>
  )
}

export function PiePagina() {
  const anio = new Date().getFullYear()

  return (
    <footer className="mt-auto bg-white">
      <Olas />
      <div className="bg-marea text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <div className="inline-block rounded-2xl bg-white px-4 py-3">
              <Logo className="h-12" />
            </div>
            <p className="mt-5 text-white/80">
              Plataforma ciudadana para reportar problemas urbanos en Buenaventura, Valle del Cauca, y seguir su
              atención hasta que se resuelvan.
            </p>
          </div>

          <div>
            <h2 className="font-bold">Plataforma</h2>
            <ul className="mt-4 space-y-2.5 text-white/80">
              <li><Link to="/registrarse" className="hover:text-white">Hacer un reporte</Link></li>
              <li><Link to="/mapa" className="hover:text-white">Mapa de reportes</Link></li>
              <li><Link to="/iniciar-sesion" className="hover:text-white">Ingresar</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold">¿Es una emergencia?</h2>
            <p className="mt-4 text-white/80">
              Esta plataforma no atiende emergencias. Si hay riesgo para la vida, llama a la línea única{' '}
              <a href="tel:123" className="font-bold text-haz underline-offset-4 hover:underline">123</a>.
            </p>
          </div>
        </div>

        <div className="border-t border-white/15">
          <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-white/65 sm:px-6">
            © {anio} Faro Visor Buenaventura
          </p>
        </div>
      </div>
    </footer>
  )
}
