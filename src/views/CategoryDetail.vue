<template>
  <Loader v-if="!data && !error" />
  <div v-else>
    <Header />
    <Transition :name="stageName" mode="out-in">
    <main v-if="data" :key="data.category.slug" class="shell shell-narrow">
      <RouterLink class="back" :to="walking ? '/recorrido' : '/categorias'">
        {{ walking ? 'Recorrido' : 'Programa' }}
      </RouterLink>
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <p v-if="data && !data.open && data.phase !== 'results'" class="banner">
        {{ data.phase === 'voting' ? 'La votación está en pausa.' : 'Las nominaciones están en pausa.' }}
      </p>
      <template v-if="data">
        <p class="eyebrow">
          {{ pad(data.category.sortOrder) }} · {{ data.category.isMention ? 'Mención' : 'Categoría' }}
          <template v-if="walking && data.step"> · {{ data.step.index }} de {{ data.step.total }}</template>
        </p>
        <h1 class="cat-title">{{ titleOf(data.category.name) }}</h1>
        <p class="year-tag">del año</p>
        <p class="lede-small">{{ note }}</p>
        <p v-if="data.myChoiceName" class="choice-banner">
          {{ data.phase === 'nominations' ? 'Tu nominación:' : 'Tu voto:' }}
          <strong>{{ data.myChoiceName }}</strong>
        </p>
        <div v-if="data.entries.length" class="list">
          <template v-for="entry in data.entries" :key="entry.id">
            <button
              v-if="canPick(entry)"
              type="button"
              class="entry"
              :disabled="pending"
              :aria-label="aria(entry)"
              @click="choose(entry)"
            >
              <EntryCard :entry="entry" :phase="data.phase" :mine="false" />
            </button>
            <article
              v-else
              class="entry"
              :class="{ 'is-mine': entry.id === data.myChoiceId, 'is-winner': entry.winner }"
            >
              <EntryCard :entry="entry" :phase="data.phase" :mine="entry.id === data.myChoiceId" />
            </article>
          </template>
        </div>
        <form v-if="data.phase === 'nominations' && data.open" class="add-box" @submit.prevent="addPerson">
          <label for="nuevo">Agregar a alguien más</label>
          <p class="fine">Si su AKA ya está en la lista, tu nominación se suma.</p>
          <div class="add-row">
            <input
              id="nuevo"
              v-model="name"
              maxlength="40"
              autocomplete="off"
              placeholder="AKA que todavía no está"
            />
            <button class="btn-primary" type="submit" :disabled="pending || name.trim().length < 2">
              Nominar
            </button>
          </div>
        </form>
        <nav v-if="walking && data.step" class="stepper">
          <button type="button" class="btn-quiet" :disabled="!data.step.prev" @click="go(data.step.prev, 'back')">
            Anterior
          </button>
          <p>{{ data.step.index }} / {{ data.step.total }}</p>
          <button type="button" class="btn-primary" :class="{ 'btn-go': data.myChoiceName }" @click="forward">
            {{ data.step.next ? 'Siguiente' : 'Terminar' }}
          </button>
        </nav>
      </template>
    </main>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import Loader from '../components/Loader.vue'
import EntryCard from '../components/EntryCard.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { useSession } from '../session'
import { titleOf } from '../text'
import { walkDirection } from '../walk'

const route = useRoute()
const router = useRouter()
const { syncPhase } = useSession()
const walking = computed(() => route.meta.walk === true)
const stageName = computed(() => (walkDirection.value === 'back' ? 'stage-back' : 'stage-forward'))
const data = ref(null)
const error = ref('')
const name = ref('')
const pending = ref(false)
let hasData = false
let hop = 0

onUnmounted(() => window.clearTimeout(hop))

const note = computed(() => {
  if (!data.value) return ''
  if (data.value.phase === 'nominations') {
    return 'Una nominación por AKA. Súmate a alguien de la lista o agrega a otra persona.'
  }
  if (data.value.phase === 'results') return 'Gana quien tenga más votos de la votación. Las nominaciones no se suman.'
  if (!data.value.entries.length) return 'Nadie fue nominado en esta categoría.'
  if (data.value.tied) return 'Empate en el corte: pasan más de cinco.'
  if (data.value.shortList) return 'Pasaron todas las personas nominadas.'
  return 'Pasan las cinco más nominadas. Elige una.'
})

async function load() {
  if (pending.value) return
  try {
    const next = await api(`/api/categories/${route.params.slug}`)
    data.value = next
    syncPhase(next.phase, next.open)
    if (!hasData) error.value = ''
    hasData = true
  } catch (err) {
    if (!hasData) error.value = errorMessage(err)
  }
}

usePoll(load, 4000)

watch(
  () => route.params.slug,
  (slug, previous) => {
    if (!slug || slug === previous) return
    name.value = ''
    error.value = ''
    load()
  },
)

function pad(order) {
  return String(order).padStart(2, '0')
}

function canPick(entry) {
  if (!data.value || !data.value.open || data.value.phase === 'results') return false
  if (data.value.phase === 'nominations' || data.value.phase === 'voting') {
    return entry.id !== data.value.myChoiceId
  }
  return false
}

function go(slug, direction) {
  if (!slug) return
  window.clearTimeout(hop)
  walkDirection.value = direction
  router.push(`/recorrido/${slug}`)
}

function forward() {
  if (!data.value?.step) return
  if (data.value.step.next) go(data.value.step.next, 'forward')
  else router.push({ path: '/recorrido', query: { listo: '1' } })
}

function queueHop() {
  if (!walking.value || !data.value?.open) return
  window.clearTimeout(hop)
  hop = window.setTimeout(() => {
    if (pending.value) return
    forward()
  }, 720)
}

function aria(entry) {
  return data.value?.phase === 'voting' ? `Votar a ${entry.name}` : `Nominar a ${entry.name}`
}

async function choose(entry) {
  if (pending.value || !data.value) return
  if (data.value.myChoiceName && data.value.myChoiceName !== entry.name) {
    const kind = data.value.phase === 'voting' ? 'voto' : 'nominación'
    const ok = window.confirm(`Tu ${kind} pasará de ${data.value.myChoiceName} a ${entry.name}.`)
    if (!ok) return
  }
  const saved = await send(data.value.phase === 'voting' ? 'vote' : 'nominate', { nomineeId: entry.id })
  if (saved) queueHop()
}

async function addPerson() {
  if (pending.value || !data.value) return
  const aka = name.value.trim()
  if (aka.length < 2) {
    error.value = 'Escribe un AKA de al menos 2 caracteres.'
    return
  }
  if (data.value.myChoiceName) {
    const ok = window.confirm(`Tu nominación pasará a ${aka}. Ahora mismo es ${data.value.myChoiceName}.`)
    if (!ok) return
  }
  const saved = await send('nominate', { name: aka })
  if (saved) {
    name.value = ''
    queueHop()
  }
}

async function send(action, body) {
  pending.value = true
  error.value = ''
  try {
    data.value = await api(`/api/categories/${route.params.slug}/${action}`, { method: 'POST', body })
    syncPhase(data.value.phase, data.value.open)
    hasData = true
    return true
  } catch (err) {
    error.value = errorMessage(err)
    return false
  } finally {
    pending.value = false
  }
}
</script>
