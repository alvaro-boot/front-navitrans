<template>
  <Loader v-if="mode === 'loading'" />
  <main v-else-if="mode === 'login'" class="gate">
    <GoldLine />
    <div class="gate-inner gate-admin">
      <section class="poster">
        <p class="eyebrow">NAVITRANS</p>
        <h1 class="wordmark wordmark-small">Mesa</h1>
        <p class="lede">Entra con el usuario de administración.</p>
      </section>
      <form class="ticket" @submit.prevent="login">
        <p class="ticket-kicker">Admin</p>
        <div class="field">
          <label for="usuario">Usuario</label>
          <input id="usuario" v-model="username" autocomplete="username" required />
        </div>
        <div class="field">
          <label for="clave">Contraseña</label>
          <input id="clave" v-model="password" type="password" autocomplete="current-password" required />
        </div>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="btn-primary" type="submit" :disabled="pending">
          {{ pending ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
    </div>
    <footer class="gate-foot">
      <RouterLink to="/">Volver a la ball</RouterLink>
    </footer>
  </main>
  <div v-else>
    <header class="topbar">
      <GoldLine />
      <div class="topbar-row">
        <RouterLink to="/admin" class="brand">NAVITRANS</RouterLink>
        <div class="topbar-meta">
          <span class="phase-pill">{{ phasePill }}</span>
          <button type="button" class="btn-ghost" @click="logout">Cerrar mesa</button>
        </div>
      </div>
    </header>
    <main class="shell">
      <header class="page-intro">
        <p class="eyebrow">Mesa</p>
        <h1>La noche</h1>
        <p class="lede-small">{{ phaseCopy }}</p>
      </header>
      <p v-if="error" class="banner" role="alert">{{ error }}</p>
      <section class="stats">
        <article class="stat">
          <b>{{ overview.participantCount }}</b>
          <span>AKAs</span>
        </article>
        <article class="stat">
          <b>{{ overview.nominationCount }}</b>
          <span>Nominaciones</span>
        </article>
        <article class="stat">
          <b>{{ overview.voteCount }}</b>
          <span>Votos</span>
        </article>
      </section>
      <section class="phase-panel">
        <button
          v-if="overview.phase !== 'results'"
          type="button"
          :class="overview.open ? 'btn-quiet' : 'btn-primary'"
          :disabled="pending"
          @click="toggleProcess"
        >
          {{ processLabel }}
        </button>
        <button
          v-if="overview.phase === 'nominations'"
          type="button"
          class="btn-primary"
          :disabled="pending"
          @click="openVoting"
        >
          {{ pending ? 'Abriendo…' : 'Abrir votación' }}
        </button>
        <button
          v-else-if="overview.phase === 'voting'"
          type="button"
          class="btn-primary"
          :disabled="pending"
          @click="publish"
        >
          {{ pending ? 'Publicando…' : 'Publicar resultados' }}
        </button>
        <p v-else class="fine">Los resultados ya están publicados.</p>
        <button type="button" class="btn-danger" :disabled="pending" @click="resetNight">
          Empezar de cero
        </button>
        <p class="fine">Borra nominaciones, votos y finalistas. Los AKA registrados se quedan.</p>
        <p v-if="emptyLabel" class="fine">Todavía sin nominaciones: {{ emptyLabel }}.</p>
      </section>
      <div class="section-head">
        <h2>Categorías</h2>
      </div>
      <details v-for="category in overview.categories" :key="category.slug" class="cat">
        <summary>
          <span class="idx">{{ pad(category.sortOrder) }}</span>
          <span class="sum-text">
            <span class="sum-name">{{ titleOf(category.name) }}</span>
            <span class="sum-meta">{{ summary(category) }}</span>
          </span>
        </summary>
        <ol v-if="category.nominees.length" class="admin-list">
          <li
            v-for="(nominee, index) in category.nominees"
            :key="nominee.id"
            :class="{ advancing: nominee.advancing, 'is-winner': isWinner(category, nominee) }"
          >
            <span class="rank">{{ index + 1 }}</span>
            <span class="who">{{ nominee.name }}</span>
            <span class="nums">
              <span>{{ countLabel(nominee.nominations, 'nominación', 'nominaciones') }}</span>
              <span>{{ countLabel(nominee.votes, 'voto', 'votos') }}</span>
              <span v-if="nominee.advancing" class="pass">
                {{ overview.phase === 'nominations' ? 'En el corte' : 'Finalista' }}
              </span>
            </span>
            <p class="by">
              Nominaron: {{ nominee.nominatedBy.length ? nominee.nominatedBy.join(', ') : 'nadie' }}
            </p>
            <p class="by">
              Votaron: {{ nominee.votedBy.length ? nominee.votedBy.join(', ') : 'nadie' }}
            </p>
          </li>
        </ol>
        <p v-else class="fine empty-cat">Sin nominaciones.</p>
      </details>
      <div class="section-head">
        <h2>Por AKA</h2>
      </div>
      <p v-if="!overview.people.length" class="fine">Nadie se ha registrado.</p>
      <details v-for="person in overview.people" :key="person.aka" class="cat">
        <summary>
          <span class="sum-text">
            <span class="sum-name">{{ person.aka }}</span>
            <span class="sum-meta">{{ personLine(person) }}</span>
          </span>
        </summary>
        <ul v-if="person.nominations.length || person.votes.length" class="ledger">
          <li v-for="(row, index) in person.nominations" :key="`n-${index}`">
            Nominó a <strong>{{ row.nominee }}</strong> en {{ titleOf(row.category) }}
          </li>
          <li v-for="(row, index) in person.votes" :key="`v-${index}`">
            Votó por <strong>{{ row.nominee }}</strong> en {{ titleOf(row.category) }}
          </li>
        </ul>
        <p v-else class="fine empty-cat">Todavía sin nominaciones ni votos.</p>
      </details>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import GoldLine from '../components/GoldLine.vue'
import Loader from '../components/Loader.vue'
import { usePoll } from '../poll'
import { api, errorMessage } from '../api'
import { PHASE_LABEL, useSession } from '../session'
import { countLabel, titleOf } from '../text'

const { refresh, syncPhase } = useSession()
const mode = ref('loading')
const overview = ref(null)
const error = ref('')
const pending = ref(false)
const username = ref('')
const password = ref('')

const phaseCopy = computed(() => {
  if (overview.value?.phase === 'voting') {
    return overview.value.open
      ? 'La votación está activa. La escena pasa categoría por categoría.'
      : 'La votación está en pausa. Los votos se conservan hasta que la actives.'
  }
  if (overview.value?.phase === 'results') return 'La escena ya puede ver el conteo.'
  return overview.value?.open
    ? 'Las nominaciones están activas. La escena pasa categoría por categoría. Un empate en el quinto puesto entra completo.'
    : 'Las nominaciones están en pausa. Nadie puede nominar hasta que las actives.'
})

const phasePill = computed(() => {
  const label = PHASE_LABEL[overview.value?.phase]
  if (!label) return ''
  if (overview.value.phase !== 'results' && overview.value.open === false) return `${label} en pausa`
  return label
})

const processLabel = computed(() => {
  if (pending.value) return 'Guardando…'
  const voting = overview.value?.phase === 'voting'
  if (overview.value?.open) return voting ? 'Desactivar votación' : 'Desactivar nominaciones'
  return voting ? 'Activar votación' : 'Activar nominaciones'
})

const emptyLabel = computed(() => {
  if (!overview.value || overview.value.phase !== 'nominations') return ''
  const started = overview.value.categories.some((category) => category.nominees.length > 0)
  if (!started) return ''
  return overview.value.categories
    .filter((category) => category.nominees.length === 0)
    .map((category) => titleOf(category.name))
    .join(', ')
})

async function load({ soft = false } = {}) {
  try {
    const next = await api('/api/admin/overview')
    overview.value = next
    syncPhase(next.phase, next.open)
    mode.value = 'desk'
    if (!soft) error.value = ''
  } catch (err) {
    if (err.status === 401) {
      overview.value = null
      mode.value = 'login'
      return
    }
    if (!soft || !overview.value) {
      error.value = errorMessage(err)
      if (mode.value === 'loading') mode.value = 'login'
    }
  }
}

onMounted(() => load())

usePoll(async () => {
  if (mode.value !== 'desk') return
  await load({ soft: true })
}, 5000)

async function login() {
  error.value = ''
  pending.value = true
  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: { username: username.value, password: password.value },
    })
    password.value = ''
    await refresh()
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    pending.value = false
  }
}

