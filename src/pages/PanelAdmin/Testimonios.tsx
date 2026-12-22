import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Eye, EyeOff, MessageSquareQuote, Search, Star, Trash2 } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { eliminarTestimonio, listarTodosTestimonios, publicarTestimonio } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import type { Testimonio } from '@/types/database'
import { formatearFecha } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

type Filtro = 'pendientes' | 'publicados' | 'todos'

export function Testimonios() {
  useSeo({ titulo: 'Testimonios' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarTodosTestimonios(), [])
  // Sin elección del usuario: por revisar si hay pendientes; si no, publicados
  const [elegido, setFiltro] = useState<Filtro | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const lista = useMemo(() => datos ?? [], [datos])
  const conteo = { pendientes: lista.filter((t) => !t.activo).length, publicados: lista.filter((t) => t.activo).length, todos: lista.length }
  const filtro: Filtro = elegido ?? (conteo.pendientes > 0 ? 'pendientes' : 'publicados')
  const q = busqueda.trim().toLowerCase()
  const visibles = lista
    .filter((t) => (filtro === 'pendientes' ? !t.activo : filtro === 'publicados' ? t.activo : true))
    .filter((t) => !q || [t.nombre_ciudadano, t.contenido_testimonio, t.cargo_ocupacion].some((x) => x?.toLowerCase().includes(q)))

  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina titulo="Testimonios" descripcion="Los comentarios que la ciudadanía deja al calificar. Solo los publicados aparecen en la página de inicio." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filtrar testimonios" className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {(['pendientes', 'publicados', 'todos'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              aria-pressed={filtro === f}
              className={cn('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold', filtro === f ? 'border-marea bg-marea text-white' : 'border-linea bg-white text-pizarra hover:text-marea')}
            >
              {{ pendientes: 'Por revisar', publicados: 'Publicados', todos: 'Todos' }[f]}
              {!cargando && <span className={cn('ml-1.5', filtro === f ? 'text-white/80' : 'text-pizarra/80')}>{conteo[f]}</span>}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-72">
          <span className="sr-only">Buscar testimonios</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre o contenido" className="h-11 w-full rounded-full border border-linea bg-white pr-4 pl-10 text-sm focus-visible:border-marea" />
        </label>
      </div>
      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar los testimonios." />
      ) : cargando ? (
        <Esqueleto className="h-80" />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={MessageSquareQuote}
          titulo={filtro === 'pendientes' && !q ? 'No hay testimonios por revisar' : 'No se encontraron testimonios'}
          texto={filtro === 'pendientes' && !q ? 'Cuando alguien califique un caso con comentario, aparecerá aquí para que decidas si se publica.' : 'Prueba con otra búsqueda o cambia el filtro.'}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibles.map((t) => (
            <li key={t.id}>
              <TarjetaTestimonio testimonio={t} alCambiar={() => void recargar()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TarjetaTestimonio({ testimonio: t, alCambiar }: { testimonio: Testimonio; alCambiar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const accion = async (hacer: () => Promise<void>, exito: string) => {
    setTrabajando(true)
    try {
      await hacer()
      toast.success(exito)
      alCambiar()
    } catch (err) {
      toast.error('No se pudo completar la acción', { description: mensajeDeError(err) })
      setTrabajando(false)
    }
  }

  return (
    <article className="flex h-full flex-col rounded-xl border border-linea bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold">{t.nombre_ciudadano}</p>
          <p className="text-sm text-pizarra">{[t.cargo_ocupacion, formatearFecha(t.fecha_creacion), t.caso_id].filter(Boolean).join(', ')}</p>
        </div>
        <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold', t.activo ? 'border-green-300 bg-green-100 text-green-800' : 'border-amber-300 bg-amber-100 text-amber-800')}>
          {t.activo ? 'Publicado' : 'Por revisar'}
        </span>
      </div>
      {t.puntuacion && (
        <p className="mt-2 flex gap-0.5" aria-label={`${t.puntuacion} de 5 estrellas`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} aria-hidden className={cn('size-4', i < t.puntuacion! ? 'fill-amber-400 text-amber-400' : 'text-linea')} />
          ))}
        </p>
      )}
      <p className="mt-2 flex-1">“{t.contenido_testimonio}”</p>
      <div className="mt-4">
        {confirmando ? (
          <div className="rounded-lg border border-senal/40 bg-senal-50 p-3 text-sm" role="alert">
            <p className="font-semibold text-senal-900">¿Eliminar este testimonio? No se puede deshacer.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setConfirmando(false)} className="rounded-full border-2 border-linea bg-white px-4 py-1.5 font-semibold">Cancelar</button>
              <button type="button" disabled={trabajando} onClick={() => void accion(() => eliminarTestimonio(t.id), 'Testimonio eliminado')} className="rounded-full bg-senal-700 px-4 py-1.5 font-semibold text-white hover:bg-senal-900 disabled:opacity-60">Sí, eliminar</button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={trabajando}
              onClick={() => void accion(() => publicarTestimonio(t.id, !t.activo), t.activo ? 'Testimonio oculto' : 'Testimonio publicado')}
              className={cn('inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60', t.activo ? 'border-2 border-linea text-marea hover:border-marea' : 'bg-marea text-white hover:bg-marea-800')}
            >
              {t.activo ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              {t.activo ? 'Ocultar de la página de inicio' : 'Publicar en la página de inicio'}
            </button>
            <button type="button" onClick={() => setConfirmando(true)} aria-label="Eliminar testimonio" className="ml-auto grid size-10 place-items-center rounded-full text-senal-700 hover:bg-senal-50">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
