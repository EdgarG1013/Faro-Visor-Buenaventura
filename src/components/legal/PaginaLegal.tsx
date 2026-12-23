import type { ReactNode } from 'react'
import { BarraNavegacion } from '@/components/comunes/BarraNavegacion'
import { PiePagina } from '@/components/comunes/PiePagina'
import { CORREO_CONTACTO, FECHA_LEGAL } from '@/constants/contacto'
import { useSeo } from '@/hooks/useSeo'

export interface SeccionLegal {
  id: string
  titulo: string
  contenido: ReactNode
}

/** Enlace al correo de contacto (o aviso si aún no se ha publicado). */
export function CorreoContacto() {
  return CORREO_CONTACTO ? (
    <a href={`mailto:${CORREO_CONTACTO}`} className="font-semibold text-pacifico-700 underline">{CORREO_CONTACTO}</a>
  ) : (
    <span className="font-semibold">el correo de contacto de la plataforma (en proceso de publicación)</span>
  )
}

/**
 * Página legal: título, fecha de la versión, índice y secciones numeradas,
 * con el encabezado y el pie de la landing. Ancho de lectura cómodo (~70 caracteres).
 */
export function PaginaLegal({ titulo, descripcion, introduccion, secciones }: { titulo: string; descripcion: string; introduccion: ReactNode; secciones: SeccionLegal[] }) {
  useSeo({ titulo, descripcion })
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only z-50 rounded-full bg-haz px-5 py-3 font-semibold text-hondo focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <BarraNavegacion />
      <main id="contenido" className="flex-1 bg-white">
        <header className="bg-niebla">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <p className="text-sm font-semibold tracking-wide text-pacifico-700 uppercase">Información legal</p>
            <h1 className="mt-3 subtitular">{titulo}</h1>
            <p className="mt-4 max-w-2xl texto-intro text-pizarra">{descripcion}</p>
            <p className="mt-4 text-sm text-pizarra">Vigente desde el {FECHA_LEGAL}</p>
          </div>
        </header>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-16">
          <nav aria-label="Contenido de la página" className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-sm font-bold">En esta página</p>
            <ol className="mt-3 space-y-2 text-sm">
              {secciones.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-pizarra hover:text-marea hover:underline">{i + 1}. {s.titulo}</a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="max-w-[70ch] text-[1.0625rem] leading-relaxed text-marea [&_li]:mt-1.5 [&_p]:mt-4 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
            <div className="text-pizarra [&>p:first-child]:mt-0">{introduccion}</div>
            {secciones.map((s, i) => (
              <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
                <h2 className="font-display text-xl font-bold">{i + 1}. {s.titulo}</h2>
                {s.contenido}
              </section>
            ))}
          </article>
        </div>
      </main>
      <PiePagina />
    </div>
  )
}
