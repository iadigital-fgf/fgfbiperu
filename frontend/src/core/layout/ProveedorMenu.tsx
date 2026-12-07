import { useEffect, useState, type ReactNode } from 'react'
import { apiGet } from '@/core/api/cliente'
import type { MenuSistema } from '@/core/api/tipos'
import { MenuContexto, type EstadoMenu } from './menuContexto'

/**
 * Pide el menú al backend una sola vez y lo comparte con toda la app.
 *
 * `idsConCodigo` son los sistemas que el frontend sabe mostrar: si el backend
 * manda uno que el frontend todavía no tiene, se omite en vez de romper.
 */
export function ProveedorMenu({
  idsConCodigo,
  children,
}: {
  idsConCodigo: readonly string[]
  children: ReactNode
}) {
  const [menu, setMenu] = useState<EstadoMenu>({ estado: 'cargando' })

  useEffect(() => {
    const control = new AbortController()
    apiGet<MenuSistema[]>('/menu', control.signal)
      .then((sistemas) =>
        setMenu({ estado: 'listo', sistemas: sistemas.filter((s) => idsConCodigo.includes(s.id)) }),
      )
      .catch((e: unknown) => {
        if (control.signal.aborted) return
        setMenu({ estado: 'error', mensaje: e instanceof Error ? e.message : String(e) })
      })
    return () => control.abort()
  }, [idsConCodigo])

  return <MenuContexto value={menu}>{children}</MenuContexto>
}
