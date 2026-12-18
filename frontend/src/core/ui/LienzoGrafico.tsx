import { ActionIcon, Box, Tooltip } from '@mantine/core'
import { Download } from 'lucide-react'
import {
  useEffect,
  useImperativeHandle,
  useRef,
  type Ref,
  type RefObject,
} from 'react'
import {
  descargarGraficoPng,
  echarts,
  type ControlGrafico,
  type EChartsType,
  type OpcionGrafico,
} from './echartsMotor'

/**
 * Lienzo base reutilizable sobre Apache ECharts (Canvas).
 *
 * - Crea la instancia al montar y la destruye al desmontar.
 * - Ajusta automáticamente el tamaño ante cambios de ancho/alto (`ResizeObserver`),
 *   como abrir/cerrar el menú lateral o girar el celular.
 */
export function LienzoGrafico({
  opcion,
  alto,
  alClickElemento,
  ref,
}: {
  opcion: OpcionGrafico
  alto: number
  alClickElemento?: (indice: number) => void
  ref?: Ref<ControlGrafico>
}) {
  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const instanciaRef = useRef<EChartsType | null>(null)
  const clickCallbackRef = useRef(alClickElemento)

  useEffect(() => {
    clickCallbackRef.current = alClickElemento
  }, [alClickElemento])

  useImperativeHandle(
    ref,
    () => ({
      descargarPng(nombreArchivo = 'grafico') {
        if (instanciaRef.current) {
          descargarGraficoPng(instanciaRef.current, nombreArchivo)
        }
      },
    }),
    [],
  )

  useEffect(() => {
    const nodo = contenedorRef.current
    if (!nodo) return

    const instancia = echarts.init(nodo, undefined, { renderer: 'canvas' })
    instanciaRef.current = instancia

    instancia.on('click', 'series', (evento) => {
      if (typeof evento.dataIndex === 'number') {
        clickCallbackRef.current?.(evento.dataIndex)
      }
    })

    const observador = new ResizeObserver(() => {
      instancia.resize()
    })
    observador.observe(nodo)

    return () => {
      observador.disconnect()
      instancia.dispose()
      instanciaRef.current = null
    }
  }, [])

  useEffect(() => {
    instanciaRef.current?.setOption(opcion, { notMerge: true })
  }, [opcion])

  useEffect(() => {
    instanciaRef.current?.resize()
  }, [alto])

  return <Box ref={contenedorRef} h={alto} w="100%" aria-hidden />
}

/** Botón compacto de cabecera para exportar un `LienzoGrafico` como imagen PNG. */
export function BotonDescargarGrafico({
  graficoRef,
  nombreArchivo,
}: {
  graficoRef: RefObject<ControlGrafico | null>
  nombreArchivo: string
}) {
  return (
    <Tooltip label="Descargar gráfico (PNG)" withArrow>
      <ActionIcon
        variant="subtle"
        color="gray"
        size="md"
        aria-label="Descargar gráfico como imagen PNG"
        onClick={() => graficoRef.current?.descargarPng(nombreArchivo)}
      >
        <Download size={16} />
      </ActionIcon>
    </Tooltip>
  )
}
