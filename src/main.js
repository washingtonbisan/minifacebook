import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import './style.css'
import App from './App.vue'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Global error handler — logs errors instead of silently breaking
app.config.errorHandler = (err, instance, info) => {
  console.error('[App Error]', err, info)
}

import { useAuthStore } from './stores/auth'
const auth = useAuthStore()

// init() always resolves now (network failures are caught internally)
// so app.mount() always runs
auth.init().then(() => {
  app.mount('#app')
}).catch((e) => {
  // Absolute last resort — mount anyway so user sees login page
  console.error('Auth init failed hard:', e)
  app.mount('#app')
})
