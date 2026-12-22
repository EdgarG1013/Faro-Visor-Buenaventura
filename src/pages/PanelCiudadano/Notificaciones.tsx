import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import { toast } from 'sonner'
import { Bell, CheckCheck, MessageSquare, RefreshCw, Send } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { listarNotificaciones, marcarLeida, marcarTodasLeidas } from '@/api/notificacionService'
import { mensajeDeError } from '@/api/authService'
import type { Notificacion, TipoNotificacion } from '@/types/database'
import { haceCuanto } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { botonClases } from '@/components/ui/boton'
import type { ContextoPanel } from '@/components/panel/LayoutPanel'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

const ICONO: Record<TipoNotificacion, typeof Bell> = {
  cambio_estado: RefreshCw,
  nueva_respuesta: MessageSquare,
  asignacion: Send,
  mensaje_sistema: Bell,
}

export function Notificaciones() {
  useSeo({ titulo: 'Notificaciones' })
  const { usuario, perfil } = useSesion()
  const { recargarNoLeidas } = useOutletContext<ContextoPanel>()
  const navegar = useNavigate()
  const { datos, cargando, error, recargar } = useConsulta(() => listarNotificaciones(usuario!.id), [usuario!.id])
  const [marcando, setMarcando] = useState(false)

  const lista = datos ?? []
  const sinLeer = lista.filter((n) => !n.leida).length

  const abrir = async (n: Notificacion) => {
    if (!n.leida) {
      try {
        await marcarLeida(n.id_notificacion)
        recargarNoLeidas()
      } catch {
        // Marcar como leída no debe impedir abrir el reporte
      }
    }
    const base = perfil?.rol === 'entidad' ? '/panel/entidad/casos' : '/panel/reportes'
    if (n.id_reporte) navegar(`${base}/${n.id_reporte}${n.tipo === 'nueva_respuesta' ? '?pestana=respuestas' : ''}`)
    else void recargar()
  }

  const leerTodas = async () => {
    setMarcando(true)
    try {
      await marcarTodasLeidas(usuario!.id)
      await recargar()
      recargarNoLeidas()
    } catch (e) {
      toast.error('No pudimos marcar las notificaciones', { description: mensajeDeError(e) })
    } finally {
      setMarcando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Notificaciones"
        descripcion={sinLeer ? `Tienes ${sinLeer} sin leer.` : 'Cambios de estado y respuestas de tus reportes.'}
        acciones={
          sinLeer > 0 && (
            <button type="button" onClick={() => void leerTodas()} disabled={marcando} className={botonClases('contorno', 'py-2 text-sm')}>
              <CheckCheck className="size-4" aria-hidden />
              Marcar todas como leídas
            </button>
          )
        }
      />

      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar tus notificaciones." />
      ) : cargando ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Esqueleto key={i} className="h-20" />
          ))}
        </div>
      ) : lista.length === 0 ? (
        <EstadoVacio icono={Bell} titulo="No tienes notificaciones" texto="Cuando uno de tus reportes cambie de estado o reciba respuesta, te avisaremos aquí y por correo." />
      ) : (
        <ul className="divide-y divide-linea overflow-hidden rounded-xl border border-linea bg-white">
          {lista.map((n) => {
            const Icono = ICONO[n.tipo] ?? Bell
            return (
              <li key={n.id_notificacion}>
                <button
                  type="button"
                  onClick={() => void abrir(n)}
                  className={cn('flex w-full items-start gap-4 p-4 text-left transition-colors hover:bg-niebla/60 sm:p-5', !n.leida && 'bg-pacifico-50/60')}
                >
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', n.leida ? 'bg-niebla text-pizarra' : 'bg-marea text-white')}>
                    <Icono className="size-5" strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span className={cn('font-semibold', !n.leida && 'font-bold')}>{n.titulo}</span>
                      <span className="shrink-0 text-xs text-pizarra">{haceCuanto(n.fecha_creacion)}</span>
                    </span>
                    <span className="mt-1 block text-sm text-pizarra">{n.mensaje}</span>
                    {!n.leida && <span className="sr-only">Sin leer.</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
