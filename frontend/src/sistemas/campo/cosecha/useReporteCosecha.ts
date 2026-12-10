import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/core/api/cliente'
import { pedirKilos, pedirPeriodo } from './api'
import type { Pedido } from './pedido'
import type { FiltrosKilos, Periodo, ReporteKilos } from './tipos'

export interface Resultado {
  /** Período calculado por el backend (null en "personalizado": el rango lo eligió el usuario). */
  periodo: Periodo | null
  reporte: ReporteKilos
}

export type EstadoReporte =
  | { estado: 'incompleto' }
  | { estado: 'cargando'; demorado: boolean }
  | { estado: 'error'; mensaje: string; status: number | null }
  | ({ estado: 'listo' } & Resultado)

type Respuesta = Extract<EstadoReporte, { estado: 'error' | 'listo' }> & { clave: string }

/** A partir de cuánto se avisa que la consulta está tardando (la primera a Fabric, 1–13 s). */
const AVISO_DEMORA_MS = 1500

/**
 * Pide los kilos del período (con filtros opcionales). Para los tipos fijos, primero le pide el rango al
 * backend (el frontend no calcula rangos); en "personalizado" usa desde–hasta.
 *
 * Cada pedido tiene una clave. Mientras la última respuesta no sea la del pedido
 * vigente, el estado es "cargando". Si el pedido cambia antes de que llegue la
 * respuesta, la anterior se cancela: una respuesta vieja nunca pisa a la nueva.
 * `anterior` es el último resultado bueno, para seguir mostrándolo mientras carga.
 */
export function useReporteCosecha(pedido: Pedido, filtros: FiltrosKilos) {
  const [intento, setIntento] = useState(0)
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const [anterior, setAnterior] = useState<Resultado | null>(null)
  const [claveDemorada, setClaveDemorada] = useState<string | null>(null)

  const { tipo } = pedido
  const fecha = pedido.tipo === 'personalizado' ? undefined : pedido.fecha
  const desde = pedido.tipo === 'personalizado' ? pedido.desde : undefined
  const hasta = pedido.tipo === 'personalizado' ? pedido.hasta : undefined
  const incompleto = tipo === 'personalizado' && (!desde || !hasta)
  const { etapa, modulo, lote } = filtros
  const clave = JSON.stringify([tipo, fecha, desde, hasta, etapa, modulo, lote, intento])

  useEffect(() => {
    if (incompleto) return
    const control = new AbortController()
    const temporizador = setTimeout(() => setClaveDemorada(clave), AVISO_DEMORA_MS)

    const filtrosKilos = { etapa, modulo, lote }
    const obtener = async (): Promise<Resultado> => {
      if (tipo === 'personalizado') {
        const reporte = await pedirKilos(desde!, hasta!, filtrosKilos, control.signal)
        return { periodo: null, reporte }
      }
      const periodo = await pedirPeriodo(tipo, fecha, control.signal)
      const reporte = await pedirKilos(periodo.desde, periodo.hasta, filtrosKilos, control.signal)
      return { periodo, reporte }
    }

    obtener()
      .then((resultado) => {
        setRespuesta({ clave, estado: 'listo', ...resultado })
        setAnterior(resultado)
      })
      .catch((e: unknown) => {
        if (control.signal.aborted) return
        // 401: el cliente ya avisó a la sesión y se muestra el login; acá no hay nada que hacer.
        if (e instanceof ApiError && e.status === 401) return
        setRespuesta(
          e instanceof ApiError
            ? { clave, estado: 'error', mensaje: e.message, status: e.status }
            : {
                clave,
                estado: 'error',
                mensaje: 'No se pudo conectar con el servidor.',
                status: null,
              },
        )
      })
      .finally(() => clearTimeout(temporizador))

    return () => {
      control.abort()
      clearTimeout(temporizador)
    }
  }, [tipo, fecha, desde, hasta, etapa, modulo, lote, incompleto, clave])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  let estado: EstadoReporte
  if (incompleto) estado = { estado: 'incompleto' }
  else if (respuesta?.clave === clave) estado = respuesta
  else estado = { estado: 'cargando', demorado: claveDemorada === clave }

  return { ...estado, anterior, reintentar }
}
