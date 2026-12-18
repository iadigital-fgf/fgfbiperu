// Registro modular de Apache ECharts (tree-shaking): solo se empaquetan los tipos de
// gráfico, componentes y el renderizador Canvas que efectivamente usa la app.
import { BarChart, LineChart, type BarSeriesOption, type LineSeriesOption } from 'echarts/charts'
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  type DataZoomComponentOption,
  type GridComponentOption,
  type LegendComponentOption,
  type TooltipComponentOption,
} from 'echarts/components'
import * as echarts from 'echarts/core'
import type { ComposeOption, EChartsType } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { COLORES_GRAFICO } from './tema'

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
])

export type OpcionGrafico = ComposeOption<
  | BarSeriesOption
  | LineSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | DataZoomComponentOption
>

export interface ControlGrafico {
  descargarPng: (nombreArchivo?: string) => void
}

/** Exporta el lienzo actual de ECharts como imagen PNG en alta resolución (2x). */
export function descargarGraficoPng(instancia: EChartsType, nombreArchivo: string): void {
  const url = instancia.getDataURL({
    type: 'png',
    pixelRatio: 2,
    backgroundColor: COLORES_GRAFICO.fondo,
  })
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo.endsWith('.png') ? nombreArchivo : `${nombreArchivo}.png`
  enlace.click()
}

export { echarts, type EChartsType }
