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
        <RouterLink v-else class="btn-primary" to="/resultados">Pasar los ganadores</RouterLink>
        <button type="button" class="btn-danger" :disabled="pending" @click="resetNight">
          Empezar de cero
        </button>
        <p class="fine">Borra los AKA, las nominaciones, los votos y los finalistas. La noche vuelve a empezar.</p>
        <p v-if="emptyLabel" class="fine">Todavía sin nominaciones: {{ emptyLabel }}.</p>
      </section>
      <section v-if="overview.phase !== 'nominations'" class="tally">
        <div class="section-head">
          <h2>La votación</h2>
          <p class="fine">{{ tallyCopy }}</p>
        </div>
        <article v-for="category in overview.categories" :key="`tally-${category.slug}`" class="tally-row">
          <h3>{{ titleOf(category.name) }} <span class="year-tag">del año</span></h3>
          <p class="tally-lead">{{ leadLine(category) }}</p>
          <ol v-if="ballot(category).length">
            <li
              v-for="person in ballot(category)"
              :key="person.id"
              :class="{ 'is-ahead': isAhead(category, person) }"
            >
              <span>{{ person.name }}</span>
              <strong>{{ countLabel(person.votes, 'voto', 'votos') }}</strong>
            </li>
          </ol>
          <p v-else class="fine">Nadie está en la papeleta.</p>
        </article>
      </section>
      <div class="section-head">
        <h2>Categorías</h2>
        <p class="fine">Marca quién pasa a votación. Corregir cambia el nombre y Quitar saca a quien no debía estar nominado.</p>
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
              <span v-if="nominee.advancing" class="pass">Pasa</span>
            </span>
            <p class="by">
              Nominaron: {{ nominee.nominatedBy.length ? nominee.nominatedBy.join(', ') : 'nadie' }}
            </p>
            <p class="by">
              Votaron: {{ nominee.votedBy.length ? nominee.votedBy.join(', ') : 'nadie' }}
            </p>
            <form v-if="editingId === nominee.id" class="nominee-edit" @submit.prevent="saveName(nominee)">
              <input
                v-model="draft"
                :aria-label="`Nuevo nombre de ${nominee.name}`"
                maxlength="40"
                required
              />
              <button class="btn-quiet" type="submit" :disabled="nomineePending">
                {{ nomineePending ? 'Guardando…' : 'Guardar' }}
              </button>
              <button class="btn-ghost" type="button" :disabled="nomineePending" @click="cancelEdit">Cancelar</button>
              <p class="fine">Si ese nombre ya está en la categoría, se juntan las nominaciones y los votos.</p>
            </form>
            <div v-else class="nominee-actions">
              <button
                v-if="overview.phase !== 'results'"
                type="button"
                class="btn-quiet"
                :disabled="nomineePending"
                @click="toggleAdvance(nominee)"
              >
                {{ nominee.advancing ? 'Quitar del pase' : 'Pasa a votación' }}
              </button>
              <button type="button" class="btn-quiet" :disabled="nomineePending" @click="startEdit(nominee)">
                Corregir
              </button>
              <button type="button" class="btn-danger" :disabled="nomineePending" @click="removeNominee(nominee)">
                Quitar
              </button>
            </div>
          </li>
        </ol>
        <p v-else class="fine empty-cat">Sin nominaciones.</p>
      </details>
      <div class="section-head">
        <h2>Por AKA</h2>
      </div>
      <p v-if="!overview.people.length" class="fine">Nadie se ha registrado.</p>
      <details v-for="person in overview.people" :key="person.id" class="cat">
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
        <div class="nominee-actions aka-drop">
          <button type="button" class="btn-danger" :disabled="nomineePending" @click="removeAka(person)">
            Eliminar AKA
          </button>
        </div>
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
const editingId = ref('')
const draft = ref('')
const nomineePending = ref(false)

