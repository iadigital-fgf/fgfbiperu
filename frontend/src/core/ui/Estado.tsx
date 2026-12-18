import { Alert, EmptyState, Loader, Paper, Stack, Text } from '@mantine/core'
import { AlertCircle, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

// Mensajes de estado reutilizables (cargando, vacío, error) para que todas las
// pantallas se vean y se comporten igual en escritorio y celular.

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <Stack align="center" gap="sm" py={48} role="status" aria-live="polite">
      <Loader size="md" color="verde" />
      <Text c="dimmed" size="sm" ta="center">
        {texto}
      </Text>
    </Stack>
  )
}

export function MensajeVacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <Paper withBorder shadow="xs" p="xl">
      <EmptyState
        py="md"
        variant="light"
        color="verde"
        icon={<Inbox size={28} />}
        title={titulo}
        description={children}
      />
    </Paper>
  )
}

/** Error destacado. Alert ya lleva role="alert": los lectores de pantalla lo anuncian. */
export function MensajeError({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <Alert
      color="red"
      variant="light"
      icon={<AlertCircle size={18} />}
      title={titulo}
      maw={580}
      mx="auto"
      my="lg"
    >
      {children}
    </Alert>
  )
}
