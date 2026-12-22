import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import logoColor from '@/assets/marca/faro-visor-color.svg'
import logoNegativo from '@/assets/marca/faro-visor-negativo.svg'

const VARIANTES = {
  /** Sobre fondos claros. */
  color: logoColor,
  /** Sobre fondos azules: textos blancos, haces y olas en color. */
  negativo: logoNegativo,
}

interface LogoProps {
  variante?: keyof typeof VARIANTES
  /** `diferida` para logos lejos del primer pantallazo (p. ej. el pie de página). */
  carga?: 'inmediata' | 'diferida'
  className?: string
}

/** Logo completo de Faro Visor Buenaventura; siempre enlaza al inicio. */
export function Logo({ variante = 'color', carga = 'inmediata', className }: LogoProps) {
  return (
    <Link to="/" className={cn('inline-flex shrink-0', className)}>
      <img
        src={VARIANTES[variante]}
        alt="Faro Visor Buenaventura, ir al inicio"
        className="h-full w-auto"
        width={1369}
        height={640}
        loading={carga === 'diferida' ? 'lazy' : 'eager'}
        decoding="async"
      />
    </Link>
  )
}
