import {
  Anchor,
  AppShell,
  Avatar,
  Burger,
  Button,
  Group,
  NavLink,
  Stack,
  Text,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Link, Outlet, useMatch } from 'react-router'
import { useSesion, useUsuario } from '@/core/auth/sesionContexto'
import { useMenu } from './menuContexto'

/**
 * Estructura común del portal: barra superior, menú lateral y el contenido de
 * la ruta actual. Debajo del punto de corte "md" el menú se abre con el botón ☰.
 */
export function Shell() {
  const [menuAbierto, { toggle, close }] = useDisclosure(false)

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 248, breakpoint: 'md', collapsed: { mobile: !menuAbierto } }}
      padding="lg"
    >
      <AppShell.Header bg="verde.7" c="white" withBorder={false}>
        <Group h="100%" px="md" gap="sm" wrap="nowrap">
          <Burger
            opened={menuAbierto}
            onClick={toggle}
            hiddenFrom="md"
            size="sm"
            color="white"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
            aria-controls="menu-principal"
          />
          <Anchor component={Link} to="/" c="white" fw={600} underline="never">
            Centro de Reportería
          </Anchor>
          <MenuUsuario />
        </Group>
      </AppShell.Header>

      <AppShell.Navbar id="menu-principal" component="nav" aria-label="Menú principal" p="sm">
        {/* En el celular, elegir una opción cierra el menú. */}
        <AppShell.Section grow style={{ overflowY: 'auto' }}>
          <MenuSistemas alNavegar={close} />
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main bg="gray.0">
        <Outlet />
      </AppShell.Main>
    </AppShell>
  )
}

function MenuUsuario() {
  const usuario = useUsuario()
  const { cerrarSesion } = useSesion()

  return (
    <Group ml="auto" gap="sm" wrap="nowrap" miw={0}>
      <Avatar
        src={usuario.foto}
        name={usuario.nombre}
        alt=""
        size={32}
        color="verde"
        variant="white"
        // La foto viene de Google: sin referrer, Google no ve desde qué sitio se pide.
        imageProps={{ referrerPolicy: 'no-referrer' }}
      />
      {/* En el celular solo se ve la foto y el botón para salir. */}
      <Text visibleFrom="sm" truncate maw="22ch" title={usuario.email}>
        {usuario.nombre}
      </Text>
      <Button
        variant="outline"
        color="white"
        size="xs"
        flex="none"
        onClick={() => void cerrarSesion()}
      >
        Salir
      </Button>
    </Group>
  )
}

function MenuSistemas({ alNavegar }: { alNavegar: () => void }) {
  const menu = useMenu()

  const nota = (texto: string) => (
    <Text c="dimmed" size="sm" m="xs">
      {texto}
    </Text>
  )
  if (menu.estado === 'cargando') return nota('Cargando…')
  if (menu.estado === 'error') return nota('No se pudo cargar el menú.')
  if (menu.sistemas.length === 0) return nota('No tenés sistemas habilitados.')

  return (
    <Stack gap={2}>
      <EnlaceMenu to="/" etiqueta="Inicio" exacto alNavegar={alNavegar} />
      {menu.sistemas.map((sistema) => (
        <Stack key={sistema.id} gap={2}>
          <EnlaceMenu
            to={`/${sistema.id}`}
            etiqueta={sistema.nombre}
            exacto
            alNavegar={alNavegar}
          />
          {sistema.secciones.map((seccion) => (
            <EnlaceMenu
              key={seccion.id}
              to={`/${sistema.id}/${seccion.id}`}
              etiqueta={seccion.nombre}
              sangria
              alNavegar={alNavegar}
            />
          ))}
        </Stack>
      ))}
    </Stack>
  )
}

/** Opción del menú: NavLink de Mantine que navega con React Router y se marca si está activa. */
function EnlaceMenu({
  to,
  etiqueta,
  exacto = false,
  sangria = false,
  alNavegar,
}: {
  to: string
  etiqueta: string
  /** Activa solo en esa dirección exacta (no en sus sub-rutas). */
  exacto?: boolean
  sangria?: boolean
  alNavegar: () => void
}) {
  const activo = useMatch({ path: to, end: exacto }) !== null

  return (
    <NavLink
      component={Link}
      to={to}
      label={etiqueta}
      active={activo}
      aria-current={activo ? 'page' : undefined}
      onClick={alNavegar}
      pl={sangria ? 'xl' : undefined}
      fw={activo ? 600 : undefined}
    />
  )
}
