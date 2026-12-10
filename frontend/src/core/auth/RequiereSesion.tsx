import { Anchor, Center } from '@mantine/core'
import type { ReactNode } from 'react'
import { Cargando, MensajeError } from '@/core/ui/Estado'
import { PaginaLogin } from './PaginaLogin'
import { useSesion } from './sesionContexto'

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
        <Center mih="100vh" bg="gray.0">
          <Cargando />
        </Center>
      )
    case 'error':
      return (
        <Center mih="100vh" bg="gray.0" p="md">
          <MensajeError titulo={sesion.mensaje}>
            Revisá tu conexión.{' '}
            <Anchor component="button" type="button" onClick={reintentar}>
              Reintentar
            </Anchor>
          </MensajeError>
        </Center>
      )
  }
}
