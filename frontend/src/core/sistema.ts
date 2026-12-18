import type { ComponentType } from 'react'
import type { MenuSeccion } from './api/tipos'

/**
 * Contrato que cumple cada sistema del frontend (campo, fábrica, ...).
 *
 * El nombre y las secciones oficiales los manda el backend en `/api/menu` (única
 * fuente de verdad en producción). El frontend declara cómo cargar su código, su
 * ícono opcional y, si hace falta durante el desarrollo, secciones cuya pantalla
 * ya existe pero todavía no figuran en `/api/menu`.
 */
export interface SistemaFrontend {
  /** Debe coincidir con el id del sistema en el backend. También es su ruta: /<id>/... */
  id: string
  /** Ícono representativo del sistema en el menú lateral. */
  icono?: ComponentType<{ size?: number | string }>
  /**
   * Secciones visibles únicamente en `import.meta.env.DEV` mientras el backend no las
   * publique todavía en `/api/menu`.
   */
  seccionesDesarrollo?: readonly MenuSeccion[]
  /**
   * Carga perezosa del sistema: su código se descarga recién cuando el usuario
   * entra. El componente que devuelve maneja las sub-rutas del sistema.
   */
  cargar: () => Promise<{ default: ComponentType }>
}
