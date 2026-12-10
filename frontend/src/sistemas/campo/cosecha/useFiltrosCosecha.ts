import { useEffect, useState } from 'react'
import { ApiError } from '@/core/api/cliente'
import { pedirFiltros } from './api'
import type { Filtros } from './tipos'

export type EstadoFiltros =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; catalogo: Filtros }

/** Catálogo de etapas → módulos → lotes con datos. Se pide una vez al entrar a la pantalla. */
export function useFiltrosCosecha(): EstadoFiltros {
  const [estado, setEstado] = useState<EstadoFiltros>({ estado: 'cargando' })

  useEffect(() => {
    const control = new AbortController()
    pedirFiltros(control.signal)
      .then((catalogo) => setEstado({ estado: 'listo', catalogo }))
      .catch((e: unknown) => {
        if (control.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) return
        setEstado({
          estado: 'error',
          mensaje: e instanceof ApiError ? e.message : 'No se pudo conectar con el servidor.',
        })
      })
    return () => control.abort()
  }, [])

  return estado
}
