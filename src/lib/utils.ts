import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Une clases de Tailwind resolviendo conflictos (p. ej. `px-4` contra `px-6`). */
export function cn(...entradas: ClassValue[]) {
  return twMerge(clsx(entradas))
}
