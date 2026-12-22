import { useMemo } from 'react'
import { LayoutPanel } from '@/components/panel/LayoutPanel'
import { useSesion } from '@/hooks/useSesion'
import { esSuperadmin } from '@/constants/roles'
import { configAdmin } from './navegacion'

/** Panel de administración y superadministración (las secciones dependen del rol). */
export function LayoutAdmin() {
  const { perfil } = useSesion()
  const esSuper = esSuperadmin(perfil)
  const config = useMemo(() => configAdmin(esSuper), [esSuper])
  return <LayoutPanel config={config} />
}
