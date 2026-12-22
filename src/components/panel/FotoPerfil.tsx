import { useId, useState } from 'react'
import { toast } from 'sonner'
import { Camera, LoaderCircle, Trash2 } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { cambiarFotoPerfil, quitarFotoPerfil } from '@/api/usuarioService'
import { mensajeDeError } from '@/api/authService'
import { ErrorFoto, prepararFotoPerfil } from '@/lib/imagen'
import { formatearTamano } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { Avatar } from './Avatar'

const MAXIMO_BYTES = 15 * 1024 * 1024

/**
 * Foto de perfil editable: tocar la foto o "Cambiar foto" abre la cámara o la
 * galería; la imagen se recorta y se reduce antes de subirla.
 */
export function FotoPerfil() {
  const id = useId()
  const { perfil, actualizarPerfilLocal } = useSesion()
  const [estado, setEstado] = useState<'libre' | 'subiendo' | 'quitando'>('libre')
  if (!perfil) return null
  const ocupado = estado !== 'libre'

  const subir = async (archivo: File | undefined) => {
    if (!archivo) return
    if (!archivo.type.startsWith('image/')) return toast.error('Elige una imagen', { description: 'La foto de perfil debe ser JPG, PNG o WEBP.' })
    if (archivo.size > MAXIMO_BYTES) return toast.error('La foto es muy pesada', { description: `Pesa ${formatearTamano(archivo.size)}; el máximo es ${formatearTamano(MAXIMO_BYTES)}.` })
    setEstado('subiendo')
    try {
      const lista = await prepararFotoPerfil(archivo)
      actualizarPerfilLocal(await cambiarFotoPerfil(perfil, lista))
      toast.success('Foto de perfil actualizada')
    } catch (error) {
      toast.error('No pudimos cambiar tu foto', { description: error instanceof ErrorFoto ? error.message : mensajeDeError(error) })
    } finally {
      setEstado('libre')
    }
  }

  const quitar = async () => {
    setEstado('quitando')
    try {
      actualizarPerfilLocal(await quitarFotoPerfil(perfil))
      toast.success('Foto de perfil quitada')
    } catch (error) {
      toast.error('No pudimos quitar tu foto', { description: mensajeDeError(error) })
    } finally {
      setEstado('libre')
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="peer sr-only"
        disabled={ocupado}
        onChange={(e) => {
          void subir(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {/* La foto también es un atajo para cambiarla */}
      <label htmlFor={id} className={cn('group relative shrink-0 cursor-pointer rounded-full peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-marea', ocupado && 'cursor-wait')}>
        <span className="sr-only">Cambiar foto de perfil</span>
        <Avatar perfil={perfil} className="size-24 text-3xl" />
        <span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full bg-marea text-white ring-4 ring-white transition-colors group-hover:bg-marea-800" aria-hidden>
          <Camera className="size-4" />
        </span>
        {ocupado && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-hondo/60 text-white" aria-hidden>
            <LoaderCircle className="size-7 animate-spin motion-reduce:animate-none" />
          </span>
        )}
      </label>
      <div className="flex flex-wrap justify-center gap-2 sm:justify-start" aria-live="polite">
        <label htmlFor={id} className={cn('inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-marea/25 px-4 py-2 text-sm font-semibold hover:border-marea', ocupado && 'pointer-events-none opacity-60')}>
          <Camera className="size-4" aria-hidden />
          {estado === 'subiendo' ? 'Subiendo…' : perfil.foto_perfil ? 'Cambiar foto' : 'Subir foto'}
        </label>
        {perfil.foto_perfil && (
          <button type="button" onClick={() => void quitar()} disabled={ocupado} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-senal-700 hover:bg-senal-50 disabled:opacity-60">
            <Trash2 className="size-4" aria-hidden />
            {estado === 'quitando' ? 'Quitando…' : 'Quitar foto'}
          </button>
        )}
      </div>
    </div>
  )
}
