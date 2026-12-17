<template>
  <Loader v-if="me === undefined" />
  <main v-else-if="me === null" class="gate">
    <GoldLine />
    <div class="gate-inner">
      <div class="poster">
        <h1 class="wordmark">NAVITRANS</h1>
        <p class="lede">No hay conexión con el servidor.</p>
        <button type="button" class="btn-primary" @click="retry">Reintentar</button>
      </div>
    </div>
  </main>
  <main v-else class="gate">
    <GoldLine />
    <div class="lights" aria-hidden="true">
      <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
    </div>
    <div class="gate-inner">
      <section class="poster">
        <p class="eyebrow">Cultura ballroom · edición 2026</p>
        <h1 class="wordmark">NAVITRANS</h1>
        <p class="lede">La noche en que la escena de ballroom Pereira elige sus premios del año.</p>
        <Metamorphosis />
        <ul class="rules">
          <li>Entras con tu AKA.</li>
          <li>Nominas a una persona por categoría.</li>
          <li>La mesa elige quién pasa a votación.</li>
        </ul>
      </section>
      <section v-if="me.phase === 'results'" class="ticket">
        <p class="ticket-kicker">La noche</p>
        <p class="lede-small">Los premios pasan solos, uno cada cinco segundos.</p>
        <RouterLink class="btn-primary" to="/resultados">Resultados</RouterLink>
      </section>
      <form v-else class="ticket" @submit.prevent="submit">
        <p class="ticket-kicker">Registro</p>
        <div class="field">
          <label for="aka">Tu AKA</label>
          <input
            id="aka"
            v-model="aka"
            maxlength="40"
            minlength="2"
            required
            autocomplete="nickname"
            autocapitalize="words"
            placeholder="Cómo te conocen en la pista"
          />
        </div>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="btn-primary" type="submit" :disabled="pending">
          {{ pending ? 'Entrando…' : 'Entrar a la ball' }}
        </button>
        <p class="fine">Si ya entraste con ese AKA, recuperas tus nominaciones y tus votos.</p>
      </form>
    </div>
    <footer class="gate-foot gate-links">
      <RouterLink v-if="me.phase !== 'results'" class="btn-quiet" to="/resultados">Resultados</RouterLink>
      <RouterLink to="/admin">Admin</RouterLink>
    </footer>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errorMessage } from '../api'
import { useSession } from '../session'
import GoldLine from '../components/GoldLine.vue'
import Loader from '../components/Loader.vue'
import Metamorphosis from '../components/Metamorphosis.vue'

const router = useRouter()
const { me, refresh } = useSession()
const aka = ref('')
const error = ref('')
const pending = ref(false)

async function submit() {
  error.value = ''
  pending.value = true
  try {
    await api('/api/session', { method: 'POST', body: { aka: aka.value } })
    await refresh()
    router.push(me.value?.phase === 'results' ? '/resultados' : '/recorrido')
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    pending.value = false
  }
}

async function retry() {
  try {
    await refresh()
  } catch {
    me.value = null
  }
}
</script>
