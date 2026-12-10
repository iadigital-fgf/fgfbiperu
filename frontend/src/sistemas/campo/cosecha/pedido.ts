import type { TipoPeriodo } from './tipos'

/**
 * Qué período pidió el usuario. Vive en la URL (?tipo=semana&fecha=2026-11-20), así
 * recargar o compartir el enlace muestra lo mismo y "atrás" vuelve al período anterior.
 *
 * - Los tipos fijos mandan una fecha de referencia; el rango lo calcula el backend.
 * - "personalizado" manda desde–hasta; el backend valida (máximo un año) y responde 422.
 */
export type TipoSelector = TipoPeriodo | 'personalizado'

export type Pedido =
  { tipo: TipoPeriodo; fecha?: string } | { tipo: 'personalizado'; desde?: string; hasta?: string }

export const ETIQUETAS: Record<TipoSelector, string> = {
  dia: 'Día',
  semana: 'Semana',
  mes: 'Mes',
  trimestre: 'Trimestre',
  semestre: 'Semestre',
  campania: 'Campaña',
  personalizado: 'Personalizado',
}

export const OPCIONES = (Object.keys(ETIQUETAS) as TipoSelector[]).map((value) => ({
  value,
  label: ETIQUETAS[value],
}))

const CLAVES_PERIODO = ['tipo', 'fecha', 'desde', 'hasta'] as const
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/

/** Solo acepta "AAAA-MM-DD". Lo demás se descarta (si la fecha no existe, responde el backend). */
function fecha(valor: string | null): string | undefined {
  return valor && FECHA_ISO.test(valor) ? valor : undefined
}

function esTipo(valor: string | null): valor is TipoSelector {
  return valor !== null && Object.hasOwn(ETIQUETAS, valor)
}

/** Lee el pedido de la URL. Un valor desconocido cae en el valor por defecto: Día, hoy. */
export function leerPedido(params: URLSearchParams): Pedido {
  const tipo = params.get('tipo')
  if (!esTipo(tipo)) return { tipo: 'dia', fecha: fecha(params.get('fecha')) }
  if (tipo === 'personalizado') {
    return { tipo, desde: fecha(params.get('desde')), hasta: fecha(params.get('hasta')) }
  }
  return { tipo, fecha: fecha(params.get('fecha')) }
}

/** Escribe el pedido en la URL sin tocar los demás parámetros (p. ej. los filtros). */
export function escribirPedido(params: URLSearchParams, pedido: Pedido): URLSearchParams {
  const nuevos = new URLSearchParams(params)
  for (const clave of CLAVES_PERIODO) nuevos.delete(clave)
  // "Día, hoy" es el valor por defecto: la URL queda limpia.
  if (pedido.tipo !== 'dia' || pedido.fecha) nuevos.set('tipo', pedido.tipo)
  if (pedido.tipo === 'personalizado') {
    if (pedido.desde) nuevos.set('desde', pedido.desde)
    if (pedido.hasta) nuevos.set('hasta', pedido.hasta)
  } else if (pedido.fecha) {
    nuevos.set('fecha', pedido.fecha)
  }
  return nuevos
}
