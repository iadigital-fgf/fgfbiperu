// Formatos de números, fechas y horas para toda la app (es-AR: punto de miles, DD/MM/AAAA).
// Con "es-PE" los miles saldrían con coma (38,934) y con "es-ES" el 1234 no llevaría punto.

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const porcentaje = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 1 })
const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })

/** 38934 → "38.934" */
export function formatearNumero(valor: number): string {
  return numero.format(valor)
}

/** 0.6904 → "69 %" (con un decimal si hace falta: "4,5 %"). */
export function formatearPorcentaje(proporcion: number): string {
  return porcentaje.format(proporcion)
}

/** 38934 → "38.934 kg" */
export function formatearKilos(valor: number): string {
  return `${numero.format(valor)} kg`
}

/**
 * "2026-11-20" → "20/11/2026".
 *
 * Se corta el texto en vez de usar `new Date("2026-11-20")`: eso se interpreta como
 * medianoche UTC y en Perú o Argentina mostraría el día anterior.
 */
export function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.split('-')
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : iso
}

/** Momento en UTC ("2026-12-10T15:34:42Z") → hora local del navegador, "10:34". */
export function formatearHora(isoUtc: string): string {
  const momento = new Date(isoUtc)
  return Number.isNaN(momento.getTime()) ? '' : hora.format(momento)
}
