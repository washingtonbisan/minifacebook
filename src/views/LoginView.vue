<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

// 'login' | 'register' | 'forgot' | 'confirm'
const mode = ref('login')

const loginForm = reactive({ email: '', password: '' })
const registerForm = reactive({
  firstName: '', lastName: '', email: '', password: '', gender: '',
})
const forgotEmail = ref('')
const forgotSent = ref(false)

const error = ref('')
const loading = ref(false)

// ── Login ──────────────────────────────────────────────────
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
    error.value = e.message
  } finally {
    loading.value = false
  }
}

// ── Register ───────────────────────────────────────────────
async function handleRegister() {
  error.value = ''
  const { firstName, lastName, email, password } = registerForm
  if (!firstName || !lastName || !email || !password) {
    error.value = 'Please fill in your name, email and password.'
    return
  }
  if (password.length < 6) {
    error.value = 'Password must be at least 6 characters.'
    return
  }
  loading.value = true
  try {
    const result = await auth.register(registerForm)
    if (result.confirmed) {
      // Email confirmation is OFF — session is live, go to feed
      router.push({ name: 'Feed' })
    } else {
      // Email confirmation is ON — show "check your email"
      mode.value = 'confirm'
    }
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

// ── Forgot password ────────────────────────────────────────
async function handleForgotPassword() {
  error.value = ''
  if (!forgotEmail.value) {
    error.value = 'Please enter your email address.'
    return
  }
  loading.value = true
  try {
    await auth.sendPasswordReset(forgotEmail.value)
    forgotSent.value = true
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function switchMode(newMode) {
  mode.value = newMode
  error.value = ''
  loading.value = false
  forgotSent.value = false
}
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center px-4 py-10">
    <div class="w-full max-w-[980px] flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-20">

      <!-- Branding -->
      <div class="text-center lg:text-left lg:flex-1">
        <h1 class="text-[#1877f2] font-extrabold leading-none select-none"
          style="font-size: clamp(2.5rem, 6vw, 4rem);">
          minifacebook
        </h1>
        <p class="text-gray-700 mt-3 leading-relaxed"
          style="font-size: clamp(1.1rem, 2.5vw, 1.5rem); max-width: 380px;">
          Connect with friends and the world around you.
        </p>
      </div>

      <!-- Card area -->
      <div class="w-full max-w-[396px]">

        <!-- ── EMAIL CONFIRM STATE ── -->
        <div v-if="mode === 'confirm'" class="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div class="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-[#1877f2]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
          </div>
          <h2 class="text-2xl font-bold mb-2">Check your email</h2>
          <p class="text-gray-600 text-sm mb-1">We sent a confirmation link to</p>
          <p class="font-bold text-gray-800 mb-5">{{ registerForm.email }}</p>
          <p class="text-gray-500 text-sm mb-6">Click the link to activate your account, then come back and log in.</p>
          <button @click="switchMode('login')" class="bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold px-6 py-2.5 rounded-xl transition">
            Back to Login
          </button>
        </div>

        <!-- ── FORGOT PASSWORD ── -->
        <div v-else-if="mode === 'forgot'" class="bg-white rounded-2xl shadow-lg p-6">
          <div class="flex items-center gap-3 mb-5">
            <button @click="switchMode('login')" class="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition flex-shrink-0">
              <svg class="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
              </svg>
            </button>
            <h2 class="text-xl font-bold">Reset your password</h2>
          </div>

          <div v-if="!forgotSent" class="flex flex-col gap-3">
            <p class="text-sm text-gray-600">Enter the email address on your account and we'll send you a reset link.</p>
            <input
              v-model="forgotEmail"
              type="email"
              placeholder="Email address"
              autocomplete="email"
              @keydown.enter="handleForgotPassword"
              class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
            />
            <Transition name="slide-down">
              <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">{{ error }}</p>
            </Transition>
            <button
              @click="handleForgotPassword"
              :disabled="loading"
              class="bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-3 rounded-xl transition disabled:opacity-60 w-full flex items-center justify-center gap-2"
            >
              <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ loading ? 'Sending…' : 'Send reset link' }}
            </button>
          </div>

          <div v-else class="text-center">
            <div class="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg class="w-7 h-7 text-green-500" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
            <p class="font-bold text-gray-800 mb-1">Reset link sent!</p>
            <p class="text-sm text-gray-500 mb-5">Check your email at <strong>{{ forgotEmail }}</strong> and click the link to reset your password.</p>
            <button @click="switchMode('login')" class="text-[#1877f2] font-semibold hover:underline text-sm">Back to Login</button>
          </div>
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
            <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">{{ error }}</p>
          </Transition>

          <button
            @click="handleLogin"
            :disabled="loading"
            class="bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-xl py-3.5 rounded-xl transition disabled:opacity-60 disabled:cursor-not-allowed w-full flex items-center justify-center gap-2"
          >
            <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            {{ loading ? 'Logging in…' : 'Log in' }}
          </button>

          <div class="text-center">
            <button @click="switchMode('forgot')" class="text-[#1877f2] text-sm hover:underline font-medium">
              Forgot password?
            </button>
          </div>

          <div class="border-t border-gray-200"></div>

          <button
            @click="switchMode('register')"
            class="bg-[#42b72a] hover:bg-[#36a420] text-white font-bold py-3.5 rounded-xl transition text-base w-full"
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
            <!-- Name -->
            <div class="flex gap-2">
              <input v-model="registerForm.firstName" type="text" placeholder="First name"
                class="border border-[#ced0d4] rounded-xl px-3 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition flex-1 min-w-0" />
              <input v-model="registerForm.lastName" type="text" placeholder="Surname"
                class="border border-[#ced0d4] rounded-xl px-3 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition flex-1 min-w-0" />
            </div>
            <input v-model="registerForm.email" type="email" placeholder="Email address"
              class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full" />
            <input v-model="registerForm.password" type="password" placeholder="New password (min. 6 characters)"
              @keydown.enter="handleRegister"
              class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full" />

            <!-- Gender -->
            <div>
              <label class="text-xs text-gray-500 mb-1.5 block font-medium">Gender</label>
              <div class="flex gap-2">
                <label v-for="g in ['Male', 'Female', 'Custom']" :key="g"
                  :class="['flex-1 border rounded-xl py-2.5 px-2 text-sm font-semibold text-center cursor-pointer transition select-none',
                    registerForm.gender === g ? 'border-[#1877f2] bg-[#e7f3ff] text-[#1877f2]' : 'border-[#ced0d4] text-gray-700 hover:bg-gray-50']"
                >
                  <input type="radio" :value="g" v-model="registerForm.gender" class="hidden" />
                  {{ g }}
                </label>
              </div>
            </div>

            <Transition name="slide-down">
              <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">{{ error }}</p>
            </Transition>

            <p class="text-xs text-gray-500 leading-relaxed">
              By clicking Sign Up, you agree to our
              <a href="#" class="text-[#1877f2] hover:underline">Terms</a> and
              <a href="#" class="text-[#1877f2] hover:underline">Privacy Policy</a>.
            </p>

            <button @click="handleRegister" :disabled="loading"
              class="bg-[#42b72a] hover:bg-[#36a420] text-white font-bold py-3 rounded-xl transition disabled:opacity-60 disabled:cursor-not-allowed text-lg w-full flex items-center justify-center gap-2"
            >
              <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ loading ? 'Creating account…' : 'Sign Up' }}
            </button>

            <div class="text-center">
              <button @click="switchMode('login')" class="text-[#1877f2] font-semibold hover:underline text-sm">
                Already have an account? Log in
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
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.2s ease; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
