<template>
  <Loader v-if="!data && !error" />
  <div v-else>
    <Header />
    <main class="shell shell-narrow">
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <section v-if="data" class="runway" :class="{ 'is-paused': !data.open, 'is-done': finished }">
        <div class="lights runway-lights" aria-hidden="true">
          <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
        </div>
        <p class="eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="lede-small">{{ copy }}</p>
        <div v-if="data.progress.total" class="bar" aria-hidden="true">
          <span :style="{ width: `${(data.progress.done / data.progress.total) * 100}%` }"></span>
        </div>
        <p v-if="data.progress.total" class="progress">
          {{ data.progress.done }} de {{ data.progress.total }}
        </p>
        <div class="runway-actions">
          <button v-if="data.open && nextSlug" type="button" class="btn-primary btn-go" @click="start(false)">
            {{ data.progress.done ? 'Continuar' : 'Iniciar' }}
          </button>
          <button
            v-if="data.open && data.progress.done && firstSlug"
            type="button"
            class="btn-quiet"
            @click="start(true)"
          >
            Desde el inicio
          </button>
          <RouterLink class="btn-quiet" to="/categorias">Ver el programa</RouterLink>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import Loader from '../components/Loader.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { useSession } from '../session'
import { walkDirection } from '../walk'

const route = useRoute()
const router = useRouter()
const { syncPhase } = useSession()
const data = ref(null)
const error = ref('')

const actionable = computed(() => data.value?.categories.filter((category) => category.actionable) ?? [])
const firstSlug = computed(() => actionable.value[0]?.slug ?? data.value?.categories[0]?.slug ?? null)
const nextSlug = computed(() => {
  const pending = actionable.value.find((category) => !category.myChoiceName)
  return pending?.slug ?? firstSlug.value
})
const finished = computed(
  () => route.query.listo === '1' || (data.value?.progress.total > 0 && data.value.progress.done === data.value.progress.total),
)

const eyebrow = computed(() => {
  if (!data.value?.open) return 'En pausa'
  if (data.value.phase === 'voting') return 'Votación'
  return 'Nominaciones'
})

const title = computed(() => {
  if (!data.value) return ''
  if (!data.value.open) {
    return data.value.phase === 'voting' ? 'Votación en pausa' : 'Nominaciones en pausa'
  }
  if (finished.value) return 'Pasaste por todas'
  return data.value.phase === 'voting' ? 'La papeleta está lista' : 'La pista está abierta'
})

const copy = computed(() => {
  if (!data.value) return ''
  if (!data.value.open) {
    return data.value.phase === 'voting'
      ? 'La mesa detuvo la votación. Cuando la activen, sigues desde donde ibas.'
      : 'La mesa detuvo las nominaciones. Cuando las activen, sigues desde donde ibas.'
  }
  if (finished.value) {
    return data.value.phase === 'voting'
      ? 'Ya votaste en todas las categorías. Puedes repasar y cambiar un voto antes de los resultados.'
      : 'Ya nominaste en todas las categorías. Puedes repasar y cambiar una nominación mientras siga abierto.'
  }
  if (data.value.phase === 'voting') {
    return 'Vas a votar categoría por categoría. Un voto por categoría.'
  }
  return 'Vas a pasar por cada categoría. En cada una nomina a alguien o sigue a la siguiente.'
})

async function load() {
  try {
    const next = await api('/api/categories')
    if (next.phase === 'results') {
      router.replace('/categorias')
      return
    }
    data.value = next
    syncPhase(next.phase, next.open)
    error.value = ''
  } catch (err) {
    if (!data.value) error.value = errorMessage(err)
  }
}

usePoll(load, 5000)

function start(fromBeginning) {
  const slug = fromBeginning ? firstSlug.value : nextSlug.value
  if (!slug) return
  walkDirection.value = 'forward'
  router.push(`/recorrido/${slug}`)
}
</script>
