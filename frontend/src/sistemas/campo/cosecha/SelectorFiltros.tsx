import { Button, Group, Select, SimpleGrid, Text } from '@mantine/core'
import { FilterX, Grid2x2, Layers, MapPin } from 'lucide-react'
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
  }

  return (
    <StackFiltros conFiltros={hayFiltros(filtros)} alLimpiar={() => alCambiar(SIN_FILTROS)}>
      <Select
        {...comun}
        label="Etapa"
        leftSection={<Layers size={15} />}
        placeholder={listo ? 'Todas las etapas' : 'Cargando…'}
        data={op.etapas}
        value={filtros.etapa}
        onChange={(etapa) => elegir({ etapa, modulo: null, lote: null })}
      />
      <Select
        {...comun}
        label="Módulo"
        leftSection={<Grid2x2 size={15} />}
        placeholder={listo ? 'Todos los módulos' : 'Cargando…'}
        data={op.modulos}
        value={filtros.modulo}
        onChange={(modulo) => elegir({ etapa: filtros.etapa, modulo, lote: null })}
      />
      <Select
        {...comun}
        label="Lote"
        leftSection={<MapPin size={15} />}
        placeholder={listo ? 'Todos los lotes' : 'Cargando…'}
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
    </StackFiltros>
  )
}

function StackFiltros({
  conFiltros,
  alLimpiar,
  children,
}: {
  conFiltros: boolean
  alLimpiar: () => void
  children: React.ReactNode
}) {
  return (
    <Group align="flex-end" gap="md" wrap="wrap">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" style={{ flex: 1, minWidth: 240 }}>
        {children}
      </SimpleGrid>
      {conFiltros && (
        <Button
          variant="subtle"
          color="gray"
          size="sm"
          leftSection={<FilterX size={15} />}
          onClick={alLimpiar}
        >
          Limpiar filtros
        </Button>
      )}
    </Group>
  )
}
