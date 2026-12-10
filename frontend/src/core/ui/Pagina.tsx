import { Box, Stack, Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'

/** Encabezado y contenedor estándar de cada pantalla. */
export function Pagina({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string
  subtitulo?: string
  children?: ReactNode
}) {
  return (
    <Box component="section" maw={1200} mx="auto">
      <Stack component="header" gap={4} mb="lg">
        <Title order={1} size="h2">
          {titulo}
        </Title>
        {subtitulo && <Text c="dimmed">{subtitulo}</Text>}
      </Stack>
      {children}
    </Box>
  )
}
