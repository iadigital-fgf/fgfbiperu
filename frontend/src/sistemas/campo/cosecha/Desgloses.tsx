import {
  Anchor,
  Breadcrumbs,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { ChevronRight, MousePointerClick } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { ControlGrafico } from '@/core/ui/echartsMotor'
import { formatearDecimal, formatearNumero } from '@/core/ui/formato'
import { GraficoBarras } from '@/core/ui/GraficoBarras'
import { BotonDescargarGrafico } from '@/core/ui/LienzoGrafico'
import { TablaJerarquica, type DefinicionColumnaExtra } from '@/core/ui/TablaJerarquica'
import {
  armarArbolCosecha,
  armarBarrasCosecha,
  armarMigasCosecha,
  nivelInicialCosecha,
  textoAccionNivel,
  type MetricaCosecha,
  type Nivel,
} from './desglosesDatos'
import { completarPadres } from './filtros'
import type { Filtros, FiltrosKilos, ReporteKilos } from './tipos'

/**
 * Desglose de kilos y jabas: gráfico interactivo de barras (con selector Kilos/Jabas,
 * drill-down por clic, migas de pan y descarga PNG) y tabla jerárquica completa.
 */
export function Desgloses({
  reporte,
  catalogo,
  alCambiarFiltros,
}: {
  reporte: ReporteKilos
  catalogo: Filtros | null
  alCambiarFiltros: (nuevos: FiltrosKilos) => void
}) {
  const nivelInicial = nivelInicialCosecha(reporte)
  const tieneJabas = typeof reporte.total_jabas === 'number'
  const claveFiltros = JSON.stringify([
    reporte.filtros.etapa,
    reporte.filtros.modulo,
    reporte.filtros.lote,
    nivelInicial,
  ])

  const aplicarFiltro = (destino: FiltrosKilos) => {
    alCambiarFiltros(catalogo ? completarPadres(catalogo, destino) : destino)
  }

  const columnasTabla = useMemo<DefinicionColumnaExtra[]>(() => {
    if (!tieneJabas) return []
    const totalJabas = reporte.total_jabas ?? 0
    return [
      {
        id: 'jabas',
        etiqueta: 'Jabas',
        posicion: 'antes',
        ordenable: true,
        formatear: (nodo) => formatearNumero(nodo.extras?.jabas ?? 0),
        pie: formatearNumero(totalJabas),
      },
      {
        id: 'kgPorJaba',
        etiqueta: 'kg / jaba',
        posicion: 'despues',
        ordenable: true,
        formatear: (nodo) => {
          const jabas = nodo.extras?.jabas ?? 0
          return jabas > 0 ? formatearDecimal(nodo.valor / jabas) : '—'
        },
        pie: totalJabas > 0 ? formatearDecimal(reporte.total_kilos / totalJabas) : '—',
      },
    ]
  }, [tieneJabas, reporte.total_jabas, reporte.total_kilos])

  return (
    <Stack gap="md">
      {/* La key sincroniza el nivel sugerido cada vez que cambian los filtros en la URL. */}
      <GraficoPorNivel
        key={claveFiltros}
        reporte={reporte}
        nivelInicial={nivelInicial}
        tieneJabas={tieneJabas}
        alFiltrar={aplicarFiltro}
      />
      <Paper withBorder shadow="xs" p="lg">
        <Title order={2} size="h4" mb="sm">
          Detalle por etapa, módulo y lote
        </Title>
        <TablaJerarquica
          nodos={armarArbolCosecha(reporte)}
          total={reporte.total_kilos}
          unidad="kg"
          etiquetaValor="Kilos"
          columnasExtra={columnasTabla}
        />
      </Paper>
    </Stack>
  )
}

function GraficoPorNivel({
  reporte,
  nivelInicial,
  tieneJabas,
  alFiltrar,
}: {
  reporte: ReporteKilos
  nivelInicial: Nivel
  tieneJabas: boolean
  alFiltrar: (destino: FiltrosKilos) => void
}) {
  const [nivel, setNivel] = useState<Nivel>(nivelInicial)
  const [metrica, setMetrica] = useState<MetricaCosecha>('kilos')
  const graficoRef = useRef<ControlGrafico | null>(null)

  const metricaActiva: MetricaCosecha = tieneJabas ? metrica : 'kilos'
  const datos = armarBarrasCosecha(reporte, nivel, metricaActiva)
  const migas = armarMigasCosecha(reporte.filtros)
  const hayClicables = datos.some((d) => d.clicable)
  const nombreArchivo = `cosecha-${metricaActiva}-${nivel}-${reporte.desde}-${reporte.hasta}`

  const totalReferencia =
    metricaActiva === 'jabas' ? (reporte.total_jabas ?? 0) : reporte.total_kilos
  const unidadActiva = metricaActiva === 'jabas' ? 'jabas' : 'kg'

  return (
    <Paper withBorder shadow="xs" p="lg">
      <Group justify="space-between" gap="sm" mb="xs" wrap="wrap">
        <Group gap="xs" wrap="wrap">
          <Title order={2} size="h4" id="cosecha-grafico-titulo">
            {metricaActiva === 'jabas' ? 'Jabas por' : 'Kilos por'}
          </Title>
          {tieneJabas && (
            <SegmentedControl
              size="xs"
              aria-label="Métrica del gráfico"
              data={[
                { value: 'kilos', label: 'Kilos' },
                { value: 'jabas', label: 'Jabas' },
              ]}
              value={metricaActiva}
              onChange={(v) => setMetrica(v as MetricaCosecha)}
            />
          )}
        </Group>

        <Group gap="xs" wrap="nowrap">
          <SegmentedControl
            size="sm"
            aria-labelledby="cosecha-grafico-titulo"
            data={[
              { value: 'etapa', label: 'Etapa' },
              { value: 'modulo', label: 'Módulo' },
              { value: 'lote', label: 'Lote' },
            ]}
            value={nivel}
            onChange={(v) => setNivel(v as Nivel)}
          />
          <BotonDescargarGrafico graficoRef={graficoRef} nombreArchivo={nombreArchivo} />
        </Group>
      </Group>

      <Group justify="space-between" gap="xs" mb="md" wrap="wrap">
        <Breadcrumbs separator={<ChevronRight size={14} />} separatorMargin={6}>
          {migas.map((miga) =>
            miga.actual ? (
              <Text key={miga.etiqueta} size="sm" fw={600} c="verde.8">
                {miga.etiqueta}
              </Text>
            ) : (
              <Anchor
                key={miga.etiqueta}
                component="button"
                type="button"
                size="sm"
                c="dimmed"
                onClick={() => alFiltrar(miga.filtros)}
              >
                {miga.etiqueta}
              </Anchor>
            ),
          )}
        </Breadcrumbs>

        {hayClicables && (
          <Group gap={5} c="dimmed">
            <MousePointerClick size={14} />
            <Text size="xs">Hacé clic en una barra para profundizar</Text>
          </Group>
        )}
      </Group>

      <GraficoBarras
        ref={graficoRef}
        datos={datos}
        unidad={unidadActiva}
        total={totalReferencia}
        anchoEtiquetas={nivel === 'lote' && reporte.filtros.modulo === null ? 155 : 115}
        textoAccionClick={textoAccionNivel(nivel)}
        alClickBarra={(indice) => {
          const barra = datos[indice]
          if (!barra?.filtroDestino) return
          if (barra.nivelSiguiente) setNivel(barra.nivelSiguiente)
          alFiltrar(barra.filtroDestino)
        }}
      />

      {nivel === 'lote' && reporte.filtros.modulo === null && (
        <Text size="xs" c="dimmed" mt="xs">
          Cada lote se rotula con su módulo.
        </Text>
      )}
    </Paper>
  )
}
