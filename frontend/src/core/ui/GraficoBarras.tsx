import { BarChart } from '@mantine/charts'
import { formatearNumero } from './formato'

export interface BarraDato {
  etiqueta: string
  valor: number
}

const ALTO_BARRA = 36
const ALTO_EJES = 32

/**
 * Barras horizontales con el valor al final de cada una. Es un resumen visual: los
 * lectores de pantalla lo saltean y leen la tabla con los datos exactos.
 */
export function GraficoBarras({
  datos,
  unidad,
  anchoEtiquetas = 110,
}: {
  datos: BarraDato[]
  /** Unidad de los valores, p. ej. "kg". */
  unidad: string
  /** Ancho (px) reservado para los nombres de las barras. */
  anchoEtiquetas?: number
}) {
  const conUnidad = (valor: number) => `${formatearNumero(valor)} ${unidad}`

  return (
    <BarChart
      h={Math.max(datos.length * ALTO_BARRA + ALTO_EJES, 120)}
      data={datos.map((d) => ({ etiqueta: d.etiqueta, valor: d.valor }))}
      dataKey="etiqueta"
      orientation="vertical"
      series={[{ name: 'valor', label: unidad, color: 'verde.7' }]}
      valueFormatter={conUnidad}
      withBarValueLabel
      valueLabelProps={{ position: 'right', fontSize: 12 }}
      yAxisProps={{ width: anchoEtiquetas }}
      xAxisProps={{ tickFormatter: formatearNumero }}
      gridAxis="x"
      maxBarWidth={28}
      // Deja lugar a la derecha para la etiqueta de la barra más larga.
      barChartProps={{ margin: { right: 72 } }}
      aria-hidden
    />
  )
}
