import {
  Alert,
  Box,
  Button,
  Divider,
  Group,
  LoadingOverlay,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useSearchParams } from 'react-router'
import { Cargando, MensajeError } from '@/core/ui/Estado'
import { formatearFecha, formatearHora, formatearKilos } from '@/core/ui/formato'
import { Pagina } from '@/core/ui/Pagina'
import { Desgloses } from './Desgloses'
import { escribirFiltros, hayFiltros, leerFiltros, validarContraCatalogo } from './filtros'
import { escribirPedido, ETIQUETAS, leerPedido, type Pedido } from './pedido'
import { SelectorFiltros } from './SelectorFiltros'
import { SelectorPeriodo } from './SelectorPeriodo'
import type { FiltrosKilos } from './tipos'
import { useFiltrosCosecha } from './useFiltrosCosecha'
import { useReporteCosecha, type Resultado } from './useReporteCosecha'

/** Reporte de cosecha: kilos del período y los filtros elegidos (los dos viven en la URL). */
export function PaginaCosecha() {
  const [params, setParams] = useSearchParams()
  const pedido = leerPedido(params)
  const catalogo = useFiltrosCosecha()
  // Con el catálogo cargado, se descartan los filtros de la URL que no existen o no encajan.
  const filtrosUrl = leerFiltros(params)
  const filtros =
    catalogo.estado === 'listo' ? validarContraCatalogo(catalogo.catalogo, filtrosUrl) : filtrosUrl
  const r = useReporteCosecha(pedido, filtros)

  const cambiarPedido = (nuevo: Pedido) => setParams((actuales) => escribirPedido(actuales, nuevo))
  const cambiarFiltros = (nuevos: FiltrosKilos) =>
    setParams((actuales) => escribirFiltros(actuales, nuevos))

  // Mientras carga se sigue mostrando el último resultado bueno, atenuado.
  const visible: Resultado | null =
    r.estado === 'listo' ? r : r.estado === 'cargando' ? r.anterior : null
  const hoy = r.anterior?.periodo?.hoy ?? null
  // Un 422 en "personalizado" es un rango inválido: se muestra junto al calendario.
  const errorRango =
    r.estado === 'error' && r.status === 422 && pedido.tipo === 'personalizado' ? r.mensaje : null

  const irA = (fecha: string) =>
    cambiarPedido({ tipo: pedido.tipo === 'personalizado' ? 'dia' : pedido.tipo, fecha })

  return (
    <Pagina titulo="Cosecha" subtitulo="Kilos cosechados por etapa, módulo y lote.">
      <Stack gap="md">
        <AvisoPrueba />

        <Paper withBorder shadow="xs" p="md">
          <SelectorPeriodo
            pedido={pedido}
            hoy={hoy}
            rango={r.estado === 'listo' ? { desde: r.reporte.desde, hasta: r.reporte.hasta } : null}
            errorRango={errorRango}
            alCambiar={cambiarPedido}
          />
          <Divider my="md" />
          <SelectorFiltros catalogo={catalogo} filtros={filtros} alCambiar={cambiarFiltros} />
        </Paper>

        {r.estado === 'cargando' && !visible && <Cargando texto={textoCarga(r.demorado)} />}

        {r.estado === 'error' && !errorRango && (
          <MensajeError titulo="No se pudieron cargar los datos">
            {r.mensaje}{' '}
            <Button variant="light" color="red" size="xs" ml="xs" onClick={r.reintentar}>
              Reintentar
            </Button>
          </MensajeError>
        )}

        {visible && (
          <Box pos="relative">
            <LoadingOverlay
              visible={r.estado === 'cargando'}
              zIndex={10}
              overlayProps={{ blur: 1 }}
              loaderProps={{
                children: <CargaSuperpuesta demorado={r.estado === 'cargando' && r.demorado} />,
              }}
            />
            <Stack gap="md">
              <Group justify="space-between" gap="xs">
                <Text>
                  <Text span c="dimmed">
                    Período:
                  </Text>{' '}
                  {ETIQUETAS[visible.periodo?.tipo ?? 'personalizado']} ·{' '}
                  {visible.reporte.desde === visible.reporte.hasta
                    ? formatearFecha(visible.reporte.desde)
                    : `del ${formatearFecha(visible.reporte.desde)} al ${formatearFecha(visible.reporte.hasta)}`}
                </Text>
                <Text size="sm" c="dimmed">
                  Datos al {formatearHora(visible.reporte.leido_en)}
                </Text>
              </Group>
              {visible.reporte.por_lote.length === 0 ? (
                <SinDatos
                  ultima={visible.reporte.ultima_fecha_con_datos}
                  conFiltros={hayFiltros(visible.reporte.filtros)}
                  alIrA={irA}
                />
              ) : (
                <>
                  <Total kilos={visible.reporte.total_kilos} />
                  <Desgloses reporte={visible.reporte} />
                </>
              )}
            </Stack>
          </Box>
        )}
      </Stack>
    </Pagina>
  )
}

function textoCarga(demorado: boolean) {
  return demorado
    ? 'Consultando Fabric… la primera consulta puede tardar unos segundos.'
    : 'Cargando…'
}

function CargaSuperpuesta({ demorado }: { demorado: boolean }) {
  return <Cargando texto={textoCarga(demorado)} />
}

function AvisoPrueba() {
  return (
    <Alert color="yellow" variant="light" title="Datos en etapa de prueba" role="note">
      Hoy los kilos pueden aparecer duplicados por una carga de prueba. Se van a corregir en el
      origen de los datos.
    </Alert>
  )
}

function Total({ kilos }: { kilos: number }) {
  return (
    <Paper withBorder shadow="xs" p="lg">
      <Text c="dimmed" size="sm">
        Total del período
      </Text>
      <Title order={2} fz={40} c="verde.7">
        {formatearKilos(kilos)}
      </Title>
    </Paper>
  )
}

function SinDatos({
  ultima,
  conFiltros,
  alIrA,
}: {
  ultima: string | null
  conFiltros: boolean
  alIrA: (fecha: string) => void
}) {
  return (
    <Paper withBorder shadow="xs" p="lg">
      <Group justify="space-between" gap="md">
        <div>
          <Text fw={600}>
            {conFiltros ? 'Sin datos para este período y filtros.' : 'Sin datos para este período.'}
          </Text>
          <Text c="dimmed">
            {ultima ? `Último dato: ${formatearFecha(ultima)}` : 'Todavía no hay datos cargados.'}
          </Text>
        </div>
        {ultima && <Button onClick={() => alIrA(ultima)}>Ir al {formatearFecha(ultima)}</Button>}
      </Group>
    </Paper>
  )
}
