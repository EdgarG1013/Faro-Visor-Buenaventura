/** Correo público para solicitudes sobre datos personales (variable VITE_CORREO_CONTACTO). */
export const CORREO_CONTACTO: string | null = (import.meta.env.VITE_CORREO_CONTACTO as string | undefined)?.trim() || null

/** Fecha de la versión vigente de las páginas legales. */
export const FECHA_LEGAL = '22 de diciembre de 2026'
