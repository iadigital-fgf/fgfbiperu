import { describe, expect, it } from 'vitest'
import {
  altoGraficoBarras,
  armarOpcionBarras,
  armarOpcionSerieTemporal,
} from './opcionesGraficos'

describe('opcionesGraficos (Apache ECharts)', () => {
  it('calcula un alto mínimo razonable y escala según cantidad de barras', () => {
    expect(altoGraficoBarras(1)).toBe(140)
    expect(altoGraficoBarras(10)).toBeGreaterThan(350)
  })

  it('arma barras horizontales con cursor clicable y tooltip enriquecido con porcentaje', () => {
    const opcion = armarOpcionBarras(
      [
        { etiqueta: 'Módulo 01 <Norte>', valor: 6900, clicable: true },
        { etiqueta: 'Sin módulo', valor: 3100, clicable: false },
      ],
      { unidad: 'kg', total: 10000, textoAccionClick: 'Clic para ver sus lotes' },
    )

    const serie = Array.isArray(opcion.series) ? opcion.series[0] : opcion.series
    expect(serie?.type).toBe('bar')

    const tooltip = opcion.tooltip as { formatter?: (p: unknown) => string }
    const htmlPrimero = tooltip.formatter?.([{ dataIndex: 0 }]) ?? ''
    expect(htmlPrimero).toContain('Módulo 01 &lt;Norte&gt;')
    expect(htmlPrimero).toContain('6.900 kg')
    expect(htmlPrimero).toContain('69')
    expect(htmlPrimero).toContain('Clic para ver sus lotes')

    const htmlSinModulo = tooltip.formatter?.([{ dataIndex: 1 }]) ?? ''
    expect(htmlSinModulo).not.toContain('Clic para ver sus lotes')
  })

  it('arma serie temporal combinada (barras + línea) y activa dataZoom en series largas', () => {
    const puntos = Array.from({ length: 20 }, (_, i) => ({
      fecha: `2026-11-${String(i + 1).padStart(2, '0')}`,
      valor: 1000 + i * 50,
      linea: 1050 + i * 40,
    }))

    const opcion = armarOpcionSerieTemporal(puntos, {
      unidad: 'kg',
      nombreBarras: 'Kilos diarios',
      nombreLinea: 'Promedio 7 días',
    })

    const series = Array.isArray(opcion.series) ? opcion.series : []
    expect(series).toHaveLength(2)
    expect(series[0]?.type).toBe('bar')
    expect(series[1]?.type).toBe('line')
    expect(Array.isArray(opcion.dataZoom) && opcion.dataZoom.length).toBe(2)

    const tooltip = opcion.tooltip as { formatter?: (p: unknown) => string }
    const html = tooltip.formatter?.([{ dataIndex: 0 }]) ?? ''
    expect(html).toContain('01/11/2026')
    expect(html).toContain('Kilos diarios')
    expect(html).toContain('Promedio 7 días')
  })
})
