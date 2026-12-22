import type { ReactNode } from 'react'
import { Bell, Camera, Star } from 'lucide-react'
import { Logo } from '@/components/comunes/Logo'
import { Faro } from '@/components/comunes/Faro'
import { useImagenFondoAcceso } from '@/hooks/useImagenFondoAcceso'
import { cn } from '@/lib/utils'

const BENEFICIOS = [
  { icono: Camera, titulo: 'Reporta', texto: 'Con foto y el punto exacto en el mapa.' },
  { icono: Bell, titulo: 'Sigue', texto: 'Un aviso con cada cambio de estado.' },
  { icono: Star, titulo: 'Califica', texto: 'Evalúa la atención cuando se cierra.' },
]

interface LayoutAutenticacionProps {
  titulo: string
  descripcion: string
  children: ReactNode
}

/**
 * Pantalla dividida para iniciar sesión, registrarse y recuperar la contraseña:
 * a la izquierda la marca (solo en pantallas grandes), a la derecha el formulario.
 */
export function LayoutAutenticacion({ titulo, descripcion, children }: LayoutAutenticacionProps) {
  const fondo = useImagenFondoAcceso()
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden bg-hondo text-white lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20">
        {/* Foto de fondo (la de la plataforma anterior, cambiable desde Imágenes del sitio) bajo el azul de la marca */}
        {fondo && <img src={fondo} alt="" aria-hidden className="absolute inset-0 -z-20 size-full animate-[aparecer_600ms_ease-out] object-cover grayscale-[35%] motion-reduce:animate-none" />}
        <div className={cn('absolute inset-0 -z-10', fondo ? 'bg-linear-to-br from-hondo/95 via-hondo/88 to-marea/80' : 'bg-hondo')} aria-hidden />
        {/* Faro con sus haces, muy tenue, como fondo */}
        <Faro variante="negativo" className="pointer-events-none absolute -right-52 -bottom-56 -z-10 w-[34rem] opacity-[0.08]" />
        <div className="max-w-lg">
          <Logo variante="negativo" className="h-24" />
          <p className="titular-panel mt-10">Que tu barrio se vea.</p>
          <p className="mt-5 texto-intro text-white/80">
            Reporta los problemas de tu calle, habla con la entidad que los atiende y sigue cada paso hasta que se
            resuelvan.
          </p>
          <ul className="mt-12 grid grid-cols-3 gap-6">
            {BENEFICIOS.map(({ icono: Icono, titulo: t, texto }) => (
              <li key={t}>
                <Icono className="size-6 text-haz" strokeWidth={1.8} aria-hidden />
                <p className="mt-3 font-bold">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/75">{texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-8 sm:px-8 lg:justify-center lg:px-14 xl:px-20">
        <Logo className="h-12 lg:hidden" />
        <div className="mx-auto w-full max-w-md pt-10 lg:pt-0">
          <h1 className="titulo-formulario">{titulo}</h1>
          <p className="mt-3 text-pizarra">{descripcion}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}
