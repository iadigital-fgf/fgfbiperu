import { Group, Paper, SegmentedControl, Stack, Text, Title } from '@mantine/core'
import { useState } from 'react'
import { GraficoBarras, type BarraDato } from '@/core/ui/GraficoBarras'
import { TablaJerarquica, type NodoJerarquia } from '@/core/ui/TablaJerarquica'
import type { ReporteKilos } from './tipos'

type Nivel = 'etapa' | 'modulo' | 'lote'

// Nombres para los valores vacíos (null) que puede traer la capa oro.
const nombreEtapa = (etapa: string | null) => etapa ?? 'Sin etapa'
const nombreModulo = (modulo: string | null) => modulo ?? 'Sin módulo'
const nombreLote = (lote: number | null) => (lote === null ? 'Sin lote' : `Lote ${lote}`)

/**
 * Desglose de los kilos: un gráfico de barras (con selector de nivel) y una sola tabla
 * con la jerarquía etapa → módulo → lote y sus subtotales. El orden es el que manda el
 * backend (vacíos al final).
 */
export function Desgloses({ reporte }: { reporte: ReporteKilos }) {
  // Con un módulo o lote filtrado, lo útil es ver sus lotes; si no, los módulos.
  const { modulo, lote } = reporte.filtros
  const nivelInicial: Nivel = modulo !== null || lote !== null ? 'lote' : 'modulo'

  return (
    <Stack gap="md">
      {/* La key reinicia el nivel elegido cuando cambian los filtros. */}
      <GraficoPorNivel key={nivelInicial} reporte={reporte} nivelInicial={nivelInicial} />
      <Paper withBorder shadow="xs" p="lg">
        <Title order={2} size="h4" mb="sm">
          Detalle por etapa, módulo y lote
        </Title>
        <TablaJerarquica
          nodos={arbol(reporte)}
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
}: {
  reporte: ReporteKilos
  nivelInicial: Nivel
}) {
  const [nivel, setNivel] = useState<Nivel>(nivelInicial)

  return (
    <Paper withBorder shadow="xs" p="lg">
      <Group justify="space-between" gap="sm" mb="md">
        <Title order={2} size="h4" id="kilos-por">
          Kilos por
        </Title>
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
      </Group>
      <GraficoBarras
        datos={barras(reporte, nivel)}
        unidad="kg"
        anchoEtiquetas={nivel === 'lote' ? 150 : 110}
      />
      {nivel === 'lote' && (
        <Text size="xs" c="dimmed" mt="xs">
          Cada lote se rotula con su módulo.
        </Text>
      )}
    </Paper>
  )
}

function barras(reporte: ReporteKilos, nivel: Nivel): BarraDato[] {
  if (nivel === 'etapa') {
    return reporte.por_etapa.map((f) => ({ etiqueta: nombreEtapa(f.etapa), valor: f.kilos }))
  }
  if (nivel === 'modulo') {
    return reporte.por_modulo.map((f) => ({ etiqueta: nombreModulo(f.modulo), valor: f.kilos }))
  }
  return reporte.por_lote.map((f) => ({
    etiqueta: `${nombreModulo(f.modulo)} · ${nombreLote(f.lote)}`,
    valor: f.kilos,
  }))
}

/** Arma el árbol etapa → módulo → lote con los subtotales que ya calculó el backend. */
function arbol(reporte: ReporteKilos): NodoJerarquia[] {
  return reporte.por_etapa.map((e) => ({
    clave: JSON.stringify([e.etapa]),
    nombre: nombreEtapa(e.etapa),
    valor: e.kilos,
    hijos: reporte.por_modulo
      .filter((m) => m.etapa === e.etapa)
      .map((m) => ({
        clave: JSON.stringify([e.etapa, m.modulo]),
        nombre: nombreModulo(m.modulo),
        valor: m.kilos,
        hijos: reporte.por_lote
          .filter((l) => l.etapa === e.etapa && l.modulo === m.modulo)
          .map((l) => ({
            clave: JSON.stringify([e.etapa, m.modulo, l.lote]),
            nombre: nombreLote(l.lote),
            valor: l.kilos,
          })),
      })),
  }))
}
