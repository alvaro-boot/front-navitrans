<template>
  <Loader v-if="!data && !error" />
  <div v-else>
    <header class="topbar">
      <GoldLine />
      <div class="topbar-row">
        <RouterLink to="/" class="brand">NAVITRANS</RouterLink>
        <RouterLink to="/" class="btn-ghost">La ball</RouterLink>
      </div>
    </header>
    <main class="shell shell-narrow">
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <Transition :name="stageName" mode="out-in">
        <section v-if="!data?.published" key="wait" class="runway">
          <div class="lights runway-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <p class="eyebrow">La noche</p>
          <h1>Resultados</h1>
          <p class="lede-small">La mesa todavía no los publica. Esta página se abre sola cuando salgan.</p>
        </section>
        <section v-else-if="cursor === 'lobby'" key="lobby" class="runway">
          <div class="lights runway-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <p class="eyebrow">La noche</p>
          <h1>Resultados</h1>
          <p class="lede-small">Los premios de la escena pasan uno por uno.</p>
          <div class="runway-actions">
            <button type="button" class="btn-primary btn-go" :disabled="!total" @click="start">
              Empezar
            </button>
          </div>
        </section>
        <section v-else-if="cursor === 'end'" key="end" class="runway">
          <div class="lights runway-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <p class="eyebrow">Resultados</p>
          <h1>Así quedó la noche</h1>
          <p class="lede-small">Ya pasaron todas las categorías.</p>
          <div class="runway-actions">
            <button type="button" class="btn-primary" @click="start">Desde el inicio</button>
            <RouterLink v-if="me?.participant" class="btn-quiet" to="/categorias">Ver el programa</RouterLink>
            <RouterLink v-else class="btn-quiet" to="/">Entrar con tu AKA</RouterLink>
          </div>
        </section>
        <section v-else-if="current" :key="current.slug" class="runway reveal">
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
          <nav class="stepper">
            <button type="button" class="btn-quiet" :disabled="cursor === 0" @click="go(cursor - 1)">
              Anterior
            </button>
            <p>{{ cursor + 1 }} / {{ total }}</p>
            <button type="button" class="btn-primary btn-go" @click="forward">
              {{ cursor + 1 < total ? 'Siguiente' : 'Cerrar' }}
            </button>
          </nav>
        </section>
      </Transition>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import GoldLine from '../components/GoldLine.vue'
import Loader from '../components/Loader.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { useSession } from '../session'
import { titleOf } from '../text'

const KEY = 'navitrans-reveal'
const { me } = useSession()
const data = ref(null)
const error = ref('')
const cursor = ref('lobby')
const direction = ref('forward')
let restored = false

const total = computed(() => data.value?.categories?.length ?? 0)
const current = computed(() =>
  typeof cursor.value === 'number' ? data.value?.categories?.[cursor.value] ?? null : null,
)
const stageName = computed(() => (direction.value === 'back' ? 'stage-back' : 'stage-forward'))

function remember(value) {
  cursor.value = value
  if (value === 'lobby') sessionStorage.removeItem(KEY)
  else sessionStorage.setItem(KEY, String(value))
}

function start() {
  direction.value = 'forward'
  remember(0)
}

function go(next) {
  direction.value = 'back'
  remember(next)
}

function forward() {
  direction.value = 'forward'
  if (typeof cursor.value !== 'number') return
  remember(cursor.value + 1 < total.value ? cursor.value + 1 : 'end')
}

function pad(order) {
  return String(order).padStart(2, '0')
}

async function load() {
  try {
    const next = await api('/api/results')
    data.value = next
    error.value = ''
    if (!next.published) {
      cursor.value = 'lobby'
      sessionStorage.removeItem(KEY)
      restored = false
      return
    }
    if (restored) return
    restored = true
    const saved = sessionStorage.getItem(KEY)
    if (saved === 'end') {
      cursor.value = 'end'
      return
    }
    const index = Number(saved)
    if (saved != null && Number.isInteger(index) && index >= 0 && index < next.categories.length) {
      cursor.value = index
    }
  } catch (err) {
    if (!data.value) error.value = errorMessage(err)
  }
}

usePoll(load, 4000)
</script>
