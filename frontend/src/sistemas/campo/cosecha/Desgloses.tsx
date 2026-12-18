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
import { useRef, useState } from 'react'
import type { ControlGrafico } from '@/core/ui/echartsMotor'
import { GraficoBarras } from '@/core/ui/GraficoBarras'
import { BotonDescargarGrafico } from '@/core/ui/LienzoGrafico'
import { TablaJerarquica } from '@/core/ui/TablaJerarquica'
import {
  armarArbolCosecha,
  armarBarrasCosecha,
  armarMigasCosecha,
  nivelInicialCosecha,
  textoAccionNivel,
  type Nivel,
} from './desglosesDatos'
import { completarPadres } from './filtros'
import type { Filtros, FiltrosKilos, ReporteKilos } from './tipos'

/**
 * Desglose de los kilos: gráfico interactivo de barras (con drill-down por clic, migas
 * de pan, selector de nivel y descarga PNG) y tabla jerárquica etapa → módulo → lote.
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
  const claveFiltros = JSON.stringify([
    reporte.filtros.etapa,
    reporte.filtros.modulo,
    reporte.filtros.lote,
    nivelInicial,
  ])

  const aplicarFiltro = (destino: FiltrosKilos) => {
    alCambiarFiltros(catalogo ? completarPadres(catalogo, destino) : destino)
  }

  return (
    <Stack gap="md">
      {/* La key sincroniza el nivel sugerido cada vez que cambian los filtros en la URL. */}
      <GraficoPorNivel
        key={claveFiltros}
        reporte={reporte}
        nivelInicial={nivelInicial}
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
        />
      </Paper>
    </Stack>
  )
}

function GraficoPorNivel({
  reporte,
  nivelInicial,
  alFiltrar,
}: {
  reporte: ReporteKilos
  nivelInicial: Nivel
  alFiltrar: (destino: FiltrosKilos) => void
}) {
  const [nivel, setNivel] = useState<Nivel>(nivelInicial)
  const graficoRef = useRef<ControlGrafico | null>(null)

  const datos = armarBarrasCosecha(reporte, nivel)
  const migas = armarMigasCosecha(reporte.filtros)
  const hayClicables = datos.some((d) => d.clicable)
  const nombreArchivo = `cosecha-${nivel}-${reporte.desde}-${reporte.hasta}`

  return (
    <Paper withBorder shadow="xs" p="lg">
      <Group justify="space-between" gap="sm" mb="xs" wrap="wrap">
        <Title order={2} size="h4" id="kilos-por">
          Kilos por
        </Title>
        <Group gap="xs" wrap="nowrap">
          <SegmentedControl
            size="sm"
            aria-labelledby="kilos-por"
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
        unidad="kg"
        total={reporte.total_kilos}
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
