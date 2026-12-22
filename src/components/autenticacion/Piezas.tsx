import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { IconoGoogle } from '@/components/ui/iconosMarca'
import { botonClases } from '@/components/ui/boton'
import { cn } from '@/lib/utils'

/** Mensaje general del formulario: error del servidor o confirmación. */
export function Aviso({ tipo, children }: { tipo: 'error' | 'exito'; children: ReactNode }) {
  const Icono = tipo === 'error' ? CircleAlert : CircleCheck
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-xl p-4',
        tipo === 'error' ? 'bg-senal-50 text-senal-900' : 'bg-pacifico-50 text-pacifico-900',
      )}
    >
      <Icono className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  )
}

/** Fila de acciones: volver atrás y la acción principal, como en el diseño de referencia. */
export function AccionesFormulario({
  texto,
  textoCargando,
  cargando,
  volverA = '/',
  textoVolver = 'Volver',
}: {
  texto: string
  textoCargando: string
  cargando: boolean
  volverA?: string
  textoVolver?: string
}) {
  const navegar = useNavigate()
  return (
    <div className="grid grid-cols-[auto_1fr] gap-3 sm:grid-cols-2">
      <button type="button" onClick={() => navegar(volverA)} className={botonClases('contorno', 'px-5')}>
        <ArrowLeft className="size-4" aria-hidden />
        {textoVolver}
      </button>
      <button type="submit" disabled={cargando} className={botonClases('marea')}>
        {cargando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
        {cargando ? textoCargando : texto}
      </button>
    </div>
  )
}

export function Separador() {
  return (
    <div className="my-7 flex items-center gap-4 text-sm text-pizarra">
      <span className="h-px flex-1 bg-linea" />o continúa con<span className="h-px flex-1 bg-linea" />
    </div>
  )
}

export function BotonGoogle({ onClick, deshabilitado }: { onClick: () => void; deshabilitado?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={deshabilitado} className={botonClases('contorno', 'w-full')}>
      <IconoGoogle className="size-5" />
      Continuar con Google
    </button>
  )
}

