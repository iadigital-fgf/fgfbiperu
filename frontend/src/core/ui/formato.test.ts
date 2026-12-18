import { describe, expect, it } from 'vitest'
import {
  formatearFecha,
  formatearHora,
  formatearKilos,
  formatearNumero,
  formatearPorcentaje,
} from './formato'

describe('formato', () => {
  it('formatea números enteros con separador de miles en es-AR', () => {
    expect(formatearNumero(0)).toBe('0')
    expect(formatearNumero(1234)).toBe('1.234')
    expect(formatearNumero(38934.4)).toBe('38.934')
  })

  it('formatea kilos agregando la unidad', () => {
    expect(formatearKilos(38934)).toBe('38.934 kg')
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
