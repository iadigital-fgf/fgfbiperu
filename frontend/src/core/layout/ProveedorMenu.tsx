import { useQuery } from '@tanstack/react-query'
import { useMemo, type ReactNode } from 'react'
import { apiGet } from '@/core/api/cliente'
import type { MenuSistema } from '@/core/api/tipos'
import type { SistemaFrontend } from '@/core/sistema'
import { armarMenuSistemas, MenuContexto, type EstadoMenu } from './menuContexto'

/**
 * Pide el menú al backend y lo comparte con toda la app.
 *
 * `sistemas` son los módulos que el frontend sabe mostrar: si el backend manda
 * uno que el frontend todavía no tiene, se omite; y en modo desarrollo expone
 * también las secciones en construcción declaradas en cada manifiesto.
 */
export function ProveedorMenu({
  sistemas,
  children,
}: {
  sistemas: readonly SistemaFrontend[]
  children: ReactNode
}) {
  const consulta = useQuery({
    queryKey: ['portal', 'menu'],
    queryFn: ({ signal }) => apiGet<MenuSistema[]>('/menu', signal),
    staleTime: 10 * 60 * 1000,
  })

  const menu = useMemo<EstadoMenu>(() => {
    if (consulta.isPending) return { estado: 'cargando' }
    if (consulta.isError) {
      return {
        estado: 'error',
        mensaje: consulta.error instanceof Error ? consulta.error.message : String(consulta.error),
      }
    }
    return {
      estado: 'listo',
      sistemas: armarMenuSistemas(consulta.data, sistemas, import.meta.env.DEV),
    }
  }, [consulta.isPending, consulta.isError, consulta.error, consulta.data, sistemas])

  return <MenuContexto value={menu}>{children}</MenuContexto>
}
