import { useId, type ReactNode } from 'react'
import { formatoNumero, type Dato } from '@/lib/estadisticas'
import { cn } from '@/lib/utils'

/**
 * Gráficas del panel de administración, siguiendo la guía de visualización:
 * marcas delgadas (≤ 24 px) con el extremo redondeado, una sola tinta por
 * serie, valores en el extremo de cada barra, ejes y líneas casi invisibles,
 * descripción por foco/hover y siempre una vista en tabla.
 */

export function TarjetaGrafica({ titulo, descripcion, children, tabla }: { titulo: string; descripcion?: string; children: ReactNode; tabla?: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-linea bg-white p-5 sm:p-6">
      <h2 className="font-bold">{titulo}</h2>
      {descripcion && <p className="mt-0.5 text-sm text-pizarra">{descripcion}</p>}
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
export function BarrasHorizontales({ datos, color, sufijo = '', vacio }: { datos: Dato[]; color: string; sufijo?: string; vacio: string }) {
  const maximo = Math.max(1, ...datos.map((d) => d.valor))
  if (!datos.length) return <p className="py-6 text-center text-sm text-pizarra">{vacio}</p>
  return (
    <ul className="space-y-2.5">
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr]" title={`${d.etiqueta}: ${formatoNumero.format(d.valor)}${sufijo}`}>
          <span className="truncate text-sm text-pizarra">{d.etiqueta}</span>
          <span className="flex items-center gap-2">
            <span className="h-4 rounded-r-[4px]" style={{ width: `max(4px, ${(d.valor / maximo) * 85}%)`, background: color }} aria-hidden />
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
