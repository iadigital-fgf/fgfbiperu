import type { ComponentType } from 'react'

/**
 * Contrato que cumple cada sistema del frontend (campo, fábrica, ...).
 *
 * El nombre y las secciones NO se declaran acá: los manda el backend en
 * /api/menu (una sola fuente de verdad, y ya filtrada por permisos cuando
 * exista el login). El frontend solo dice qué código carga cada sistema.
 */
export interface SistemaFrontend {
  /** Debe coincidir con el id del sistema en el backend. También es su ruta: /<id>/... */
  id: string
  /**
   * Carga perezosa del sistema: su código se descarga recién cuando el usuario
   * entra. El componente que devuelve maneja las sub-rutas del sistema.
   */
  cargar: () => Promise<{ default: ComponentType }>
}
