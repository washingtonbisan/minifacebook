<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const mode = ref('login')
const loginForm = reactive({ email: '', password: '' })
const registerForm = reactive({
  firstName: '', lastName: '', email: '',
  password: '', birthday: '', gender: '',
})
const error = ref('')
const loading = ref(false)
// Show a "check your email" message after register when confirmation is on
const needsEmailConfirm = ref(false)

async function handleLogin() {
  error.value = ''
  if (!loginForm.email || !loginForm.password) {
    error.value = 'Please enter your email and password.'
    return
  }
  loading.value = true
  try {
    await auth.login({ email: loginForm.email, password: loginForm.password })
    router.push({ name: 'Feed' })
  } catch (e) {
    error.value = e.message || 'Login failed. Please try again.'
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  error.value = ''
  const { firstName, lastName, email, password } = registerForm
  if (!firstName || !lastName || !email || !password) {
    error.value = 'Please fill in all required fields.'
    return
  }
  if (password.length < 6) {
    error.value = 'Password must be at least 6 characters.'
    return
  }
  loading.value = true
  try {
    await auth.register(registerForm)
    // If Supabase returns a session immediately, we're logged in
    if (auth.isLoggedIn) {
      router.push({ name: 'Feed' })
    } else {
      // Email confirmation required
      needsEmailConfirm.value = true
    }
  } catch (e) {
    error.value = e.message || 'Registration failed. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center px-4 py-10">
    <div class="w-full max-w-[980px] flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-20">

      <!-- Branding -->
      <div class="text-center lg:text-left lg:flex-1">
        <h1 class="text-[#1877f2] font-extrabold leading-none select-none" style="font-size: clamp(2.5rem, 6vw, 4rem);">
          minifacebook
        </h1>
        <p class="text-gray-700 mt-3 leading-relaxed" style="font-size: clamp(1.1rem, 2.5vw, 1.5rem); max-width: 380px;">
          Connect with friends and the world around you.
        </p>
      </div>

      <!-- Card -->
      <div class="w-full max-w-[396px]">

        <!-- ── EMAIL CONFIRM STATE ── -->
        <div v-if="needsEmailConfirm" class="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-[#1877f2]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
          </div>
          <h2 class="text-2xl font-bold mb-2">Check your email</h2>
          <p class="text-gray-600 mb-6">
            We sent a confirmation link to <strong>{{ registerForm.email }}</strong>.
            Click it to activate your account.
          </p>
          <button
            @click="needsEmailConfirm = false; mode = 'login'"
            class="text-[#1877f2] font-semibold hover:underline"
          >
            Back to Login
          </button>
        </div>

        <!-- ── LOGIN ── -->
        <div v-else-if="mode === 'login'" class="bg-white rounded-2xl shadow-lg p-5 flex flex-col gap-3">
          <input
            v-model="loginForm.email"
            type="email"
            placeholder="Email address"
            autocomplete="email"
            class="border border-[#ced0d4] rounded-xl px-4 py-3.5 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
          />
          <input
            v-model="loginForm.password"
            type="password"
            placeholder="Password"
            autocomplete="current-password"
            @keydown.enter="handleLogin"
            class="border border-[#ced0d4] rounded-xl px-4 py-3.5 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
          />

          <Transition name="slide-down">
            <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">
              {{ error }}
            </p>
          </Transition>

          <button
            @click="handleLogin"
            :disabled="loading"
            class="bg-[#1877f2] hover:bg-[#166fe5] active:bg-[#1258bf] text-white font-bold text-xl py-3.5 rounded-xl transition disabled:opacity-60 disabled:cursor-not-allowed w-full flex items-center justify-center gap-2"
          >
            <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            {{ loading ? 'Logging in…' : 'Log in' }}
          </button>

          <div class="text-center">
            <a href="#" class="text-[#1877f2] text-sm hover:underline font-medium">Forgot password?</a>
          </div>

          <div class="border-t border-gray-200"></div>

          <button
            @click="mode = 'register'; error = ''"
            class="bg-[#42b72a] hover:bg-[#36a420] active:bg-[#2d8e19] text-white font-bold py-3.5 rounded-xl transition text-base w-full"
          >
            Create new account
          </button>
        </div>

        <!-- ── REGISTER ── -->
        <div v-else class="bg-white rounded-2xl shadow-lg p-5">
          <div class="mb-4">
            <h2 class="text-2xl font-bold">Create a new account</h2>
            <p class="text-gray-500 text-sm mt-0.5">It's quick and easy.</p>
          </div>
          <div class="border-t border-gray-200 mb-4"></div>

          <div class="flex flex-col gap-3">
            <div class="flex gap-2">
              <input
                v-model="registerForm.firstName"
                type="text"
                placeholder="First name"
                class="border border-[#ced0d4] rounded-xl px-3 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition flex-1 min-w-0"
              />
              <input
                v-model="registerForm.lastName"
                type="text"
                placeholder="Surname"
                class="border border-[#ced0d4] rounded-xl px-3 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition flex-1 min-w-0"
              />
            </div>
            <input
              v-model="registerForm.email"
              type="email"
              placeholder="Email address"
              class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
            />
            <input
              v-model="registerForm.password"
              type="password"
              placeholder="New password (min. 6 characters)"
              class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
            />

            <!-- Birthday -->
            <div>
              <label class="text-xs text-gray-500 mb-1 block font-medium">Date of birth</label>
              <input
                v-model="registerForm.birthday"
                type="date"
                class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full text-gray-700"
              />
            </div>

            <!-- Gender -->
            <div>
              <label class="text-xs text-gray-500 mb-1 block font-medium">Gender</label>
              <div class="flex gap-2">
                <label
                  v-for="g in ['Male', 'Female', 'Custom']"
                  :key="g"
                  :class="[
                    'flex-1 border rounded-xl py-2.5 px-2 text-sm font-semibold text-center cursor-pointer transition select-none',
                    registerForm.gender === g
                      ? 'border-[#1877f2] bg-[#e7f3ff] text-[#1877f2]'
                      : 'border-[#ced0d4] text-gray-700 hover:bg-gray-50'
                  ]"
                >
                  <input type="radio" :value="g" v-model="registerForm.gender" class="hidden" />
                  {{ g }}
                </label>
              </div>
            </div>

            <Transition name="slide-down">
              <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">
                {{ error }}
              </p>
            </Transition>

            <p class="text-xs text-gray-500 leading-relaxed">
              By clicking Sign Up, you agree to our
              <a href="#" class="text-[#1877f2] hover:underline">Terms</a>,
              <a href="#" class="text-[#1877f2] hover:underline">Privacy Policy</a> and
              <a href="#" class="text-[#1877f2] hover:underline">Cookies Policy</a>.
            </p>

            <button
              @click="handleRegister"
              :disabled="loading"
              class="bg-[#42b72a] hover:bg-[#36a420] text-white font-bold py-3 rounded-xl transition disabled:opacity-60 disabled:cursor-not-allowed text-lg w-full flex items-center justify-center gap-2"
            >
              <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ loading ? 'Creating account…' : 'Sign Up' }}
            </button>

            <div class="text-center">
              <button @click="mode = 'login'; error = ''" class="text-[#1877f2] font-semibold hover:underline text-sm">
                Already have an account?
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>

    <footer class="mt-10 text-center text-xs text-gray-400">
      minifacebook © {{ new Date().getFullYear() }}
    </footer>
  </div>
</template>

<style scoped>
.slide-down-enter-active, .slide-down-leave-active {
  transition: all 0.2s ease;
}
.slide-down-enter-from, .slide-down-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
