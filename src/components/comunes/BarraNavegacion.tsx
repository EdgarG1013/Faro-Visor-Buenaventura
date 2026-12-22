import { useState } from 'react'
import { Link } from 'react-router'
import { Menu, X } from 'lucide-react'
import { Logo } from './Logo'
import { botonClases } from '@/components/ui/boton'

const ENLACES = [
  { href: '/#categorias', texto: 'Qué reportar' },
  { href: '/#seguimiento', texto: 'Cómo funciona' },
  { href: '/#entidades', texto: 'Para entidades' },
  { href: '/#preguntas', texto: 'Preguntas' },
]

export function BarraNavegacion() {
  const [abierto, setAbierto] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-linea bg-white/95 backdrop-blur">
      <nav aria-label="Principal" className="mx-auto flex h-18 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Logo className="h-12" />

        <ul className="hidden items-center gap-7 lg:flex">
          {ENLACES.map((enlace) => (
            <li key={enlace.href}>
              <a href={enlace.href} className="font-medium text-pizarra transition-colors hover:text-marea">
                {enlace.texto}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto hidden items-center gap-5 sm:flex">
          <Link to="/iniciar-sesion" className="font-semibold text-marea hover:text-pacifico-700">
            Ingresar
          </Link>
          <Link to="/registrarse" className={botonClases('marea', 'py-2.5')}>
            Hacer un reporte
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls="menu-movil"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          className="ml-auto grid size-11 place-items-center rounded-full text-marea hover:bg-niebla sm:ml-0 lg:hidden"
        >
          {abierto ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </nav>

      {abierto && (
        <div id="menu-movil" className="border-t border-linea bg-white px-4 pb-6 lg:hidden">
          <ul className="flex flex-col py-2">
            {ENLACES.map((enlace) => (
              <li key={enlace.href}>
                <a
                  href={enlace.href}
                  onClick={() => setAbierto(false)}
                  className="block py-3 text-lg font-medium text-marea"
                >
                  {enlace.texto}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 sm:hidden">
            <Link to="/registrarse" className={botonClases('marea')}>
              Hacer un reporte
            </Link>
            <Link to="/iniciar-sesion" className={botonClases('contorno')}>
              Ingresar
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
