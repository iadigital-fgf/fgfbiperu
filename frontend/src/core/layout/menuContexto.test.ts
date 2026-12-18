import { describe, expect, it } from 'vitest'
import type { MenuSistema } from '@/core/api/tipos'
import type { SistemaFrontend } from '@/core/sistema'
import { armarMenuSistemas } from './menuContexto'

const LOCALES: SistemaFrontend[] = [
  {
    id: 'campo',
    seccionesDesarrollo: [
      { id: 'cosecha', nombre: 'Cosecha', descripcion: 'Reporte de cosecha' },
    ],
    cargar: () => Promise.resolve({ default: () => null }),
  },
]

const REMOTOS: MenuSistema[] = [
  { id: 'campo', nombre: 'Campo', descripcion: 'Agritracer', secciones: [] },
  { id: 'futuro', nombre: 'Futuro', descripcion: 'Sin código aún', secciones: [] },
]

describe('armarMenuSistemas', () => {
  it('filtra sistemas sin código en frontend y en producción respeta exactamente /api/menu', () => {
    const menu = armarMenuSistemas(REMOTOS, LOCALES, false)
    expect(menu).toHaveLength(1)
    expect(menu[0]?.id).toBe('campo')
    expect(menu[0]?.secciones).toEqual([])
  })

  it('en desarrollo agrega seccionesDesarrollo sin duplicar las ya publicadas por el backend', () => {
    const enDev = armarMenuSistemas(REMOTOS, LOCALES, true)
    expect(enDev[0]?.secciones).toEqual([
      {
        id: 'cosecha',
        nombre: 'Cosecha',
        descripcion: 'Reporte de cosecha',
        soloDesarrollo: true,
      },
    ])

    const yaPublicada: MenuSistema[] = [
      {
        id: 'campo',
        nombre: 'Campo',
        descripcion: 'Agritracer',
        secciones: [{ id: 'cosecha', nombre: 'Cosecha oficial', descripcion: 'Desde backend' }],
      },
    ]
    const sinDuplicar = armarMenuSistemas(yaPublicada, LOCALES, true)
    expect(sinDuplicar[0]?.secciones).toEqual([
      { id: 'cosecha', nombre: 'Cosecha oficial', descripcion: 'Desde backend' },
    ])
  })
})
