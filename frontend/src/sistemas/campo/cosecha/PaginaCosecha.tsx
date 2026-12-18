import {
  Alert,
  Box,
  Button,
  Divider,
  Group,
  LoadingOverlay,
  Paper,
  Pill,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  Award,
  Boxes,
  CalendarArrowUp,
  Clock,
  FilterX,
  FlaskConical,
  Package,
  RefreshCw,
  Scale,
} from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Cargando, MensajeError } from '@/core/ui/Estado'
import {
  formatearDecimal,
  formatearFecha,
  formatearHora,
  formatearJabas,
  formatearKilos,
  formatearPorcentaje,
} from '@/core/ui/formato'
import { Pagina } from '@/core/ui/Pagina'
import { Desgloses } from './Desgloses'
import {
  escribirFiltros,
  hayFiltros,
  leerFiltros,
  quitarFiltro,
  SIN_FILTROS,
  validarContraCatalogo,
} from './filtros'
import { escribirPedido, ETIQUETAS, leerPedido, type Pedido } from './pedido'
import { calcularResumenCosecha } from './resumenCosecha'
import { SelectorFiltros } from './SelectorFiltros'
import { SelectorPeriodo } from './SelectorPeriodo'
import type { FiltrosKilos, ReporteKilos } from './tipos'
import { useFiltrosCosecha } from './useFiltrosCosecha'
import { useReporteCosecha, type Resultado } from './useReporteCosecha'

