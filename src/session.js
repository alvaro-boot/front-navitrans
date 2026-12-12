import { ref } from 'vue'
import { api } from './api'

export const PHASE_LABEL = {
  nominations: 'Nominaciones',
  voting: 'Votación',
  results: 'Resultados',
}

const me = ref(undefined)

export function useSession() {
  async function refresh() {
    const data = await api('/api/me')
    me.value = data
    return data
  }

  function syncPhase(phase, open) {
    if (!me.value) return
    const next = { ...me.value }
    if (phase) next.phase = phase
    if (typeof open === 'boolean') next.open = open
    me.value = next
  }

  return { me, refresh, syncPhase }
}
