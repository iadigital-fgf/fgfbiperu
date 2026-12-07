import { useEffect, useState } from 'react'
import { apiGet, apiPost } from './api/client'
import type { Health, Item, ItemCreate } from './api/types'

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiGet<Health>('/health').then(setHealth).catch((e) => setError(String(e)))
    apiGet<Item[]>('/items').then(setItems).catch((e) => setError(String(e)))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const created = await apiPost<Item, ItemCreate>('/items', {
        name,
        description: null,
        price: Number(price),
      })
      setItems((prev) => [...prev, created])
      setName('')
      setPrice('')
      setError(null)
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <main>
      <h1>fgfbiperu</h1>
      <p>
        API: {health ? `${health.status} (v${health.version})` : 'conectando…'}
      </p>
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" required />
        <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Precio" type="number" step="0.01" min="0" required />
        <button type="submit">Agregar</button>
      </form>

      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name} — {item.price.toFixed(2)}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
