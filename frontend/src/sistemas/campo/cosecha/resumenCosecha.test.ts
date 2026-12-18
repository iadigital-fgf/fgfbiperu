import { describe, expect, it } from 'vitest'
import { SIN_FILTROS } from './filtros'
import { calcularDiasInclusivos, calcularResumenCosecha } from './resumenCosecha'
import type { ReporteKilos } from './tipos'

const REPORTE: ReporteKilos = {
  desde: '2026-11-01',
  hasta: '2026-11-10',
  filtros: SIN_FILTROS,
  total_kilos: 21000,
  total_jabas: 1000,
  por_etapa: [{ etapa: 'Etapa 1', kilos: 21000, jabas: 1000 }],
  por_modulo: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', kilos: 8400, jabas: 400 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', kilos: 12600, jabas: 600 },
  ],
  por_lote: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', lote: 5, kilos: 8400, jabas: 400 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39, kilos: 9450, jabas: 450 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 40, kilos: 3150, jabas: 150 },
  ],
  ultima_fecha_con_datos: '2026-11-10',
  leido_en: '2026-11-10T15:00:00Z',
}

describe('resumenCosecha', () => {
  it('calcula días inclusivos sin corrimiento horario', () => {
    expect(calcularDiasInclusivos('2026-11-20', '2026-11-20')).toBe(1)
    expect(calcularDiasInclusivos('2026-11-01', '2026-11-10')).toBe(10)
  })

  it('calcula kilos, jabas, cociente kg/jaba y módulo principal', () => {
    const resumen = calcularResumenCosecha(REPORTE)
    expect(resumen.diasEnRango).toBe(10)
    expect(resumen.tieneJabas).toBe(true)
    expect(resumen.totalJabas).toBe(1000)
    expect(resumen.kilosPorJaba).toBe(21)
    expect(resumen.promedioDiarioKilos).toBe(2100)
    expect(resumen.promedioDiarioJabas).toBe(100)
    expect(resumen.modulosConDatos).toBe(2)
    expect(resumen.lotesConDatos).toBe(3)
    expect(resumen.lider).toEqual({
      etiquetaCategoria: 'Módulo principal',
      nombre: 'Módulo 02',
      kilos: 12600,
      jabas: 600,
      proporcion: 0.6,
    })
  })

  it('protege división por cero cuando jabas es 0 y destaca lote líder si hay módulo filtrado', () => {
    const sinJabas = calcularResumenCosecha({ ...REPORTE, total_jabas: 0 })
    expect(sinJabas.kilosPorJaba).toBeNull()

    const resumen = calcularResumenCosecha({
      ...REPORTE,
      filtros: { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: null },
    })
    expect(resumen.lider?.etiquetaCategoria).toBe('Lote principal')
    expect(resumen.lider?.nombre).toBe('Lote 39')
    expect(resumen.lider?.jabas).toBe(450)
  })
})
