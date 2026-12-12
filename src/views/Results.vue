<template>
  <Loader v-if="!data && !error" />
  <div v-else>
    <header class="topbar">
      <GoldLine />
      <div class="topbar-row">
        <RouterLink to="/" class="brand">NAVITRANS</RouterLink>
        <RouterLink to="/" class="btn-ghost">Inicio</RouterLink>
      </div>
    </header>
    <main class="shell shell-narrow">
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <Transition :name="stageName" mode="out-in">
        <section v-if="!data?.published || !current" key="wait" class="runway">
          <div class="lights runway-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <p class="eyebrow">La noche</p>
          <h1>Resultados</h1>
          <p class="lede-small">La mesa todavía no los publica. Esta página se abre sola cuando salgan.</p>
        </section>
        <section v-else :key="current.slug" class="runway reveal">
          <div class="lights runway-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <p class="eyebrow">
            {{ pad(current.sortOrder) }} · {{ current.isMention ? 'Mención' : 'Categoría' }}
            · {{ cursor + 1 }} de {{ total }}
          </p>
          <h1 class="cat-title">{{ titleOf(current.name) }}</h1>
          <p class="year-tag">del año</p>
          <p v-if="current.winners.length" class="reveal-kicker">
            {{ current.winners.length > 1 ? 'Ganan' : 'Gana' }}
          </p>
          <template v-if="current.winners.length">
            <p v-for="winner in current.winners" :key="winner.name" class="winner-name">{{ winner.name }}</p>
          </template>
          <p v-else class="lede-small">Esta categoría se queda sin ganador.</p>
        </section>
      </Transition>
    </main>
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue'
import GoldLine from '../components/GoldLine.vue'
import Loader from '../components/Loader.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { titleOf } from '../text'

const STEP_MS = 5000
const data = ref(null)
const error = ref('')
const cursor = ref(0)
const direction = ref('forward')
let timer = 0
let started = false

const total = computed(() => data.value?.categories?.length ?? 0)
const current = computed(() => data.value?.categories?.[cursor.value] ?? null)
const stageName = computed(() => (direction.value === 'back' ? 'stage-back' : 'stage-forward'))

function pad(order) {
  return String(order).padStart(2, '0')
}

function stop() {
  window.clearInterval(timer)
  timer = 0
}

function arm() {
  stop()
  if (!started || total.value < 2 || document.hidden) return
  timer = window.setInterval(() => {
    direction.value = 'forward'
    cursor.value = (cursor.value + 1) % total.value
  }, STEP_MS)
}

function onHide() {
  if (document.hidden) stop()
  else arm()
}

document.addEventListener('visibilitychange', onHide)
onUnmounted(() => {
  stop()
  document.removeEventListener('visibilitychange', onHide)
})

async function load() {
  try {
    const next = await api('/api/results')
    data.value = next
    error.value = ''
    if (!next.published || !next.categories.length) {
      started = false
      cursor.value = 0
      stop()
      return
    }
    if (cursor.value >= next.categories.length) cursor.value = 0
    if (!started) {
      started = true
      cursor.value = 0
      arm()
    }
  } catch (err) {
    if (!data.value) error.value = errorMessage(err)
  }
}

usePoll(load, 4000)
</script>
