import { Anchor } from '@mantine/core'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { MensajeError } from '@/core/ui/Estado'

/** Pantalla que se muestra si una ruta falla (p. ej. no se pudo descargar un sistema). */
export function ErrorRuta() {
  const error = useRouteError()
  const detalle = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Ocurrió un error inesperado.'

  return (
    <MensajeError titulo="Algo salió mal">
      {detalle} Probá recargar la página.{' '}
      <Anchor component={Link} to="/">
        Volver al inicio
      </Anchor>
    </MensajeError>
  )
}
