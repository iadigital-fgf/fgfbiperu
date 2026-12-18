import { Group, SegmentedControl, Select, Stack } from '@mantine/core'
import { DatePickerInput, type DatesRangeValue } from '@mantine/dates'
import { Calendar, CalendarRange } from 'lucide-react'
import { useState } from 'react'
import { OPCIONES, type Pedido, type TipoSelector } from './pedido'

const FORMATO = 'DD/MM/YYYY'

/**
 * Elige el período: tipo + fecha de referencia, o desde–hasta en "personalizado".
 * Solo arma el pedido: el rango real lo calcula el backend.
 */
export function SelectorPeriodo({
  pedido,
  hoy,
  rango,
  errorRango,
  alCambiar,
}: {
  pedido: Pedido
  /** "Hoy" según el backend (hora de Perú), para mostrar en el calendario. */
  hoy: string | null
  /** Rango que respondió el backend: punto de partida al pasar a "personalizado". */
  rango: { desde: string; hasta: string } | null
  /** Mensaje del backend si rechazó el rango personalizado (422). */
  errorRango: string | null
  alCambiar: (pedido: Pedido) => void
}) {
  const cambiarTipo = (valor: string | null) => {
    const tipo = (valor ?? 'dia') as TipoSelector
    if (tipo === pedido.tipo) return
    if (tipo === 'personalizado') {
      // Arranca con el rango que se está viendo, para ajustarlo desde ahí.
      alCambiar({ tipo, desde: rango?.desde, hasta: rango?.hasta })
    } else {
      // Conserva el día de referencia: el último día del rango que se estaba viendo.
      const fecha = pedido.tipo === 'personalizado' ? pedido.hasta : pedido.fecha
      alCambiar({ tipo, fecha })
    }
  }

  return (
    <Stack gap="sm">
      <SegmentedControl
        visibleFrom="md"
        data={OPCIONES}
        value={pedido.tipo}
        onChange={cambiarTipo}
        aria-label="Tipo de período"
        style={{ alignSelf: 'flex-start' }}
      />
      <Select
        hiddenFrom="md"
        label="Período"
        leftSection={<CalendarRange size={16} />}
        data={OPCIONES}
        value={pedido.tipo}
        onChange={cambiarTipo}
        allowDeselect={false}
      />

      <Group align="flex-end" gap="md">
        {pedido.tipo === 'personalizado' ? (
          // La key reinicia la selección a medio hacer cuando el rango cambia desde afuera.
          <RangoPersonalizado
            key={`${pedido.desde}|${pedido.hasta}`}
            desde={pedido.desde}
            hasta={pedido.hasta}
            error={errorRango}
            alElegir={(desde, hasta) => alCambiar({ tipo: 'personalizado', desde, hasta })}
          />
        ) : (
          <DatePickerInput
            label="Fecha de referencia"
            description="Cualquier día del período"
            leftSection={<Calendar size={16} />}
            valueFormat={FORMATO}
            value={pedido.fecha ?? hoy}
            onChange={(fecha) => fecha && alCambiar({ tipo: pedido.tipo, fecha })}
            w={{ base: '100%', sm: 210 }}
          />
        )}
      </Group>
    </Stack>
  )
}

/**
 * Desde–hasta en un solo calendario. El pedido se manda recién cuando están las dos
 * fechas; mientras tanto la selección vive acá. Un solo día también es un rango.
 */
function RangoPersonalizado({
  desde,
  hasta,
  error,
  alElegir,
}: {
  desde?: string
  hasta?: string
  error: string | null
  alElegir: (desde: string, hasta: string) => void
}) {
  const [valor, setValor] = useState<DatesRangeValue<string>>([desde ?? null, hasta ?? null])

  return (
    <DatePickerInput
      type="range"
      allowSingleDateInRange
      label="Desde – hasta"
      description="Hasta un año"
      placeholder="Elegí las dos fechas"
      leftSection={<CalendarRange size={16} />}
      valueFormat={FORMATO}
      value={valor}
      onChange={(nuevo) => {
        setValor(nuevo)
        const [d, h] = nuevo
        if (d && h) alElegir(d, h)
      }}
      error={error}
      w={{ base: '100%', sm: 280 }}
    />
  )
}
