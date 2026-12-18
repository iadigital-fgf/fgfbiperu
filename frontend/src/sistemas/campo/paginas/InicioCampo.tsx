import { Badge, Card, Group, SimpleGrid, Text } from '@mantine/core'
import { ArrowRight, FileBarChart2 } from 'lucide-react'
import { Link } from 'react-router'
import { useSistema } from '@/core/layout/menuContexto'
import { MensajeVacio } from '@/core/ui/Estado'
import { Pagina } from '@/core/ui/Pagina'

export function InicioCampo() {
  const sistema = useSistema('campo')
  const secciones = sistema?.secciones ?? []

  return (
    <Pagina titulo={sistema?.nombre ?? 'Campo'} subtitulo={sistema?.descripcion}>
      {secciones.length === 0 ? (
        <MensajeVacio titulo="Todavía no hay reportes disponibles">
          Los reportes de campo se van a sumar a medida que estén listos los datos.
        </MensajeVacio>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {secciones.map((seccion) => (
            <Card
              key={seccion.id}
              component={Link}
              to={`/campo/${seccion.id}`}
              withBorder
              shadow="xs"
              padding="lg"
              h="100%"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Group gap={8} wrap="nowrap">
                  <FileBarChart2 size={18} color="var(--mantine-color-verde-7)" />
                  <Text size="lg" fw={600} c="verde.7">
                    {seccion.nombre}
                  </Text>
                </Group>
                {seccion.soloDesarrollo && (
                  <Badge size="xs" variant="light" color="yellow">
                    Dev
                  </Badge>
                )}
              </Group>
              <Text c="dimmed" mt="xs">
                {seccion.descripcion}
              </Text>
              <Group gap={4} mt="md" c="verde.7">
                <Text size="sm" fw={500}>
                  Abrir reporte
                </Text>
                <ArrowRight size={15} />
              </Group>
            </Card>
          ))}
        </SimpleGrid>
      )}
    </Pagina>
  )
}
