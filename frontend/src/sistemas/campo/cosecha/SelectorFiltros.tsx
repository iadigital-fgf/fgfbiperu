import { Button, Group, Select, Text } from '@mantine/core'
import { completarPadres, hayFiltros, opciones, SIN_FILTROS } from './filtros'
import type { FiltrosKilos } from './tipos'
import type { EstadoFiltros } from './useFiltrosCosecha'

/**
 * Filtros en cascada: etapa → módulo → lote. Cambiar uno de arriba limpia los de abajo;
 * elegir uno de abajo completa los de arriba.
 */
export function SelectorFiltros({
  catalogo,
  filtros,
  alCambiar,
}: {
  catalogo: EstadoFiltros
  filtros: FiltrosKilos
  alCambiar: (filtros: FiltrosKilos) => void
}) {
  if (catalogo.estado === 'error') {
    return (
      <Text c="red" size="sm" role="alert">
        No se pudieron cargar los filtros: {catalogo.mensaje}
      </Text>
    )
  }

  const listo = catalogo.estado === 'listo'
  const op = listo ? opciones(catalogo.catalogo, filtros) : { etapas: [], modulos: [], lotes: [] }
  const elegir = (nuevos: FiltrosKilos) =>
    alCambiar(listo ? completarPadres(catalogo.catalogo, nuevos) : nuevos)
  const comun = {
    clearable: true,
    searchable: true,
    disabled: !listo,
    w: { base: '100%', sm: 200 },
  }

  return (
    <Group align="flex-end" gap="md">
      <Select
        {...comun}
        label="Etapa"
        placeholder={listo ? 'Todas' : 'Cargando…'}
        data={op.etapas}
        value={filtros.etapa}
        onChange={(etapa) => elegir({ etapa, modulo: null, lote: null })}
      />
      <Select
        {...comun}
        label="Módulo"
        placeholder={listo ? 'Todos' : 'Cargando…'}
        data={op.modulos}
        value={filtros.modulo}
        onChange={(modulo) => elegir({ etapa: filtros.etapa, modulo, lote: null })}
      />
      <Select
        {...comun}
        label="Lote"
        placeholder={listo ? 'Todos' : 'Cargando…'}
        data={op.lotes.map((lote) => ({ value: String(lote), label: `Lote ${lote}` }))}
        value={filtros.lote === null ? null : String(filtros.lote)}
        onChange={(lote) =>
          elegir({
            etapa: filtros.etapa,
            modulo: filtros.modulo,
            lote: lote === null ? null : Number(lote),
          })
        }
      />
      {hayFiltros(filtros) && (
        <Button variant="subtle" onClick={() => alCambiar(SIN_FILTROS)}>
          Limpiar filtros
        </Button>
      )}
    </Group>
  )
}
