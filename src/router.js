import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from './session'
import Gate from './views/Gate.vue'
import Walk from './views/Walk.vue'
import Categories from './views/Categories.vue'
import CategoryDetail from './views/CategoryDetail.vue'
import Admin from './views/Admin.vue'
import Results from './views/Results.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Gate },
    { path: '/recorrido', component: Walk, meta: { requiresAka: true } },
    { path: '/recorrido/:slug', component: CategoryDetail, meta: { requiresAka: true, walk: true } },
    { path: '/categorias', component: Categories, meta: { requiresAka: true } },
    { path: '/categorias/:slug', component: CategoryDetail, meta: { requiresAka: true } },
    { path: '/admin', component: Admin },
    { path: '/resultados', component: Results },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  const session = useSession()
  if (session.me.value === undefined) {
    try {
      await session.refresh()
    } catch {
      session.me.value = null
    }
  }
  if (to.path === '/' && session.me.value?.participant) {
    return session.me.value.phase === 'results' ? '/resultados' : '/recorrido'
  }
  if (to.meta.requiresAka && !session.me.value?.participant) return '/'
  return true
})

export default router
