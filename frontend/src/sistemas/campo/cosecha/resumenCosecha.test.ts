import { describe, expect, it } from 'vitest'
import { SIN_FILTROS } from './filtros'
import { calcularDiasInclusivos, calcularResumenCosecha } from './resumenCosecha'
import type { ReporteKilos } from './tipos'

const REPORTE: ReporteKilos = {
  desde: '2026-11-01',
  hasta: '2026-11-10',
  filtros: SIN_FILTROS,
  total_kilos: 20000,
  por_etapa: [{ etapa: 'Etapa 1', kilos: 20000 }],
  por_modulo: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', kilos: 8000 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', kilos: 12000 },
  ],
  por_lote: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', lote: 5, kilos: 8000 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39, kilos: 9000 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 40, kilos: 3000 },
  ],
  ultima_fecha_con_datos: '2026-11-10',
  leido_en: '2026-11-10T15:00:00Z',
}

describe('resumenCosecha', () => {
  it('calcula días inclusivos sin corrimiento horario', () => {
    expect(calcularDiasInclusivos('2026-11-20', '2026-11-20')).toBe(1)
    expect(calcularDiasInclusivos('2026-11-01', '2026-11-10')).toBe(10)
  })

  it('calcula promedio diario, alcance activo y módulo principal', () => {
    const resumen = calcularResumenCosecha(REPORTE)
    expect(resumen.diasEnRango).toBe(10)
    expect(resumen.promedioDiarioKilos).toBe(2000)
    expect(resumen.modulosConDatos).toBe(2)
    expect(resumen.lotesConDatos).toBe(3)
    expect(resumen.lider).toEqual({
      etiquetaCategoria: 'Módulo principal',
      nombre: 'Módulo 02',
      kilos: 12000,
      proporcion: 0.6,
    })
  })

  it('muestra el lote principal cuando ya hay un módulo filtrado', () => {
    const resumen = calcularResumenCosecha({
      ...REPORTE,
      filtros: { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: null },
    })
    expect(resumen.lider?.etiquetaCategoria).toBe('Lote principal')
    expect(resumen.lider?.nombre).toBe('Lote 39')
  })
})
