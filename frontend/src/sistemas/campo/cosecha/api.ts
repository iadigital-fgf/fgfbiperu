import { apiGet } from '@/core/api/cliente'
import type { Filtros, FiltrosKilos, Periodo, ReporteKilos, TipoPeriodo } from './tipos'

// Llamadas a /api/campo/cosecha. Los parámetros se arman con URLSearchParams, que los
// codifica: un valor nunca puede alterar la dirección. La validación real es del backend.

const BASE = '/campo/cosecha'

/** Desde–hasta del período de `tipo` que contiene a `fecha` (sin fecha: hoy, hora de Perú). */
export function pedirPeriodo(tipo: TipoPeriodo, fecha?: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ tipo })
  if (fecha) params.set('fecha', fecha)
  return apiGet<Periodo>(`${BASE}/periodo?${params}`, signal)
}

/** Kilos del rango desde–hasta (ambos incluidos), con filtros opcionales. */
export function pedirKilos(
  desde: string,
  hasta: string,
  filtros: Partial<FiltrosKilos> = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ desde, hasta })
  if (filtros.etapa) params.set('etapa', filtros.etapa)
  if (filtros.modulo) params.set('modulo', filtros.modulo)
  if (filtros.lote != null) params.set('lote', String(filtros.lote))
  return apiGet<ReporteKilos>(`${BASE}/kilos?${params}`, signal)
}

/** Catálogo de etapas → módulos → lotes con datos, y la primera y última fecha. */
export function pedirFiltros(signal?: AbortSignal) {
  return apiGet<Filtros>(`${BASE}/filtros`, signal)
}