async function logout() {
  await api('/api/admin/logout', { method: 'POST' })
  await refresh()
  overview.value = null
  mode.value = 'login'
}

async function toggleProcess() {
  const voting = overview.value?.phase === 'voting'
  const closing = overview.value?.open
  const noun = voting ? 'la votación' : 'las nominaciones'
  const ok = window.confirm(
    closing
      ? `Se pausa ${noun}. La escena no podrá continuar hasta que lo actives otra vez.`
      : `Se activa ${noun}. Quien entre verá el botón de iniciar y pasará categoría por categoría.`,
  )
  if (!ok) return
  pending.value = true
  error.value = ''
  try {
    await api('/api/admin/process', { method: 'POST', body: { open: !closing } })
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    pending.value = false
  }
}

async function openVoting() {
  const ok = window.confirm(
    'Se cierran las nominaciones y se arma la papeleta con las cinco personas más nominadas. Si hay empate en el quinto puesto, pasan todas.',
  )
  if (!ok) return
  await changePhase('voting', 'No se pudo abrir la votación.')
}

async function publish() {
  const ok = window.confirm('La escena verá los votos y la votación quedará cerrada.')
  if (!ok) return
  await changePhase('results', 'No se pudieron publicar los resultados.')
}

async function resetNight() {
  const ok = window.confirm(
    'Se borran todas las nominaciones, los votos y los finalistas. Los AKA registrados se quedan y la noche vuelve a nominaciones.',
  )
  if (!ok) return
  pending.value = true
  error.value = ''
  try {
    overview.value = await api('/api/admin/reset', { method: 'POST' })
    syncPhase(overview.value.phase, overview.value.open)
  } catch (err) {
    error.value = errorMessage(err) || 'No se pudo reiniciar la noche.'
  } finally {
    pending.value = false
  }
}

