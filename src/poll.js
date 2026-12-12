import { onMounted, onUnmounted } from 'vue'

export function usePoll(fn, ms) {
  let timer = 0
  let flying = false
  let stopped = false

  async function run(force = false) {
    if (stopped || flying) return
    if (document.hidden && !force) return
    flying = true
    try {
      await fn()
    } catch {
      // Cada pantalla muestra su propio error.
    } finally {
      flying = false
    }
  }

  function onVisible() {
    if (!document.hidden) run()
  }

  onMounted(() => {
    run(true)
    timer = window.setInterval(run, ms)
    document.addEventListener('visibilitychange', onVisible)
  })

  onUnmounted(() => {
    stopped = true
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
  })
}
