import {
  ActionIcon,
  Anchor,
  AppShell,
  Avatar,
  Badge,
  Box,
  Burger,
  Button,
  Collapse,
  Divider,
  Group,
  NavLink,
  Stack,
  Text,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  FileBarChart2,
  Home,
  Layers,
  LogOut,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, Outlet, useMatch } from 'react-router'
import { useSesion, useUsuario } from '@/core/auth/sesionContexto'
import { useMenu, type MenuSistemaVista } from './menuContexto'

/**
 * Estructura común del portal: barra superior, menú lateral y el contenido de
 * la ruta actual. Debajo del punto de corte "md" el menú se abre con el botón ☰.
 */
export function Shell() {
  const [menuAbierto, { toggle, close }] = useDisclosure(false)

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 256, breakpoint: 'md', collapsed: { mobile: !menuAbierto } }}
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
            <Group gap={8} wrap="nowrap">
              <BarChart3 size={20} aria-hidden />
              <span>Centro de Reportería</span>
            </Group>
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
        leftSection={<LogOut size={14} />}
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
    <Stack gap={4}>
      <EnlaceMenu
        to="/"
        etiqueta="Inicio"
        icono={<Home size={17} />}
        exacto
        alNavegar={alNavegar}
      />
      <Divider my={4} label="Sistemas" labelPosition="left" />
      {menu.sistemas.map((sistema) => (
        <GrupoSistema key={sistema.id} sistema={sistema} alNavegar={alNavegar} />
      ))}
    </Stack>
  )
}

function GrupoSistema({
  sistema,
  alNavegar,
}: {
  sistema: MenuSistemaVista
  alNavegar: () => void
}) {
  const [abierto, setAbierto] = useState(true)
  const enSistema = useMatch({ path: `/${sistema.id}/*`, end: false }) !== null
  const IconoSistema = sistema.icono ?? Layers
  const tieneSecciones = sistema.secciones.length > 0
  const idSecciones = `menu-secciones-${sistema.id}`

  return (
    <Stack gap={2}>
      <Group gap={2} wrap="nowrap">
        <Box style={{ flex: 1, minWidth: 0 }}>
          <EnlaceMenu
            to={`/${sistema.id}`}
            etiqueta={sistema.nombre}
            icono={<IconoSistema size={17} />}
            exacto
            resaltarPadre={enSistema}
            alNavegar={() => {
              setAbierto(true)
              alNavegar()
            }}
          />
        </Box>
        {tieneSecciones && (
          <ActionIcon
            variant="subtle"
            color="gray"
            size="md"
            onClick={() => setAbierto((v) => !v)}
            aria-label={abierto ? `Ocultar reportes de ${sistema.nombre}` : `Mostrar reportes de ${sistema.nombre}`}
            aria-expanded={abierto}
            aria-controls={idSecciones}
          >
            {abierto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </ActionIcon>
        )}
      </Group>

      {tieneSecciones && (
        <Collapse expanded={abierto} id={idSecciones}>
          <Stack gap={2} mt={2}>
            {sistema.secciones.map((seccion) => (
              <EnlaceMenu
                key={seccion.id}
                to={`/${sistema.id}/${seccion.id}`}
                etiqueta={seccion.nombre}
                icono={<FileBarChart2 size={15} />}
                derecha={
                  seccion.soloDesarrollo ? (
                    <Badge size="xs" variant="light" color="yellow" title="Visible en desarrollo">
                      Dev
                    </Badge>
                  ) : undefined
                }
                sangria
                alNavegar={alNavegar}
              />
            ))}
          </Stack>
        </Collapse>
      )}
    </Stack>
  )
}

/** Opción del menú: NavLink de Mantine que navega con React Router y se marca si está activa. */
function EnlaceMenu({
  to,
  etiqueta,
  icono,
  derecha,
  exacto = false,
  sangria = false,
  resaltarPadre = false,
  alNavegar,
}: {
  to: string
  etiqueta: string
  icono?: ReactNode
  derecha?: ReactNode
  /** Activa solo en esa dirección exacta (no en sus sub-rutas). */
  exacto?: boolean
  sangria?: boolean
  resaltarPadre?: boolean
  alNavegar: () => void
}) {
  const activo = useMatch({ path: to, end: exacto }) !== null

  return (
    <NavLink
      component={Link}
      to={to}
      label={etiqueta}
      leftSection={icono}
      rightSection={derecha}
      active={activo}
      aria-current={activo ? 'page' : undefined}
      onClick={alNavegar}
      pl={sangria ? 'xl' : undefined}
      fw={activo || resaltarPadre ? 600 : undefined}
      c={!activo && resaltarPadre ? 'verde.8' : undefined}
      style={{ borderRadius: 'var(--mantine-radius-sm)' }}
    />
  )
}