async function changePhase(phase, fallback) {
  pending.value = true
  error.value = ''
  try {
    await api('/api/admin/phase', { method: 'POST', body: { phase } })
    await load()
  } catch (err) {
    error.value = errorMessage(err) || fallback
  } finally {
    pending.value = false
  }
}

function pad(order) {
  return String(order).padStart(2, '0')
}

function summary(category) {
  if (!category.nominees.length) return 'Sin nominaciones'
  const nominations = category.nominees.reduce((sum, nominee) => sum + nominee.nominations, 0)
  const votes = category.nominees.reduce((sum, nominee) => sum + nominee.votes, 0)
  const base = `${countLabel(category.nominees.length, 'persona nominada', 'personas nominadas')} · ${countLabel(nominations, 'nominación', 'nominaciones')} · ${countLabel(votes, 'voto', 'votos')}`
  if (overview.value.phase !== 'results') return base
  const max = Math.max(...category.nominees.map((nominee) => nominee.votes))
  const winners = category.nominees.filter((nominee) => nominee.votes === max && max > 0)
  if (!winners.length) return base
  return `${base} · gana ${winners.map((nominee) => nominee.name).join(', ')}`
}

function personLine(person) {
  return `${countLabel(person.nominations.length, 'nominación', 'nominaciones')} · ${countLabel(person.votes.length, 'voto', 'votos')}`
}

function isWinner(category, nominee) {
  if (overview.value?.phase !== 'results') return false
  const max = Math.max(...category.nominees.map((item) => item.votes))
  return max > 0 && nominee.votes === max
}
</script>
