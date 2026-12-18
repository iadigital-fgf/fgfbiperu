import { describe, expect, it } from 'vitest'
import {
  completarPadres,
  escribirFiltros,
  hayFiltros,
  leerFiltros,
  opciones,
  quitarFiltro,
  SIN_FILTROS,
  validarContraCatalogo,
} from './filtros'
import type { Filtros } from './tipos'

const CATALOGO: Filtros = {
  fecha_min: '2026-02-01',
  fecha_max: '2026-11-20',
  leido_en: '2026-11-20T12:00:00Z',
  etapas: [
    {
      etapa: 'Etapa 1',
      modulos: [
        { modulo: 'Módulo 01', lotes: [12, 5, null] },
        { modulo: 'Módulo 02', lotes: [39] },
        { modulo: null, lotes: [99] },
      ],
    },
    {
      etapa: 'Etapa 2',
      modulos: [{ modulo: 'Módulo 03', lotes: [44] }],
    },
    {
      etapa: null,
      modulos: [{ modulo: 'Módulo Huérfano', lotes: [1] }],
    },
  ],
}

describe('filtros de cosecha', () => {
  it('lee y sanea filtros desde la URL', () => {
    const params = new URLSearchParams('etapa=  Etapa 1  &modulo=Módulo 02&lote=39')
    expect(leerFiltros(params)).toEqual({
      etapa: 'Etapa 1',
      modulo: 'Módulo 02',
      lote: 39,
    })

    const invalidos = new URLSearchParams(`etapa=${'x'.repeat(101)}&modulo=   &lote=-5`)
    expect(leerFiltros(invalidos)).toEqual(SIN_FILTROS)
    expect(hayFiltros(SIN_FILTROS)).toBe(false)
    expect(hayFiltros({ etapa: 'Etapa 1', modulo: null, lote: null })).toBe(true)
  })

  it('escribe filtros en la URL sin alterar el período', () => {
    const base = new URLSearchParams('tipo=semana&etapa=Vieja&lote=12')
    const actualizados = escribirFiltros(base, {
      etapa: 'Etapa 1',
      modulo: 'Módulo 02',
      lote: null,
    })
    expect(actualizados.get('tipo')).toBe('semana')
    expect(actualizados.get('etapa')).toBe('Etapa 1')
    expect(actualizados.get('modulo')).toBe('Módulo 02')
    expect(actualizados.get('lote')).toBeNull()
  })

  it('calcula opciones en cascada omitiendo nulos y ordenando lotes numéricamente', () => {
    expect(opciones(CATALOGO, SIN_FILTROS)).toEqual({
      etapas: ['Etapa 1', 'Etapa 2'],
      modulos: ['Módulo 01', 'Módulo 02', 'Módulo 03'],
      lotes: [5, 12, 39, 44],
    })

    expect(opciones(CATALOGO, { etapa: 'Etapa 1', modulo: 'Módulo 01', lote: null })).toEqual({
      etapas: ['Etapa 1', 'Etapa 2'],
      modulos: ['Módulo 01', 'Módulo 02'],
      lotes: [5, 12],
    })
  })

  it('descarta filtros incoherentes contra el catálogo', () => {
    expect(
      validarContraCatalogo(CATALOGO, {
        etapa: 'Etapa 1',
        modulo: 'Módulo 03',
        lote: 44,
      }),
    ).toEqual({
      etapa: 'Etapa 1',
      modulo: null,
      lote: null,
    })

    expect(
      validarContraCatalogo(CATALOGO, {
        etapa: 'Etapa 1',
        modulo: 'Módulo 02',
        lote: 39,
      }),
    ).toEqual({
      etapa: 'Etapa 1',
      modulo: 'Módulo 02',
      lote: 39,
    })
  })

  it('completa automáticamente etapa y módulo al elegir un lote único', () => {
    expect(completarPadres(CATALOGO, { etapa: null, modulo: null, lote: 39 })).toEqual({
      etapa: 'Etapa 1',
      modulo: 'Módulo 02',
      lote: 39,
    })

    expect(completarPadres(CATALOGO, { etapa: null, modulo: 'Módulo 03', lote: null })).toEqual({
      etapa: 'Etapa 2',
      modulo: 'Módulo 03',
      lote: null,
    })
  })

  it('quita un filtro respetando la cascada etapa → módulo → lote', () => {
    const completo = { etapa: 'Etapa 1', modulo: 'Módulo 02', lote: 39 }
    expect(quitarFiltro(completo, 'lote')).toEqual({
      etapa: 'Etapa 1',
      modulo: 'Módulo 02',
      lote: null,
    })
    expect(quitarFiltro(completo, 'modulo')).toEqual({
      etapa: 'Etapa 1',
      modulo: null,
      lote: null,
    })
    expect(quitarFiltro(completo, 'etapa')).toEqual(SIN_FILTROS)
  })
})
