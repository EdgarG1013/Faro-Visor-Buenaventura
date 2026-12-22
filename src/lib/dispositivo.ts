/** "Chrome · Windows", "Safari · iPhone"… a partir del user agent (solo para mostrar). */
export function describirDispositivo(agente: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''): string {
  if (!agente) return 'Desconocido'
  // Si ya viene descrito (lo guardó esta misma función), se respeta
  if (agente.includes(' · ')) return agente
  const navegador = /Edg\//.test(agente)
    ? 'Edge'
    : /OPR\/|Opera/.test(agente)
      ? 'Opera'
      : /SamsungBrowser/.test(agente)
        ? 'Samsung Internet'
        : /Firefox\//.test(agente)
          ? 'Firefox'
          : /Chrome\//.test(agente)
            ? 'Chrome'
            : /Safari\//.test(agente)
              ? 'Safari'
              : 'Navegador'
  const sistema = /iPhone/.test(agente)
    ? 'iPhone'
    : /iPad/.test(agente)
      ? 'iPad'
      : /Android/.test(agente)
        ? 'Android'
        : /Windows/.test(agente)
          ? 'Windows'
          : /Mac OS X|Macintosh/.test(agente)
            ? 'Mac'
            : /Linux/.test(agente)
              ? 'Linux'
              : 'otro sistema'
  return `${navegador} · ${sistema}`
}
