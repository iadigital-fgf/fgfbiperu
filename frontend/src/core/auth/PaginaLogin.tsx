import { Alert, Box, Center, Group, Image, Loader, Paper, Stack, Text, Title } from '@mantine/core'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { config } from '@/core/config'
import { cargarGoogle } from './google'
import { useSesion } from './sesionContexto'

/** Pantalla de ingreso con el botón oficial de Google. */
export function PaginaLogin({ aviso }: { aviso?: string }) {
  const { iniciarSesion } = useSesion()
  const contenedorBoton = useRef<HTMLDivElement>(null)
  const [ingresando, setIngresando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)

  useEffect(() => {
    if (!config.googleClientId) return
    let vigente = true
    cargarGoogle()
      .then((google) => {
        if (!vigente || !contenedorBoton.current) return
        google.initialize({
          client_id: config.googleClientId,
          hd: config.dominio,
          ux_mode: 'popup',
          callback: ({ credential }) => {
            setIngresando(true)
            void iniciarSesion(credential).finally(() => setIngresando(false))
          },
        })
        google.renderButton(contenedorBoton.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          locale: 'es',
          width: 280,
        })
      })
      .catch((e: unknown) => vigente && setErrorCarga(e instanceof Error ? e.message : String(e)))
    return () => {
      vigente = false
    }
  }, [iniciarSesion])

  return (
    <Center mih="100vh" bg="gray.0" p="md">
      <Paper component="main" withBorder shadow="sm" p="xl" w="100%" maw={380}>
        <Stack align="center" gap="sm" ta="center">
          <Image src="/favicon.svg" alt="" w={48} h={48} radius="md" />
          <Title order={1} size="h3">
            Centro de Reportería
          </Title>
          <Text c="dimmed">
            Ingresá con tu cuenta de <strong>{config.dominio}</strong>.
          </Text>

          {aviso && <AvisoLogin>{aviso}</AvisoLogin>}

          {!config.googleClientId ? (
            <AvisoLogin>El login no está configurado (falta VITE_GOOGLE_CLIENT_ID).</AvisoLogin>
          ) : errorCarga ? (
            <AvisoLogin>{errorCarga}. Revisá tu conexión y recargá la página.</AvisoLogin>
          ) : (
            // El botón lo dibuja Google (iframe): no se le pueden aplicar estilos de Mantine.
            <Box mih={44} mt="xs" aria-busy={ingresando}>
              <div ref={contenedorBoton} hidden={ingresando} />
              {ingresando && (
                <Group gap="xs">
                  <Loader size="xs" />
                  <Text c="dimmed">Ingresando…</Text>
                </Group>
              )}
            </Box>
          )}
        </Stack>
      </Paper>
    </Center>
  )
}

function AvisoLogin({ children }: { children: ReactNode }) {
  return (
    <Alert color="red" variant="light" w="100%" ta="left">
      {children}
    </Alert>
  )
}
