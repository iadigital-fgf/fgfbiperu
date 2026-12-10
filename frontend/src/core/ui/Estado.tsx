import { Alert, EmptyState, Loader, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'

// Mensajes de estado reutilizables (cargando, vacío, error) para que todas las
// pantallas se vean y se comporten igual.

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <Stack align="center" gap="sm" py={48} role="status" aria-live="polite">
      <Loader size="md" />
      <Text c="dimmed">{texto}</Text>
    </Stack>
  )
}

export function MensajeVacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return <EmptyState py={48} title={titulo} description={children} />
}

/** Error destacado. Alert ya lleva role="alert": los lectores de pantalla lo anuncian. */
export function MensajeError({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <Alert color="red" variant="light" title={titulo} maw={560} mx="auto" my="xl">
      {children}
    </Alert>
  )
}
