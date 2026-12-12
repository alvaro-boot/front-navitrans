const apiBase = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'No se pudo completar la acción.')
    error.status = response.status
    throw error
  }
  return data
}

export function errorMessage(error) {
  if (error?.message === 'Failed to fetch') return 'No hay conexión con el servidor.'
  return error?.message || 'No se pudo completar la acción.'
}
