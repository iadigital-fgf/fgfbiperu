import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, apiGet, apiPost, registrarAlPerderSesion } from '@/core/api/cliente'
import type { Usuario } from '@/core/api/tipos'
import { olvidarCuentaGoogle } from './google'
import { SesionContexto, type ContextoSesion, type EstadoSesion } from './sesionContexto'

/**
 * Estado de la sesión para toda la app.
 *
 * Al abrir la app le pregunta al backend quién es el usuario (/api/me): la
 * cookie de sesión la maneja el navegador y JavaScript no puede leerla.
 */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<EstadoSesion>({ estado: 'cargando' })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    apiGet<Usuario>('/me', control.signal)
      .then((usuario) => setSesion({ estado: 'autenticado', usuario }))
      .catch((e: unknown) => {
        if (control.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) setSesion({ estado: 'anonimo' })
        else setSesion({ estado: 'error', mensaje: 'No se pudo conectar con el servidor.' })
      })
    return () => control.abort()
  }, [intento])

  // Si cualquier llamada responde 401 con la sesión abierta, la sesión venció.
  useEffect(() => {
    registrarAlPerderSesion(() =>
      setSesion((actual) =>
        actual.estado === 'autenticado'
          ? { estado: 'anonimo', aviso: 'Tu sesión venció. Volvé a iniciar sesión.' }
          : actual,
      ),
    )
    return () => registrarAlPerderSesion(null)
  }, [])

  const iniciarSesion = useCallback(async (credencialGoogle: string) => {
    try {
      const usuario = await apiPost<Usuario>('/auth/login', { credential: credencialGoogle })
      setSesion({ estado: 'autenticado', usuario })
    } catch (e) {
      const aviso =
        e instanceof ApiError && e.status === 403
          ? e.message // p. ej. "Solo se permiten cuentas de fgftrapani.com."
          : 'No se pudo iniciar sesión. Probá de nuevo.'
      setSesion({ estado: 'anonimo', aviso })
    }
  }, [])

  const cerrarSesion = useCallback(async () => {
    try {
      await apiPost('/auth/logout')
    } finally {
      olvidarCuentaGoogle()
      setSesion({ estado: 'anonimo' })
    }
  }, [])

  const reintentar = useCallback(() => {
    setSesion({ estado: 'cargando' })
    setIntento((n) => n + 1)
  }, [])

  const valor = useMemo<ContextoSesion>(
    () => ({ sesion, iniciarSesion, cerrarSesion, reintentar }),
    [sesion, iniciarSesion, cerrarSesion, reintentar],
  )

  return <SesionContexto value={valor}>{children}</SesionContexto>
}
