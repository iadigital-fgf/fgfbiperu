import { describe, expect, it } from 'vitest'
import {
  formatearDecimal,
  formatearFecha,
  formatearHora,
  formatearJabas,
  formatearKilos,
  formatearKilosPorJaba,
  formatearNumero,
  formatearPorcentaje,
} from './formato'

describe('formato', () => {
  it('formatea números enteros y con un decimal en es-AR', () => {
    expect(formatearNumero(0)).toBe('0')
    expect(formatearNumero(1234)).toBe('1.234')
    expect(formatearNumero(38934.4)).toBe('38.934')
    expect(formatearDecimal(21)).toBe('21,0')
    expect(formatearDecimal(21.36)).toBe('21,4')
  })

  it('formatea kilos, jabas y cociente kg/jaba protegiendo división por cero', () => {
    expect(formatearKilos(38934)).toBe('38.934 kg')
    expect(formatearJabas(1854)).toBe('1.854 jabas')
    expect(formatearJabas(1)).toBe('1 jaba')
    expect(formatearKilosPorJaba(38934, 1854)).toBe('21,0 kg/jaba')
    expect(formatearKilosPorJaba(0, 0)).toBe('—')
  })

  it('formatea porcentajes con hasta un decimal', () => {
    expect(formatearPorcentaje(0.69)).toMatch(/^69\s*%$/)
    expect(formatearPorcentaje(0.045)).toMatch(/^4,5\s*%$/)
  })

  it('formatea fechas ISO sin corrimiento de zona horaria', () => {
    expect(formatearFecha('2026-11-20')).toBe('20/11/2026')
    expect(formatearFecha('2026-01-01')).toBe('01/01/2026')
    expect(formatearFecha('texto-invalido')).toBe('texto-invalido')
  })

  it('formatea momentos UTC en HH:MM y devuelve vacío si es inválido', () => {
    expect(formatearHora('2026-12-10T15:34:42Z')).toMatch(/^\d{2}:\d{2}$/)
    expect(formatearHora('no-es-fecha')).toBe('')
  })
})