const phaseCopy = computed(() => {
  if (overview.value?.phase === 'voting') {
    return overview.value.open
      ? 'La votación está activa. La escena pasa categoría por categoría.'
      : 'La votación está en pausa. Los votos se conservan hasta que la actives.'
  }
  if (overview.value?.phase === 'results') return 'La escena ya puede ver el conteo.'
  return overview.value?.open
    ? 'Las nominaciones están activas. En cada categoría marcas quién pasa a votación.'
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

const tallyCopy = computed(() =>
  overview.value?.phase === 'results'
    ? 'Ya está publicado. El ganador es quien tiene más votos de la votación.'
    : 'Solo lo ve la mesa. La escena no ve estos números hasta que publiques los resultados. Cuenta el voto de la votación, no las nominaciones.',
)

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
  if (mode.value !== 'desk' || editingId.value || pending.value || nomineePending.value) return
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
  const marked = overview.value.categories.reduce(
    (sum, category) => sum + category.nominees.filter((nominee) => nominee.advancing).length,
    0,
  )
  const empty = overview.value.categories
    .filter((category) => !category.nominees.some((nominee) => nominee.advancing))
    .map((category) => titleOf(category.name))
  const ok = window.confirm(
    marked
      ? `Se cierran las nominaciones. Pasan las ${marked} personas que marcaste.${empty.length ? ` Sin nadie marcado: ${empty.join(', ')}.` : ''}`
      : 'No marcaste a nadie. Si abres la votación, la papeleta queda vacía.',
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
    'Se borran los AKA que entraron, sus nominaciones, sus votos y los finalistas. La noche vuelve a nominaciones.',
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

function startEdit(nominee) {
  editingId.value = nominee.id
  draft.value = nominee.name
  error.value = ''
}

function cancelEdit() {
  editingId.value = ''
  draft.value = ''
}

async function saveName(nominee) {
  nomineePending.value = true
  error.value = ''
  try {
    overview.value = await api(`/api/admin/nominees/${nominee.id}`, {
      method: 'PATCH',
      body: { name: draft.value },
    })
    syncPhase(overview.value.phase, overview.value.open)
    cancelEdit()
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    nomineePending.value = false
  }
}

async function toggleAdvance(nominee) {
  nomineePending.value = true
  error.value = ''
  try {
    overview.value = await api(`/api/admin/nominees/${nominee.id}/advance`, {
      method: 'POST',
      body: { pass: !nominee.advancing },
    })
    syncPhase(overview.value.phase, overview.value.open)
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    nomineePending.value = false
  }
}

async function removeAka(person) {
  const ok = window.confirm(
    `Se elimina a ${person.aka}. También se borran sus nominaciones y sus votos.`,
  )
  if (!ok) return
  nomineePending.value = true
  error.value = ''
  try {
    overview.value = await api(`/api/admin/participants/${person.id}`, { method: 'DELETE' })
    syncPhase(overview.value.phase, overview.value.open)
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    nomineePending.value = false
  }
}

async function removeNominee(nominee) {
  const onBallot = nominee.advancing && overview.value?.phase !== 'nominations'
  const ok = window.confirm(
    onBallot
      ? `Se quita a ${nominee.name} de la papeleta. También se borran sus nominaciones y sus votos.`
      : `Se quita a ${nominee.name} de esta categoría. También se borran sus nominaciones y sus votos.`,
  )
  if (!ok) return
  nomineePending.value = true
  error.value = ''
  try {
    overview.value = await api(`/api/admin/nominees/${nominee.id}`, { method: 'DELETE' })
    syncPhase(overview.value.phase, overview.value.open)
    if (editingId.value === nominee.id) cancelEdit()
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    nomineePending.value = false
  }
}

function pad(order) {
  return String(order).padStart(2, '0')
}

function ballot(category) {
  return category.nominees
    .filter((nominee) => nominee.advancing || nominee.votes > 0)
    .slice()
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
}

function voteLeaders(category) {
  const pool = ballot(category)
  const max = Math.max(0, ...pool.map((nominee) => nominee.votes))
  if (max === 0) return []
  return pool.filter((nominee) => nominee.votes === max)
}

function isAhead(category, person) {
  return voteLeaders(category).some((nominee) => nominee.id === person.id)
}

function leadLine(category) {
  const leaders = voteLeaders(category)
  if (!leaders.length) return 'Todavía sin votos'
  const votes = countLabel(leaders[0].votes, 'voto', 'votos')
  const names = leaders.map((nominee) => nominee.name).join(', ')
  if (leaders.length > 1) return `Empate entre ${names} con ${votes}`
  const verb = overview.value?.phase === 'results' ? 'Gana' : 'Va adelante'
  return `${verb} ${names} con ${votes}`
}

function summary(category) {
  if (!category.nominees.length) return 'Sin nominaciones'
  const nominations = category.nominees.reduce((sum, nominee) => sum + nominee.nominations, 0)
  const votes = category.nominees.reduce((sum, nominee) => sum + nominee.votes, 0)
  const base = `${countLabel(category.nominees.length, 'persona nominada', 'personas nominadas')} · ${countLabel(nominations, 'nominación', 'nominaciones')} · ${countLabel(votes, 'voto', 'votos')}`
  if (overview.value.phase === 'nominations') return base
  const leaders = voteLeaders(category)
  if (!leaders.length) return base
  const verb = overview.value.phase === 'results' ? 'gana' : 'va adelante'
  return `${base} · ${verb} ${leaders.map((nominee) => nominee.name).join(', ')}`
}

function personLine(person) {
  return `${countLabel(person.nominations.length, 'nominación', 'nominaciones')} · ${countLabel(person.votes.length, 'voto', 'votos')}`
}

function isWinner(category, nominee) {
  if (overview.value?.phase === 'nominations') return false
  return isAhead(category, nominee)
}
</script>