/** Reporte de cosecha: kilos y jabas del período y filtros elegidos (ambos viven en la URL). */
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
  // Un 422 en "personalizado" es un rango inválido: se muestra junto al calendario.
  const errorRango =
    r.estado === 'error' && r.status === 422 && pedido.tipo === 'personalizado' ? r.mensaje : null

  const irA = (fecha: string) =>
    cambiarPedido({ tipo: pedido.tipo === 'personalizado' ? 'dia' : pedido.tipo, fecha })

  return (
    <Pagina titulo="Cosecha" subtitulo="Kilos y jabas cosechados por etapa, módulo y lote.">
      <Stack gap="md">
        <AvisoPrueba />

        <Paper withBorder shadow="xs" p="md">
          <SelectorPeriodo
            pedido={pedido}
            hoy={r.hoy}
            rango={r.estado === 'listo' ? { desde: r.reporte.desde, hasta: r.reporte.hasta } : null}
            errorRango={errorRango}
            alCambiar={cambiarPedido}
          />
          <Divider my="md" />
          <SelectorFiltros catalogo={catalogo} filtros={filtros} alCambiar={cambiarFiltros} />
          {hayFiltros(filtros) && (
            <ChipsFiltrosActivos filtros={filtros} alCambiar={cambiarFiltros} />
          )}
        </Paper>

        {r.estado === 'cargando' && !visible && <Cargando texto={textoCarga(r.demorado)} />}

        {r.estado === 'error' && !errorRango && (
          <MensajeError titulo="No se pudieron cargar los datos">
            {r.mensaje}{' '}
            <Button
              variant="light"
              color="red"
              size="xs"
              ml="xs"
              leftSection={<RefreshCw size={14} />}
              loading={r.actualizando}
              onClick={() => void r.reintentar()}
            >
              Reintentar
            </Button>
          </MensajeError>
        )}

        {visible && (
          <Stack gap="md">
            <BarraEstadoReporte
              tipoEtiqueta={ETIQUETAS[visible.periodo?.tipo ?? 'personalizado']}
              desde={visible.reporte.desde}
              hasta={visible.reporte.hasta}
              leidoEn={visible.reporte.leido_en}
              actualizando={r.actualizando}
              alActualizar={() => void r.actualizar()}
            />

            <Box pos="relative">
              <LoadingOverlay
                visible={r.actualizando}
                zIndex={10}
                overlayProps={{ blur: 1 }}
                loaderProps={{
                  children: <CargaSuperpuesta demorado={r.demorado} />,
                }}
              />
              {visible.reporte.por_lote.length === 0 ? (
                <SinDatos
                  ultima={visible.reporte.ultima_fecha_con_datos}
                  conFiltros={hayFiltros(visible.reporte.filtros)}
                  alIrA={irA}
                  alQuitarFiltros={() => cambiarFiltros(SIN_FILTROS)}
                />
              ) : (
                <Stack gap="md">
                  <TarjetasResumen reporte={visible.reporte} />
                  <Desgloses
                    reporte={visible.reporte}
                    catalogo={catalogo.estado === 'listo' ? catalogo.catalogo : null}
                    alCambiarFiltros={cambiarFiltros}
                  />
                </Stack>
              )}
            </Box>
          </Stack>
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
    <Alert
      color="yellow"
      variant="light"
      icon={<FlaskConical size={18} />}
      title="Datos en etapa de prueba"
      role="note"
      py="xs"
    >
      Hoy los kilos pueden aparecer duplicados por una carga de prueba. Se van a corregir en el
      origen de los datos.
    </Alert>
  )
}

function ChipsFiltrosActivos({
  filtros,
  alCambiar,
}: {
  filtros: FiltrosKilos
  alCambiar: (nuevos: FiltrosKilos) => void
}) {
  return (
    <Group gap="xs" mt="sm" wrap="wrap">
      <Text size="xs" c="dimmed" fw={500}>
        Filtros activos:
      </Text>
      <Pill.Group>
        {filtros.etapa !== null && (
          <Pill
            size="sm"
            withRemoveButton
            removeButtonProps={{ 'aria-label': `Quitar filtro ${filtros.etapa}` }}
            onRemove={() => alCambiar(quitarFiltro(filtros, 'etapa'))}
          >
            Etapa: {filtros.etapa}
          </Pill>
        )}
        {filtros.modulo !== null && (
          <Pill
            size="sm"
            withRemoveButton
            removeButtonProps={{ 'aria-label': `Quitar filtro ${filtros.modulo}` }}
            onRemove={() => alCambiar(quitarFiltro(filtros, 'modulo'))}
          >
            Módulo: {filtros.modulo}
          </Pill>
        )}
        {filtros.lote !== null && (
          <Pill
            size="sm"
            withRemoveButton
            removeButtonProps={{ 'aria-label': `Quitar filtro Lote ${filtros.lote}` }}
            onRemove={() => alCambiar(quitarFiltro(filtros, 'lote'))}
          >
            Lote {filtros.lote}
          </Pill>
        )}
      </Pill.Group>
    </Group>
  )
}

function BarraEstadoReporte({
  tipoEtiqueta,
  desde,
  hasta,
  leidoEn,
  actualizando,
  alActualizar,
}: {
  tipoEtiqueta: string
  desde: string
  hasta: string
  leidoEn: string
  actualizando: boolean
  alActualizar: () => void
}) {
  return (
    <Group justify="space-between" gap="xs" wrap="wrap">
      <Text size="sm">
        <Text span c="dimmed">
          Período:
        </Text>{' '}
        <Text span fw={600}>
          {tipoEtiqueta}
        </Text>{' '}
        ·{' '}
        {desde === hasta
          ? formatearFecha(desde)
          : `del ${formatearFecha(desde)} al ${formatearFecha(hasta)}`}
      </Text>
      <Group gap="xs" wrap="nowrap">
        <Group gap={4} wrap="nowrap" c="dimmed">
          <Clock size={13} aria-hidden />
          <Text size="xs">Datos al {formatearHora(leidoEn)}</Text>
        </Group>
        <Button
          variant="light"
          color="verde"
          size="compact-xs"
          leftSection={<RefreshCw size={13} />}
          loading={actualizando}
          onClick={alActualizar}
        >
          Actualizar
        </Button>
      </Group>
    </Group>
  )
}

function TarjetasResumen({ reporte }: { reporte: ReporteKilos }) {
  const resumen = calcularResumenCosecha(reporte)
  const estiloTabular = { fontVariantNumeric: 'tabular-nums' } as const

  const textoLiderSecundario = resumen.lider
    ? [
        formatearKilos(resumen.lider.kilos),
        resumen.lider.jabas !== null ? formatearJabas(resumen.lider.jabas) : null,
        formatearPorcentaje(resumen.lider.proporcion),
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Sin producción registrada'

  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md">
      <Paper
        withBorder
        shadow="xs"
        p="lg"
        style={{ borderLeft: '4px solid var(--mantine-color-verde-7)' }}
      >
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
          <Text c="dimmed" size="xs" tt="uppercase" fw={600} lts={0.4}>
            Kilos cosechados
          </Text>
          <ThemeIcon variant="light" color="verde" size="md" radius="md">
            <Scale size={16} />
          </ThemeIcon>
        </Group>
        <Title order={2} fz={{ base: 26, md: 30 }} c="verde.8" mt={6} style={estiloTabular}>
          {formatearKilos(resumen.totalKilos)}
        </Title>
        <Text size="xs" c="dimmed" mt={6} style={estiloTabular}>
          {resumen.diasEnRango === 1
            ? 'Kilos teóricos de la jornada'
            : `Promedio: ${formatearKilos(resumen.promedioDiarioKilos)} / día (${resumen.diasEnRango} d)`}
        </Text>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
          <Text c="dimmed" size="xs" tt="uppercase" fw={600} lts={0.4}>
            Jabas cosechadas
          </Text>
          <ThemeIcon variant="light" color="verde" size="md" radius="md">
            <Package size={16} />
          </ThemeIcon>
        </Group>
        <Title order={3} fz={{ base: 24, md: 28 }} mt={6} style={estiloTabular}>
          {resumen.tieneJabas ? formatearJabas(resumen.totalJabas) : '—'}
        </Title>
        <Text size="xs" c="dimmed" mt={6} style={estiloTabular}>
          {!resumen.tieneJabas
            ? 'Disponible al unir rama de backend'
            : resumen.diasEnRango === 1
              ? 'Dato registrado en campo'
              : `Promedio: ${formatearJabas(resumen.promedioDiarioJabas)} / día`}
        </Text>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
          <Text c="dimmed" size="xs" tt="uppercase" fw={600} lts={0.4}>
            Kilos por jaba
          </Text>
          <ThemeIcon variant="light" color="verde" size="md" radius="md">
            <Boxes size={16} />
          </ThemeIcon>
        </Group>
        <Title order={3} fz={{ base: 24, md: 28 }} mt={6} style={estiloTabular}>
          {resumen.kilosPorJaba !== null ? `${formatearDecimal(resumen.kilosPorJaba)} kg` : '—'}
        </Title>
        <Text size="xs" c="dimmed" mt={6}>
          {resumen.modulosConDatos} {resumen.modulosConDatos === 1 ? 'módulo' : 'módulos'} ·{' '}
          {resumen.lotesConDatos} {resumen.lotesConDatos === 1 ? 'lote activo' : 'lotes activos'}
        </Text>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
          <Text c="dimmed" size="xs" tt="uppercase" fw={600} lts={0.4}>
            {resumen.lider?.etiquetaCategoria ?? 'Mayor aporte'}
          </Text>
          <ThemeIcon variant="light" color="yellow" size="md" radius="md">
            <Award size={16} />
          </ThemeIcon>
        </Group>
        <Title order={3} fz={{ base: 22, md: 26 }} mt={6} lineClamp={1}>
          {resumen.lider?.nombre ?? '—'}
        </Title>
        <Text size="xs" c="dimmed" mt={6} style={estiloTabular}>
          {textoLiderSecundario}
        </Text>
      </Paper>
    </SimpleGrid>
  )
}

function SinDatos({
  ultima,
  conFiltros,
  alIrA,
  alQuitarFiltros,
}: {
  ultima: string | null
  conFiltros: boolean
  alIrA: (fecha: string) => void
  alQuitarFiltros: () => void
}) {
  return (
    <Paper withBorder shadow="xs" p="lg">
      <Group justify="space-between" gap="md" wrap="wrap">
        <div>
          <Text fw={600}>
            {conFiltros ? 'Sin datos para este período y filtros.' : 'Sin datos para este período.'}
          </Text>
          <Text c="dimmed" size="sm">
            {ultima ? `Último dato disponible: ${formatearFecha(ultima)}` : 'Todavía no hay datos cargados.'}
          </Text>
        </div>
        <Group gap="xs" wrap="wrap">
          {conFiltros && (
            <Button
              variant="default"
              leftSection={<FilterX size={15} />}
              onClick={alQuitarFiltros}
            >
              Quitar filtros
            </Button>
          )}
          {ultima && (
            <Button
              leftSection={<CalendarArrowUp size={15} />}
              onClick={() => alIrA(ultima)}
            >
              Ir al {formatearFecha(ultima)}
            </Button>
          )}
        </Group>
      </Group>
    </Paper>
  )
}
