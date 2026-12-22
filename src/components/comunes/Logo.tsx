import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import logo from '@/assets/logo-faro-visor.webp'

interface LogoProps {
  className?: string
}

/** Logo completo de Faro Visor Buenaventura; siempre enlaza al inicio. */
export function Logo({ className }: LogoProps) {
  return (
    <Link to="/" className={cn('inline-flex shrink-0', className)}>
      <img src={logo} alt="Faro Visor Buenaventura, ir al inicio" className="h-full w-auto" width={1307} height={581} />
    </Link>
  )
}
