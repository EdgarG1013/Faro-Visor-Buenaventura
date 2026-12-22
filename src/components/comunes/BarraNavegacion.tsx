import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Menu, X } from 'lucide-react'
import { Logo } from './Logo'
import { botonClases } from '@/components/ui/boton'

const ENLACES = [
  { href: '/#como-funciona', texto: 'Cómo funciona' },
  { href: '/#categorias', texto: 'Qué reportar' },
  { href: '/#por-que', texto: 'Por qué Faro Visor' },
  { href: '/#entidades', texto: 'Entidades' },
  { href: '/#preguntas', texto: 'Preguntas' },
]

export function BarraNavegacion() {
  const [abierto, setAbierto] = useState(false)

  // Cierra el menú móvil con Escape
  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto])

  return (
    <header className="sticky top-0 z-40 border-b border-linea bg-white">
      <nav aria-label="Principal" className="mx-auto flex h-18 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Logo className="h-11" />

        <ul className="hidden items-center gap-6 xl:flex">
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
            Iniciar sesión
          </Link>
          <Link to="/registrarse" className={botonClases('marea', 'py-2.5')}>
            Crear cuenta
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls="menu-movil"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          className="ml-auto grid size-11 place-items-center rounded-full text-marea hover:bg-niebla sm:ml-0 xl:hidden"
        >
          {abierto ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </nav>

      {abierto && (
        <div id="menu-movil" className="border-t border-linea bg-white px-4 pb-6 xl:hidden">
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
              Crear cuenta
            </Link>
            <Link to="/iniciar-sesion" className={botonClases('contorno')}>
              Iniciar sesión
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
