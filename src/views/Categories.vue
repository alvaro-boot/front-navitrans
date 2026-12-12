<template>
  <Loader v-if="!data && !error" />
  <div v-else>
    <Header />
    <main class="shell">
      <header class="page-intro">
        <p class="eyebrow">{{ PHASE_LABEL[data?.phase] || 'Programa' }}</p>
        <h1>El programa</h1>
        <p class="lede-small">{{ intro }}</p>
        <RouterLink v-if="data?.phase === 'results'" class="btn-primary walk-link" to="/resultados">
          Pasar los ganadores
        </RouterLink>
        <RouterLink v-else-if="data" class="back walk-link" to="/recorrido">
          Ir al recorrido
        </RouterLink>
        <template v-if="data && data.phase !== 'results' && data.progress.total">
          <div class="bar" aria-hidden="true">
            <span :style="{ width: `${(data.progress.done / data.progress.total) * 100}%` }"></span>
          </div>
          <p class="progress">{{ data.progress.done }} de {{ data.progress.total }}</p>
        </template>
      </header>
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <template v-if="data">
        <div class="section-head">
          <h2>Categorías</h2>
        </div>
        <div class="grid">
          <RouterLink
            v-for="category in main"
            :key="category.slug"
            class="card"
            :class="cardClass(category)"
            :to="data.phase === 'results' ? `/categorias/${category.slug}` : `/recorrido/${category.slug}`"
          >
            <span class="index">{{ pad(category.sortOrder) }}</span>
            <h2>{{ titleOf(category.name) }}</h2>
            <span class="year-tag">del año</span>
            <p class="status">{{ status(category) }}</p>
          </RouterLink>
        </div>
        <div class="section-head">
          <h2>Menciones de la noche</h2>
        </div>
        <p class="lede-small">Una nominación por mención. Pasan las cinco con más apoyo.</p>
        <div class="grid">
          <RouterLink
            v-for="category in mentions"
            :key="category.slug"
            class="card card-mention"
            :class="cardClass(category)"
            :to="data.phase === 'results' ? `/categorias/${category.slug}` : `/recorrido/${category.slug}`"
          >
            <span class="index">{{ pad(category.sortOrder) }}</span>
            <h2>{{ titleOf(category.name) }}</h2>
            <span class="year-tag">del año</span>
            <p class="status">{{ status(category) }}</p>
          </RouterLink>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import Header from '../components/Header.vue'
import Loader from '../components/Loader.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { PHASE_LABEL, useSession } from '../session'
import { titleOf } from '../text'

const { syncPhase } = useSession()
const data = ref(null)
const error = ref('')
let hasData = false

const intro = computed(() => {
  if (data.value?.phase === 'voting') {
    return data.value.open
      ? 'La papeleta ya está armada. En el recorrido votas una categoría a la vez.'
      : 'La votación está en pausa. La mesa tiene que activarla.'
  }
  if (data.value?.phase === 'results') return 'Así quedó la noche.'
  return data.value?.open
    ? 'En el recorrido nomina una categoría a la vez. Si ya está nominada, súmate. Si no, agrégala.'
    : 'Las nominaciones están en pausa. La mesa tiene que activarlas.'
})

const main = computed(() => data.value?.categories.filter((category) => !category.isMention) ?? [])
const mentions = computed(() => data.value?.categories.filter((category) => category.isMention) ?? [])

async function load() {
  try {
    const next = await api('/api/categories')
    data.value = next
    syncPhase(next.phase, next.open)
    if (!hasData) error.value = ''
    hasData = true
  } catch (err) {
    if (!hasData) error.value = errorMessage(err)
  }
}

usePoll(load, 8000)

function pad(order) {
  return String(order).padStart(2, '0')
}

function cardClass(category) {
  return {
    'is-done': Boolean(category.myChoiceName),
    'is-empty': data.value?.phase !== 'nominations' && !category.actionable && !category.leaders?.length,
  }
}

function status(category) {
  const phase = data.value?.phase
  if (phase === 'nominations') {
    return category.myChoiceName ? `Tu nominación: ${category.myChoiceName}` : 'Sin nominar'
  }
  if (phase === 'voting') {
    if (!category.actionable) return 'Nadie pasó'
    return category.myChoiceName ? `Tu voto: ${category.myChoiceName}` : 'Sin votar'
  }
  if (!category.finalistCount) return 'Sin pase'
  if (!category.leaders?.length) return 'Sin votos'
  if (category.leaders.length === 1) return `Gana ${category.leaders[0]}`
  return `Empate entre ${category.leaders.join(', ')}`
}
</script>
