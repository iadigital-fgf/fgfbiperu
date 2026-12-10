import { Card, SimpleGrid, Text } from '@mantine/core'
import { Link } from 'react-router'
import { useMenu } from '@/core/layout/menuContexto'
import { Cargando, MensajeError, MensajeVacio } from '@/core/ui/Estado'
import { Pagina } from '@/core/ui/Pagina'
import estilos from './InicioPortal.module.css'

/** Página de inicio: una tarjeta por cada sistema que el usuario puede ver. */
export function InicioPortal() {
  const menu = useMenu()

  return (
    <Pagina titulo="Inicio" subtitulo="Elegí un sistema para ver sus reportes.">
      {menu.estado === 'cargando' && <Cargando />}
      {menu.estado === 'error' && (
        <MensajeError titulo="No se pudo conectar con el servidor">
          Revisá tu conexión y recargá la página.
        </MensajeError>
      )}
      {menu.estado === 'listo' && menu.sistemas.length === 0 && (
        <MensajeVacio titulo="No tenés sistemas habilitados">
          Pedile acceso al área de Sistemas.
        </MensajeVacio>
      )}
      {menu.estado === 'listo' && menu.sistemas.length > 0 && (
        <SimpleGrid component="ul" cols={{ base: 1, sm: 2, lg: 3 }} className={estilos.lista}>
          {menu.sistemas.map((s) => (
            <li key={s.id}>
              <Card
                component={Link}
                to={`/${s.id}`}
                withBorder
                shadow="xs"
                padding="lg"
                h="100%"
                className={estilos.tarjeta}
              >
                <Text size="lg" fw={600} c="verde.7">
                  {s.nombre}
                </Text>
                <Text c="dimmed" mt={4}>
                  {s.descripcion}
                </Text>
                <Text size="sm" c="dimmed" mt="auto" pt="sm">
                  {s.secciones.length === 0
                    ? 'Sin reportes todavía'
                    : `${s.secciones.length} ${s.secciones.length === 1 ? 'reporte' : 'reportes'}`}
                </Text>
              </Card>
            </li>
          ))}
        </SimpleGrid>
      )}
    </Pagina>
  )
}
