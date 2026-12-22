import { useId, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

const claseInput =
  'h-12 w-full rounded-xl border border-linea bg-white px-4 text-base text-marea placeholder:text-pizarra/80 transition-colors hover:border-pizarra/50 focus-visible:border-marea focus-visible:outline-offset-1 aria-[invalid=true]:border-senal'

interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string
  error?: string
}

/** Campo con etiqueta visible y mensaje de error asociado para lectores de pantalla. */
export function CampoTexto({ etiqueta, error, className, id, ...props }: CampoTextoProps) {
  const idGenerado = useId()
  const idCampo = id ?? idGenerado
  const idError = `${idCampo}-error`
  return (
    <div className={className}>
      <label htmlFor={idCampo} className="block font-semibold">
        {etiqueta}
      </label>
      <input
        id={idCampo}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? idError : undefined}
        className={cn(claseInput, 'mt-2')}
        {...props}
      />
      {error && (
        <p id={idError} className="mt-1.5 text-sm text-senal-700">
          {error}
        </p>
      )}
    </div>
  )
}

/** Campo de contraseña con botón para mostrarla u ocultarla. */
export function CampoContrasena({ etiqueta, error, className, id, ...props }: CampoTextoProps) {
  const [visible, setVisible] = useState(false)
  const idGenerado = useId()
  const idCampo = id ?? idGenerado
  const idError = `${idCampo}-error`
  return (
    <div className={className}>
      <label htmlFor={idCampo} className="block font-semibold">
        {etiqueta}
      </label>
      <div className="relative mt-2">
        <input
          id={idCampo}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? idError : undefined}
          className={cn(claseInput, 'pr-13')}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-pizarra hover:text-marea"
        >
          {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
      {error && (
        <p id={idError} className="mt-1.5 text-sm text-senal-700">
          {error}
        </p>
      )}
    </div>
  )
}
