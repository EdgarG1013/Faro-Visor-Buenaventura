import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { formatoNumero, type Dato } from '@/lib/estadisticas'
import { cn } from '@/lib/utils'

/**
 * Gráficas de los paneles (administración y entidad), siguiendo la guía de visualización:
 * marcas delgadas (≤ 24 px) con el extremo redondeado, una sola tinta por
 * serie, valores en el extremo de cada barra, ejes y líneas casi invisibles,
 * descripción por foco/hover y siempre una vista en tabla.
 */

export interface OpcionFormato<T extends string = string> {
  id: T
  etiqueta: string
  icono: LucideIcon
}

interface TarjetaGraficaProps<T extends string> {
  titulo: string
  descripcion?: string
  children: ReactNode
  tabla?: ReactNode
  /** Formatos disponibles (barras, torta, línea…); con dos o más se muestra el selector. */
  formatos?: OpcionFormato<T>[]
  formato?: T
  alCambiarFormato?: (formato: T) => void
}

export function TarjetaGrafica<T extends string>({ titulo, descripcion, children, tabla, formatos, formato, alCambiarFormato }: TarjetaGraficaProps<T>) {
  return (
    <section className="min-w-0 rounded-xl border border-linea bg-white p-5 break-inside-avoid sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-bold">{titulo}</h2>
          {descripcion && <p className="mt-0.5 text-sm text-pizarra">{descripcion}</p>}
        </div>
        {formatos && formatos.length > 1 && (
          <div role="group" aria-label={`Formato de "${titulo}"`} className="flex shrink-0 rounded-full border border-linea p-0.5 print:hidden">
            {formatos.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => alCambiarFormato?.(f.id)}
                aria-pressed={formato === f.id}
                title={f.etiqueta}
                className={cn('grid size-8 place-items-center rounded-full transition-colors', formato === f.id ? 'bg-marea text-white' : 'text-pizarra hover:bg-niebla hover:text-marea')}
              >
                <f.icono className="size-4" aria-hidden />
                <span className="sr-only">{f.etiqueta}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-5">{children}</div>
      {tabla && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold text-pacifico-700 hover:underline">Ver los datos en tabla</summary>
          <div className="mt-3 overflow-x-auto">{tabla}</div>
        </details>
      )}
    </section>
  )
}

export function TablaDatos({ datos, columnaValor, sufijo = '' }: { datos: Dato[]; columnaValor: string; sufijo?: string }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-linea text-pizarra">
          <th scope="col" className="py-1.5 font-semibold">Categoría</th>
          <th scope="col" className="py-1.5 text-right font-semibold">{columnaValor}</th>
        </tr>
      </thead>
      <tbody>
        {datos.map((d) => (
          <tr key={d.etiqueta} className="border-b border-linea/60 last:border-0">
            <th scope="row" className="py-1.5 font-normal">{d.etiqueta}</th>
            <td className="py-1.5 text-right tabular-nums">{formatoNumero.format(d.valor)}{sufijo}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Barras horizontales ordenadas: etiqueta a la izquierda, valor en el extremo de la barra. */
export function BarrasHorizontales({ datos, color, sufijo = '', vacio, colorPorDato = false }: { datos: Dato[]; color: string; sufijo?: string; vacio: string; /** Usa el color de cada dato (p. ej. los estados). */ colorPorDato?: boolean }) {
  const maximo = Math.max(1, ...datos.map((d) => d.valor))
  if (!datos.length) return <p className="py-6 text-center text-sm text-pizarra">{vacio}</p>
  return (
    <ul className="space-y-2.5">
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr]" title={`${d.etiqueta}: ${formatoNumero.format(d.valor)}${sufijo}`}>
          <span className="truncate text-sm text-pizarra">{d.etiqueta}</span>
          <span className="flex items-center gap-2">
            <span className="h-4 rounded-r-[4px]" style={{ width: `max(4px, ${(d.valor / maximo) * 85}%)`, background: colorPorDato ? (d.color ?? color) : color }} aria-hidden />
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {formatoNumero.format(d.valor)}
              {sufijo}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Columnas por periodo con el valor sobre cada columna y una línea base fina. */
export function Columnas({ datos, color, etiquetaValor }: { datos: Dato[]; color: string; etiquetaValor: string }) {
  const maximo = Math.max(1, ...datos.map((d) => d.valor))
  return (
    <div>
      <ul className="flex h-44 items-end gap-2 border-b border-linea" aria-label={etiquetaValor}>
        {datos.map((d) => (
          <li key={d.etiqueta} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${d.etiqueta}: ${d.valor} ${etiquetaValor}`} tabIndex={0}>
            <span className="mb-1 text-sm font-semibold tabular-nums">{d.valor}</span>
            <span
              className="w-full max-w-6 rounded-t-[4px] transition-opacity group-hover:opacity-85 group-focus-visible:opacity-85"
              style={{ height: `${Math.max(d.valor ? 4 : 0, (d.valor / maximo) * 100)}%`, background: color }}
              aria-hidden
            />
            <span className="sr-only">{`${d.etiqueta}: ${d.valor}`}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2" aria-hidden>
        {datos.map((d) => (
          <span key={d.etiqueta} className="min-w-0 flex-1 overflow-hidden text-center text-[0.6875rem] leading-tight whitespace-pre-line text-pizarra sm:text-xs">{d.eje ?? d.etiqueta}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * Barra segmentada alta: un total dividido en partes. Cada parte muestra su
 * cantidad dentro si cabe; la leyenda nombra las partes en el mismo orden.
 */
export function BarraSegmentada({ partes, nombre }: { partes: (Dato & { color: string })[]; nombre: string }) {
  const id = useId()
  const total = partes.reduce((s, p) => s + p.valor, 0)
  if (!total) return <p className="py-4 text-center text-sm text-pizarra">Aún no hay casos.</p>
  return (
    <div>
      <div role="img" aria-labelledby={id} className="flex h-7 gap-0.5 overflow-hidden rounded-[4px]">
        {partes
          .filter((p) => p.valor > 0)
          .map((p) => {
            const porcentaje = (p.valor / total) * 100
            return (
              <span
                key={p.etiqueta}
                title={`${p.etiqueta}: ${p.valor} (${Math.round(porcentaje)}%)`}
                className={cn('grid place-items-center rounded-[4px] text-xs font-bold text-hondo first:rounded-l-[4px] last:rounded-r-[4px]')}
                style={{ width: `${porcentaje}%`, background: p.color }}
              >
                {porcentaje >= 9 && p.valor}
              </span>
            )
          })}
      </div>
      <p id={id} className="sr-only">
        {nombre}: {partes.map((p) => `${p.etiqueta} ${p.valor}`).join(', ')}.
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm" aria-hidden>
        {partes.map((p) => (
          <li key={p.etiqueta} className="inline-flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} />
            {p.etiqueta}
            <span className="font-semibold">{p.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Ficha de dato: etiqueta, valor y una nota opcional. */
export function FichaDato({ etiqueta, valor, nota }: { etiqueta: string; valor: ReactNode; nota?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-linea bg-white p-4 sm:p-5">
      <p className="text-sm text-pizarra">{etiqueta}</p>
      <p className="mt-1 text-2xl font-bold">{valor}</p>
      {nota && <p className="mt-0.5 text-xs text-pizarra">{nota}</p>}
    </div>
  )
}

/** Tamaño de un elemento, actualizado al cambiar (para dibujar en SVG a escala real). */
function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [ancho, setAncho] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observador = new ResizeObserver(([entrada]) => setAncho(entrada.contentRect.width))
    observador.observe(el)
    setAncho(el.getBoundingClientRect().width)
    return () => observador.disconnect()
  }, [])
  return [ref, ancho] as const
}

function sector(a0: number, a1: number, exterior: number, interior: number, c: number) {
  const punto = (a: number, radio: number) => `${c + radio * Math.cos(a)} ${c + radio * Math.sin(a)}`
  const grande = a1 - a0 > Math.PI ? 1 : 0
  return `M${punto(a0, exterior)}A${exterior} ${exterior} 0 ${grande} 1 ${punto(a1, exterior)}L${punto(a1, interior)}A${interior} ${interior} 0 ${grande} 0 ${punto(a0, interior)}Z`
}

/**
 * Torta (dona) para partes de un total: separación de 2 px entre partes,
 * leyenda con cantidad y porcentaje (la identidad nunca depende solo del
 * color) y el total en el centro; al pasar el cursor o enfocar una parte, el
 * centro muestra su dato.
 */
export function Dona({ partes, nombre, unidad = 'casos', sufijo = '' }: { partes: (Dato & { color: string })[]; nombre: string; unidad?: string; sufijo?: string }) {
  const id = useId()
  const [activa, setActiva] = useState<number | null>(null)
  const visibles = partes.filter((p) => p.valor > 0)
  const total = visibles.reduce((s, p) => s + p.valor, 0)
  if (!total) return <p className="py-6 text-center text-sm text-pizarra">Aún no hay casos.</p>

  const TAM = 180
  const C = TAM / 2
  // Ángulo de inicio de cada parte: la suma de las anteriores
  const arcos = visibles.map((p, i) => {
    const previo = visibles.slice(0, i).reduce((s, q) => s + q.valor, 0)
    const a0 = -Math.PI / 2 + (previo / total) * Math.PI * 2
    return { ...p, a0, a1: a0 + (p.valor / total) * Math.PI * 2 }
  })
  const enfoque = activa !== null ? visibles[activa] : null
  const porcentaje = (v: number) => `${Math.round((v / total) * 100)}%`

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
      <div className="relative size-44 shrink-0">
        <svg viewBox={`0 0 ${TAM} ${TAM}`} className="size-full" role="img" aria-labelledby={id} onPointerLeave={() => setActiva(null)}>
          {arcos.length === 1 ? (
            <circle cx={C} cy={C} r={73} fill="none" stroke={arcos[0].color} strokeWidth={30} />
          ) : (
            arcos.map((a, i) => (
              <path
                key={a.etiqueta}
                d={sector(a.a0, a.a1, 88, 58, C)}
                fill={a.color}
                stroke="#fff"
                strokeWidth={2}
                strokeLinejoin="round"
                tabIndex={0}
                aria-label={`${a.etiqueta}: ${formatoNumero.format(a.valor)}${sufijo} (${porcentaje(a.valor)})`}
                onPointerEnter={() => setActiva(i)}
                onFocus={() => setActiva(i)}
                onBlur={() => setActiva(null)}
                className="cursor-default transition-opacity duration-150 outline-none focus-visible:stroke-marea"
                style={{ opacity: activa === null || activa === i ? 1 : 0.35 }}
              />
            ))
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center" aria-hidden>
          <div className="max-w-24">
            <p className="text-2xl leading-none font-bold tabular-nums">{enfoque ? porcentaje(enfoque.valor) : `${formatoNumero.format(total)}${sufijo}`}</p>
            <p className="mt-1 text-xs leading-tight text-pizarra">{enfoque ? enfoque.etiqueta : unidad}</p>
          </div>
        </div>
      </div>
      <p id={id} className="sr-only">
        {nombre}: {visibles.map((p) => `${p.etiqueta} ${formatoNumero.format(p.valor)}${sufijo} (${porcentaje(p.valor)})`).join(', ')}.
      </p>
      <ul className="w-full min-w-0 space-y-1.5 text-sm sm:max-w-sm sm:flex-1" aria-hidden>
        {visibles.map((p, i) => (
          <li
            key={p.etiqueta}
            onPointerEnter={() => setActiva(i)}
            onPointerLeave={() => setActiva(null)}
            className={cn('grid grid-cols-[auto_minmax(0,1fr)_auto_3rem] items-center gap-2 rounded-md px-1.5 py-1 transition-colors', activa === i && 'bg-niebla')}
          >
            <span className="size-2.5 rounded-full" style={{ background: p.color }} />
            <span className="truncate">{p.etiqueta}</span>
            <span className="font-semibold tabular-nums">{formatoNumero.format(p.valor)}{sufijo}</span>
            <span className="text-right text-pizarra tabular-nums">{porcentaje(p.valor)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Línea con área para una serie en el tiempo. Mira de cruz al pasar el cursor
 * (o con las flechas del teclado) con el dato del mes; el valor más alto va
 * rotulado.
 */
export function Linea({ datos, color, etiquetaValor }: { datos: Dato[]; color: string; etiquetaValor: string }) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const [activa, setActiva] = useState<number | null>(null)
  // Margen superior con espacio para el globo del dato
  const ALTO = 196
  const M = { arriba: 42, abajo: 6, lados: 10 }
  const n = datos.length
  const maximo = Math.max(1, ...datos.map((d) => d.valor))
  const paso = n > 1 ? (ancho - M.lados * 2) / (n - 1) : 0
  const x = (i: number) => (n > 1 ? M.lados + i * paso : ancho / 2)
  const y = (v: number) => M.arriba + (1 - v / maximo) * (ALTO - M.arriba - M.abajo)
  const linea = datos.map((d, i) => `${i ? 'L' : 'M'}${x(i)} ${y(d.valor)}`).join('')
  const area = `${linea}L${x(n - 1)} ${ALTO - M.abajo}L${x(0)} ${ALTO - M.abajo}Z`
  const indiceMaximo = datos.findIndex((d) => d.valor === maximo)
  // Con muchos meses, el eje muestra uno de cada `salto`
  const salto = Math.max(1, Math.ceil(n / Math.max(4, Math.floor(ancho / 44))))

  const alMover = (clientX: number, izquierda: number) => {
    if (!paso) return setActiva(0)
    setActiva(Math.min(n - 1, Math.max(0, Math.round((clientX - izquierda - M.lados) / paso))))
  }
  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      setActiva((a) => Math.min(n - 1, Math.max(0, (a ?? (e.key === 'ArrowRight' ? -1 : n)) + (e.key === 'ArrowRight' ? 1 : -1))))
    }
  }
  const dato = activa !== null ? datos[activa] : null

  return (
    <div>
      <div ref={ref} className="relative" style={{ height: ALTO }}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={ALTO}
            className="block overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-marea focus-visible:ring-offset-4"
            tabIndex={0}
            role="img"
            aria-label={`${etiquetaValor} por mes: ${datos.map((d) => `${d.etiqueta} ${d.valor}`).join(', ')}. Usa las flechas para recorrer los meses.`}
            onPointerMove={(e) => alMover(e.clientX, e.currentTarget.getBoundingClientRect().left)}
            onPointerLeave={() => setActiva(null)}
            onKeyDown={alTeclear}
            onBlur={() => setActiva(null)}
          >
            <line x1={0} x2={ancho} y1={ALTO - M.abajo} y2={ALTO - M.abajo} stroke="var(--color-linea)" />
            <path d={area} fill={color} opacity={0.1} />
            <path d={linea} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {activa === null && indiceMaximo >= 0 && (
              <text x={x(indiceMaximo)} y={y(maximo) - 9} textAnchor="middle" className="fill-marea text-sm font-semibold">{maximo}</text>
            )}
            {dato && activa !== null && (
              <>
                <line x1={x(activa)} x2={x(activa)} y1={M.arriba - 8} y2={ALTO - M.abajo} stroke="var(--color-pizarra)" strokeDasharray="3 3" opacity={0.6} />
                <circle cx={x(activa)} cy={y(dato.valor)} r={5} fill={color} stroke="#fff" strokeWidth={2} />
              </>
            )}
          </svg>
        )}
        {dato && activa !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-lg bg-hondo px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg"
            style={{ left: Math.min(Math.max(x(activa), 70), ancho - 70), transform: 'translateX(-50%)' }}
            role="status"
          >
            <span className="font-semibold">{dato.etiqueta}</span>: {dato.valor} {etiquetaValor}
          </div>
        )}
      </div>
      <div className="relative mt-2 h-7" aria-hidden>
        {ancho > 0 &&
          datos.map((d, i) =>
            i % salto === 0 || i === n - 1 ? (
              <span key={d.etiqueta} className="absolute -translate-x-1/2 text-center text-[0.6875rem] leading-tight whitespace-pre text-pizarra sm:text-xs" style={{ left: x(i) }}>
                {d.eje ?? d.etiqueta}
              </span>
            ) : null,
          )}
      </div>
    </div>
  )
}
