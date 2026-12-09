import type { ReactNode } from 'react'
import { Cargando, MensajeError } from '@/core/ui/Estado'
import { PaginaLogin } from './PaginaLogin'
import { useSesion } from './sesionContexto'
import estilos from './PaginaLogin.module.css'

/**
 * Muestra el contenido solo con sesión iniciada; si no, la pantalla de login.
 *
 * El login se muestra en la misma dirección que pidió el usuario: después de
 * entrar queda en la página que quería ver.
 */
export function RequiereSesion({ children }: { children: ReactNode }) {
  const { sesion, reintentar } = useSesion()

  switch (sesion.estado) {
    case 'autenticado':
      return children
    case 'anonimo':
      return <PaginaLogin aviso={sesion.aviso} />
    case 'cargando':
      return (
        <div className={estilos.fondo}>
          <Cargando />
        </div>
      )
    case 'error':
      return (
        <div className={estilos.fondo}>
          <MensajeError titulo={sesion.mensaje}>
            Revisá tu conexión.{' '}
            <button type="button" className={estilos.enlace} onClick={reintentar}>
              Reintentar
            </button>
          </MensajeError>
        </div>
      )
  }
}
