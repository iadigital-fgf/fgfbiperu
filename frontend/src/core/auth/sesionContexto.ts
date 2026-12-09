import { createContext, useContext } from 'react'
import type { Usuario } from '@/core/api/tipos'

export type EstadoSesion =
  | { estado: 'cargando' }
  | { estado: 'anonimo'; aviso?: string }
  | { estado: 'autenticado'; usuario: Usuario }
  | { estado: 'error'; mensaje: string }

export interface ContextoSesion {
  sesion: EstadoSesion
  /** Manda el token de Google al backend; si lo acepta, queda la sesión creada. */
  iniciarSesion: (credencialGoogle: string) => Promise<void>
  cerrarSesion: () => Promise<void>
  reintentar: () => void
}

export const SesionContexto = createContext<ContextoSesion | null>(null)

export function useSesion(): ContextoSesion {
  const valor = useContext(SesionContexto)
  if (!valor) throw new Error('useSesion se usa dentro de <ProveedorSesion>')
  return valor
}

/** Usuario logueado. Solo para componentes que están detrás de <RequiereSesion>. */
export function useUsuario(): Usuario {
  const { sesion } = useSesion()
  if (sesion.estado !== 'autenticado') throw new Error('useUsuario requiere una sesión activa')
  return sesion.usuario
}
