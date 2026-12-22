import { Link } from 'react-router'
import { ClipboardList, Inbox } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { contarUsuarios, listarCasos } from '@/api/adminService'
import { porGrupo, resumen } from '@/lib/estadisticas'
import { botonClases } from '@/components/ui/boton'
import { TarjetaReporte } from '@/components/ciudadano/TarjetaReporte'
import { BarraSegmentada, FichaDato, TarjetaGrafica } from '@/components/estadisticas/Graficas'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

export function InicioAdmin() {
  useSeo({ titulo: 'Panel de administración' })
  const { perfil } = useSesion()
  const casos = useConsulta(() => listarCasos(), [])
  const usuarios = useConsulta(() => contarUsuarios(), [])

  const lista = casos.datos ?? []
  const r = resumen(lista)
  // Lo que requiere acción de la administración: registrados sin entidad asignada
  const porRevisar = lista.filter((c) => c.estado === 'registrado' && !c.id_entidad_asignada)

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="hidden font-display text-2xl font-bold md:block">Hola, {perfil?.nombre}</h1>
        <p className="font-display text-2xl font-bold md:hidden">Hola, {perfil?.nombre}</p>
        <p className="mt-1 text-pizarra">Así va la atención de los reportes de Buenaventura.</p>
      </div>

      {casos.error ? (
        <ErrorCarga alReintentar={() => void casos.recargar()} texto="No pudimos cargar los casos." />
      ) : (
        <>
          <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {casos.cargando ? (
              [0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24" />)
            ) : (
              <>
                <FichaDato etiqueta="Usuarios registrados" valor={usuarios.datos ?? '—'} />
                <FichaDato etiqueta="Reportes de hoy" valor={r.hoy} nota="Casos creados hoy" />
                <FichaDato etiqueta="Casos resueltos" valor={r.resueltos} nota={`de ${r.total} en total`} />
                <FichaDato etiqueta="Pendientes" valor={r.pendientes} nota="Requieren atención" />
              </>
            )}
          </section>

          <div className="mt-6">
            <TarjetaGrafica titulo="Distribución de casos" descripcion="Estado actual de todos los casos.">
              {casos.cargando ? <Esqueleto className="h-16" /> : <BarraSegmentada partes={porGrupo(lista)} nombre="Distribución de casos por estado" />}
            </TarjetaGrafica>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Por revisar y asignar</h2>
                {porRevisar.length > 0 && (
                  <Link to="/panel/admin/casos?estado=registrado&entidad=sin" className="text-sm font-semibold text-pacifico-700 hover:underline">
                    Ver los {porRevisar.length}
                  </Link>
                )}
              </div>
              {casos.cargando ? (
                <Esqueleto className="h-48" />
              ) : porRevisar.length === 0 ? (
                <p className="flex items-center gap-3 rounded-xl border border-dashed border-linea bg-white p-5 text-sm text-pizarra">
                  <Inbox className="size-5 shrink-0" aria-hidden />
                  No hay reportes nuevos sin asignar. Todo al día.
                </p>
              ) : (
                <ul className="space-y-2">
                  {porRevisar.slice(0, 4).map((c) => (
                    <li key={c.id_reporte}>
                      <TarjetaReporte reporte={c} ruta={`/panel/admin/casos/${c.id_reporte}`} aviso="Sin entidad asignada" />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Actividad reciente</h2>
                <Link to="/panel/admin/casos" className="text-sm font-semibold text-pacifico-700 hover:underline">Ver todos</Link>
              </div>
              {casos.cargando ? (
                <Esqueleto className="h-48" />
              ) : lista.length === 0 ? (
                <p className="rounded-xl border border-dashed border-linea bg-white p-5 text-sm text-pizarra">Aún no hay casos registrados.</p>
              ) : (
                <ul className="space-y-2">
                  {lista.slice(0, 4).map((c) => (
                    <li key={c.id_reporte}>
                      <TarjetaReporte reporte={c} ruta={`/panel/admin/casos/${c.id_reporte}`} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="mt-6 flex justify-center md:hidden">
            <Link to="/panel/admin/casos" className={botonClases('marea')}>
              <ClipboardList className="size-5" aria-hidden />
              Gestionar casos
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
