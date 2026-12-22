import { Link } from 'react-router'
import { Phone } from 'lucide-react'
import { IconoLinkedin } from '@/components/ui/iconosMarca'
import { Logo } from './Logo'

const PLATAFORMA = [
  { to: '/', texto: 'Inicio' },
  { to: '/#como-funciona', texto: 'Cómo funciona' },
  { to: '/mapa', texto: 'Mapa de reportes' },
  { to: '/registrarse', texto: 'Crear cuenta' },
  { to: '/iniciar-sesion', texto: 'Iniciar sesión' },
]

const LEGAL = [
  { to: '/terminos', texto: 'Términos de servicio' },
  { to: '/privacidad', texto: 'Política de privacidad' },
  { to: '/cookies', texto: 'Cookies' },
]

const EQUIPO = [
  { href: 'https://www.linkedin.com/in/johnny-stanley-ortiz-mondrag%C3%B3n-18b21937a/', nombre: 'Johnny Ortiz' },
  { href: 'https://www.linkedin.com/in/edgar-stiven-garcia-aragon-50646b378/', nombre: 'Edgar García' },
  { href: 'https://www.linkedin.com/in/farid-espa%C3%B1a-623b24301/', nombre: 'Farid España' },
]

const EMERGENCIAS = [
  { numero: '123', texto: 'Línea única de emergencias' },
  { numero: '119', texto: 'Bomberos' },
]

const claseEnlace = 'text-white/80 transition-colors hover:text-haz'
const claseTitulo = 'font-bold text-white'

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
    <footer className="mt-auto">
      <Olas />
      <div className="bg-marea text-white">
        <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.2fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo variante="negativo" carga="diferida" className="h-16" />
            <p className="mt-5 max-w-xs text-white/80">
              Reportes ciudadanos de Buenaventura, Valle del Cauca: del problema en tu calle a la entidad que lo
              resuelve.
            </p>
          </div>

          <nav aria-label="Plataforma">
            <h2 className={claseTitulo}>Plataforma</h2>
            <ul className="mt-4 space-y-2.5">
              {PLATAFORMA.map((e) => (
                <li key={e.to}>
                  <Link to={e.to} className={claseEnlace}>{e.texto}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <h2 className={claseTitulo}>Legal</h2>
            <ul className="mt-4 space-y-2.5">
              {LEGAL.map((e) => (
                <li key={e.to}>
                  <Link to={e.to} className={claseEnlace}>{e.texto}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={claseTitulo}>Síguenos</h2>
            <ul className="mt-4 space-y-2.5">
              {EQUIPO.map((p) => (
                <li key={p.href}>
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className={`${claseEnlace} inline-flex items-center gap-2`}>
                    <IconoLinkedin className="size-4 shrink-0" />
                    {p.nombre}
                    <span className="sr-only">(LinkedIn, abre en otra pestaña)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className={claseTitulo}>Emergencias</h2>
            <p className="mt-4 text-white/80">Esta plataforma no atiende emergencias. Si hay riesgo para la vida, llama de inmediato.</p>
            <ul className="mt-3 space-y-2.5">
              {EMERGENCIAS.map((e) => (
                <li key={e.numero}>
                  <a href={`tel:${e.numero}`} className={`${claseEnlace} inline-flex items-center gap-2`}>
                    <Phone className="size-4 shrink-0 text-haz" aria-hidden />
                    <span><strong className="text-white">{e.numero}</strong>, {e.texto}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15">
          <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-white/70 sm:px-6">
            © {anio} Faro Visor Buenaventura. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}
