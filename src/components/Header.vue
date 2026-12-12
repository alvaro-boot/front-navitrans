<template>
  <header class="topbar">
    <GoldLine />
    <div class="topbar-row">
      <RouterLink :to="me?.phase === 'results' ? '/categorias' : '/recorrido'" class="brand">NAVITRANS</RouterLink>
      <div class="topbar-meta">
        <RouterLink class="btn-ghost" to="/resultados">Resultados</RouterLink>
        <span v-if="pill" class="phase-pill">{{ pill }}</span>
        <span v-if="me?.participant" class="whoami">{{ me.participant.aka }}</span>
        <button type="button" class="btn-ghost" @click="salir">Salir</button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import GoldLine from './GoldLine.vue'
import { api } from '../api'
import { PHASE_LABEL, useSession } from '../session'

const router = useRouter()
const { me, refresh } = useSession()
const pill = computed(() => {
  const label = PHASE_LABEL[me.value?.phase]
  if (!label) return ''
  if (me.value.open === false && me.value.phase !== 'results') return `${label} en pausa`
  return label
})

async function salir() {
  await api('/api/logout', { method: 'POST' })
  await refresh()
  router.push('/')
}
</script>
