import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@/core/api/cliente'
import { pedirFiltros } from './api'
import type { Filtros } from './tipos'

export const CLAVE_COSECHA = ['campo', 'cosecha'] as const

export type EstadoFiltros =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; catalogo: Filtros }

/** Catálogo de etapas → módulos → lotes con datos, cacheado en el navegador. */
export function useFiltrosCosecha(): EstadoFiltros {
  const consulta = useQuery({
    queryKey: [...CLAVE_COSECHA, 'filtros'],
    queryFn: ({ signal }) => pedirFiltros(signal),
    staleTime: 15 * 60 * 1000,
  })

  if (consulta.isPending) return { estado: 'cargando' }

  if (consulta.isError) {
    if (consulta.error instanceof ApiError && consulta.error.status === 401) {
      return { estado: 'cargando' }
    }
    return {
      estado: 'error',
      mensaje:
        consulta.error instanceof ApiError
          ? consulta.error.message
          : 'No se pudo conectar con el servidor.',
    }
  }

  return { estado: 'listo', catalogo: consulta.data }
}
