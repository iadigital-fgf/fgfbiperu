import { nombreLote, nombreModulo } from './desglosesDatos'
import type { ReporteKilos } from './tipos'

export interface LiderCosecha {
  etiquetaCategoria: 'Módulo principal' | 'Lote principal'
  nombre: string
  kilos: number
  jabas: number | null
  proporcion: number
}

export interface ResumenEjecutivoCosecha {
  totalKilos: number
  tieneJabas: boolean
  totalJabas: number
  /** Cociente calculado después de sumar (`total_kilos / total_jabas`), o null si jabas = 0. */
  kilosPorJaba: number | null
  diasEnRango: number
  promedioDiarioKilos: number
  promedioDiarioJabas: number
  modulosConDatos: number
  lotesConDatos: number
  lider: LiderCosecha | null
}

/**
 * Cantidad de días calendario inclusivos entre dos fechas ISO ("AAAA-MM-DD"),
 * calculada en UTC puro para evitar cualquier corrimiento por zona horaria o DST.
 */
export function calcularDiasInclusivos(desdeIso: string, hastaIso: string): number {
  const [a1, m1, d1] = desdeIso.split('-').map(Number)
  const [a2, m2, d2] = hastaIso.split('-').map(Number)
  if (!a1 || !m1 || !d1 || !a2 || !m2 || !d2) return 1
  const utcDesde = Date.UTC(a1, m1 - 1, d1)
  const utcHasta = Date.UTC(a2, m2 - 1, d2)
  const difDias = Math.round((utcHasta - utcDesde) / 86_400_000) + 1
  return Math.max(1, difDias)
}

/** Resume los indicadores ejecutivos (kilos, jabas, kg/jaba y alcance) a partir del reporte. */
export function calcularResumenCosecha(reporte: ReporteKilos): ResumenEjecutivoCosecha {
  const diasEnRango = calcularDiasInclusivos(reporte.desde, reporte.hasta)
  const tieneJabas = typeof reporte.total_jabas === 'number'
  const totalJabas = reporte.total_jabas ?? 0
  const kilosPorJaba = tieneJabas && totalJabas > 0 ? reporte.total_kilos / totalJabas : null

  const promedioDiarioKilos = reporte.total_kilos / diasEnRango
  const promedioDiarioJabas = totalJabas / diasEnRango

  const modulosConDatos = new Set(
    reporte.por_modulo
      .filter((m) => m.kilos > 0 || (m.jabas ?? 0) > 0)
      .map((m) => m.modulo ?? '__sin_modulo__'),
  ).size

  const lotesConDatos = reporte.por_lote.filter((l) => l.kilos > 0 || (l.jabas ?? 0) > 0).length

  let lider: LiderCosecha | null = null
  if (reporte.total_kilos > 0) {
    // Si ya hay un módulo filtrado, destaca el lote líder; si no, el módulo líder.
    if (reporte.filtros.modulo !== null && reporte.por_lote.length > 0) {
      const mejorLote = [...reporte.por_lote].sort((a, b) => b.kilos - a.kilos)[0]!
      lider = {
        etiquetaCategoria: 'Lote principal',
        nombre: nombreLote(mejorLote.lote),
        kilos: mejorLote.kilos,
        jabas: mejorLote.jabas ?? null,
        proporcion: mejorLote.kilos / reporte.total_kilos,
      }
    } else if (reporte.por_modulo.length > 0) {
      const mejorModulo = [...reporte.por_modulo].sort((a, b) => b.kilos - a.kilos)[0]!
      lider = {
        etiquetaCategoria: 'Módulo principal',
        nombre: nombreModulo(mejorModulo.modulo),
        kilos: mejorModulo.kilos,
        jabas: mejorModulo.jabas ?? null,
        proporcion: mejorModulo.kilos / reporte.total_kilos,
      }
    }
  }

  return {
    totalKilos: reporte.total_kilos,
    tieneJabas,
    totalJabas,
    kilosPorJaba,
    diasEnRango,
    promedioDiarioKilos,
    promedioDiarioJabas,
    modulosConDatos,
    lotesConDatos,
    lider,
  }
}
