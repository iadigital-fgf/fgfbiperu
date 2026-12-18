import { describe, expect, it } from 'vitest'
import { escribirPedido, leerPedido } from './pedido'

describe('pedido de período en la URL', () => {
  it('usa "dia" sin fecha como valor por defecto cuando la URL está vacía o el tipo es inválido', () => {
    expect(leerPedido(new URLSearchParams())).toEqual({ tipo: 'dia', fecha: undefined })
    expect(leerPedido(new URLSearchParams('tipo=inexistente&fecha=2026-11-20'))).toEqual({
      tipo: 'dia',
      fecha: '2026-11-20',
    })
  })

  it('lee períodos fijos y descarta fechas que no tengan formato AAAA-MM-DD', () => {
    expect(leerPedido(new URLSearchParams('tipo=semana&fecha=2026-11-20'))).toEqual({
      tipo: 'semana',
      fecha: '2026-11-20',
    })
    expect(leerPedido(new URLSearchParams('tipo=mes&fecha=20/11/2026'))).toEqual({
      tipo: 'mes',
      fecha: undefined,
    })
  })

  it('lee períodos personalizados con desde y hasta opcionales', () => {
    expect(
      leerPedido(new URLSearchParams('tipo=personalizado&desde=2026-11-01&hasta=2026-11-15')),
    ).toEqual({
      tipo: 'personalizado',
      desde: '2026-11-01',
      hasta: '2026-11-15',
    })
  })

  it('deja la URL limpia para el valor por defecto ("dia" hoy) conservando filtros', () => {
    const inicial = new URLSearchParams('tipo=semana&fecha=2026-11-20&modulo=M%C3%B3dulo+02')
    const resultado = escribirPedido(inicial, { tipo: 'dia' })
    expect(resultado.get('tipo')).toBeNull()
    expect(resultado.get('fecha')).toBeNull()
    expect(resultado.get('modulo')).toBe('Módulo 02')
  })

  it('reemplaza claves de período fijo al cambiar a personalizado y viceversa', () => {
    const conFecha = escribirPedido(new URLSearchParams(), {
      tipo: 'dia',
      fecha: '2026-11-20',
    })
    expect(conFecha.toString()).toBe('tipo=dia&fecha=2026-11-20')

    const personalizado = escribirPedido(conFecha, {
      tipo: 'personalizado',
      desde: '2026-11-01',
      hasta: '2026-11-10',
    })
    expect(personalizado.get('fecha')).toBeNull()
    expect(personalizado.get('tipo')).toBe('personalizado')
    expect(personalizado.get('desde')).toBe('2026-11-01')
    expect(personalizado.get('hasta')).toBe('2026-11-10')
  })
})
