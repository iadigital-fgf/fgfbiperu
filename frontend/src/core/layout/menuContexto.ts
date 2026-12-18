import { createContext, useContext, type ComponentType } from 'react'
import type { MenuSeccion, MenuSistema } from '@/core/api/tipos'
import type { SistemaFrontend } from '@/core/sistema'

export interface MenuSistemaVista extends MenuSistema {
  icono?: ComponentType<{ size?: number | string }>
}

export type EstadoMenu =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; sistemas: MenuSistemaVista[] }

export const MenuContexto = createContext<EstadoMenu | null>(null)

/**
 * Cruza el menú devuelto por `/api/menu` con los sistemas registrados en el frontend.
 *
 * - Omite sistemas que el frontend todavía no implementó.
 * - Solo en modo desarrollo (`esDesarrollo = true`), agrega las `seccionesDesarrollo`
 *   que aún no figuren en `/api/menu`, marcándolas con `soloDesarrollo: true`.
 */
export function armarMenuSistemas(
  remotos: readonly MenuSistema[],
  locales: readonly SistemaFrontend[],
  esDesarrollo: boolean,
): MenuSistemaVista[] {
  const porId = new Map(locales.map((s) => [s.id, s]))
  const resultado: MenuSistemaVista[] = []

  for (const sistema of remotos) {
    const local = porId.get(sistema.id)
    if (!local) continue

    let secciones: MenuSeccion[] = [...sistema.secciones]
    if (esDesarrollo && local.seccionesDesarrollo?.length) {
      const existentes = new Set(secciones.map((s) => s.id))
      for (const extra of local.seccionesDesarrollo) {
        if (!existentes.has(extra.id)) {
          secciones.push({ ...extra, soloDesarrollo: true })
        }
      }
    }

    resultado.push({
      ...sistema,
      secciones,
      icono: local.icono,
    })
  }

  return resultado
}

/** Menú del portal: sistemas y secciones que el usuario puede ver. */
export function useMenu(): EstadoMenu {
  const valor = useContext(MenuContexto)
  if (!valor) throw new Error('useMenu se usa dentro de <ProveedorMenu>')
  return valor
}

/** Datos de un sistema según el backend (nombre, secciones), o null si no está disponible. */
export function useSistema(id: string): MenuSistemaVista | null {
  const menu = useMenu()
  return menu.estado === 'listo' ? (menu.sistemas.find((s) => s.id === id) ?? null) : null
}
