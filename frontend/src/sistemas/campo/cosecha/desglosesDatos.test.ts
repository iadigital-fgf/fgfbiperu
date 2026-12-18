import { describe, expect, it } from 'vitest'
import {
  armarArbolCosecha,
  armarBarrasCosecha,
  armarMigasCosecha,
  nivelInicialCosecha,
} from './desglosesDatos'
import { SIN_FILTROS } from './filtros'
import type { ReporteKilos } from './tipos'

const REPORTE_BASE: ReporteKilos = {
  desde: '2026-11-20',
  hasta: '2026-11-20',
  filtros: SIN_FILTROS,
  total_kilos: 15000,
  por_etapa: [
    { etapa: 'Etapa 1', kilos: 10000 },
    { etapa: 'Etapa 2', kilos: 5000 },
  ],
  por_modulo: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', kilos: 6000 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', kilos: 4000 },
    { etapa: 'Etapa 2', modulo: null, kilos: 5000 },
  ],
  por_lote: [
    { etapa: 'Etapa 1', modulo: 'Módulo 01', lote: 12, kilos: 6000 },
    { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39, kilos: 4000 },
    { etapa: 'Etapa 2', modulo: null, lote: null, kilos: 5000 },
  ],
  ultima_fecha_con_datos: '2026-11-20',
  leido_en: '2026-11-20T15:00:00Z',
}

describe('desglosesDatos (drill-down y migas)', () => {
  it('sugiere el nivel inicial adecuado según los filtros y etapas disponibles', () => {
    expect(nivelInicialCosecha(REPORTE_BASE)).toBe('etapa')

    const unaSolaEtapa: ReporteKilos = {
      ...REPORTE_BASE,
      por_etapa: [{ etapa: 'Etapa 1', kilos: 15000 }],
    }
    expect(nivelInicialCosecha(unaSolaEtapa)).toBe('modulo')

    expect(
      nivelInicialCosecha({
        ...REPORTE_BASE,
        filtros: { etapa: 'Etapa 1', modulo: null, lote: null },
      }),
    ).toBe('modulo')

    expect(
      nivelInicialCosecha({
        ...REPORTE_BASE,
        filtros: { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: null },
      }),
    ).toBe('lote')
  })

  it('arma barras clicables hacia el nivel inferior y deshabilita valores null', () => {
    const porModulo = armarBarrasCosecha(REPORTE_BASE, 'modulo')
    expect(porModulo[0]).toEqual({
      etiqueta: 'Módulo 01',
      valor: 6000,
      clicable: true,
      filtroDestino: { etapa: 'Etapa 1', modulo: 'Módulo 01', lote: null },
      nivelSiguiente: 'lote',
    })
    expect(porModulo[2]?.clicable).toBe(false)
    expect(porModulo[2]?.filtroDestino).toBeNull()
  })

  it('omite el prefijo de módulo en lotes cuando el módulo ya está filtrado y deshabilita lote ya activo', () => {
    const filtradoLote = armarBarrasCosecha(
      {
        ...REPORTE_BASE,
        filtros: { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39 },
        por_lote: [{ etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39, kilos: 4000 }],
      },
      'lote',
    )
    expect(filtradoLote[0]?.etiqueta).toBe('Lote 39')
    expect(filtradoLote[0]?.clicable).toBe(false)
  })

  it('arma migas de pan navegables para subir de lote → módulo → etapa → todo', () => {
    expect(armarMigasCosecha(SIN_FILTROS)).toEqual([
      { etiqueta: 'Todo el campo', filtros: SIN_FILTROS, actual: true },
    ])

    const migas = armarMigasCosecha({ etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39 })
    expect(migas.map((m) => [m.etiqueta, m.actual])).toEqual([
      ['Todo el campo', false],
      ['Etapa 1', false],
      ['Módulo 02', false],
      ['Lote 39', true],
    ])
    expect(migas[2]?.filtros).toEqual({ etapa: 'Etapa 1', modulo: 'Módulo 02', lote: null })
  })

  it('arma el árbol jerárquico completo etapa → módulo → lote', () => {
    const arbol = armarArbolCosecha(REPORTE_BASE)
    expect(arbol).toHaveLength(2)
    expect(arbol[0]?.hijos).toHaveLength(2)
    expect(arbol[0]?.hijos?.[0]?.hijos?.[0]?.nombre).toBe('Lote 12')
  })
})
