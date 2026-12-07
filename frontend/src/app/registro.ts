import type { SistemaFrontend } from '@/core/sistema'
import { campo } from '@/sistemas/campo'

/**
 * Registro de sistemas del frontend: ÚNICO lugar donde se enumeran.
 * Para sumar uno (p. ej. fábrica): crear src/sistemas/fabrica/ con su manifiesto
 * y agregarlo acá. El id tiene que coincidir con el del backend.
 */
export const SISTEMAS: readonly SistemaFrontend[] = [campo]

export const IDS_SISTEMAS: readonly string[] = SISTEMAS.map((s) => s.id)
