/**
 * La URL con la que se abrió la app, guardada antes de que Supabase la lea y
 * la limpie (los enlaces de los correos traen ahí el token o el error, p. ej.
 * "el enlace venció").
 */
export const URL_INICIAL = typeof window === 'undefined' ? { ruta: '', hash: '', busqueda: '' } : { ruta: window.location.pathname, hash: window.location.hash, busqueda: window.location.search }
