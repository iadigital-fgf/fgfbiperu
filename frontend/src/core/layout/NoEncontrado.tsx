import { Anchor } from '@mantine/core'
import { Link } from 'react-router'
import { MensajeVacio } from '@/core/ui/Estado'

export function NoEncontrado() {
  return (
    <MensajeVacio titulo="Página no encontrada">
      La dirección no existe o ya no está disponible.{' '}
      <Anchor component={Link} to="/">
        Volver al inicio
      </Anchor>
    </MensajeVacio>
  )
}
