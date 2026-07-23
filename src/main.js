import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import './style.css'
import App from './App.vue'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Initialize auth session BEFORE mounting so the router guard has
// the correct isLoggedIn state on first load
import { useAuthStore } from './stores/auth'
const auth = useAuthStore()
auth.init().then(() => {
  app.mount('#app')
})
