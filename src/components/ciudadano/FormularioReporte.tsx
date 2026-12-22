import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { LoaderCircle, Sparkles } from 'lucide-react'
import { CATEGORIAS } from '@/constants/reportes'
import { clasificarReporte, entidadSugerida } from '@/lib/clasificarReporte'
import { botonClases } from '@/components/ui/boton'
import { SelectorUbicacion, type Coordenadas } from '@/components/mapa/SelectorUbicacion'
import type { DatosReporte } from '@/api/reporteService'
import { SubidaEvidencias } from './SubidaEvidencias'

const claseCampo =
  'w-full rounded-xl border border-linea bg-white px-4 text-base text-marea placeholder:text-pizarra/80 hover:border-pizarra/50 focus-visible:border-marea aria-[invalid=true]:border-senal'

type Errores = Partial<Record<'titulo' | 'descripcion' | 'direccion', string>>

interface FormularioReporteProps {
  inicial?: Partial<DatosReporte>
  textoEnviar: string
  textoEnviando: string
  enviando: boolean
  /** Contenido extra en la sección de evidencias (p. ej. las ya subidas al editar). */
  evidenciasExistentes?: ReactNode
  cantidadExistentes?: number
  alEnviar: (datos: DatosReporte, archivos: File[]) => void
  alCancelar: () => void
}

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-linea bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold">{titulo}</h2>
      {descripcion && <p className="mt-0.5 text-sm text-pizarra">{descripcion}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

/** Formulario para crear o editar un reporte: qué pasa, dónde y evidencias. */
export function FormularioReporte({
  inicial,
  textoEnviar,
  textoEnviando,
  enviando,
  evidenciasExistentes,
  cantidadExistentes = 0,
  alEnviar,
  alCancelar,
}: FormularioReporteProps) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '')
  // Vacío = usar la categoría detectada automáticamente
  const [categoriaElegida, setCategoriaElegida] = useState(inicial?.categoria ?? '')
  const [direccion, setDireccion] = useState(inicial?.direccion ?? '')
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(
    inicial?.lat != null && inicial?.lng != null ? { lat: inicial.lat, lng: inicial.lng } : null,
  )
  const [archivos, setArchivos] = useState<File[]>([])
  const [errores, setErrores] = useState<Errores>({})

  const detectada = useMemo(() => (titulo.trim() || descripcion.trim() ? clasificarReporte(titulo, descripcion) : ''), [titulo, descripcion])
  const categoria = categoriaElegida || detectada || 'Otros Problemas'

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos: Errores = {}
    if (titulo.trim().length < 5) nuevos.titulo = 'Escribe un título corto que diga qué pasa (al menos 5 letras).'
    if (descripcion.trim().length < 10) nuevos.descripcion = 'Cuenta un poco más: qué ves, desde cuándo y a quién afecta.'
    if (!direccion.trim()) nuevos.direccion = 'Escribe la dirección o una referencia del lugar (o marca el punto en el mapa).'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      e.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    alEnviar(
      { titulo: titulo.trim(), descripcion: descripcion.trim(), categoria, direccion: direccion.trim(), lat: coordenadas?.lat ?? null, lng: coordenadas?.lng ?? null },
      archivos,
    )
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <Seccion titulo="¿Qué pasa?" descripcion="Con un título claro la entidad entiende el problema de un vistazo.">
        <div>
          <label htmlFor="titulo" className="block font-semibold">Título</label>
          <input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={120}
            placeholder="Ej.: Poste de luz apagado frente al colegio"
            aria-invalid={Boolean(errores.titulo)}
            aria-describedby={errores.titulo ? 'titulo-error' : undefined}
            className={`${claseCampo} mt-2 h-12`}
          />
          {errores.titulo && <p id="titulo-error" className="mt-1.5 text-sm text-senal-700">{errores.titulo}</p>}
        </div>
        <div>
          <label htmlFor="descripcion" className="block font-semibold">Descripción</label>
          <textarea
            id="descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Ej.: Lleva una semana apagado y de noche la cuadra queda a oscuras."
            aria-invalid={Boolean(errores.descripcion)}
            aria-describedby={errores.descripcion ? 'descripcion-error' : undefined}
            className={`${claseCampo} mt-2 py-3`}
          />
          {errores.descripcion && <p id="descripcion-error" className="mt-1.5 text-sm text-senal-700">{errores.descripcion}</p>}
        </div>
        <div>
          <label htmlFor="categoria" className="block font-semibold">Categoría</label>
          <select id="categoria" value={categoriaElegida} onChange={(e) => setCategoriaElegida(e.target.value)} className={`${claseCampo} mt-2 h-12`}>
            <option value="">{detectada ? `Automática: ${CATEGORIAS.find((c) => c.valor === detectada)?.nombre}` : 'Automática (según lo que escribas)'}</option>
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={c.valor}>{c.nombre}</option>
            ))}
          </select>
          {(detectada || categoriaElegida) && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-pacifico-700">
              <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>Normalmente lo atiende: {entidadSugerida(categoria)}. La administración confirma la asignación.</span>
            </p>
          )}
        </div>
      </Seccion>

      <Seccion titulo="¿Dónde?" descripcion="Marca el punto exacto para que la entidad llegue sin perderse.">
        <SelectorUbicacion
          valor={coordenadas}
          alCambiar={(c, sugerida) => {
            setCoordenadas(c)
            // Solo se sugiere la dirección si el campo está vacío o vino de una sugerencia anterior
            if (sugerida && (!direccion.trim() || direccion.endsWith(', Buenaventura'))) setDireccion(sugerida)
          }}
        />
        <div>
          <label htmlFor="direccion" className="block font-semibold">Dirección o referencia</label>
          <input
            id="direccion"
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            maxLength={200}
            autoComplete="street-address"
            placeholder="Ej.: Calle 6 con carrera 5, barrio Lleras"
            aria-invalid={Boolean(errores.direccion)}
            aria-describedby={errores.direccion ? 'direccion-error' : undefined}
            className={`${claseCampo} mt-2 h-12`}
          />
          {errores.direccion && <p id="direccion-error" className="mt-1.5 text-sm text-senal-700">{errores.direccion}</p>}
        </div>
      </Seccion>

      <Seccion titulo="Evidencias" descripcion="Opcional, pero una foto ayuda mucho a que lo atiendan rápido.">
        {evidenciasExistentes}
        <SubidaEvidencias archivos={archivos} alCambiar={setArchivos} existentes={cantidadExistentes} />
      </Seccion>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={alCancelar} className={botonClases('contorno')}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className={botonClases('marea', 'sm:min-w-48')}>
          {enviando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
          {enviando ? textoEnviando : textoEnviar}
        </button>
      </div>
    </form>
  )
}
