import { describe, expect, it } from 'vitest'
import {
  alternarOrdenTabla,
  clavesConHijos,
  ordenarNodosJerarquia,
  type NodoJerarquia,
} from './tablaJerarquicaOrden'

const ARBOL: NodoJerarquia[] = [
  {
    clave: 'e1',
    nombre: 'Etapa 1',
    valor: 3000,
    extras: { jabas: 150 },
    hijos: [
      { clave: 'l10', nombre: 'Lote 10', valor: 1000, extras: { jabas: 60 } },
      { clave: 'l2', nombre: 'Lote 2', valor: 2000, extras: { jabas: 90 } },
      { clave: 'lv', nombre: 'Sin lote', valor: 500, extras: { jabas: 25 }, esVacio: true },
    ],
  },
  {
    clave: 'e2',
    nombre: 'Etapa 2',
    valor: 5000,
    extras: { jabas: 120 },
  },
  {
    clave: 'ev',
    nombre: 'Sin etapa',
    valor: 9000,
    extras: { jabas: 500 },
    esVacio: true,
  },
]

describe('tablaJerarquicaOrden', () => {
  it('cicla estados de ordenamiento según el tipo de columna', () => {
    const p1 = alternarOrdenTabla(null, 'valor')
    expect(p1).toEqual({ columna: 'valor', direccion: 'desc' })
    const p2 = alternarOrdenTabla(p1, 'valor')
    expect(p2).toEqual({ columna: 'valor', direccion: 'asc' })
    expect(alternarOrdenTabla(p2, 'valor')).toBeNull()

    expect(alternarOrdenTabla(null, 'extra:jabas')).toEqual({
      columna: 'extra:jabas',
      direccion: 'desc',
    })
    expect(alternarOrdenTabla(null, 'nombre')).toEqual({ columna: 'nombre', direccion: 'asc' })
  })

  it('ordena por valor principal o por columna extra respetando jerarquía y vacíos al final', () => {
    const porValor = ordenarNodosJerarquia(ARBOL, { columna: 'valor', direccion: 'desc' })
    expect(porValor.map((n) => n.nombre)).toEqual(['Etapa 2', 'Etapa 1', 'Sin etapa'])
    expect(porValor[1]?.hijos?.map((h) => h.nombre)).toEqual(['Lote 2', 'Lote 10', 'Sin lote'])

    const porJabas = ordenarNodosJerarquia(ARBOL, { columna: 'extra:jabas', direccion: 'desc' })
    expect(porJabas.map((n) => n.nombre)).toEqual(['Etapa 1', 'Etapa 2', 'Sin etapa'])
  })

  it('ordena nombres de forma natural ("Lote 2" antes que "Lote 10")', () => {
    const asc = ordenarNodosJerarquia(ARBOL, { columna: 'nombre', direccion: 'asc' })
    expect(asc[0]?.hijos?.map((h) => h.nombre)).toEqual(['Lote 2', 'Lote 10', 'Sin lote'])
  })

  it('enumera todas las claves que tienen hijos', () => {
    expect(clavesConHijos(ARBOL)).toEqual(['e1'])
  })
})
