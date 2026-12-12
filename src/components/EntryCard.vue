<template>
  <div class="entry-body">
    <div>
      <p class="entry-name">{{ entry.name }}</p>
      <p v-if="meta" class="entry-meta">{{ meta }}</p>
    </div>
    <div class="entry-side">
      <strong>{{ side.strong }}</strong>
      <span v-if="side.small">{{ side.small }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { countLabel } from '../text'

const props = defineProps({
  entry: { type: Object, required: true },
  phase: { type: String, required: true },
  mine: { type: Boolean, default: false },
})

const side = computed(() => {
  if (props.phase === 'nominations') {
    return {
      strong: String(props.entry.nominations),
      small: props.entry.nominations === 1 ? 'nominación' : 'nominaciones',
    }
  }
  if (props.phase === 'voting') {
    return { strong: props.mine ? 'Tu voto' : 'Votar', small: '' }
  }
  const votes = props.entry.votes ?? 0
  return { strong: String(votes), small: votes === 1 ? 'voto' : 'votos' }
})

const meta = computed(() => {
  if (props.phase === 'nominations') return ''
  const passed = countLabel(props.entry.nominations, 'nominación', 'nominaciones')
  if (props.phase === 'voting') return `Pasó con ${passed}`
  if (props.entry.winner) return 'Gana la noche'
  if (props.mine) return 'Tu voto'
  return passed
})
</script>
