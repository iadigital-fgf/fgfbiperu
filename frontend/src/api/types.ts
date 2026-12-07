// Mantener alineado con backend/app/schemas
export interface Health {
  status: string
  version: string
}

export interface Item {
  id: number
  name: string
  description: string | null
  price: number
}

export type ItemCreate = Omit<Item, 'id'>
