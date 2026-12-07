import { createContext, useContext } from 'react'
import type { MenuSistema } from '@/core/api/tipos'

export type EstadoMenu =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; sistemas: MenuSistema[] }

export const MenuContexto = createContext<EstadoMenu | null>(null)

/** Menú del portal: sistemas y secciones que el usuario puede ver. */
export function useMenu(): EstadoMenu {
  const valor = useContext(MenuContexto)
  if (!valor) throw new Error('useMenu se usa dentro de <ProveedorMenu>')
  return valor
}

/** Datos de un sistema según el backend (nombre, secciones), o null si no está disponible. */
export function useSistema(id: string): MenuSistema | null {
  const menu = useMenu()
  return menu.estado === 'listo' ? (menu.sistemas.find((s) => s.id === id) ?? null) : null
}
